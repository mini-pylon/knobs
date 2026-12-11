import { useState } from 'react';
import { useControl } from './controls';
import { cardPose, cardStyle } from './cardHover';

export function App() {
  const [hovered, setHovered] = useState(false);
  const layout = useControl('hero.layout');
  const headline = useControl('hero.headline');
  const cta = useControl('hero.cta');
  const accent = useControl('theme.accent');
  const lift = Number(useControl('card.lift'));
  const scale = Number(useControl('card.scale'));
  const shadow = Number(useControl('card.shadow'));

  return (
    <main className="page" style={{ '--accent': accent }}>
      <header className="nav">
        <span className="brand">Signal</span>
        <span className="tag">Preview</span>
      </header>

      <section className={`hero hero-${layout}`} data-hero>
        <div className="hero-copy">
          <p className="eyebrow">Design engineering toolkit</p>
          <h1 className="headline">{headline}</h1>
          <p className="subhead">
            Adjust layout, copy, contrast, and interaction feel directly on the live page before committing.
          </p>
          <div className="actions">
            <button className="cta" type="button">{cta}</button>
            <span className="meta">Zero runtime overhead in production</span>
          </div>
        </div>

        <div
          className={`preview-card${hovered ? ' hovered' : ''}`}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          style={cardStyle(cardPose(hovered, { lift, scale, shadow }))}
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
