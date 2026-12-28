import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  CHARACTER_PRESETS,
  CharacterLibrary,
  createCharacter,
  definitionToInstance,
  exportRigToGlb,
  getAnimationClip,
  importGlb,
  listAnimationClips,
} from '@cartoon/character-engine';
import { createId } from '@cartoon/project-core';
import { CartoonScene } from '@cartoon/animation-engine';
import type {
  Action,
  CharacterAppearance,
  CharacterDefinition,
  Expression,
} from '@cartoon/shared-types';
import { useStudioStore } from '../store';

const librarySingleton = new CharacterLibrary();

export function CharacterStudio() {
  const setView = useStudioStore((s) => s.setView);
  const project = useStudioStore((s) => s.project);
  const updateProject = useStudioStore((s) => s.updateProject);
  const selectedSceneId = useStudioStore((s) => s.selectedSceneId);

  const [characters, setCharacters] = useState<CharacterDefinition[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [wireframe, setWireframe] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [bg, setBg] = useState('#e8eef5');
  const [studioLight, setStudioLight] = useState<'neutral' | 'warm' | 'nature'>('neutral');
  const [playing, setPlaying] = useState(true);
  const [loop, setLoop] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [scrub, setScrub] = useState(0);
  const [clipId, setClipId] = useState<Action>('idle');
  const [expression, setExpression] = useState<Expression>('neutral');
  const [nlPrompt, setNlPrompt] = useState(
    'Create a friendly baby elephant with large ears, grey skin, big brown eyes and a small round body.',
  );
  const [status, setStatus] = useState('Ready');
  const [rebuildKey, setRebuildKey] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playingRef = useRef(playing);
  const loopRef = useRef(loop);
  const speedRef = useRef(speed);
  const scrubRef = useRef(scrub);
  const clipRef = useRef(clipId);
  const expressionRef = useRef(expression);

  playingRef.current = playing;
  loopRef.current = loop;
  speedRef.current = speed;
  scrubRef.current = scrub;
  clipRef.current = clipId;
  expressionRef.current = expression;

  const selected = characters.find((c) => c.id === selectedId) ?? null;
  const clips = useMemo(
    () => (selected ? listAnimationClips(selected.kind) : listAnimationClips()),
    [selected],
  );

  const refresh = () => setCharacters(librarySingleton.list());

  useEffect(() => {
    if (librarySingleton.list().length === 0) {
      librarySingleton.createFromPreset('preset_elephant');
      librarySingleton.createFromPreset('preset_monkey');
      librarySingleton.createFromPreset('preset_bear');
      librarySingleton.createFromPreset('preset_giraffe');
      librarySingleton.createFromPreset('preset_gorilla');
    }
    if (project?.characterProfiles?.length) {
      librarySingleton.loadMany(project.characterProfiles);
    }
    refresh();
    const first = librarySingleton.list()[0];
    if (first) setSelectedId(first.id);
  }, [project?.metadata.id]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !selected) return;

    const lightProfiles = {
      neutral: {
        bg: '#e8eef5',
        ambient: { color: '#ffffff', intensity: 0.55 },
        key: { color: '#fff6e8', intensity: 1.35, position: { x: 4.5, y: 8, z: 5 } },
        fill: { color: '#d8e8ff', intensity: 0.45, position: { x: -5, y: 3, z: -2 } },
        ground: '#d5dde8',
      },
      warm: {
        bg: '#1a1420',
        ambient: { color: '#ffe0c0', intensity: 0.4 },
        key: { color: '#ffd0a0', intensity: 1.5, position: { x: 3, y: 7, z: 4 } },
        fill: { color: '#8090ff', intensity: 0.3, position: { x: -4, y: 2, z: -3 } },
        ground: '#2a2030',
      },
      nature: {
        bg: '#87b8e0',
        ambient: { color: '#d8f0ff', intensity: 0.65 },
        key: { color: '#fff2d0', intensity: 1.4, position: { x: 5, y: 10, z: 3 } },
        fill: { color: '#a0d0ff', intensity: 0.4, position: { x: -4, y: 2, z: 2 } },
        ground: '#6a9a5a',
      },
    } as const;
    const profile = lightProfiles[studioLight];
    const sceneBg = studioLight === 'neutral' && bg !== '#e8eef5' ? bg : profile.bg;

    const cartoon = new CartoonScene({
      width: canvas.clientWidth || 640,
      height: canvas.clientHeight || 480,
      canvas,
      background: sceneBg,
      camera: {
        type: 'perspective',
        position: { x: 4, y: 3, z: 6 },
        lookAt: { x: 0, y: 1, z: 0 },
        fov: 45,
        near: 0.1,
        far: 200,
        keyframes: [],
      },
      lighting: {
        ambient: profile.ambient,
        lights: [
          {
            id: 'key',
            type: 'directional',
            color: profile.key.color,
            intensity: profile.key.intensity,
            position: profile.key.position,
            castShadow: true,
          },
          {
            id: 'fill',
            type: 'directional',
            color: profile.fill.color,
            intensity: profile.fill.intensity,
            position: profile.fill.position,
            castShadow: false,
          },
        ],
        shadows: true,
      },
    });

    const instance = definitionToInstance(selected, {
      id: `preview_${selected.id}`,
      expression,
      action: clipId,
      actionStart: 0,
      actionDuration: getAnimationClip(clipId as never)?.duration ?? 2,
    });
    const rig = createCharacter(instance);
    cartoon.add(rig.root);

    if (showGrid) {
      const grid = new THREE.GridHelper(20, 20, 0x1f9e8a, 0x243338);
      grid.position.y = 0.01;
      cartoon.add(grid);
    }

    if (wireframe) {
      rig.root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh && mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const m of mats) {
            (m as THREE.MeshToonMaterial).wireframe = true;
          }
        }
      });
    }

    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(8, 32),
      new THREE.MeshStandardMaterial({ color: profile.ground, roughness: 1 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    cartoon.add(ground);

    let clock = scrubRef.current;
    let raf = 0;
    const tick = () => {
      if (playingRef.current) {
        clock += 0.016 * speedRef.current;
        const dur = getAnimationClip(clipRef.current as never)?.duration ?? 2;
        if (!loopRef.current && clock > dur) {
          clock = dur;
          playingRef.current = false;
          setPlaying(false);
        } else if (loopRef.current && clock > dur) {
          clock = 0;
        }
      } else {
        clock = scrubRef.current;
      }
      rig.setExpression(expressionRef.current);
      rig.setAction(clipRef.current, 0, getAnimationClip(clipRef.current as never)?.duration ?? 2);
      rig.update(clock);
      cartoon.update(clock);
      cartoon.render();
      raf = requestAnimationFrame(tick);
    };
    tick();

    const onResize = () => {
      cartoon.resize(canvas.clientWidth || 640, canvas.clientHeight || 480);
      cartoon.render();
    };
    window.addEventListener('resize', onResize);
    onResize();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      rig.dispose();
      cartoon.dispose();
    };
  }, [selectedId, selected?.updatedAt, bg, studioLight, wireframe, showGrid, rebuildKey]);

  const persistToProject = (list: CharacterDefinition[]) => {
    if (!project) return;
    updateProject((p) => ({ ...p, characterProfiles: list }));
  };

  const patchSelected = (patch: Partial<CharacterDefinition>) => {
    if (!selected) return;
    const updated = librarySingleton.update(selected.id, patch);
    refresh();
    setSelectedId(updated.id);
    persistToProject(librarySingleton.list());
    setRebuildKey((k) => k + 1);
    setStatus(`Updated ${updated.name}`);
  };

  const patchAppearance = (appearance: Partial<CharacterAppearance>) => {
    if (!selected) return;
    patchSelected({
      appearance: { ...selected.appearance, ...appearance },
    });
  };

  const patchProportion = (
    key: keyof NonNullable<CharacterAppearance['proportions']>,
    value: number,
  ) => {
    if (!selected) return;
    patchAppearance({
      proportions: { ...selected.appearance.proportions, [key]: value },
    });
  };

  return (
    <div className="flex h-full min-h-screen flex-col bg-[var(--bg)] text-[var(--text)]">
      <header className="flex flex-wrap items-center gap-3 border-b border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-3">
        <button
          className="brand text-lg font-extrabold"
          onClick={() => setView('dashboard')}
          type="button"
        >
          3D Cartoon Animator Pro
        </button>
        <span className="text-sm text-[var(--muted)]">Character Studio · {status}</span>
        <div className="ml-auto flex gap-2">
          <button
            className="rounded-md border border-[var(--border)] px-3 py-1.5 text-sm"
            onClick={() => setView('studio')}
            type="button"
          >
            Back to Studio
          </button>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)_300px]">
        <aside className="overflow-auto border-r border-[var(--border)] bg-[var(--bg-panel)] p-3 text-sm">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
            Library
          </h2>
          <div className="mb-3 flex flex-wrap gap-1">
            <button
              className="rounded border border-[var(--border)] px-2 py-1 text-xs"
              onClick={() => {
                const c = librarySingleton.createFromPreset('preset_elephant');
                refresh();
                setSelectedId(c.id);
                persistToProject(librarySingleton.list());
                setRebuildKey((k) => k + 1);
              }}
              type="button"
            >
              New elephant
            </button>
            <button
              className="rounded border border-[var(--border)] px-2 py-1 text-xs"
              onClick={() => {
                if (!selected) return;
                const c = librarySingleton.duplicate(selected.id);
                refresh();
                setSelectedId(c.id);
                persistToProject(librarySingleton.list());
              }}
              type="button"
            >
              Duplicate
            </button>
            <button
              className="rounded border border-[var(--danger)] px-2 py-1 text-xs text-[var(--danger)]"
              onClick={() => {
                if (!selected) return;
                if (!confirm(`Delete ${selected.name}?`)) return;
                librarySingleton.delete(selected.id);
                refresh();
                setSelectedId(librarySingleton.list()[0]?.id ?? null);
                persistToProject(librarySingleton.list());
                setRebuildKey((k) => k + 1);
              }}
              type="button"
            >
              Delete
            </button>
          </div>
          <div className="mb-3 grid gap-1">
            <span className="text-xs text-[var(--muted)]">Presets</span>
            <select
              className="rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1"
              defaultValue=""
              onChange={(e) => {
                if (!e.target.value) return;
                const c = librarySingleton.createFromPreset(e.target.value);
                refresh();
                setSelectedId(c.id);
                persistToProject(librarySingleton.list());
                setRebuildKey((k) => k + 1);
                e.target.value = '';
              }}
            >
              <option value="">Add from preset…</option>
              {CHARACTER_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <ul className="space-y-1">
            {characters.map((c) => (
              <li key={c.id}>
                <button
                  className={`w-full rounded-md px-2 py-2 text-left ${
                    selectedId === c.id
                      ? 'bg-[var(--accent)] text-white'
                      : 'bg-[var(--bg-elevated)] hover:bg-[var(--border)]'
                  }`}
                  onClick={() => {
                    setSelectedId(c.id);
                    setRebuildKey((k) => k + 1);
                  }}
                  type="button"
                >
                  <div className="font-medium">{c.name}</div>
                  <div className="text-xs opacity-80">
                    {c.kind} · {c.category}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <section className="flex min-h-0 flex-col gap-2 p-3">
          <div className="relative min-h-[360px] flex-1 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)]">
            <canvas className="h-full w-full" ref={canvasRef} />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <label className="flex items-center gap-1">
              Clip
              <select
                className="rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1"
                onChange={(e) => setClipId(e.target.value as Action)}
                value={clipId}
              >
                {clips.map((c) => (
                  <option key={c.id} value={c.action}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-1">
              Expression
              <select
                className="rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1"
                onChange={(e) => setExpression(e.target.value as Expression)}
                value={expression}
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
                ].map((x) => (
                  <option key={x} value={x}>
                    {x}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="rounded border border-[var(--border)] px-2 py-1"
              onClick={() => setPlaying(true)}
              type="button"
            >
              Play
            </button>
            <button
              className="rounded border border-[var(--border)] px-2 py-1"
              onClick={() => setPlaying(false)}
              type="button"
            >
              Pause
            </button>
            <button
              className="rounded border border-[var(--border)] px-2 py-1"
              onClick={() => {
                setScrub(0);
                setPlaying(false);
              }}
              type="button"
            >
              Stop
            </button>
            <label className="flex items-center gap-1">
              <input checked={loop} onChange={(e) => setLoop(e.target.checked)} type="checkbox" />
              Loop
            </label>
            <label className="flex items-center gap-1">
              Speed
              <input
                max={2}
                min={0.25}
                onChange={(e) => setSpeed(Number(e.target.value))}
                step={0.25}
                type="range"
                value={speed}
              />
            </label>
            <label className="flex items-center gap-1">
              Scrub
              <input
                max={4}
                min={0}
                onChange={(e) => {
                  setPlaying(false);
                  setScrub(Number(e.target.value));
                }}
                step={0.05}
                type="range"
                value={scrub}
              />
            </label>
            <label className="flex items-center gap-1">
              <input
                checked={wireframe}
                onChange={(e) => setWireframe(e.target.checked)}
                type="checkbox"
              />
              Wireframe
            </label>
            <label className="flex items-center gap-1">
              <input
                checked={showGrid}
                onChange={(e) => setShowGrid(e.target.checked)}
                type="checkbox"
              />
              Grid
            </label>
            <label className="flex items-center gap-1">
              Lighting
              <select
                className="rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1"
                onChange={(e) => {
                  const next = e.target.value as 'neutral' | 'warm' | 'nature';
                  setStudioLight(next);
                  if (next === 'neutral') setBg('#e8eef5');
                  if (next === 'warm') setBg('#1a1420');
                  if (next === 'nature') setBg('#87b8e0');
                }}
                value={studioLight}
              >
                <option value="neutral">Neutral studio</option>
                <option value="warm">Warm cinematic</option>
                <option value="nature">Natural environment</option>
              </select>
            </label>
            <label className="flex items-center gap-1">
              BG
              <input onChange={(e) => setBg(e.target.value)} type="color" value={bg} />
            </label>
          </div>
        </section>

        <aside className="overflow-auto border-l border-[var(--border)] bg-[var(--bg-panel)] p-3 text-sm">
          {selected ? (
            <>
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                Appearance
              </h2>
              <label className="mb-2 grid gap-1">
                Name
                <input
                  className="rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1"
                  onChange={(e) => patchSelected({ name: e.target.value })}
                  value={selected.name}
                />
              </label>
              <label className="mb-2 grid gap-1">
                Description
                <textarea
                  className="rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1"
                  onChange={(e) => patchSelected({ description: e.target.value })}
                  rows={2}
                  value={selected.description}
                />
              </label>
              {(
                [
                  ['primaryColor', 'Body'],
                  ['secondaryColor', 'Secondary'],
                  ['accentColor', 'Accent'],
                  ['eyeColor', 'Eyes'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="mb-2 flex items-center justify-between gap-2">
                  <span>{label}</span>
                  <input
                    onChange={(e) => patchAppearance({ [key]: e.target.value })}
                    type="color"
                    value={selected.appearance[key] ?? '#808080'}
                  />
                </label>
              ))}
              <h3 className="mb-1 mt-3 text-xs font-semibold uppercase text-[var(--muted)]">
                Proportions
              </h3>
              {(
                [
                  ['height', 'Height'],
                  ['headSize', 'Head'],
                  ['bodyWidth', 'Width'],
                  ['armLength', 'Arms'],
                  ['legLength', 'Legs'],
                  ['eyeSize', 'Eyes'],
                  ['earSize', 'Ears'],
                  ['tailSize', 'Tail'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="mb-1 grid gap-1 text-xs">
                  {label}
                  <input
                    max={2.5}
                    min={0}
                    onChange={(e) => patchProportion(key, Number(e.target.value))}
                    step={0.05}
                    type="range"
                    value={selected.appearance.proportions?.[key] ?? 1}
                  />
                </label>
              ))}

              <h3 className="mb-1 mt-3 text-xs font-semibold uppercase text-[var(--muted)]">
                Natural language
              </h3>
              <textarea
                className="mb-2 w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-xs"
                onChange={(e) => setNlPrompt(e.target.value)}
                rows={3}
                value={nlPrompt}
              />
              <button
                className="mb-3 w-full rounded bg-[var(--accent)] px-2 py-1.5 text-white"
                onClick={() => {
                  const c = librarySingleton.createFromPrompt(nlPrompt);
                  refresh();
                  setSelectedId(c.id);
                  persistToProject(librarySingleton.list());
                  setRebuildKey((k) => k + 1);
                  setStatus(`Created from prompt: ${c.name}`);
                }}
                type="button"
              >
                Create from description
              </button>

              <button
                className="mb-2 w-full rounded border border-[var(--border)] px-2 py-1.5"
                onClick={async () => {
                  const instance = definitionToInstance(selected, { id: `exp_${selected.id}` });
                  const rig = createCharacter(instance);
                  try {
                    const buf = await exportRigToGlb(rig);
                    const blob = new Blob([buf], { type: 'model/gltf-binary' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${selected.name.replace(/\s+/g, '-').toLowerCase()}.glb`;
                    a.click();
                    URL.revokeObjectURL(url);
                    setStatus('Exported GLB');
                  } finally {
                    rig.dispose();
                  }
                }}
                type="button"
              >
                Export GLB
              </button>
              <label className="mb-2 block w-full cursor-pointer rounded border border-[var(--border)] px-2 py-1.5 text-center">
                Import GLB
                <input
                  accept=".glb,model/gltf-binary"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (file.size > 25_000_000) {
                      setStatus('GLB too large (max 25MB)');
                      return;
                    }
                    const buf = await file.arrayBuffer();
                    const imported = await importGlb(buf);
                    const c = librarySingleton.create({
                      name: file.name.replace(/\.glb$/i, ''),
                      kind: 'fantasy',
                      description: `Imported GLB (${imported.box.width.toFixed(2)}×${imported.box.height.toFixed(2)}×${imported.box.depth.toFixed(2)})`,
                      tags: ['imported'],
                    });
                    librarySingleton.update(c.id, { source: 'imported' });
                    refresh();
                    setSelectedId(c.id);
                    persistToProject(librarySingleton.list());
                    setStatus('Imported GLB (metadata; not auto-rigged)');
                    e.target.value = '';
                  }}
                  type="file"
                />
              </label>

              <button
                className="w-full rounded border border-[var(--accent)] px-2 py-1.5 text-[var(--accent)]"
                onClick={() => {
                  if (!project || !selectedSceneId) {
                    setStatus('Open a project scene first');
                    setView('studio');
                    return;
                  }
                  updateProject((p) => ({
                    ...p,
                    characterProfiles: librarySingleton.list(),
                    scenes: p.scenes.map((s) =>
                      s.id !== selectedSceneId
                        ? s
                        : {
                            ...s,
                            characters: [
                              ...s.characters,
                              definitionToInstance(selected, {
                                id: createId('char'),
                                position: {
                                  x: s.characters.length * 1.5 - 1,
                                  y: 0,
                                  z: 0,
                                },
                              }),
                            ],
                          },
                    ),
                  }));
                  setStatus(`Added ${selected.name} to scene`);
                  setView('studio');
                }}
                type="button"
              >
                Add to current scene
              </button>
              <p className="mt-3 text-xs text-[var(--muted)]">
                ID: {selected.id}
                <br />
                Updated: {selected.updatedAt}
              </p>
            </>
          ) : (
            <p className="text-[var(--muted)]">Select or create a character.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
