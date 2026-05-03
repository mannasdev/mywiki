import { requireUserAndKey } from '@/lib/session';
import { getUserWiki, listArticles } from '@/lib/queries';
import { WikiIndexClient } from './wiki-index-client';

export default async function WikiPage() {
  const { user } = await requireUserAndKey();
  const wiki = await getUserWiki(user.id);
  if (!wiki) throw new Error('No wiki');

  const articles = await listArticles(wiki.id);
  const rows = articles.map((a) => ({
    slug: a.slug,
    title: a.title,
    letter: a.title[0]?.toUpperCase() ?? '?',
    sources: (a.sources ?? []) as ('chatgpt' | 'claude' | 'gemini')[],
    contradictions: a.contradictions ?? null,
  }));

  return <WikiIndexClient rows={rows} />;
}
