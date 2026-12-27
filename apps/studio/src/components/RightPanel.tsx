import { useStudioStore } from '../store';

export function RightPanel() {
  const project = useStudioStore((s) => s.project);
  const selectedSceneId = useStudioStore((s) => s.selectedSceneId);
  const updateProject = useStudioStore((s) => s.updateProject);
  const scene = project?.scenes.find((s) => s.id === selectedSceneId) ?? project?.scenes[0];

  if (!project || !scene) {
    return (
      <aside className="border-l border-[var(--border)] bg-[var(--bg-panel)] p-3 text-sm text-[var(--muted)]">
        Select a scene to edit properties.
      </aside>
    );
  }

  return (
    <aside className="flex h-full flex-col gap-3 overflow-auto border-l border-[var(--border)] bg-[var(--bg-panel)] p-3 text-sm">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
        Scene properties
      </h2>
      <label className="grid gap-1">
        <span className="text-[var(--muted)]">Title</span>
        <input
          className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1.5"
          onChange={(e) =>
            updateProject((p) => ({
              ...p,
              scenes: p.scenes.map((s) =>
                s.id === scene.id ? { ...s, title: e.target.value } : s,
              ),
            }))
          }
          value={scene.title}
        />
      </label>
      <label className="grid gap-1">
        <span className="text-[var(--muted)]">Duration (seconds)</span>
        <input
          className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1.5"
          min={0.5}
          onChange={(e) => {
            const duration = Number(e.target.value);
            updateProject((p) => {
              const scenes = p.scenes.map((s) => (s.id === scene.id ? { ...s, duration } : s));
              return {
                ...p,
                scenes,
                timeline: {
                  ...p.timeline,
                  duration: scenes.reduce((sum, s) => sum + s.duration, 0),
                },
              };
            });
          }}
          step={0.5}
          type="number"
          value={scene.duration}
        />
      </label>
      <label className="grid gap-1">
        <span className="text-[var(--muted)]">Background</span>
        <input
          className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--bg-elevated)]"
          onChange={(e) =>
            updateProject((p) => ({
              ...p,
              scenes: p.scenes.map((s) =>
                s.id === scene.id ? { ...s, backgroundColor: e.target.value } : s,
              ),
            }))
          }
          type="color"
          value={
            scene.backgroundColor.startsWith('#') ? scene.backgroundColor.slice(0, 7) : '#87ceeb'
          }
        />
      </label>
      <label className="grid gap-1">
        <span className="text-[var(--muted)]">Camera FOV</span>
        <input
          className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1.5"
          max={90}
          min={20}
          onChange={(e) =>
            updateProject((p) => ({
              ...p,
              scenes: p.scenes.map((s) =>
                s.id === scene.id
                  ? { ...s, camera: { ...s.camera, fov: Number(e.target.value) } }
                  : s,
              ),
            }))
          }
          type="number"
          value={scene.camera.fov}
        />
      </label>
      <label className="grid gap-1">
        <span className="text-[var(--muted)]">Ambient intensity</span>
        <input
          className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1.5"
          max={2}
          min={0}
          onChange={(e) =>
            updateProject((p) => ({
              ...p,
              scenes: p.scenes.map((s) =>
                s.id === scene.id
                  ? {
                      ...s,
                      lighting: {
                        ...s.lighting,
                        ambient: {
                          ...s.lighting.ambient,
                          intensity: Number(e.target.value),
                        },
                      },
                    }
                  : s,
              ),
            }))
          }
          step={0.05}
          type="number"
          value={scene.lighting.ambient.intensity}
        />
      </label>

      <h3 className="mt-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
        Characters in scene
      </h3>
      <ul className="space-y-2">
        {scene.characters.map((character) => (
          <li
            key={character.id}
            className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] p-2"
          >
            <div className="font-medium">
              {character.name} <span className="text-[var(--muted)]">({character.kind})</span>
            </div>
            <label className="mt-1 grid gap-1 text-xs">
              Action
              <select
                className="rounded border border-[var(--border)] bg-[var(--bg)] px-1 py-1"
                onChange={(e) =>
                  updateProject((p) => ({
                    ...p,
                    scenes: p.scenes.map((s) =>
                      s.id !== scene.id
                        ? s
                        : {
                            ...s,
                            characters: s.characters.map((c) =>
                              c.id === character.id
                                ? { ...c, action: e.target.value as typeof c.action }
                                : c,
                            ),
                          },
                    ),
                  }))
                }
                value={character.action}
              >
                {[
                  'idle',
                  'walk',
                  'run',
                  'jump',
                  'fall',
                  'dance',
                  'wave',
                  'lookAround',
                  'sit',
                  'stand',
                  'turn',
                  'laugh',
                  'cry',
                  'celebrate',
                  'crossBridge',
                  'swim',
                  'climb',
                ].map((action) => (
                  <option key={action} value={action}>
                    {action}
                  </option>
                ))}
              </select>
            </label>
            <label className="mt-1 grid gap-1 text-xs">
              Expression
              <select
                className="rounded border border-[var(--border)] bg-[var(--bg)] px-1 py-1"
                onChange={(e) =>
                  updateProject((p) => ({
                    ...p,
                    scenes: p.scenes.map((s) =>
                      s.id !== scene.id
                        ? s
                        : {
                            ...s,
                            characters: s.characters.map((c) =>
                              c.id === character.id
                                ? { ...c, expression: e.target.value as typeof c.expression }
                                : c,
                            ),
                          },
                    ),
                  }))
                }
                value={character.expression}
              >
                {[
                  'neutral',
                  'happy',
                  'sad',
                  'surprised',
                  'angry',
                  'laughing',
                  'scared',
                  'curious',
                  'crying',
                  'sleepy',
                ].map((expression) => (
                  <option key={expression} value={expression}>
                    {expression}
                  </option>
                ))}
              </select>
            </label>
          </li>
        ))}
      </ul>

      <h3 className="mt-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
        Audio / subtitles
      </h3>
      <p className="text-xs text-[var(--muted)]">
        {project.audio.clips.length} clips · {project.audio.subtitles.length} subtitle cues
      </p>
      <ul className="space-y-1 text-xs text-[var(--muted)]">
        {project.audio.subtitles.map((cue) => (
          <li key={cue.id}>
            [{cue.start.toFixed(1)}–{cue.end.toFixed(1)}] {cue.text}
          </li>
        ))}
      </ul>
    </aside>
  );
}
