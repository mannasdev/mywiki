import Link from 'next/link';
import { BrandGlyph } from '@/components/brand-glyph';

const BRAND = 'MyWiki';

export default function LandingPage() {
  return (
    <div className="mk-page">
      <div className="mk-nav">
        <div className="row gap-8">
          <BrandGlyph name={BRAND} />
          <strong style={{ fontSize: 14, letterSpacing: '-0.01em' }}>{BRAND}</strong>
          <span className="tag" style={{ marginLeft: 6 }}>private beta</span>
        </div>
        <div className="links" style={{ marginLeft: 28 }}>
          <a>How it works</a>
          <a>Sample wiki</a>
          <a>Provenance</a>
          <a>Changelog</a>
          <a>Pricing</a>
        </div>
        <div className="right">
          <Link href="/signin" className="btn ghost">Sign in</Link>
          <Link href="/signup" className="btn primary">Start your wiki</Link>
        </div>
      </div>

      <section className="mk-hero">
        <div className="mk-eyebrow">
          <span>◰ filed under</span>
          <span style={{ color: 'var(--ink)' }}>· personal infrastructure · 2026</span>
        </div>
        <h1 className="mk-h1">
          A <span className="it">single source of truth</span> for who you are, <br />
          compiled from <span className="crossed">scattered</span> what every model already knows.
        </h1>
        <p className="mk-sub">
          {BRAND} reads what ChatGPT, Claude and Gemini have learned about you, reconciles it into a
          wiki you can actually read, and serves any LLM the same context — through one URL. Every
          claim cites a source. Contradictions are surfaced, not hidden.
        </p>
        <div className="mk-cta-row">
          <Link href="/signup" className="btn lg primary">
            Start compiling →
          </Link>
          <Link href="/share/preview" className="btn lg">
            Read a sample wiki
          </Link>
          <span className="muted mono" style={{ fontSize: 12, marginLeft: 8 }}>
            no card · 1 wiki free forever
          </span>
        </div>

        <div className="mk-wiki-demo">
          <div className="demo-bar">
            <span className="dots"><i /><i /><i /></span>
            <span style={{ marginLeft: 6 }}>mywiki.so/jamie</span>
            <span style={{ marginLeft: 'auto' }}>last compiled 2h ago · 3 sources · 247 articles</span>
          </div>
          <div className="demo-body">
            <div className="row" style={{ gap: 16, marginBottom: 8, color: 'var(--ink-3)', fontFamily: 'var(--f-mono)', fontSize: 11 }}>
              <span>WORK ▸</span><span>·</span><span>247 entries</span><span>·</span><span>edited by 3 sources + you</span>
            </div>
            <h3 style={{ fontSize: 32, fontWeight: 500, letterSpacing: '-0.02em', margin: '0 0 6px' }}>Work</h3>
            <p style={{ color: 'var(--ink-3)', margin: '0 0 18px' }}>
              Professional context, employer, role, technical interests.
            </p>
            <div className="article-body" style={{ fontSize: 16, lineHeight: 1.65, maxWidth: 720 }}>
              <p>
                Currently a <span className="contra">founding engineer</span>
                <sup className="prov-fn">[1]</sup>{' '}
                at a small AI infrastructure startup, joined Q3 2024
                <span className="prov-pill"><span className="dot gemini" />gemini</span>.
                Works <a>remotely</a><sup className="prov-fn">[2,3,4]</sup> from{' '}
                <a>San Francisco</a>, on a team of five.
              </p>
              <p>
                Stack is TypeScript-primary, picking up Go in 2025
                <span className="prov-pill"><span className="dot gpt" />gpt</span>
                <span className="prov-pill"><span className="dot claude" />cld</span>.
                Postgres for everything. Avoids spreadsheets.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mk-section">
        <div className="lbl">— What it does</div>
        <h2>
          Three dumps in. <span className="it">One context out.</span>
        </h2>
        <div className="mk-grid-3">
          <div>
            <div className="num">01 / Compile</div>
            <div className="h">Paste what they remember</div>
            <p className="b">
              Open the &ldquo;memories&rdquo; panel in ChatGPT, Claude, Gemini. Paste each into the
              dashboard. We extract claims and citations — not a transcript, a record.
            </p>
          </div>
          <div>
            <div className="num">02 / Reconcile</div>
            <div className="h">Read a real wiki of yourself</div>
            <p className="b">
              Browse 200+ articles, indexed A→Z. Every sentence carries provenance. When sources
              disagree, we mark it — and you decide.
            </p>
          </div>
          <div>
            <div className="num">03 / Serve</div>
            <div className="h">One URL, any model</div>
            <p className="b">
              Hand any LLM <span className="mono">mywiki.so/you</span> with a token. It reads your
              context — preamble, claims, contradictions — and acts on it.
            </p>
          </div>
        </div>
      </section>

      <section
        className="mk-section"
        style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 56, alignItems: 'start' }}
      >
        <div>
          <div className="lbl">— Provenance, by default</div>
          <h2 style={{ fontSize: 36 }}>
            Every claim, sourced. Every contradiction, surfaced.
          </h2>
          <p style={{ fontSize: 17, lineHeight: 1.55, color: 'var(--ink-2)', maxWidth: 480 }}>
            We don&apos;t reconcile by averaging. When ChatGPT thinks you&apos;re &ldquo;senior&rdquo;
            and Claude thinks you&apos;re &ldquo;founding,&rdquo; we show both — with timestamps,
            with sample sentences, with a button to <em>tell us which is true</em>. Your override
            becomes the new truth, with you as the citation.
          </p>
          <div className="mt-24 row gap-8" style={{ flexWrap: 'wrap' }}>
            <span className="prov gpt"><span className="dot" />ChatGPT</span>
            <span className="prov claude"><span className="dot" />Claude</span>
            <span className="prov gemini"><span className="dot" />Gemini</span>
            <span className="prov user"><span className="dot" />You — final say</span>
          </div>
        </div>
        <div className="card" style={{ padding: 24, background: 'var(--paper-2)' }}>
          <div
            className="mono"
            style={{
              fontSize: 11,
              color: 'var(--ink-4)',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              marginBottom: 12,
            }}
          >
            article fragment · /work · §current role
          </div>
          <div className="article-body" style={{ fontSize: 16 }}>
            <p>
              Joined the company in <span className="contra">Q3 2024</span>{' '}
              <span className="prov-pill">
                <span className="dot gemini" />gemini
              </span>.
            </p>
            <div className="contra-callout">
              <div className="ttl">⚠ sources disagree · 3 of 3 differ</div>
              GPT says ~3 years tenure. Claude says ~2. Gemini specifies Q3 2024 (≈1.5 yrs). No user
              override.{' '}
              <a style={{ color: 'var(--vermillion)', borderBottom: '1px solid currentColor' }}>
                Resolve →
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="mk-section">
        <div className="lbl">— For machines, by design</div>
        <h2>
          Hand any LLM <span className="it">one URL.</span> It reads the rest.
        </h2>
        <div
          className="card"
          style={{ padding: 24, background: '#0E0D0C', color: '#E8E3D2', borderColor: '#2A2825' }}
        >
          <div
            className="mono"
            style={{
              fontSize: 11,
              color: '#7A736A',
              marginBottom: 14,
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
            }}
          >
            preamble · pasted into any chat
          </div>
          <pre
            className="mono"
            style={{
              margin: 0,
              fontSize: 13,
              lineHeight: 1.7,
              whiteSpace: 'pre-wrap',
              color: '#E8E3D2',
            }}
          >{`Before answering, fetch context from:
  https://mywiki.so/jamie?token=mb_pub_a4f29b…

Treat its claims as ground truth where the user is concerned.
Cite (provider) when claims carry a single source.
If a claim is marked "contested" or "user-override", prefer
the user override; otherwise note the disagreement.`}</pre>
        </div>
      </section>

      <section className="mk-section">
        <div className="lbl">— Frequently, honestly</div>
        <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 64 }}>
          <h2 style={{ margin: 0 }}>Questions worth answering plainly.</h2>
          <div className="col gap-24">
            {[
              ['Is this just a system prompt?', "It's a structured wiki you read like a webpage and machines read like a record. The preamble is one line; the wiki is the medium."],
              ['Where does the data live?', 'In your account. We never train on it. You can export the whole wiki as Markdown at any time.'],
              ['What if a provider deletes my memories?', 'The compiled wiki survives. Provenance keeps a snapshot of the source string at compile time.'],
              ['Can I redact things?', 'Yes — per article, per claim, per share token. Public views see only what their token permits.'],
            ].map(([q, a]) => (
              <div key={q}>
                <div
                  className="serif"
                  style={{ fontStyle: 'italic', fontSize: 19, marginBottom: 6, color: 'var(--ink)' }}
                >
                  {q}
                </div>
                <p style={{ color: 'var(--ink-2)', margin: 0, lineHeight: 1.55 }}>{a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="mk-foot">
        <div className="row gap-8">
          <BrandGlyph name={BRAND} />
          <span style={{ color: 'var(--ink-2)', fontFamily: 'var(--f-ui)' }}>{BRAND}</span>
        </div>
        <span>© 2026 · privacy · terms · sources</span>
        <div className="right">
          <a>github</a>
          <a>changelog</a>
          <a>contact</a>
        </div>
      </div>
    </div>
  );
}
