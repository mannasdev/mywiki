'use client';

import { useState, useTransition } from 'react';
import { saveCorrectionsAction } from '@/lib/compile';

export function CorrectionsClient({ initialContent }: { initialContent: string }) {
  const [content, setContent] = useState(initialContent);
  const [pending, startTransition] = useTransition();
  const [savedAt, setSavedAt] = useState<string | null>(null);

  const save = () => {
    startTransition(async () => {
      const fd = new FormData();
      fd.set('content', content);
      await saveCorrectionsAction(fd);
      setSavedAt(new Date().toLocaleTimeString());
    });
  };

  return (
    <>
      <div className="spread mb-24">
        <div>
          <h1 className="page-title">Corrections</h1>
          <p className="page-sub">
            Markdown that overrides anything the AI providers said. Re-read at every compile, kept across rebuilds.
          </p>
        </div>
        <div className="row gap-8">
          {savedAt ? (
            <span className="mono" style={{ fontSize: 11, color: 'var(--ink-3)' }}>saved at {savedAt}</span>
          ) : null}
          <button className="btn primary" onClick={save} disabled={pending}>
            {pending ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>

      <div className="card" style={{ padding: 0 }}>
        <textarea
          className="input"
          style={{
            border: 0,
            borderRadius: 0,
            minHeight: 400,
            fontFamily: 'var(--f-mono)',
            fontSize: 13,
            lineHeight: 1.55,
            padding: 18,
            background: 'transparent',
          }}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="# Corrections&#10;&#10;Write overrides as markdown."
        />
      </div>

      <div className="section-h" style={{ marginTop: 36 }}>
        <span>Why this matters</span>
      </div>
      <div
        className="card"
        style={{
          padding: 22,
          background: 'var(--paper-2)',
          maxWidth: 720,
          fontSize: 14,
          lineHeight: 1.6,
          color: 'var(--ink-2)',
        }}
      >
        Your overrides flow back into the wiki as <span className="prov user"><span className="dot" />you</span>{' '}
        citations. They take precedence over provider memories during compile, and are preserved
        across recompiles even if the provider memory disappears or contradicts itself again.
      </div>
    </>
  );
}
