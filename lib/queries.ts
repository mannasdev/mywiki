import { and, eq, desc, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import {
  users,
  wikis,
  articles,
  articleLinks,
  rawDumps,
  corrections,
  shareTokens,
  shareSnapshots,
  compileLog,
  shareRequestLog,
} from '@/db/schema';
import { decrypt, decryptToString, encrypt } from '@/lib/crypto';

// Read helpers ──────────────────────────────────────────────────────────────

export async function getUserById(userId: string) {
  const [u] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return u ?? null;
}

export async function getUserWiki(userId: string) {
  const [w] = await db.select().from(wikis).where(eq(wikis.userId, userId)).limit(1);
  return w ?? null;
}

export async function listArticles(wikiId: string) {
  return db
    .select({
      id: articles.id,
      slug: articles.slug,
      title: articles.title,
      type: articles.type,
      sources: articles.sources,
      contradictions: articles.contradictions,
      lastUpdated: articles.lastUpdated,
    })
    .from(articles)
    .where(eq(articles.wikiId, wikiId))
    .orderBy(articles.title);
}

export async function getArticleBySlug(wikiId: string, slug: string, userKey: Buffer) {
  const [row] = await db
    .select()
    .from(articles)
    .where(and(eq(articles.wikiId, wikiId), eq(articles.slug, slug)))
    .limit(1);
  if (!row) return null;
  const content = decryptToString(userKey, row.contentEncrypted);
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    type: row.type,
    sources: row.sources,
    contradictions: row.contradictions,
    lastUpdated: row.lastUpdated,
    content,
  };
}

export async function getBacklinks(articleId: string) {
  return db
    .select({ slug: articles.slug, title: articles.title })
    .from(articleLinks)
    .innerJoin(articles, eq(articles.id, articleLinks.fromArticleId))
    .where(eq(articleLinks.toArticleId, articleId));
}

export async function getCorrections(wikiId: string, userKey: Buffer): Promise<string> {
  const [row] = await db
    .select()
    .from(corrections)
    .where(eq(corrections.wikiId, wikiId))
    .limit(1);
  if (!row) return '';
  return decryptToString(userKey, row.contentEncrypted);
}

export async function listShareTokens(wikiId: string) {
  return db
    .select()
    .from(shareTokens)
    .where(eq(shareTokens.wikiId, wikiId))
    .orderBy(desc(shareTokens.createdAt));
}

export async function getShareSnapshot(token: string, snapshotKey: Buffer) {
  const [snap] = await db
    .select({
      tokenId: shareTokens.id,
      tokenName: shareTokens.token,
      expiresAt: shareTokens.expiresAt,
      scope: shareTokens.scope,
      snapshotEncrypted: shareSnapshots.snapshotEncrypted,
      llmsTxtEncrypted: shareSnapshots.llmsTxtEncrypted,
      llmsFullTxtEncrypted: shareSnapshots.llmsFullTxtEncrypted,
      diffMdEncrypted: shareSnapshots.diffMdEncrypted,
      generatedAt: shareSnapshots.generatedAt,
    })
    .from(shareTokens)
    .innerJoin(shareSnapshots, eq(shareSnapshots.shareTokenId, shareTokens.id))
    .where(eq(shareTokens.token, token))
    .limit(1);
  if (!snap) return null;
  if (snap.expiresAt < new Date()) return null;
  return {
    tokenId: snap.tokenId,
    tokenName: snap.tokenName,
    scope: snap.scope,
    generatedAt: snap.generatedAt,
    snapshotHtml: decryptToString(snapshotKey, snap.snapshotEncrypted),
    llmsTxt: decryptToString(snapshotKey, snap.llmsTxtEncrypted),
    llmsFullTxt: decryptToString(snapshotKey, snap.llmsFullTxtEncrypted),
    diffMd: decryptToString(snapshotKey, snap.diffMdEncrypted),
  };
}

export async function recordShareRequest(tokenId: string, ip: string | null, path: string) {
  await db.insert(shareRequestLog).values({ shareTokenId: tokenId, ip, pathSegment: path });
}

export async function getStats(wikiId: string) {
  const [counts] = await db
    .select({
      articleCount: sql<number>`cast(count(${articles.id}) as int)`,
    })
    .from(articles)
    .where(eq(articles.wikiId, wikiId));

  const [contraRows] = await db
    .select({
      contraCount: sql<number>`cast(count(*) filter (where ${articles.contradictions} is not null and jsonb_array_length(${articles.contradictions}) > 0) as int)`,
    })
    .from(articles)
    .where(eq(articles.wikiId, wikiId));

  return {
    articleCount: counts?.articleCount ?? 0,
    contradictionCount: contraRows?.contraCount ?? 0,
  };
}

export async function listCompileHistory(userId: string, limit = 10) {
  return db
    .select()
    .from(compileLog)
    .where(eq(compileLog.userId, userId))
    .orderBy(desc(compileLog.startedAt))
    .limit(limit);
}

export async function listRawDumps(wikiId: string, userKey: Buffer) {
  const rows = await db.select().from(rawDumps).where(eq(rawDumps.wikiId, wikiId));
  return rows.map((r) => ({
    id: r.id,
    provider: r.provider as 'chatgpt' | 'claude' | 'gemini',
    text: decryptToString(userKey, r.rawTextEncrypted),
    ingestedAt: r.ingestedAt,
  }));
}

// Write helpers ─────────────────────────────────────────────────────────────

export async function upsertCorrections(wikiId: string, content: string, userKey: Buffer) {
  const blob = encrypt(userKey, content);
  await db
    .insert(corrections)
    .values({ wikiId, contentEncrypted: blob })
    .onConflictDoUpdate({
      target: corrections.wikiId,
      set: { contentEncrypted: blob, lastUpdated: new Date() },
    });
}

export async function upsertRawDump(
  wikiId: string,
  provider: 'chatgpt' | 'claude' | 'gemini',
  text: string,
  userKey: Buffer,
) {
  const blob = encrypt(userKey, text);
  await db
    .insert(rawDumps)
    .values({ wikiId, provider, rawTextEncrypted: blob })
    .onConflictDoUpdate({
      target: [rawDumps.wikiId, rawDumps.provider],
      set: { rawTextEncrypted: blob, ingestedAt: new Date() },
    });
}

type ArticleSeed = {
  slug: string;
  title: string;
  type: string;
  content: string;
  sources: ('chatgpt' | 'claude' | 'gemini')[];
  contradictions?: { claim: string; sources: string[] }[] | null;
};

export async function replaceArticles(wikiId: string, seeds: ArticleSeed[], userKey: Buffer) {
  await db.transaction(async (tx) => {
    await tx.delete(articles).where(eq(articles.wikiId, wikiId));
    if (seeds.length === 0) return;

    const inserted = await tx
      .insert(articles)
      .values(
        seeds.map((s) => ({
          wikiId,
          slug: s.slug,
          title: s.title,
          type: s.type,
          contentEncrypted: encrypt(userKey, s.content),
          sources: s.sources,
          contradictions: s.contradictions ?? null,
        })),
      )
      .returning({ id: articles.id, slug: articles.slug });

    // Wikilink edges resolved by [[Title]] match across the just-inserted set.
    const titleToId = new Map(inserted.map((row, i) => [seeds[i].title.toLowerCase(), row.id]));
    const edges: { fromArticleId: string; toArticleId: string }[] = [];
    const linkRe = /\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g;

    seeds.forEach((s, i) => {
      const fromId = inserted[i].id;
      let m: RegExpExecArray | null;
      linkRe.lastIndex = 0;
      while ((m = linkRe.exec(s.content)) !== null) {
        const targetId = titleToId.get(m[1].toLowerCase());
        if (targetId && targetId !== fromId) {
          edges.push({ fromArticleId: fromId, toArticleId: targetId });
        }
      }
    });

    if (edges.length > 0) {
      await tx.insert(articleLinks).values(edges).onConflictDoNothing();
    }

    await tx.update(wikis).set({ lastCompiledAt: new Date() }).where(eq(wikis.id, wikiId));
  });
}

export async function logCompile(
  userId: string,
  wikiId: string,
  status: 'pending' | 'succeeded' | 'failed',
  opts: { error?: string | null; inputTokens?: number; outputTokens?: number } = {},
) {
  await db.insert(compileLog).values({
    userId,
    wikiId,
    status,
    error: opts.error ?? null,
    inputTokens: opts.inputTokens ?? null,
    outputTokens: opts.outputTokens ?? null,
    finishedAt: status === 'pending' ? null : new Date(),
  });
}

export async function createShareToken(args: {
  wikiId: string;
  token: string;
  expiresAt: Date;
  scope: Record<string, unknown>;
}) {
  const [row] = await db.insert(shareTokens).values(args).returning();
  return row;
}

export async function writeShareSnapshot(args: {
  shareTokenId: string;
  snapshotEncrypted: Buffer;
  diffMdEncrypted: Buffer;
  llmsTxtEncrypted: Buffer;
  llmsFullTxtEncrypted: Buffer;
}) {
  await db.insert(shareSnapshots).values(args);
}

export async function revokeShareToken(tokenId: string) {
  await db.delete(shareTokens).where(eq(shareTokens.id, tokenId));
}
