import { useState } from 'react';
import { useControl } from './controls';
import { REST, hoverPose, poseStyle } from './hover';

export function App() {
  const [hovered, setHovered] = useState(false);

  const layout = useControl('hero.layout');
  const columns = Number(useControl('hero.columns'));
  const gap = Number(useControl('hero.gap'));

  const eyebrow = useControl('copy.eyebrow');
  const headline = useControl('copy.headline');
  const subhead = useControl('copy.subhead');
  const cta = useControl('copy.cta');
  const meta = useControl('copy.meta');

  const accent = useControl('hero.accent');

  const hover = hoverPose({
    lift: Number(useControl('hover.lift')),
    scale: Number(useControl('hover.scale')),
    shadow: Number(useControl('hover.shadow')),
    shadowAlpha: Number(useControl('hover.shadowAlpha')),
  });
  const duration = Number(useControl('hover.duration'));

  // The card takes what the copy column leaves of 2fr.
  const cardColumn = Math.round((2 - columns) * 100) / 100;

  return (
    <main className="page" style={{ '--accent': accent }}>
      <header className="nav">
        <span className="brand">Signal</span>
        <span className="tag">Preview</span>
      </header>

      <section
        className={`hero hero-${layout}`}
        data-hero
        style={{
          gap: `${gap}px`,
          gridTemplateColumns: layout === 'split' ? `${columns}fr ${cardColumn}fr` : undefined,
        }}
      >
        <div className="hero-copy">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="headline">{headline}</h1>
          <p className="subhead">{subhead}</p>
          <div className="actions">
            <button className="cta" type="button">{cta}</button>
            <span className="meta">{meta}</span>
          </div>
        </div>

        <div
          className={`preview-card${hovered ? ' hovered' : ''}`}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          style={{
            ...poseStyle(hovered ? hover : REST),
            transitionDuration: `${duration}ms`,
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
