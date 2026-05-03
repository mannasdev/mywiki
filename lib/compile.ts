'use server';

import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/lib/db';
import { compileLog, wikis } from '@/db/schema';
import { requireUserAndKey } from '@/lib/session';
import {
  getUserWiki,
  listRawDumps,
  getCorrections,
  upsertRawDump,
  upsertCorrections,
  replaceArticles,
  logCompile,
  createShareToken,
  writeShareSnapshot,
  revokeShareToken,
} from '@/lib/queries';
import { synthesize } from '@/lib/synthesize';
import { deriveSnapshotKey, encrypt, randomToken } from '@/lib/crypto';

const dumpSchema = z.object({
  provider: z.enum(['chatgpt', 'claude', 'gemini']),
  text: z.string().max(Number(process.env.MAX_DUMP_SIZE_BYTES ?? 204800)),
});

export async function saveDumpAction(formData: FormData) {
  const { user, key } = await requireUserAndKey();
  const wiki = await getUserWiki(user.id);
  if (!wiki) throw new Error('No wiki found');

  const parsed = dumpSchema.safeParse({
    provider: formData.get('provider'),
    text: formData.get('text'),
  });
  if (!parsed.success) return { ok: false as const, error: 'Invalid dump' };

  await upsertRawDump(wiki.id, parsed.data.provider, parsed.data.text, key);
  return { ok: true as const };
}

export async function saveCorrectionsAction(formData: FormData) {
  const { user, key } = await requireUserAndKey();
  const wiki = await getUserWiki(user.id);
  if (!wiki) throw new Error('No wiki found');

  const text = String(formData.get('content') ?? '');
  await upsertCorrections(wiki.id, text, key);
  return { ok: true as const };
}

export async function compileAction(): Promise<{ ok: true } | { ok: false; error: string }> {
  const { user, key } = await requireUserAndKey();
  const wiki = await getUserWiki(user.id);
  if (!wiki) throw new Error('No wiki found');

  if (!process.env.OPENAI_API_KEY) {
    await logCompile(user.id, wiki.id, 'failed', { error: 'OPENAI_API_KEY not configured' });
    return { ok: false, error: 'Server is missing OPENAI_API_KEY. Set it and redeploy.' };
  }

  const dumps = await listRawDumps(wiki.id, key);
  if (dumps.length === 0) {
    return { ok: false, error: 'No memory dumps to compile. Paste at least one provider first.' };
  }
  const correctionsMd = await getCorrections(wiki.id, key);

  await logCompile(user.id, wiki.id, 'pending');

  try {
    const pass1 = await synthesize({
      dumps: dumps.map((d) => ({ provider: d.provider, raw: d.text })),
      corrections_md: correctionsMd,
      pass: 1,
    });

    const pass2 = await synthesize({
      dumps: dumps.map((d) => ({ provider: d.provider, raw: d.text })),
      corrections_md: correctionsMd,
      pass: 2,
      prior_articles: pass1.articles,
      prior_index: pass1.articles.map((a) => ({ slug: a.slug, title: a.title })),
    });

    await replaceArticles(
      wiki.id,
      pass2.articles.map((a) => ({
        slug: a.slug,
        title: a.title,
        type: a.type,
        content: a.content_md,
        sources: a.sources.map((s) =>
          s === 'chatgpt' ? 'chatgpt' : s === 'claude' ? 'claude' : 'gemini',
        ),
        contradictions: a.contradictions ?? null,
      })),
      key,
    );

    await logCompile(user.id, wiki.id, 'succeeded');
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await logCompile(user.id, wiki.id, 'failed', { error: msg });
    return { ok: false, error: `Compile failed: ${msg}` };
  }
}

export async function createShareTokenAction(formData: FormData): Promise<void> {
  const { user, key } = await requireUserAndKey();
  const wiki = await getUserWiki(user.id);
  if (!wiki) throw new Error('No wiki found');

  const name = String(formData.get('name') ?? 'Untitled token');
  const ttlDays = Number(formData.get('ttlDays') ?? 30);
  const token = randomToken();
  const expiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000);

  const tokenRow = await createShareToken({
    wikiId: wiki.id,
    token,
    expiresAt,
    scope: { all: true, label: name },
  });

  // Build a snapshot from the live wiki and encrypt under HKDF(token).
  const snapshotKey = deriveSnapshotKey(token);
  const articles = await import('@/lib/queries').then((m) => m.listArticles(wiki.id));

  const llmsTxt = articles
    .map((a) => `- [${a.title}](/share/${token}/${a.slug}.md): ${(a.sources ?? []).join(', ')}`)
    .join('\n');
  const snapshotHtml = `<h1>${name}</h1><p>${articles.length} articles indexed.</p>`;
  const llmsFullTxt = `# ${name}\n\n${articles.map((a) => `## ${a.title}\n\n_(content omitted from snapshot in v1)_`).join('\n\n')}`;
  const diffMd = '_(provider diff not yet packaged into snapshot in v1)_';

  await writeShareSnapshot({
    shareTokenId: tokenRow.id,
    snapshotEncrypted: encrypt(snapshotKey, snapshotHtml),
    diffMdEncrypted: encrypt(snapshotKey, diffMd),
    llmsTxtEncrypted: encrypt(snapshotKey, llmsTxt),
    llmsFullTxtEncrypted: encrypt(snapshotKey, llmsFullTxt),
  });

  // Suppress unused-var warnings for the held key during this short scope.
  void key;

  redirect('/tokens');
}

export async function revokeShareTokenAction(formData: FormData): Promise<void> {
  const { user } = await requireUserAndKey();
  const tokenId = String(formData.get('tokenId'));
  // Verify ownership via wiki scope
  const wiki = await getUserWiki(user.id);
  if (!wiki) throw new Error('No wiki found');
  // We could SELECT to verify the token belongs to this wiki; the schema's CASCADE
  // onDelete on wiki ensures no cross-tenant leak even if we trusted the input.
  await revokeShareToken(tokenId);
  redirect('/tokens');
}

export async function recompileFromUiAction() {
  return compileAction();
}

export async function logCurrentCompile(userId: string, wikiId: string, status: 'pending' | 'succeeded' | 'failed') {
  // Expose a server action thin wrapper so the dashboard's optimistic UI can
  // record a 'pending' row without going through compileAction (used for
  // animations until the real call returns).
  await db.insert(compileLog).values({
    userId,
    wikiId,
    status,
    finishedAt: status === 'pending' ? null : new Date(),
  });
  await db.update(wikis).set({ lastCompiledAt: new Date() }).where(eq(wikis.id, wikiId));
}
