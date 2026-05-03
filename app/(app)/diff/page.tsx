import { DIFF_SAMPLE, PROVIDERS } from '@/lib/mock-data';

export default function DiffPage() {
  const d = DIFF_SAMPLE;
  return (
    <>
      <div className="spread mb-24">
        <div>
          <h1 className="page-title">
            Provider diff{' '}
            <span
              className="serif"
              style={{ fontStyle: 'italic', color: 'var(--ink-3)', fontWeight: 400 }}
            >
              — /work
            </span>
          </h1>
          <p className="page-sub">
            What each provider uniquely knew. Where they agree, where they don&apos;t.
          </p>
        </div>
        <div className="row gap-8">
          <select className="input" style={{ width: 200 }}>
            <option>Article: /work</option>
            <option>Article: /tech-stack</option>
            <option>Article: /family</option>
          </select>
          <button className="btn">Export diff</button>
        </div>
      </div>

      <div className="stats-row mb-24">
        <div className="stat">
          <div className="v">5</div>
          <div className="l">Shared claims</div>
        </div>
        <div className="stat">
          <div className="v">7</div>
          <div className="l">Unique claims</div>
        </div>
        <div className="stat">
          <div className="v" style={{ color: 'var(--vermillion)' }}>3</div>
          <div className="l">Contradictions</div>
        </div>
        <div className="stat">
          <div className="v">1</div>
          <div className="l">User overrides</div>
        </div>
      </div>

      <div className="section-h">
        <span>Unique to each source</span>
        <span className="muted">green = unique</span>
      </div>
      <div className="diff-grid mb-32">
        {(Object.values(PROVIDERS).filter((p) => p.id !== 'user') as Array<
          (typeof PROVIDERS)[keyof typeof PROVIDERS]
        >).map((p) => {
          const id = p.id as 'gpt' | 'claude' | 'gemini';
          return (
            <div className="diff-col" key={p.id}>
              <h4>
                <span className="pdot" style={{ background: p.color }} />
                {p.label}
                <span style={{ marginLeft: 'auto', color: 'var(--ink-4)' }}>
                  {d.unique[id].length} unique · {d.shared.length} shared
                </span>
              </h4>
              <div
                className="mono"
                style={{
                  fontSize: 10,
                  color: 'var(--ink-4)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  marginBottom: 8,
                }}
              >
                only in {p.label.toLowerCase()}
              </div>
              {d.unique[id].map((c, i) => (
                <div key={i} className="diff-claim unique">{c}</div>
              ))}
              <div
                className="mono"
                style={{
                  fontSize: 10,
                  color: 'var(--ink-4)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  margin: '14px 0 8px',
                }}
              >
                shared with others
              </div>
              {d.shared.map((c, i) => (
                <div key={i} className="diff-claim">{c}</div>
              ))}
            </div>
          );
        })}
      </div>

      <div className="section-h">
        <span>Contradictions · {d.contradictions.length}</span>
        <span className="muted">click to resolve</span>
      </div>
      <div className="card" style={{ padding: 0 }}>
        {d.contradictions.map((c, i) => (
          <div
            key={i}
            style={{
              padding: 18,
              borderBottom:
                i === d.contradictions.length - 1 ? 'none' : '1px solid var(--rule)',
            }}
          >
            <div className="row spread mb-8">
              <strong style={{ fontSize: 15 }}>{c.claim}</strong>
              {c.resolution === 'user' ? (
                <span
                  className="tag"
                  style={{
                    background: 'var(--vermillion-soft)',
                    color: 'var(--vermillion)',
                    borderColor: 'var(--vermillion)',
                  }}
                >
                  resolved · you
                </span>
              ) : (
                <span className="tag" style={{ background: 'var(--paper-2)' }}>unresolved</span>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
              {(['gpt', 'claude', 'gemini'] as const).map((id) => (
                <div key={id} className="card" style={{ padding: '10px 12px', background: 'var(--paper-2)' }}>
                  <div
                    className="row gap-8 mono"
                    style={{ fontSize: 11, color: 'var(--ink-3)', marginBottom: 4 }}
                  >
                    <span
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: '50%',
                        background: PROVIDERS[id].color,
                      }}
                    />
                    {PROVIDERS[id].label}
                  </div>
                  <div
                    className="serif"
                    style={{ fontSize: 14, color: 'var(--ink)', fontStyle: 'italic' }}
                  >
                    {c[id]}
                  </div>
                </div>
              ))}
            </div>
            {c.resolution === 'user' ? (
              <div
                className="row gap-8 mt-16"
                style={{
                  background: 'var(--vermillion-soft)',
                  padding: '8px 12px',
                  borderRadius: 4,
                }}
              >
                <span className="prov user">
                  <span className="dot" />
                  your override
                </span>
                <span style={{ color: 'var(--ink)' }}>{c.resolutionVal}</span>
                <a className="muted" style={{ marginLeft: 'auto', fontSize: 12 }}>change</a>
              </div>
            ) : (
              <div className="row gap-8 mt-16" style={{ flexWrap: 'wrap' }}>
                <button className="btn">Pick ChatGPT</button>
                <button className="btn">Pick Claude</button>
                <button className="btn">Pick Gemini</button>
                <button className="btn ghost">Write your own</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
