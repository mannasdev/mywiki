'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { BrandGlyph } from '@/components/brand-glyph';
import { signInAction, signUpAction } from '@/lib/actions';

const BRAND = 'MyWiki';

export function AuthForm({ initialMode }: { initialMode: 'signin' | 'signup' }) {
  const [m, setM] = useState<'signin' | 'signup'>(initialMode);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (formData: FormData) => {
    setError(null);
    startTransition(async () => {
      const action = m === 'signup' ? signUpAction : signInAction;
      const result = await action(formData);
      if (result && !result.ok) setError(result.error);
    });
  };

  return (
    <div className="auth-shell">
      <aside className="auth-side">
        <Link href="/" className="row gap-8" style={{ cursor: 'pointer' }}>
          <BrandGlyph name={BRAND} />
          <strong style={{ fontSize: 14 }}>{BRAND}</strong>
        </Link>
        <div className="grow">
          <div>
            <div className="quote">
              &ldquo;It&apos;s the first time a piece of software has felt like reading a record of
              myself, instead of a chat log of myself.&rdquo;
            </div>
            <div className="quote-cite">— alpha tester · march 2026</div>
          </div>
        </div>
        <div className="mono" style={{ fontSize: 11, color: 'var(--ink-3)' }}>
          247 wikis compiled this week · 38,402 claims indexed · 1,084 contradictions surfaced
        </div>
      </aside>

      <div className="auth-form-wrap">
        <div className="row" style={{ marginBottom: 32 }}>
          <button
            type="button"
            className="btn ghost"
            onClick={() => { setM('signup'); setError(null); }}
            style={m === 'signup' ? { background: 'var(--paper-2)' } : undefined}
          >
            Create account
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => { setM('signin'); setError(null); }}
            style={m === 'signin' ? { background: 'var(--paper-2)' } : undefined}
          >
            Sign in
          </button>
        </div>

        <h2 style={{ fontSize: 28, letterSpacing: '-0.02em', fontWeight: 500, margin: '0 0 6px' }}>
          {m === 'signup' ? 'Start your wiki.' : 'Welcome back.'}
        </h2>
        <p style={{ color: 'var(--ink-3)', margin: '0 0 28px', fontSize: 14 }}>
          {m === 'signup'
            ? 'No credit card. We seed your wiki with sample articles so you can poke around right away.'
            : 'Pick up where you left off.'}
        </p>

        <form className="col gap-12" action={submit}>
          {m === 'signup' && (
            <label className="col gap-4">
              <span className="mono" style={metaStyle}>Display name</span>
              <input className="input" name="display" placeholder="jamie" />
            </label>
          )}
          <label className="col gap-4">
            <span className="mono" style={metaStyle}>Email</span>
            <input className="input" name="email" type="email" required placeholder="you@somewhere.com" autoComplete="email" />
          </label>
          <label className="col gap-4">
            <span className="mono" style={metaStyle}>Password</span>
            <input
              className="input"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete={m === 'signup' ? 'new-password' : 'current-password'}
              placeholder={m === 'signup' ? 'At least 8 characters' : ''}
            />
          </label>

          {error ? (
            <div
              className="mono"
              style={{
                color: 'var(--vermillion)',
                background: 'var(--vermillion-soft)',
                padding: '8px 10px',
                borderRadius: 4,
                fontSize: 12,
              }}
            >
              {error}
            </div>
          ) : null}

          <button type="submit" className="btn primary lg" style={{ marginTop: 8 }} disabled={pending}>
            {pending ? 'Working…' : m === 'signup' ? 'Create account →' : 'Sign in →'}
          </button>
        </form>

        <div
          className="mono"
          style={{ fontSize: 11, color: 'var(--ink-4)', marginTop: 28, lineHeight: 1.6 }}
        >
          By continuing you agree we&apos;ll never sell your wiki, never train on it, and let you
          export it as Markdown anytime. Forget your password and the wiki is unrecoverable — encryption
          keys derive from your password.
        </div>
      </div>
    </div>
  );
}

const metaStyle: React.CSSProperties = {
  fontSize: 11,
  color: 'var(--ink-3)',
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
};
