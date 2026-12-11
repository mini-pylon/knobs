import { useControl } from './controls';

export function App() {
  const variant = String(useControl('hero.variant'));
  const headline = String(useControl('hero.headline'));
  const overlay = Number(useControl('hero.overlay'));
  const accent = String(useControl('hero.accent'));

  return (
    <main className="page" style={{ '--accent': accent, '--overlay': String(overlay) }}>
      <header className="nav">
        <span className="brand">Signal</span>
      </header>

      <section className={`hero hero-${variant}`} data-variant={variant}>
        <div className="hero-copy">
          <h1 className="headline">{headline}</h1>
          <p className="subhead">
            Overlay opacity: <span data-overlay>{overlay.toFixed(2)}</span>
          </p>
          <button className="cta" type="button">Start building</button>
        </div>
      </section>
    </main>
  );
}
