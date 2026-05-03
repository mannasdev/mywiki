import Link from 'next/link';
import { notFound } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { requireUserAndKey } from '@/lib/session';
import { getUserWiki, getArticleBySlug, getBacklinks, listArticles } from '@/lib/queries';
import { remarkWikilinks, buildIndex } from '@/lib/wikilinks';

export default async function WikiArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { user, key } = await requireUserAndKey();
  const wiki = await getUserWiki(user.id);
  if (!wiki) notFound();

  const article = await getArticleBySlug(wiki.id, slug, key);
  if (!article) notFound();

  const [allArticles, backlinks] = await Promise.all([
    listArticles(wiki.id),
    getBacklinks(article.id),
  ]);

  const wikiIndex = buildIndex(allArticles.map((a) => ({ slug: a.slug, title: a.title })));

  const provLabels: Record<string, string> = { chatgpt: 'ChatGPT', claude: 'Claude', gemini: 'Gemini' };
  const sources = (article.sources ?? []) as string[];

  return (
    <div style={{ background: '#fff', padding: 0, maxWidth: 1100, margin: '0 auto' }}>
      <div className="wp-tabs">
        <button className="tab active">Article</button>
        <button className="tab">Talk</button>
        <div className="right">
          <button className="tab">Read</button>
          <button className="tab">Edit</button>
          <button className="tab">View history</button>
          <button className="tab">⌕</button>
        </div>
      </div>

      <div className="wp-shell" style={{ borderTop: 0 }}>
        <h1 className="wp-title">{article.title}</h1>
        <p className="wp-tagline">From MyWiki, the agent-readable personal encyclopedia</p>

        <aside className="wp-infobox">
          <div className="ib-title">{article.title}</div>
          <div className="ib-section">Compiled from</div>
          <table>
            <tbody>
              <tr>
                <td className="k">Sources</td>
                <td>{sources.map((s) => provLabels[s] ?? s).join(', ') || '—'}</td>
              </tr>
              <tr>
                <td className="k">Last compile</td>
                <td>{article.lastUpdated.toISOString().slice(0, 10)}</td>
              </tr>
              <tr>
                <td className="k">Type</td>
                <td>{article.type}</td>
              </tr>
              <tr>
                <td className="k">Contradictions</td>
                <td>{article.contradictions?.length ?? 0}</td>
              </tr>
            </tbody>
          </table>
        </aside>

        {article.contradictions && article.contradictions.length > 0 ? (
          <div className="wp-disputed">
            <span className="icn">!</span>
            <div className="b">
              <strong>Sources disagree on parts of this article.</strong>{' '}
              <Link href="/diff">View the source diff</Link>.
              <table className="wp-disputed-table">
                <tbody>
                  {article.contradictions.map((c, i) => (
                    <tr key={i}>
                      <td className="s">{c.claim}:</td>
                      <td>{c.sources.join(' / ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        <div className="wp-body">
          <ReactMarkdown
            remarkPlugins={[
              remarkGfm,
              [remarkWikilinks, { index: wikiIndex, pathPrefix: '/wiki' }],
            ]}
            components={{
              h1: (props) => <h2 className="wp-h2" {...props} />,
              h2: (props) => <h2 className="wp-h2" {...props} />,
              h3: (props) => <h3 className="wp-h3" {...props} />,
              a: ({ href, children, ...rest }) => {
                const url = href ?? '#';
                if (url.startsWith('/')) {
                  return <Link href={url} {...rest}>{children}</Link>;
                }
                return <a href={url} {...rest}>{children}</a>;
              },
            }}
          >
            {article.content}
          </ReactMarkdown>
        </div>

        {backlinks.length > 0 ? (
          <>
            <h2 className="wp-h2">Backlinks</h2>
            <ul>
              {backlinks.map((b) => (
                <li key={b.slug}>
                  <Link href={`/wiki/${b.slug}`}>{b.title}</Link>
                </li>
              ))}
            </ul>
          </>
        ) : null}

        <div className="wp-cats">
          <span className="cat-h">Category:</span>
          <a>{article.type}</a>
        </div>

        <div className="wp-meta">
          Article <span style={{ fontFamily: 'monospace' }}>{article.id.slice(0, 8)}</span> · last
          compiled {article.lastUpdated.toISOString().replace('T', ' ').slice(0, 16)} UTC
        </div>
      </div>
    </div>
  );
}
