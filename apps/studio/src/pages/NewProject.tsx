import { useState } from 'react';
import { STYLE_PRESETS } from '@cartoon/scene-engine';
import type { StylePresetId } from '@cartoon/shared-types';
import { useStudioStore } from '../store';

export function NewProject() {
  const createFromPrompt = useStudioStore((s) => s.createFromPrompt);
  const setView = useStudioStore((s) => s.setView);
  const error = useStudioStore((s) => s.error);
  const [name, setName] = useState('My Cartoon Film');
  const [prompt, setPrompt] = useState(
    'Create a funny 3D cartoon animation of an elephant and a monkey in a jungle. The elephant crosses a wooden bridge, the bridge breaks, the elephant falls into the river and the monkey laughs.',
  );
  const [style, setStyle] = useState<StylePresetId>('classicCartoon');
  const [busy, setBusy] = useState(false);

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <button className="mb-6 text-sm text-[var(--muted)]" onClick={() => setView('dashboard')} type="button">
        ← Back
      </button>
      <h1 className="brand mb-6 text-4xl font-extrabold">New project</h1>
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          setBusy(true);
          void createFromPrompt({ name, prompt, style }).finally(() => setBusy(false));
        }}
      >
        <label className="grid gap-1 text-sm">
          Project name
          <input
            className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2"
            onChange={(e) => setName(e.target.value)}
            required
            value={name}
          />
        </label>
        <label className="grid gap-1 text-sm">
          Animation prompt
          <textarea
            className="min-h-40 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2"
            onChange={(e) => setPrompt(e.target.value)}
            required
            value={prompt}
          />
        </label>
        <label className="grid gap-1 text-sm">
          Visual style
          <select
            className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2"
            onChange={(e) => setStyle(e.target.value as StylePresetId)}
            value={style}
          >
            {Object.values(STYLE_PRESETS).map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
          </select>
        </label>
        {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
        <button
          className="rounded-lg bg-[var(--accent)] px-4 py-3 font-semibold text-white disabled:opacity-60"
          disabled={busy}
          type="submit"
        >
          {busy ? 'Generating storyboard…' : 'Generate storyboard & open studio'}
        </button>
      </form>
    </div>
  );
}
