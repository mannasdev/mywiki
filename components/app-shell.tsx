'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { BrandGlyph } from '@/components/brand-glyph';
import { signOutAction } from '@/lib/actions';

const BRAND = 'MyWiki';

const NAV: { section: string; items: { id: string; label: string; ico: string; href: string }[] }[] = [
  {
    section: 'Workspace',
    items: [
      { id: 'dashboard',   label: 'Dashboard',     ico: '◰', href: '/dashboard' },
      { id: 'wiki',        label: 'Wiki',          ico: '☰', href: '/wiki' },
      { id: 'search',      label: 'Search',        ico: '⌕', href: '/search' },
      { id: 'corrections', label: 'Corrections',   ico: '✎', href: '/corrections' },
      { id: 'diff',        label: 'Provider diff', ico: '⇄', href: '/diff' },
    ],
  },
  {
    section: 'Sharing',
    items: [{ id: 'tokens', label: 'Share tokens', ico: '⌗', href: '/tokens' }],
  },
];

const ROUTE_LABEL: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/wiki': 'Wiki',
  '/search': 'Search',
  '/corrections': 'Corrections',
  '/diff': 'Provider diff',
  '/tokens': 'Share tokens',
};

function isActive(href: string, pathname: string) {
  if (href === '/wiki') return pathname === '/wiki' || pathname.startsWith('/wiki/');
  return pathname === href || pathname.startsWith(href + '/');
}

export function AppShell({ email, children }: { email: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  let label = ROUTE_LABEL[pathname] || pathname;
  if (pathname.startsWith('/wiki/')) label = `Wiki / ${pathname.split('/').pop()}`;

  const initials = email.slice(0, 2).toUpperCase();

  return (
    <div className="app">
      <aside className="sidebar">
        <Link href="/" className="sb-brand">
          <BrandGlyph name={BRAND} />
          <div>
            <div className="name" style={{ letterSpacing: '-0.02em' }}>{BRAND}</div>
          </div>
          <span className="ver">v0.4·βeta</span>
        </Link>
        <nav className="sb-nav">
          {NAV.map((sec) => (
            <div key={sec.section}>
              <div className="sb-section">{sec.section}</div>
              {sec.items.map((it) => (
                <Link
                  key={it.id}
                  href={it.href}
                  className={'sb-item' + (isActive(it.href, pathname) ? ' active' : '')}
                >
                  <span className="ico">{it.ico}</span>
                  <span>{it.label}</span>
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="sb-footer">
          <div className="avatar">{initials}</div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {email}
            </div>
          </div>
          <button
            className="btn ghost tiny"
            onClick={() => startTransition(() => signOutAction())}
            disabled={pending}
          >
            sign out
          </button>
        </div>
      </aside>
      <div className="main">
        <div className="topbar">
          <div className="crumbs">
            <span>{BRAND.toLowerCase()}</span>
            <span className="sep">/</span>
            <span className="cur">{label}</span>
          </div>
          <div className="topbar-status" style={{
            marginLeft: 24, color: 'var(--ink-3)',
            fontFamily: 'var(--f-mono)', fontSize: 11,
          }}>
            <span className="status live">
              <span className="pulse" />
              in sync
            </span>
          </div>
          <div className="right">
            <button className="btn ghost" onClick={() => router.push('/search')}>
              <span style={{ color: 'var(--ink-3)' }}>⌕</span> Search
              <span className="kbd">⌘K</span>
            </button>
            <button className="btn primary" onClick={() => router.push('/tokens')}>Share</button>
          </div>
        </div>
        <div className="content page-fade">{children}</div>
      </div>
    </div>
  );
}
