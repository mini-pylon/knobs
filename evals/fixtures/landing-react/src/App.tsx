import { useState } from 'react';

export function App() {
  const [hovered, setHovered] = useState(false);

  return (
    <main className="page" style={{ '--accent': '#e8c547' }}>
      <header className="nav">
        <span className="brand">Signal</span>
        <span className="tag">Preview</span>
      </header>

      <section className="hero hero-split" data-hero>
        <div className="hero-copy">
          <p className="eyebrow">Design engineering toolkit</p>
          <h1 className="headline">Ship interfaces you can actually tune</h1>
          <p className="subhead">
            Adjust layout, copy, contrast, and interaction feel directly on the live page before committing.
          </p>
          <div className="actions">
            <button className="cta" type="button">Start building</button>
            <span className="meta">Zero runtime overhead in production</span>
          </div>
        </div>

        <div
          className={`preview-card${hovered ? ' hovered' : ''}`}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          style={{
            transform: hovered ? 'translateY(-6px) scale(1.02)' : 'translateY(0px) scale(1)',
            boxShadow: hovered ? '0 24px 60px rgba(0,0,0,0.45)' : '0 12px 32px rgba(0,0,0,0.28)',
          }}
        >
          <div className="card-header">
            <span className="dot" />
            <span>Live stage</span>
          </div>
          <div className="card-metric">
            <strong>60 fps</strong>
            <span>frame budget steady</span>
          </div>
          <div className="card-bar">
            <div className="card-bar-fill" style={{ width: '68%' }} />
          </div>
        </div>
      </section>
    </main>
  );
}
