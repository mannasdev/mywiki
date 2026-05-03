'use client';

import { useState, useTransition } from 'react';
import { createShareTokenAction, revokeShareTokenAction } from '@/lib/compile';

type Token = {
  id: string;
  token: string;
  scope: string;
  createdAt: string;
  expiresAt: string;
};

export function TokensClient({ tokens }: { tokens: Token[] }) {
  const [revealed, setRevealed] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState('');

  const create = () => {
    startTransition(async () => {
      const fd = new FormData();
      fd.set('name', name || 'Untitled token');
      fd.set('ttlDays', '30');
      await createShareTokenAction(fd);
    });
  };

  const revoke = (tokenId: string) => {
    startTransition(async () => {
      const fd = new FormData();
      fd.set('tokenId', tokenId);
      await revokeShareTokenAction(fd);
    });
  };

  return (
    <>
      <div className="spread mb-24">
        <div>
          <h1 className="page-title">Share tokens</h1>
          <p className="page-sub">
            Each token grants a scoped, revocable view of your wiki. Hand the URL to any LLM and
            they read the same context.
          </p>
        </div>
      </div>

      <div className="card" style={{ padding: 22, marginBottom: 24, background: 'var(--paper-2)' }}>
        <div className="mono" style={{
          fontSize: 10, color: 'var(--ink-3)',
          textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10,
        }}>
          new token
        </div>
        <div className="row gap-8">
          <input
            className="input"
            placeholder='Label (e.g. "Recruiter context")'
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={{ flex: 1 }}
          />
          <button className="btn primary" onClick={create} disabled={pending}>
            + Generate token
          </button>
        </div>
      </div>

      <div className="card" style={{ padding: 0 }}>
        <div className="row" style={{
          padding: '10px 18px',
          borderBottom: '1px solid var(--rule)',
          fontFamily: 'var(--f-mono)',
          fontSize: 11,
          color: 'var(--ink-3)',
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
        }}>
          <span style={{ flex: 1 }}>name & scope</span>
          <span style={{ width: 280 }}>token</span>
          <span style={{ width: 120 }}>created</span>
          <span style={{ width: 120 }}>expires</span>
          <span style={{ width: 110, textAlign: 'right' }}>actions</span>
        </div>
        {tokens.length === 0 ? (
          <div className="row" style={{ padding: '14px 18px', color: 'var(--ink-3)' }}>
            No tokens yet. Create one above.
          </div>
        ) : (
          tokens.map((t, i) => {
            const display = revealed === t.id ? t.token : `${t.token.slice(0, 8)}…${t.token.slice(-4)}`;
            return (
              <div key={t.id} className="row" style={{
                padding: '14px 18px',
                borderBottom: i === tokens.length - 1 ? 'none' : '1px solid var(--rule-soft)',
                gap: 16,
              }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 500 }}>{t.scope}</div>
                </div>
                <div style={{ width: 280 }} className="mono">
                  <span style={{
                    background: 'var(--paper-2)', padding: '3px 7px',
                    borderRadius: 3, fontSize: 11, color: 'var(--ink-3)',
                  }}>{display}</span>
                </div>
                <div style={{ width: 120, fontFamily: 'var(--f-mono)', fontSize: 11, color: 'var(--ink-3)' }}>
                  {t.createdAt.slice(0, 10)}
                </div>
                <div style={{ width: 120, fontFamily: 'var(--f-mono)', fontSize: 11, color: 'var(--ink-3)' }}>
                  {t.expiresAt.slice(0, 10)}
                </div>
                <div className="row" style={{ width: 110, justifyContent: 'flex-end', gap: 6 }}>
                  <button
                    className="btn tiny"
                    onClick={() => setRevealed(revealed === t.id ? null : t.id)}
                  >
                    {revealed === t.id ? 'hide' : 'reveal'}
                  </button>
                  <button className="btn tiny" onClick={() => revoke(t.id)} disabled={pending}>
                    revoke
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </>
  );
}
