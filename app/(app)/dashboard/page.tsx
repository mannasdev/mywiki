import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { requireUserAndKey } from '@/lib/session';
import { getUserWiki, getStats, listRawDumps, listCompileHistory } from '@/lib/queries';
import { DashboardClient } from './dashboard-client';

function loadExtractionPrompt(): string {
  const md = readFileSync(resolve(process.cwd(), 'prompts/extract.md'), 'utf-8');
  // The promptable block is fenced between the first pair of ``` lines after the heading.
  const fenced = md.split('```');
  return (fenced[1] ?? '').trim();
}

const PROVIDERS = [
  { id: 'chatgpt', label: 'ChatGPT', color: '#10A37F', short: 'C' },
  { id: 'claude',  label: 'Claude',  color: '#D97757', short: 'C' },
  { id: 'gemini',  label: 'Gemini',  color: '#4285F4', short: 'G' },
] as const;

export default async function DashboardPage() {
  const { user, key } = await requireUserAndKey();
  const wiki = await getUserWiki(user.id);
  if (!wiki) throw new Error('No wiki found for user');

  const [stats, dumps, history] = await Promise.all([
    getStats(wiki.id),
    listRawDumps(wiki.id, key),
    listCompileHistory(user.id, 8),
  ]);

  const dumpsByProvider: Record<'chatgpt' | 'claude' | 'gemini', string> = {
    chatgpt: '',
    claude: '',
    gemini: '',
  };
  for (const d of dumps) dumpsByProvider[d.provider] = d.text;

  return (
    <DashboardClient
      email={user.email}
      lastCompiledAt={wiki.lastCompiledAt?.toISOString() ?? null}
      stats={stats}
      dumps={dumpsByProvider}
      providers={[...PROVIDERS]}
      extractionPrompt={loadExtractionPrompt()}
      history={history.map((h) => ({
        id: h.id,
        when: h.startedAt.toISOString(),
        status: h.status,
        error: h.error,
      }))}
    />
  );
}
