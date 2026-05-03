'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { compileAction, saveDumpAction } from '@/lib/compile';

type Provider = { id: 'chatgpt' | 'claude' | 'gemini'; label: string; color: string; short: string };

type Props = {
  email: string;
  lastCompiledAt: string | null;
  stats: { articleCount: number; contradictionCount: number };
  dumps: Record<'chatgpt' | 'claude' | 'gemini', string>;
  providers: Provider[];
  extractionPrompt: string;
  history: { id: string; when: string; status: string; error: string | null }[];
};

function formatRelative(iso: string | null): string {
  if (!iso) return 'never';
  const ms = Date.now() - new Date(iso).getTime();
  const m = Math.round(ms / 60_000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h}h ago`;
  const d = Math.round(h / 24);
  return `${d}d ago`;
}

export function DashboardClient({
  email,
  lastCompiledAt,
  stats,
  dumps,
  providers,
  extractionPrompt,
  history,
}: Props) {
  const router = useRouter();
  const [local, setLocal] = useState(dumps);
  const [savingProvider, setSavingProvider] = useState<string | null>(null);
  const [compileError, setCompileError] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [pending, startTransition] = useTransition();

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(extractionPrompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      // Fallback for older browsers / file:// contexts: select textarea
      const ta = document.createElement('textarea');
      ta.value = extractionPrompt;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    }
  };

  const filled = Object.values(local).filter((d) => d.trim().length > 0).length;

  const saveDump = async (provider: Provider['id']) => {
    setSavingProvider(provider);
    const fd = new FormData();
    fd.set('provider', provider);
    fd.set('text', local[provider]);
    await saveDumpAction(fd);
    setSavingProvider(null);
    router.refresh();
  };

  const compile = () => {
    setCompileError(null);
    startTransition(async () => {
      const r = await compileAction();
      if (!r.ok) setCompileError(r.error);
      router.refresh();
    });
  };

  return (
    <>
      <div className="spread mb-24">
        <div>
          <h1 className="page-title">Welcome back, {email.split('@')[0]}.</h1>
          <p className="page-sub">
            {filled}/3 sources paired. Last compile{' '}
            <strong className="mono" style={{ fontWeight: 500, color: 'var(--ink)' }}>
              {formatRelative(lastCompiledAt)}
            </strong>.
          </p>
        </div>
        <div className="row gap-8">
          <button className="btn">Export wiki</button>
          <button className="btn primary lg" onClick={compile} disabled={pending}>
            {pending ? 'Compiling…' : 'Compile now ↻'}
          </button>
        </div>
      </div>

      <div className="stats-row mb-24">
        <div className="stat"><div className="v">{stats.articleCount}</div><div className="l">Articles</div></div>
        <div className="stat"><div className="v">—</div><div className="l">Claims</div></div>
        <div className="stat"><div className="v">{stats.contradictionCount}</div><div className="l">Contradictions</div></div>
        <div className="stat"><div className="v">—</div><div className="l">User corrections</div></div>
      </div>

      {compileError ? (
        <div
          className="card mb-24"
          style={{
            padding: 14,
            borderColor: 'var(--vermillion)',
            background: 'var(--vermillion-soft)',
            color: 'var(--vermillion)',
            fontFamily: 'var(--f-mono)',
            fontSize: 12,
          }}
        >
          {compileError}
        </div>
      ) : null}

      <div className="section-h">
        <span>Step 1 · Get the dumps</span>
        <span className="mono" style={{ color: 'var(--ink-4)' }}>same prompt for all three</span>
      </div>

      <div
        className="card mb-24"
        style={{
          padding: 18,
          background: 'var(--paper-2)',
          display: 'grid',
          gridTemplateColumns: '1fr auto',
          gap: 18,
          alignItems: 'center',
        }}
      >
        <div>
          <div
            className="mono"
            style={{
              fontSize: 11,
              color: 'var(--ink-3)',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              marginBottom: 6,
            }}
          >
            extraction prompt
          </div>
          <div style={{ fontSize: 14, color: 'var(--ink-2)', lineHeight: 1.5 }}>
            Open a fresh chat with <strong>ChatGPT</strong>, <strong>Claude</strong>, and{' '}
            <strong>Gemini</strong>. Paste the same prompt into each. Paste each response into the
            matching card below.
          </div>
        </div>
        <div className="row gap-8">
          <button className="btn primary lg" onClick={copyPrompt}>
            {copiedPrompt ? '✓ Copied' : 'Copy prompt'}
          </button>
          <details style={{ position: 'relative' }}>
            <summary
              className="btn"
              style={{ listStyle: 'none', cursor: 'pointer' }}
            >
              Preview
            </summary>
            <div
              className="card"
              style={{
                position: 'absolute',
                right: 0,
                top: 'calc(100% + 8px)',
                width: 520,
                maxHeight: 360,
                overflow: 'auto',
                padding: 14,
                fontFamily: 'var(--f-mono)',
                fontSize: 11,
                lineHeight: 1.55,
                whiteSpace: 'pre-wrap',
                color: 'var(--ink-2)',
                zIndex: 20,
              }}
            >
              {extractionPrompt}
            </div>
          </details>
        </div>
      </div>

      <div className="section-h">
        <span>Step 2 · Paste the responses · {filled}/3 paired</span>
      </div>

      <div className="dump-grid mb-32">
        {providers.map((p) => {
          const text = local[p.id];
          const has = text.trim().length > 0;
          return (
            <div className={'dump-card ' + (has ? 'has' : 'empty')} key={p.id}>
              <div className="dh">
                <span style={{
                  width: 18, height: 18, borderRadius: 4,
                  background: p.color, color: 'white',
                  display: 'grid', placeItems: 'center',
                  fontSize: 9, fontFamily: 'var(--f-mono)', letterSpacing: '-0.02em',
                }}>{p.short}</span>
                <span className="nm">{p.label}</span>
                <span className="tag" style={{ marginLeft: 'auto' }}>
                  {has ? '● ready' : '○ paste'}
                </span>
              </div>
              <textarea
                value={text}
                placeholder={`Paste ${p.label}'s response here.`}
                onChange={(e) => setLocal({ ...local, [p.id]: e.target.value })}
                onBlur={() => has && saveDump(p.id)}
              />
              <div className="df">
                <span>
                  {has ? `${text.split(/\s+/).length} words · ${text.split('\n').length} lines` : 'no content'}
                </span>
                <button
                  type="button"
                  className="btn tiny"
                  disabled={savingProvider === p.id}
                  onClick={() => saveDump(p.id)}
                >
                  {savingProvider === p.id ? 'saving…' : 'save'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="section-h">
        <span>Recent activity</span>
        <a className="muted">View all →</a>
      </div>

      <div className="card" style={{ padding: 0 }}>
        {history.length === 0 ? (
          <div className="row" style={{ padding: '14px 18px', color: 'var(--ink-3)' }}>
            Nothing yet. Paste a dump and hit compile.
          </div>
        ) : (
          history.map((h, i) => (
            <div key={h.id} className="row" style={{
              padding: '12px 18px',
              gap: 14,
              borderBottom: i === history.length - 1 ? 'none' : '1px solid var(--rule-soft)',
            }}>
              <span className="mono" style={{ fontSize: 11, color: 'var(--ink-4)', width: 90 }}>
                {formatRelative(h.when)}
              </span>
              <span className="tag" style={{ width: 90, textAlign: 'center' }}>{h.status}</span>
              <span style={{ color: 'var(--ink-2)' }}>
                {h.error ? h.error : h.status === 'succeeded' ? 'Compile finished cleanly.' : 'Compile in progress.'}
              </span>
            </div>
          ))
        )}
      </div>
    </>
  );
}
