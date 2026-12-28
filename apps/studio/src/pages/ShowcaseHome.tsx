import { useEffect, useMemo, useState } from 'react';
import { useStudioStore } from '../store';
import { ShowcaseCharacterViewer } from '../showcase/ShowcaseCharacterViewer';
import { assetUrl } from '../showcase/assetUrl';
import {
  AGENT_BADGES,
  CAPABILITIES,
  GITHUB_REPO,
  LIVE_SITE,
  SAMPLE_CODE,
  SHOWCASE_ANIMATION_GALLERY,
  SHOWCASE_CHARACTERS,
  SHOWCASE_EXPRESSIONS,
  SHOWCASE_FILMS,
  WORKFLOW_STEPS,
  type ShowcaseCategory,
} from '../showcase/showcaseData';

const NAV = [
  { href: '#home', label: 'Home' },
  { href: '#characters', label: 'Characters' },
  { href: '#animations', label: 'Animations' },
  { href: '#films', label: 'Films' },
  { href: '#features', label: 'Features' },
  { href: '#docs', label: 'Documentation' },
] as const;

export function ShowcaseHome() {
  const setView = useStudioStore((s) => s.setView);
  const [category, setCategory] = useState<ShowcaseCategory | 'all'>('all');
  const [selectedPreset, setSelectedPreset] = useState('preset_elephant');
  const [heroReady, setHeroReady] = useState(false);
  const [copied, setCopied] = useState(false);
  const [exprPreview, setExprPreview] = useState('happy');

  const filtered = useMemo(() => {
    if (category === 'all') return SHOWCASE_CHARACTERS;
    return SHOWCASE_CHARACTERS.filter((c) => c.category === category);
  }, [category]);

  useEffect(() => {
    const hash = window.location.hash.replace('#', '');
    if (!hash || hash === 'home') return;
    const el = document.getElementById(hash);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const launchStudio = () => {
    window.location.hash = '';
    setView('dashboard');
  };

  const watchDemo = async () => {
    document.getElementById('films')?.scrollIntoView({ behavior: 'smooth' });
    const video = document.querySelector<HTMLVideoElement>('#jungle-film-video');
    if (video) {
      try {
        await video.play();
      } catch {
        /* autoplay may be blocked — controls remain */
      }
    }
  };

  const copySample = async () => {
    try {
      await navigator.clipboard.writeText(SAMPLE_CODE);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="showcase">
      <a className="showcase-skip" href="#characters">
        Skip to characters
      </a>
      <header className="showcase-nav">
        <div className="showcase-nav__inner">
          <a className="showcase-nav__brand" href="#home">
            3D Cartoon Animator Pro
          </a>
          <nav className="showcase-nav__links" aria-label="Primary">
            {NAV.map((item) => (
              <a key={item.href} href={item.href}>
                {item.label}
              </a>
            ))}
          </nav>
          <button className="showcase-btn showcase-btn--accent" type="button" onClick={launchStudio}>
            Launch Studio
          </button>
        </div>
      </header>

      <main>
        <section className="showcase-hero" id="home" aria-labelledby="hero-title">
          <div className="showcase-hero__media">
            <img
              className="showcase-hero__poster"
              src={assetUrl('showcase/hero/hero-poster.webp')}
              alt="Ellie the Elephant and Miko the Monkey — original procedural character renders"
              width={1280}
              height={720}
              style={{ opacity: heroReady ? 0 : 1 }}
            />
            <video
              className="showcase-hero__video"
              poster={assetUrl('showcase/hero/hero-poster.webp')}
              src={assetUrl('showcase/hero/hero-loop.mp4')}
              muted
              playsInline
              loop
              autoPlay
              onLoadedData={() => setHeroReady(true)}
              aria-label="Motion preview of original procedural showcase characters"
            />
          </div>
          <div className="showcase-hero__copy">
            <p className="showcase-badge">3D Cartoon Animator Pro</p>
            <h1 id="hero-title" className="showcase-hero__title">
              Your imagination.
              <br />
              Your characters.
              <br />
              Your animated films.
            </h1>
            <p className="showcase-hero__lead">
              Create expressive 3D characters, direct cinematic scenes and produce complete animated
              films with an AI-assisted 3D animation studio.
            </p>
            <div className="showcase-hero__ctas">
              <a className="showcase-btn showcase-btn--accent" href="#characters">
                Explore Characters
              </a>
              <button className="showcase-btn showcase-btn--ghost" type="button" onClick={() => void watchDemo()}>
                Watch Demo
              </button>
              <button className="showcase-btn showcase-btn--solid" type="button" onClick={launchStudio}>
                Launch Studio
              </button>
            </div>
          </div>
        </section>

        <section className="showcase-strip" id="features" aria-label="Product capabilities">
          <div className="showcase-section-inner showcase-strip__grid">
            {CAPABILITIES.map((cap) => (
              <article key={cap.title} className="showcase-strip__item">
                <h2>{cap.title}</h2>
                <p>{cap.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="showcase-section" id="characters" aria-labelledby="characters-title">
          <div className="showcase-section-inner">
            <p className="showcase-kicker">Meet the characters</p>
            <h2 id="characters-title">Original procedural presets from Character Studio</h2>
            <p className="showcase-section-lead">
              Every portrait below is rendered from our Three.js character engine — not stock art.
            </p>
            <figure className="showcase-sheet">
              <img
                src={assetUrl('showcase/characters/character-sheet.webp')}
                alt="Character sheet of eleven original procedural presets in a neutral studio"
                width={1200}
                height={900}
                loading="lazy"
              />
              <figcaption>Full character sheet — neutral studio lighting, original engine renders</figcaption>
            </figure>
            <div className="showcase-filters" role="tablist" aria-label="Character categories">
              {(
                [
                  ['all', 'All Characters'],
                  ['animal', 'Animals'],
                  ['human', 'Humans'],
                  ['fantasy', 'Fantasy'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={category === id}
                  className={category === id ? 'is-active' : undefined}
                  onClick={() => setCategory(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="showcase-char-grid">
              {filtered.map((c) => (
                <article key={c.presetId} className="showcase-char-card">
                  <img src={c.image} alt={`${c.name} procedural character render`} loading="lazy" width={400} height={400} />
                  <div className="showcase-char-card__body">
                    <h3>{c.name}</h3>
                    <p className="showcase-char-card__cat">{c.category}</p>
                    <p>{c.description}</p>
                    <p className="showcase-char-card__clips">
                      {c.animations.slice(0, 6).join(' · ')}
                      {c.animations.length > 6 ? '…' : ''}
                    </p>
                    <button
                      type="button"
                      className="showcase-btn showcase-btn--ghost"
                      onClick={() => {
                        setSelectedPreset(c.presetId);
                        document.getElementById('viewer')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                    >
                      View Character
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="showcase-section showcase-section--panel" id="viewer" aria-labelledby="viewer-title">
          <div className="showcase-section-inner">
            <p className="showcase-kicker">Interactive character viewer</p>
            <h2 id="viewer-title">Orbit, animate, and express — in the browser</h2>
            <p className="showcase-section-lead">
              Live procedural mesh from <code>@cartoon/character-engine</code>. No backend required
              on GitHub Pages.
            </p>
            <ShowcaseCharacterViewer initialPresetId={selectedPreset} />
          </div>
        </section>

        <section className="showcase-section" id="animations" aria-labelledby="animations-title">
          <div className="showcase-section-inner">
            <p className="showcase-kicker">Animation showcase</p>
            <h2 id="animations-title">Clips from the shared animation library</h2>
            <p className="showcase-section-lead">
              Previews are generated from our engine. Open the interactive viewer to play the live
              clip on any supported preset.
            </p>
            <div className="showcase-media-grid">
              {SHOWCASE_ANIMATION_GALLERY.map((item) => (
                <article key={item.id} className="showcase-media-card">
                  <video
                    poster={item.poster}
                    src={item.video}
                    muted
                    playsInline
                    loop
                    preload="none"
                    controls
                    onMouseEnter={(e) => {
                      void e.currentTarget.play().catch(() => undefined);
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.pause();
                    }}
                  />
                  <h3>{item.title}</h3>
                  <p className="showcase-media-card__meta">{item.character}</p>
                  <p>{item.description}</p>
                  <button
                    type="button"
                    className="showcase-btn showcase-btn--ghost"
                    onClick={() => {
                      setSelectedPreset(item.presetId);
                      document.getElementById('viewer')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                  >
                    Open in viewer
                  </button>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="showcase-section showcase-section--panel" id="expressions" aria-labelledby="expressions-title">
          <div className="showcase-section-inner">
            <p className="showcase-kicker">Facial expressions</p>
            <h2 id="expressions-title">Ten expressions driven by the rig</h2>
            <p className="showcase-section-lead">
              Browse stills, then apply the same expression IDs in the live viewer. Dialogue
              lip-sync uses visemes layered on top of these expressions in Dialogue Studio.
            </p>
            <div className="showcase-expr-grid">
              {SHOWCASE_EXPRESSIONS.map((expr) => {
                const still =
                  expr === 'laughing'
                    ? assetUrl('showcase/expressions/elephant-laugh.webp')
                    : ['happy', 'surprised', 'sad', 'angry', 'curious'].includes(expr)
                      ? assetUrl(`showcase/expressions/elephant-${expr}.webp`)
                      : assetUrl('showcase/characters/elephant.webp');
                const available = true;
                return (
                  <button
                    key={expr}
                    type="button"
                    className={`showcase-expr-card ${exprPreview === expr ? 'is-active' : ''}`}
                    onClick={() => {
                      setExprPreview(expr);
                      setSelectedPreset('preset_elephant');
                      document.getElementById('viewer')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                  >
                    <img src={still} alt={`Elephant ${expr} expression`} loading="lazy" width={240} height={240} />
                    <span>{expr}</span>
                    <span className="showcase-expr-card__status">
                      {available ? 'Supported' : 'Unavailable'}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="showcase-expr-pair">
              <img
                src={assetUrl('showcase/expressions/monkey-laugh.webp')}
                alt="Monkey laughing expression"
                loading="lazy"
                width={320}
                height={320}
              />
              <img
                src={assetUrl('showcase/expressions/monkey-sad.webp')}
                alt="Monkey sad expression"
                loading="lazy"
                width={320}
                height={320}
              />
            </div>
          </div>
        </section>

        <section className="showcase-section" id="films" aria-labelledby="films-title">
          <div className="showcase-section-inner">
            <p className="showcase-kicker">Film showcase</p>
            <h2 id="films-title">Films rendered by our pipeline</h2>
            <p className="showcase-section-lead">
              Only real outputs are listed. Additional templates exist in Film Director; this gallery
              shows the verified jungle demo preview.
            </p>
            <div className="showcase-film-grid">
              {SHOWCASE_FILMS.map((film) => (
                <article key={film.id} className="showcase-film-card">
                  <video
                    id="jungle-film-video"
                    poster={film.poster}
                    src={film.video}
                    controls
                    preload="none"
                    playsInline
                  />
                  <h3>{film.title}</h3>
                  <p className="showcase-media-card__meta">
                    {film.duration} · {film.characters.join(', ')}
                  </p>
                  <p>{film.description}</p>
                  <button
                    type="button"
                    className="showcase-btn showcase-btn--accent"
                    onClick={() => {
                      const v = document.querySelector<HTMLVideoElement>('#jungle-film-video');
                      void v?.play().catch(() => undefined);
                    }}
                  >
                    Play
                  </button>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="showcase-section showcase-section--panel" id="how" aria-labelledby="how-title">
          <div className="showcase-section-inner">
            <p className="showcase-kicker">How it works</p>
            <h2 id="how-title">From prompt to finished film</h2>
            <ol className="showcase-workflow">
              {WORKFLOW_STEPS.map((step, index) => (
                <li key={step.title}>
                  <span className="showcase-workflow__n">{index + 1}</span>
                  <img src={step.image} alt="" loading="lazy" width={480} height={270} />
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="showcase-section" id="agents" aria-labelledby="agents-title">
          <div className="showcase-section-inner">
            <p className="showcase-kicker">AI agent ecosystem</p>
            <h2 id="agents-title">Honest integration status</h2>
            <p className="showcase-section-lead">
              Status reflects repository documentation — not marketing claims. GitHub Pages is a
              static demo; MCP and API require a local or hosted backend.
            </p>
            <div className="showcase-agent-grid">
              {AGENT_BADGES.map((agent) => (
                <article key={agent.name} className="showcase-agent-card">
                  <h3>{agent.name}</h3>
                  <p className={`showcase-agent-status showcase-agent-status--${agent.status.toLowerCase()}`}>
                    {agent.status}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="showcase-section showcase-section--panel" id="architecture" aria-labelledby="arch-title">
          <div className="showcase-section-inner">
            <p className="showcase-kicker">Product architecture</p>
            <h2 id="arch-title">Prompt to final film</h2>
            <div className="showcase-arch" role="list">
              {[
                'Prompt',
                'Storyboard',
                'Character Studio',
                'Film Director',
                'Animation & Audio',
                'Render Queue',
                'Final Film',
              ].map((node, i, arr) => (
                <div key={node} className="showcase-arch__node" role="listitem">
                  <span>{node}</span>
                  {i < arr.length - 1 && <span className="showcase-arch__arrow" aria-hidden="true">→</span>}
                </div>
              ))}
            </div>
            <div className="showcase-code">
              <div className="showcase-code__bar">
                <span>Sample character API</span>
                <button type="button" onClick={() => void copySample()}>
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre>
                <code>{SAMPLE_CODE}</code>
              </pre>
            </div>
          </div>
        </section>

        <section className="showcase-cta" id="docs" aria-labelledby="cta-title">
          <div className="showcase-section-inner">
            <h2 id="cta-title">Your next animated film starts here.</h2>
            <div className="showcase-hero__ctas">
              <button className="showcase-btn showcase-btn--accent" type="button" onClick={launchStudio}>
                Launch Studio
              </button>
              <a className="showcase-btn showcase-btn--ghost" href={GITHUB_REPO} target="_blank" rel="noreferrer">
                Explore GitHub Repository
              </a>
              <button className="showcase-btn showcase-btn--solid" type="button" onClick={() => void watchDemo()}>
                Watch Demo Film
              </button>
            </div>
            <p className="showcase-cta__link">
              Live website:{' '}
              <a href={LIVE_SITE}>{LIVE_SITE}</a>
            </p>
            <p className="showcase-cta__note">
              Documentation:{' '}
              <a href={`${GITHUB_REPO}/blob/main/docs/ARCHITECTURE.md`}>Architecture</a>
              {' · '}
              <a href={`${GITHUB_REPO}/blob/main/docs/MCP.md`}>MCP</a>
              {' · '}
              <a href={`${GITHUB_REPO}/blob/main/docs/AGENT-INTEGRATIONS.md`}>Agents</a>
              {' · '}
              <a href={`${GITHUB_REPO}/blob/main/docs/PREMIUM-SHOWCASE-REDESIGN.md`}>Showcase redesign</a>
            </p>
          </div>
        </section>
      </main>

      <footer className="showcase-footer">
        <div className="showcase-section-inner showcase-footer__grid">
          <div>
            <p className="showcase-nav__brand">3D Cartoon Animator Pro</p>
            <p>Original procedural 3D cartoon animation studio.</p>
          </div>
          <div>
            <h3>About</h3>
            <p>Prompt → storyboard → characters → film → local render.</p>
          </div>
          <div>
            <h3>Links</h3>
            <ul>
              <li>
                <a href={`${GITHUB_REPO}/blob/main/docs/ARCHITECTURE.md`}>Documentation</a>
              </li>
              <li>
                <a href={GITHUB_REPO}>GitHub</a>
              </li>
              <li>
                <a href={LIVE_SITE}>Live Website</a>
              </li>
              <li>
                <a href={`${GITHUB_REPO}/blob/main/LICENSE`}>License</a>
              </li>
              <li>
                <a href={`${GITHUB_REPO}/blob/main/docs/ROADMAP.md`}>Roadmap</a>
              </li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}
