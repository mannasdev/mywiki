'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ARTICLES, PROVIDERS, SEARCH_RESULTS } from '@/lib/mock-data';

export default function SearchPage() {
  const [q, setQ] = useState('founding engineer');
  return (
    <>
      <div className="mb-24">
        <h1 className="page-title">Search</h1>
        <p className="page-sub">
          Across {ARTICLES.length} articles and 1,084 claims. Press <span className="kbd">⌘K</span>{' '}
          from anywhere.
        </p>
      </div>

      <div
        className="card"
        style={{
          padding: 4,
          marginBottom: 24,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <span style={{ padding: '0 12px', color: 'var(--ink-3)', fontSize: 16 }}>⌕</span>
        <input
          className="input"
          style={{ border: 0, fontSize: 16, padding: '12px 0' }}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search claims, articles, sources…"
          autoFocus
        />
        <span className="kbd" style={{ marginRight: 12 }}>esc</span>
      </div>

      <div
        className="row gap-8 mb-24"
        style={{ fontFamily: 'var(--f-mono)', fontSize: 11, flexWrap: 'wrap' }}
      >
        <span className="muted">Filters:</span>
        <span className="tag solid">all sources</span>
        <span className="tag">contradicted only</span>
        <span className="tag">user-edited</span>
        <span className="tag">since:30d</span>
        <span className="tag">+ add filter</span>
        <span className="muted" style={{ marginLeft: 'auto' }}>
          {SEARCH_RESULTS.length} results · 8ms
        </span>
      </div>

      <div>
        {SEARCH_RESULTS.map((r) => (
          <Link
            key={r.slug}
            href={`/wiki/${r.slug}`}
            className="search-result"
            style={{ display: 'block', textDecoration: 'none' }}
          >
            <div className="title serif">{r.title}</div>
            <div
              className="snippet"
              dangerouslySetInnerHTML={{ __html: r.snippet }}
            />
            <div className="meta">
              <span>/{r.slug}</span>
              <span className="sep-dot" />
              <span>{r.sources.map((s) => PROVIDERS[s].label).join(' · ')}</span>
              <span className="sep-dot" />
              <span>{Math.round(r.conf * 100)}% confidence</span>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
