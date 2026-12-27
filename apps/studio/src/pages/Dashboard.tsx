import { STYLE_PRESETS } from '@cartoon/scene-engine';
import { useStudioStore } from '../store';

export function Dashboard() {
  const loadDemo = useStudioStore((s) => s.loadDemo);
  const setView = useStudioStore((s) => s.setView);
  const status = useStudioStore((s) => s.status);

  return (
    <div className="mx-auto flex min-h-full max-w-5xl flex-col justify-center gap-10 px-6 py-16">
      <div className="space-y-4">
        <p className="text-sm uppercase tracking-[0.2em] text-[var(--accent)]">Creative studio</p>
        <button
          className="text-sm text-[var(--muted)] underline-offset-2 hover:underline"
          type="button"
          onClick={() => setView('showcase')}
        >
          ← Back to product showcase
        </button>
        <h1 className="brand max-w-3xl text-5xl font-extrabold leading-tight md:text-6xl">
          3D Cartoon Animator Pro
        </h1>
        <p className="max-w-2xl text-lg text-[var(--muted)]">
          From a simple prompt to a complete animated cartoon film — procedural Three.js scenes,
          Character Studio library, multi-shot storyboards, and local deterministic rendering.
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <button
          className="rounded-lg bg-[var(--accent)] px-5 py-3 font-semibold text-white"
          onClick={() => setView('new')}
          type="button"
        >
          New project
        </button>
        <button
          className="rounded-lg border border-[var(--accent-2)] px-5 py-3 font-semibold text-[var(--accent-2)]"
          onClick={() => void loadDemo()}
          type="button"
        >
          Open Elephant & Monkey demo
        </button>
        <button
          className="rounded-lg border border-[var(--border)] px-5 py-3 font-semibold"
          onClick={() => setView('characters')}
          type="button"
        >
          Character Studio
        </button>
        <button
          className="rounded-lg border border-[var(--border)] px-5 py-3 font-semibold"
          onClick={() => setView('director')}
          type="button"
        >
          Film Director
        </button>
        <button
          className="rounded-lg border border-[var(--border)] px-5 py-3 font-semibold"
          onClick={() => setView('dialogue')}
          type="button"
        >
          Dialogue Studio
        </button>
        <button
          className="rounded-lg border border-[var(--border)] px-5 py-3 font-semibold"
          onClick={() => setView('render')}
          type="button"
        >
          Render Dashboard
        </button>
        <button
          className="rounded-lg border border-[var(--border)] px-5 py-3 font-semibold"
          onClick={() => setView('agents')}
          type="button"
        >
          Agent Integrations
        </button>
        <button
          className="rounded-lg border border-[var(--border)] px-5 py-3 font-semibold"
          onClick={() => setView('animation')}
          type="button"
        >
          Animation Intelligence
        </button>
      </div>
      <p className="text-sm text-[var(--muted)]">{status}</p>
      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-[var(--muted)]">
          Style presets
        </h2>
        <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-5">
          {Object.values(STYLE_PRESETS).map((style) => (
            <div
              key={style.id}
              className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-3 text-sm"
            >
              <div
                className="mb-2 h-2 rounded-full"
                style={{
                  background: `linear-gradient(90deg, ${style.palette.primary}, ${style.palette.accent})`,
                }}
              />
              {style.label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
