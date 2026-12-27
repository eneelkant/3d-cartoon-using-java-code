import { useEffect, useMemo, useRef, useState } from 'react';
import { CartoonScene } from '@cartoon/animation-engine';
import { dialoguePlaybackAt } from '@cartoon/audio-engine/browser';
import { createCharacter } from '@cartoon/character-engine';
import { createId } from '@cartoon/project-core';
import { buildEnvironment, buildProp } from '@cartoon/scene-engine';
import {
  CameraMovementSchema,
  CameraShotTypeSchema,
  type FilmShot,
  type SceneConfig,
} from '@cartoon/shared-types';
import {
  DeterministicFilmDirector,
  FILM_TEMPLATES,
  validateFilmContinuity,
} from '@cartoon/storyboard-engine';
import {
  sceneAtGlobalTime,
  syncTimelineDuration,
  totalFilmDuration,
  transitionOverlayOpacity,
} from '@cartoon/timeline-engine';
import { useStudioStore } from '../store';

export function FilmDirector() {
  const project = useStudioStore((s) => s.project);
  const updateProject = useStudioStore((s) => s.updateProject);
  const setView = useStudioStore((s) => s.setView);
  const playhead = useStudioStore((s) => s.playhead);
  const setPlayhead = useStudioStore((s) => s.setPlayhead);
  const playing = useStudioStore((s) => s.playing);
  const setPlaying = useStudioStore((s) => s.setPlaying);
  const selectedSceneId = useStudioStore((s) => s.selectedSceneId);
  const selectScene = useStudioStore((s) => s.selectScene);
  const status = useStudioStore((s) => s.status);

  const [prompt, setPrompt] = useState(
    'Create a 60-second funny jungle story where a baby elephant meets a monkey, they compete in a race, the elephant slips, and both characters laugh together.',
  );
  const [templateId, setTemplateId] = useState('comedy');
  const [selectedShotId, setSelectedShotId] = useState<string | null>(null);
  const [continuityMsg, setContinuityMsg] = useState('');
  const [speed, setSpeed] = useState(1);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const playingRef = useRef(playing);
  const speedRef = useRef(speed);
  const playheadRef = useRef(playhead);
  playingRef.current = playing;
  speedRef.current = speed;
  playheadRef.current = playhead;

  const duration = project ? totalFilmDuration(project) : 0;
  const selectedScene =
    project?.scenes.find((s) => s.id === selectedSceneId) ?? project?.scenes[0] ?? null;
  const selectedShot =
    selectedScene?.shots.find((s) => s.id === selectedShotId) ?? selectedScene?.shots[0] ?? null;

  const continuity = useMemo(() => (project ? validateFilmContinuity(project) : null), [project]);

  useEffect(() => {
    if (!selectedSceneId && project?.scenes[0]) selectScene(project.scenes[0].id);
  }, [project, selectedSceneId, selectScene]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !project) return;

    let cartoon: CartoonScene | null = null;
    let characters: ReturnType<typeof createCharacter>[] = [];
    let bridges: { update: (t: number) => void }[] = [];
    let currentId = '';
    let raf = 0;
    let last = performance.now();
    let time = playheadRef.current;

    const mount = (scene: SceneConfig) => {
      cartoon?.dispose();
      cartoon = new CartoonScene({
        width: canvas.clientWidth || 640,
        height: canvas.clientHeight || 360,
        canvas,
        camera: scene.camera,
        lighting: scene.lighting,
        background: scene.backgroundColor,
      });
      const env = buildEnvironment(scene.environment, project.style);
      cartoon.add(env.root);
      bridges = [...env.bridges];
      for (const prop of scene.props) {
        const built = buildProp(prop);
        cartoon.add(built.object);
        if (built.bridge) bridges.push(built.bridge);
      }
      characters = scene.characters.map((c) => {
        const rig = createCharacter(c);
        cartoon!.add(rig.root);
        return rig;
      });
      currentId = scene.id;
    };

    const renderAt = (globalTime: number) => {
      const { scene, local } = sceneAtGlobalTime(project, globalTime);
      if (scene.id !== currentId || !cartoon) mount(scene);
      for (const c of characters) c.update(local);
      const faceStates = dialoguePlaybackAt(project.audio?.dialogue ?? [], globalTime);
      for (const c of characters) {
        const state = faceStates.find(
          (s) =>
            s.characterId === c.id ||
            (c.libraryCharacterId != null && s.characterId === c.libraryCharacterId),
        );
        if (state) {
          c.setExpression(state.expression);
          c.setViseme(state.visemeId, state.intensity);
        } else {
          c.clearViseme();
        }
      }
      for (const b of bridges) b.update(local);
      cartoon!.update(local);
      cartoon!.render();
      if (overlayRef.current) {
        overlayRef.current.style.opacity = String(transitionOverlayOpacity(project, globalTime));
      }
      selectScene(scene.id);
      const shot = scene.shots.find((s) => local >= s.start && local < s.start + s.duration);
      if (shot) setSelectedShotId(shot.id);
    };

    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      if (playingRef.current) {
        time = Math.min(duration, time + dt * speedRef.current);
        if (time >= duration) {
          time = duration;
          setPlaying(false);
        }
        setPlayhead(time);
      } else {
        time = playheadRef.current;
      }
      renderAt(time);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      cartoon?.dispose();
    };
  }, [project, duration, setPlayhead, setPlaying, selectScene]);

  const generateFilm = async () => {
    const director = new DeterministicFilmDirector();
    const template = FILM_TEMPLATES.find((t) => t.id === templateId);
    const { project: next, continuity: report } = await director.createFilmProject({
      prompt,
      title: template ? `${template.label} Film` : 'Directed Film',
      genre: template?.genre,
      targetDuration: template?.defaultDuration,
      templateId,
    });
    useStudioStore.setState({
      project: next,
      view: 'director',
      selectedSceneId: next.scenes[0]?.id ?? null,
      playhead: 0,
      status: `Film ready · ${next.scenes.length} scenes · ${report.ok ? 'continuity OK' : 'continuity warnings'}`,
    });
    setContinuityMsg(
      report.ok
        ? 'Continuity OK'
        : report.issues.map((i) => `${i.severity}: ${i.message}`).join('\n'),
    );
  };

  const moveScene = (sceneId: string, dir: -1 | 1) => {
    if (!project) return;
    updateProject((p) => {
      const idx = p.scenes.findIndex((s) => s.id === sceneId);
      const j = idx + dir;
      if (idx < 0 || j < 0 || j >= p.scenes.length) return p;
      const scenes = [...p.scenes];
      const [item] = scenes.splice(idx, 1);
      scenes.splice(j, 0, item!);
      return syncTimelineDuration({ ...p, scenes });
    });
  };

  const updateSelectedScene = (patch: Partial<SceneConfig>) => {
    if (!project || !selectedScene) return;
    updateProject((p) => ({
      ...p,
      scenes: p.scenes.map((s) => (s.id === selectedScene.id ? { ...s, ...patch } : s)),
    }));
  };

  const updateSelectedShot = (patch: Partial<FilmShot>) => {
    if (!project || !selectedScene || !selectedShot) return;
    updateProject((p) => ({
      ...p,
      scenes: p.scenes.map((s) =>
        s.id !== selectedScene.id
          ? s
          : {
              ...s,
              shots: s.shots.map((sh) => (sh.id === selectedShot.id ? { ...sh, ...patch } : sh)),
            },
      ),
    }));
  };

  const addShot = () => {
    if (!selectedScene) return;
    const shot: FilmShot = {
      id: createId('shot'),
      name: `Shot ${selectedScene.shots.length + 1}`,
      description: 'New shot',
      shotType: 'medium',
      movement: 'static',
      start: Math.max(0, selectedScene.duration - 2),
      duration: 2,
      environmentFocus: false,
      animationRefs: [],
      easing: 'easeInOut',
    };
    updateSelectedScene({ shots: [...selectedScene.shots, shot] });
    setSelectedShotId(shot.id);
  };

  const runContinuity = () => {
    if (!project) return;
    const report = validateFilmContinuity(project);
    setContinuityMsg(
      report.ok
        ? 'Continuity OK'
        : report.issues
            .map((i) => `${i.severity}: ${i.message}${i.fixHint ? ` → ${i.fixHint}` : ''}`)
            .join('\n'),
    );
    updateProject((p) => ({
      ...p,
      film: p.film
        ? { ...p.film, continuityCheckedAt: report.checkedAt }
        : {
            schemaVersion: 1,
            description: '',
            genre: 'shortCartoon',
            targetDuration: duration || 60,
            aspectRatio: '16:9',
            fps: 24,
            resolution: { width: 1280, height: 720 },
            visualStyle: p.style,
            continuityCheckedAt: report.checkedAt,
          },
    }));
  };

  return (
    <div className="flex h-full min-h-screen flex-col bg-[var(--bg)] text-[var(--fg)]">
      <header className="flex flex-wrap items-center gap-3 border-b border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-3">
        <button
          className="brand text-lg font-extrabold"
          onClick={() => setView('dashboard')}
          type="button"
        >
          3D Cartoon Animator Pro
        </button>
        <span className="text-sm text-[var(--muted)]">Film Director · {status}</span>
        <div className="ml-auto flex flex-wrap gap-2">
          <button
            className="rounded border border-[var(--border)] px-3 py-1.5 text-sm"
            onClick={() => setView('studio')}
            type="button"
          >
            Studio
          </button>
          <button
            className="rounded border border-[var(--border)] px-3 py-1.5 text-sm"
            onClick={() => setView('characters')}
            type="button"
          >
            Characters
          </button>
          <button
            className="rounded border border-[var(--border)] px-3 py-1.5 text-sm"
            onClick={() => setView('dialogue')}
            type="button"
          >
            Dialogue
          </button>
          <button
            className="rounded border border-[var(--border)] px-3 py-1.5 text-sm"
            onClick={() => setView('render')}
            type="button"
          >
            Render
          </button>
        </div>
      </header>

      <div className="grid flex-1 grid-cols-1 gap-0 lg:grid-cols-[260px_1fr_280px]">
        <aside className="border-r border-[var(--border)] bg-[var(--bg-panel)] p-3 overflow-auto">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
            Project
          </h2>
          <label className="mb-2 block text-xs">
            Story prompt
            <textarea
              className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-xs"
              rows={5}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />
          </label>
          <label className="mb-2 block text-xs">
            Template
            <select
              className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1"
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
            >
              {FILM_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <button
            className="mb-3 w-full rounded bg-[var(--accent)] px-2 py-2 text-sm font-semibold text-white"
            onClick={() => void generateFilm()}
            type="button"
          >
            Generate film
          </button>

          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
            Scenes
          </h2>
          <ul className="space-y-1">
            {project?.scenes.map((scene, index) => (
              <li key={scene.id}>
                <button
                  className={`w-full rounded border px-2 py-1.5 text-left text-xs ${
                    scene.id === selectedScene?.id
                      ? 'border-[var(--accent)] bg-[var(--bg-elevated)]'
                      : 'border-[var(--border)]'
                  }`}
                  onClick={() => selectScene(scene.id)}
                  type="button"
                >
                  <div className="font-medium">
                    {index + 1}. {scene.title}
                  </div>
                  <div className="text-[var(--muted)]">
                    {scene.duration.toFixed(1)}s · {scene.shots.length} shots · {scene.environment}
                  </div>
                </button>
                <div className="mt-1 flex gap-1">
                  <button
                    className="rounded border border-[var(--border)] px-1 text-[10px]"
                    onClick={() => moveScene(scene.id, -1)}
                    type="button"
                  >
                    Up
                  </button>
                  <button
                    className="rounded border border-[var(--border)] px-1 text-[10px]"
                    onClick={() => moveScene(scene.id, 1)}
                    type="button"
                  >
                    Down
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <h2 className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
            Characters
          </h2>
          <ul className="space-y-1 text-xs">
            {project?.characterProfiles.map((c) => (
              <li key={c.id} className="rounded border border-[var(--border)] px-2 py-1">
                {c.name} · {c.kind}
              </li>
            ))}
          </ul>
        </aside>

        <main className="flex min-h-[420px] flex-col">
          <div className="relative flex-1 bg-black">
            <canvas ref={canvasRef} className="h-full w-full" />
            <div
              ref={overlayRef}
              className="pointer-events-none absolute inset-0 bg-black opacity-0"
            />
          </div>
          <div className="border-t border-[var(--border)] bg-[var(--bg-panel)] p-3">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <button
                className="rounded border border-[var(--border)] px-2 py-1 text-xs"
                onClick={() => setPlaying(true)}
                type="button"
              >
                Play
              </button>
              <button
                className="rounded border border-[var(--border)] px-2 py-1 text-xs"
                onClick={() => setPlaying(false)}
                type="button"
              >
                Pause
              </button>
              <button
                className="rounded border border-[var(--border)] px-2 py-1 text-xs"
                onClick={() => {
                  setPlaying(false);
                  setPlayhead(0);
                }}
                type="button"
              >
                Stop
              </button>
              <button
                className="rounded border border-[var(--border)] px-2 py-1 text-xs"
                onClick={() => setPlayhead(Math.max(0, playhead - 1 / 24))}
                type="button"
              >
                −1f
              </button>
              <button
                className="rounded border border-[var(--border)] px-2 py-1 text-xs"
                onClick={() => setPlayhead(Math.min(duration, playhead + 1 / 24))}
                type="button"
              >
                +1f
              </button>
              <label className="text-xs">
                Speed
                <input
                  className="ml-1 align-middle"
                  max={2}
                  min={0.25}
                  step={0.25}
                  type="range"
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                />
              </label>
              <span className="text-xs text-[var(--muted)]">
                {playhead.toFixed(2)}s / {duration.toFixed(2)}s
              </span>
            </div>
            <input
              aria-label="Film timeline"
              className="w-full"
              max={duration || 1}
              min={0}
              step={0.01}
              type="range"
              value={Math.min(playhead, duration || 0)}
              onChange={(e) => {
                setPlaying(false);
                setPlayhead(Number(e.target.value));
              }}
            />
            <div className="mt-2 flex h-8 overflow-hidden rounded border border-[var(--border)]">
              {project?.scenes.map((scene) => (
                <div
                  key={scene.id}
                  className="flex items-center justify-center border-r border-[var(--border)] bg-[var(--bg-elevated)] text-[10px]"
                  style={{ width: `${(scene.duration / Math.max(duration, 0.01)) * 100}%` }}
                  title={scene.title}
                >
                  {scene.title.slice(0, 12)}
                </div>
              ))}
            </div>
          </div>
        </main>

        <aside className="border-l border-[var(--border)] bg-[var(--bg-panel)] p-3 overflow-auto">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
            Inspector
          </h2>
          {selectedScene ? (
            <>
              <label className="mb-2 block text-xs">
                Scene title
                <input
                  className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1"
                  value={selectedScene.title}
                  onChange={(e) => updateSelectedScene({ title: e.target.value })}
                />
              </label>
              <label className="mb-2 block text-xs">
                Duration (s)
                <input
                  className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1"
                  type="number"
                  min={0.5}
                  step={0.5}
                  value={selectedScene.duration}
                  onChange={(e) =>
                    updateProject((p) =>
                      syncTimelineDuration({
                        ...p,
                        scenes: p.scenes.map((s) =>
                          s.id === selectedScene.id
                            ? { ...s, duration: Number(e.target.value) || 1 }
                            : s,
                        ),
                      }),
                    )
                  }
                />
              </label>
              <label className="mb-2 block text-xs">
                Environment
                <select
                  className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1"
                  value={selectedScene.environment}
                  onChange={(e) =>
                    updateSelectedScene({
                      environment: e.target.value as SceneConfig['environment'],
                    })
                  }
                >
                  {[
                    'jungle',
                    'river',
                    'grassland',
                    'beach',
                    'village',
                    'indoor',
                    'city',
                    'ocean',
                    'studio',
                    'fantasyForest',
                    'desert',
                    'mountain',
                  ].map((env) => (
                    <option key={env} value={env}>
                      {env}
                    </option>
                  ))}
                </select>
              </label>
              <label className="mb-2 block text-xs">
                Transition out
                <select
                  className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1"
                  value={selectedScene.transitionOut}
                  onChange={(e) => {
                    const type = e.target.value as SceneConfig['transitionOut'];
                    updateSelectedScene({
                      transitionOut: type,
                      transitionOutEffect: {
                        type,
                        duration: type === 'cut' ? 0 : 0.5,
                        easing: 'easeInOut',
                      },
                    });
                  }}
                >
                  {['cut', 'fade', 'dissolve', 'wipe'].map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>

              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase text-[var(--muted)]">Shots</h3>
                <button
                  className="rounded border border-[var(--border)] px-2 py-0.5 text-[10px]"
                  onClick={addShot}
                  type="button"
                >
                  Add shot
                </button>
              </div>
              <ul className="mb-3 space-y-1">
                {selectedScene.shots.map((shot) => (
                  <li key={shot.id}>
                    <button
                      className={`w-full rounded border px-2 py-1 text-left text-xs ${
                        shot.id === selectedShot?.id
                          ? 'border-[var(--accent)]'
                          : 'border-[var(--border)]'
                      }`}
                      onClick={() => setSelectedShotId(shot.id)}
                      type="button"
                    >
                      {shot.name} · {shot.shotType} / {shot.movement}
                    </button>
                  </li>
                ))}
              </ul>

              {selectedShot && (
                <>
                  <label className="mb-2 block text-xs">
                    Shot type
                    <select
                      className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1"
                      value={selectedShot.shotType}
                      onChange={(e) =>
                        updateSelectedShot({
                          shotType: CameraShotTypeSchema.parse(e.target.value),
                        })
                      }
                    >
                      {CameraShotTypeSchema.options.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="mb-2 block text-xs">
                    Movement
                    <select
                      className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1"
                      value={selectedShot.movement}
                      onChange={(e) =>
                        updateSelectedShot({
                          movement: CameraMovementSchema.parse(e.target.value),
                        })
                      }
                    >
                      {CameraMovementSchema.options.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}
            </>
          ) : (
            <p className="text-xs text-[var(--muted)]">Generate a film to edit scenes and shots.</p>
          )}

          <button
            className="mt-2 w-full rounded border border-[var(--border)] px-2 py-1.5 text-xs"
            onClick={runContinuity}
            type="button"
          >
            Validate continuity
          </button>
          {(continuityMsg || continuity) && (
            <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap rounded border border-[var(--border)] bg-[var(--bg)] p-2 text-[10px]">
              {continuityMsg ||
                (continuity?.ok
                  ? 'Continuity OK'
                  : continuity?.issues.map((i) => i.message).join('\n'))}
            </pre>
          )}
        </aside>
      </div>
    </div>
  );
}
