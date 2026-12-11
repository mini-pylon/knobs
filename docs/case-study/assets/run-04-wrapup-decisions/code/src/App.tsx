const HERO_ACCENT = '#5eead4';
const HERO_OVERLAY = 0.65;

export function App() {
  return (
    <main className="page" style={{ '--accent': HERO_ACCENT, '--overlay': String(HERO_OVERLAY) }}>
      <header className="nav">
        <span className="brand">Signal</span>
      </header>

      <section className="hero hero-centered" data-variant="centered">
        <div className="hero-copy">
          <h1 className="headline">Tune every detail before you ship</h1>
          <p className="subhead">
            Overlay opacity: <span data-overlay>{HERO_OVERLAY.toFixed(2)}</span>
          </p>
          <button className="cta" type="button">Start building</button>
        </div>
      </section>
    </main>
  );
}
