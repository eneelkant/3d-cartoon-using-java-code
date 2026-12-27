import { createId } from '@cartoon/project-core';
import { DEFAULT_APPEARANCES } from '@cartoon/character-engine';
import type { CharacterKind, EnvironmentKind } from '@cartoon/shared-types';
import { useStudioStore } from '../store';

const CHARACTER_KINDS = Object.keys(DEFAULT_APPEARANCES) as CharacterKind[];
const ENVIRONMENTS: EnvironmentKind[] = [
  'jungle',
  'river',
  'city',
  'ocean',
  'studio',
  'fantasyForest',
  'desert',
  'mountain',
  'grassland',
  'beach',
  'village',
  'indoor',
];

export function LeftPanel() {
  const project = useStudioStore((s) => s.project);
  const selectedSceneId = useStudioStore((s) => s.selectedSceneId);
  const selectScene = useStudioStore((s) => s.selectScene);
  const updateProject = useStudioStore((s) => s.updateProject);

  if (!project) return null;

  return (
    <aside className="flex h-full flex-col gap-4 overflow-auto border-r border-[var(--border)] bg-[var(--bg-panel)] p-3 text-sm">
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
            Scenes
          </h2>
          <button
            className="rounded border border-[var(--border)] px-2 py-0.5"
            onClick={() =>
              updateProject((p) => {
                const scene = {
                  id: createId('scene'),
                  title: `Scene ${p.scenes.length + 1}`,
                  description: '',
                  duration: 4,
                  environment: 'jungle' as const,
                  backgroundColor: '#87ceeb',
                  timeOfDay: 'day' as const,
                  weather: 'clear' as const,
                  characters: [],
                  props: [],
                  camera: p.scenes[0]?.camera ?? {
                    type: 'perspective' as const,
                    position: { x: 8, y: 6, z: 12 },
                    lookAt: { x: 0, y: 1, z: 0 },
                    fov: 45,
                    near: 0.1,
                    far: 500,
                    keyframes: [],
                  },
                  shots: [],
                  lighting: p.scenes[0]?.lighting ?? {
                    ambient: { color: '#88aacc', intensity: 0.5 },
                    lights: [],
                    shadows: true,
                  },
                  transitionIn: 'cut' as const,
                  transitionOut: 'cut' as const,
                  audioTrackIds: [],
                  subtitleIds: [],
                };
                return {
                  ...p,
                  scenes: [...p.scenes, scene],
                  timeline: {
                    ...p.timeline,
                    duration: p.timeline.duration + scene.duration,
                  },
                  selectedSceneId: scene.id,
                };
              })
            }
            type="button"
          >
            Add
          </button>
        </div>
        <ul className="space-y-1">
          {project.scenes.map((scene, index) => (
            <li key={scene.id}>
              <button
                className={`w-full rounded-md px-2 py-2 text-left ${
                  selectedSceneId === scene.id
                    ? 'bg-[var(--accent)] text-white'
                    : 'bg-[var(--bg-elevated)] hover:bg-[var(--border)]'
                }`}
                onClick={() => selectScene(scene.id)}
                type="button"
              >
                <div className="font-medium">
                  {index + 1}. {scene.title}
                </div>
                <div className="text-xs opacity-80">{scene.environment}</div>
              </button>
              <div className="mt-1 flex gap-1">
                <button
                  className="rounded border border-[var(--border)] px-1.5 text-xs"
                  onClick={() =>
                    updateProject((p) => {
                      const copy = structuredClone(scene);
                      copy.id = createId('scene');
                      copy.title = `${scene.title} Copy`;
                      const scenes = [...p.scenes];
                      scenes.splice(index + 1, 0, copy);
                      return {
                        ...p,
                        scenes,
                        timeline: {
                          ...p.timeline,
                          duration: p.timeline.duration + copy.duration,
                        },
                      };
                    })
                  }
                  type="button"
                >
                  Dup
                </button>
                <button
                  className="rounded border border-[var(--border)] px-1.5 text-xs"
                  disabled={index === 0}
                  onClick={() =>
                    updateProject((p) => {
                      if (index === 0) return p;
                      const scenes = [...p.scenes];
                      const tmp = scenes[index - 1]!;
                      scenes[index - 1] = scenes[index]!;
                      scenes[index] = tmp;
                      return { ...p, scenes };
                    })
                  }
                  type="button"
                >
                  ↑
                </button>
                <button
                  className="rounded border border-[var(--border)] px-1.5 text-xs"
                  disabled={index === project.scenes.length - 1}
                  onClick={() =>
                    updateProject((p) => {
                      if (index >= p.scenes.length - 1) return p;
                      const scenes = [...p.scenes];
                      const tmp = scenes[index + 1]!;
                      scenes[index + 1] = scenes[index]!;
                      scenes[index] = tmp;
                      return { ...p, scenes };
                    })
                  }
                  type="button"
                >
                  ↓
                </button>
                <button
                  className="rounded border border-[var(--danger)] px-1.5 text-xs text-[var(--danger)]"
                  onClick={() =>
                    updateProject((p) => {
                      const scenes = p.scenes.filter((s) => s.id !== scene.id);
                      return {
                        ...p,
                        scenes,
                        timeline: {
                          ...p.timeline,
                          duration: scenes.reduce((sum, s) => sum + s.duration, 0),
                        },
                        selectedSceneId: scenes[0]?.id,
                      };
                    })
                  }
                  type="button"
                >
                  Del
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
          Character library
        </h2>
        <div className="grid grid-cols-2 gap-1">
          {CHARACTER_KINDS.map((kind) => (
            <button
              key={kind}
              className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1 capitalize"
              onClick={() => {
                if (!selectedSceneId) return;
                updateProject((p) => ({
                  ...p,
                  scenes: p.scenes.map((scene) =>
                    scene.id !== selectedSceneId
                      ? scene
                      : {
                          ...scene,
                          characters: [
                            ...scene.characters,
                            {
                              id: createId('char'),
                              kind,
                              name: kind[0]!.toUpperCase() + kind.slice(1),
                              appearance: DEFAULT_APPEARANCES[kind],
                              position: { x: scene.characters.length * 1.5 - 2, y: 0, z: 0 },
                              rotation: { x: 0, y: 0, z: 0 },
                              expression: 'neutral',
                              action: 'idle',
                              actionStart: 0,
                              actionDuration: scene.duration,
                            },
                          ],
                        },
                  ),
                }));
              }}
              type="button"
            >
              {kind}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
          Environments
        </h2>
        <div className="flex flex-wrap gap-1">
          {ENVIRONMENTS.map((env) => (
            <button
              key={env}
              className="rounded-md border border-[var(--border)] px-2 py-1 text-xs capitalize"
              onClick={() => {
                if (!selectedSceneId) return;
                updateProject((p) => ({
                  ...p,
                  scenes: p.scenes.map((scene) =>
                    scene.id === selectedSceneId ? { ...scene, environment: env } : scene,
                  ),
                }));
              }}
              type="button"
            >
              {env}
            </button>
          ))}
        </div>
      </section>
    </aside>
  );
}
