'use client';

import Link from 'next/link';
import { useState } from 'react';

type Row = {
  slug: string;
  title: string;
  letter: string;
  sources: ('chatgpt' | 'claude' | 'gemini')[];
  contradictions: { claim: string; sources: string[] }[] | null;
};

const ALL_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const PROVIDER_COLORS = {
  chatgpt: '#10A37F',
  claude: '#D97757',
  gemini: '#4285F4',
};

export function WikiIndexClient({ rows }: { rows: Row[] }) {
  const letters = [...new Set(rows.map((a) => a.letter))].sort();
  const [active, setActive] = useState(letters[0] ?? 'A');
  const [filter, setFilter] = useState('');

  const filtered = rows.filter(
    (a) => !filter || a.title.toLowerCase().includes(filter.toLowerCase()),
  );
  const grouped = letters
    .map((L) => ({ L, items: filtered.filter((a) => a.letter === L) }))
    .filter((g) => g.items.length);

  return (
    <>
      <div className="spread mb-24">
        <div>
          <h1 className="page-title">Wiki</h1>
          <p className="page-sub">
            {rows.length} {rows.length === 1 ? 'article' : 'articles'} · indexed A → Z, like a real reference work.
          </p>
        </div>
        <div className="row gap-8">
          <input
            className="input"
            placeholder="Filter the index…"
            style={{ width: 260 }}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>
      </div>

      <div className="wiki-grid">
        <aside className="wiki-letterbar">
          <h4>Jump to letter</h4>
          <div className="letters">
            {ALL_LETTERS.map((L) => {
              const has = letters.includes(L);
              return (
                <a
                  key={L}
                  className={!has ? 'empty' : active === L ? 'active' : ''}
                  onClick={() => has && setActive(L)}
                  href={has ? `#L-${L}` : undefined}
                >
                  {L}
                </a>
              );
            })}
          </div>

          <h4 style={{ marginTop: 28 }}>Legend</h4>
          <div className="col gap-4" style={{ fontSize: 11, color: 'var(--ink-3)' }}>
            <div>● 3 sources · ◐ 2 · ○ 1</div>
            <div>⚠ contradiction</div>
          </div>
        </aside>

        <div>
          {rows.length === 0 ? (
            <div className="card" style={{ padding: 28, color: 'var(--ink-3)' }}>
              No articles yet. <Link href="/dashboard">Run your first compile</Link> to populate this index.
            </div>
          ) : (
            grouped.map((g) => (
              <section key={g.L} id={`L-${g.L}`} className="wiki-letter">
                <h2 className="lh">{g.L}</h2>
                {g.items.map((a) => {
                  const hasContra = !!a.contradictions && a.contradictions.length > 0;
                  return (
                    <Link
                      key={a.slug}
                      href={`/wiki/${a.slug}`}
                      className="wiki-row"
                      style={{ textDecoration: 'none' }}
                    >
                      <div>
                        <div className="nm">
                          {a.title}
                          {hasContra ? (
                            <span style={{
                              color: 'var(--vermillion)',
                              marginLeft: 8,
                              fontFamily: 'var(--f-mono)',
                              fontSize: 10,
                            }}>⚠</span>
                          ) : null}
                        </div>
                      </div>
                      <div className="desc">&nbsp;</div>
                      <div className="src">
                        {a.sources.map((s) => (
                          <span
                            key={s}
                            title={s}
                            className="pdot"
                            style={{ background: PROVIDER_COLORS[s] }}
                          />
                        ))}
                        <span style={{ marginLeft: 4, color: 'var(--ink-4)' }}>
                          {a.sources.length === 3 ? '●' : a.sources.length === 2 ? '◐' : '○'}
                        </span>
                      </div>
                      <div className="conf">{a.sources.length}/3</div>
                    </Link>
                  );
                })}
              </section>
            ))
          )}
        </div>
      </div>
    </>
  );
}
