import { useState } from 'react';
import { hoverPose, hoverTransition, poseTransform, REST_POSE, shadowCss } from './cardHover';
import { useControl } from './controls';

export function App() {
  const [hovered, setHovered] = useState(false);

  const layout = useControl('hero.layout');
  const headlineScale = useControl('hero.headlineScale');
  const headlineWeight = useControl('hero.headlineWeight');
  const gap = useControl('hero.gap');
  const showEyebrow = useControl('hero.eyebrow') === 1;
  const showCard = useControl('hero.card') === 1;

  const accent = useControl('color.accent');
  const muted = useControl('color.muted');
  const surface = useControl('color.surface');

  const ctaStyle = useControl('cta.style');
  const ctaRadius = useControl('cta.radius');
  const showMeta = useControl('cta.meta') === 1;

  const lift = Number(useControl('hover.lift'));
  const scale = Number(useControl('hover.scale'));
  const shadow = Number(useControl('hover.shadow'));
  const duration = Number(useControl('hover.duration'));

  const eyebrow = useControl('copy.eyebrow');
  const headline = useControl('copy.headline');
  const subhead = useControl('copy.subhead');
  const ctaLabel = useControl('copy.cta');
  const meta = useControl('copy.meta');

  const pose = hovered ? hoverPose(lift, scale, shadow) : REST_POSE;

  return (
    <main className="page" style={{ '--accent': accent, '--muted': muted, '--surface': surface }}>
      <header className="nav">
        <span className="brand">Signal</span>
        <span className="tag">Preview</span>
      </header>

      <section
        className={`hero ${layout === 'centered' ? 'hero-centered' : 'hero-split'}${showCard ? '' : ' hero-solo'}`}
        data-hero
        style={{ gap: `${gap}px` }}
      >
        <div className="hero-copy">
          {showEyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h1
            className="headline"
            style={{ fontSize: `calc(clamp(32px, 5vw, 54px) * ${headlineScale})`, fontWeight: headlineWeight }}
          >
            {headline}
          </h1>
          <p className="subhead">{subhead}</p>
          <div className="actions">
            <button
              className={`cta${ctaStyle === 'outline' ? ' cta-outline' : ''}`}
              type="button"
              style={{ borderRadius: `${ctaRadius}px` }}
            >
              {ctaLabel}
            </button>
            {showMeta && <span className="meta">{meta}</span>}
          </div>
        </div>

        {showCard && (
          <div
            className={`preview-card${hovered ? ' hovered' : ''}`}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
              transform: poseTransform(pose),
              boxShadow: shadowCss(pose.shadow),
              transition: hoverTransition(duration),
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
        )}
      </section>
    </main>
  );
}
