import { useMemo, useState } from 'react';
import {
  buildDefaultRetargetMap,
  listAnimationClips,
  previewAnimationState,
} from '@cartoon/character-engine';
import type { ActingCueKind, AnimationLayerKind, Expression, IkChainId } from '@cartoon/shared-types';
import { useStudioStore } from '../store';

const LAYER_KINDS: AnimationLayerKind[] = ['base', 'facial', 'ik', 'retarget', 'acting', 'track'];
const IK_CHAINS: IkChainId[] = ['leftArm', 'rightArm', 'leftLeg', 'rightLeg', 'head', 'tail'];
const CUE_KINDS: ActingCueKind[] = ['emphasis', 'glance', 'gesture', 'reaction', 'hold'];
const EXPRESSIONS: Expression[] = [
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
];

/**
 * Animation Intelligence workspace — facial / IK / retarget / acting layers.
 * Clips stay backward compatible; layers are additive project state.
 */
export function AnimationIntelligence() {
  const setView = useStudioStore((s) => s.setView);
  const project = useStudioStore((s) => s.project);
  const status = useStudioStore((s) => s.status);
  const updateProject = useStudioStore((s) => s.updateProject);
  const playhead = useStudioStore((s) => s.playhead);

  const characters = useMemo(
    () => project?.scenes.flatMap((s) => s.characters) ?? [],
    [project],
  );
  const [characterId, setCharacterId] = useState(characters[0]?.id ?? '');
  const selected = characters.find((c) => c.id === characterId) ?? characters[0];

  const intel = project?.animationIntelligence ?? {
    layers: [],
    ikTargets: [],
    retargetMaps: [],
    actingCues: [],
  };

  const preview = selected
    ? previewAnimationState(selected, playhead, project?.animationIntelligence)
    : null;

  const ensure = () => {
    if (!project) return;
    if (project.animationIntelligence) return;
    updateProject((p) => ({
      ...p,
      animationIntelligence: { layers: [], ikTargets: [], retargetMaps: [], actingCues: [] },
    }));
  };

  const addLayer = () => {
    if (!project || !selected) return;
    ensure();
    const id = `alyr_${Date.now().toString(36)}`;
    updateProject((p) => ({
      ...p,
      animationIntelligence: {
        ...p.animationIntelligence!,
        layers: [
          ...(p.animationIntelligence?.layers ?? []),
          {
            id,
            name: `Facial ${id.slice(-4)}`,
            kind: 'facial' as const,
            characterId: selected.id,
            enabled: true,
            weight: 1,
            start: playhead,
            duration: 2,
            expression: 'happy' as const,
            metadata: {},
          },
        ],
      },
    }));
  };

  const addIk = () => {
    if (!project || !selected) return;
    ensure();
    const id = `ik_${Date.now().toString(36)}`;
    updateProject((p) => ({
      ...p,
      animationIntelligence: {
        ...p.animationIntelligence!,
        ikTargets: [
          ...(p.animationIntelligence?.ikTargets ?? []),
          {
            id,
            characterId: selected.id,
            chain: 'rightArm' as const,
            target: { x: 1.2, y: 1.5, z: 0.4 },
            enabled: true,
            blend: 0.85,
            start: playhead,
            duration: 3,
          },
        ],
      },
    }));
  };

  const addCue = () => {
    if (!project || !selected) return;
    ensure();
    const id = `act_${Date.now().toString(36)}`;
    updateProject((p) => ({
      ...p,
      animationIntelligence: {
        ...p.animationIntelligence!,
        actingCues: [
          ...(p.animationIntelligence?.actingCues ?? []),
          {
            id,
            characterId: selected.id,
            kind: 'gesture' as const,
            time: playhead,
            duration: 0.6,
            intensity: 0.8,
            expression: 'surprised' as const,
            notes: '',
          },
        ],
      },
    }));
  };

  const addRetarget = () => {
    if (!project || !selected) return;
    ensure();
    const map = buildDefaultRetargetMap('human', selected.kind);
    updateProject((p) => ({
      ...p,
      animationIntelligence: {
        ...p.animationIntelligence!,
        retargetMaps: [...(p.animationIntelligence?.retargetMaps ?? []), map],
      },
    }));
  };

  return (
    <div className="mx-auto flex min-h-full max-w-6xl flex-col gap-8 px-6 py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <button
            className="brand text-left text-2xl font-extrabold"
            onClick={() => setView('dashboard')}
            type="button"
          >
            3D Cartoon Animator Pro
          </button>
          <h1 className="text-3xl font-bold tracking-tight">Animation Intelligence</h1>
          <p className="max-w-2xl text-[var(--muted)]">
            Additive facial, IK, retarget, and acting layers on top of existing clips — no clip
            renames, no breaking changes.
          </p>
        </div>
        <p className="text-sm text-[var(--muted)]">Animation Intelligence · {status}</p>
      </header>

      {!project ? (
        <p className="rounded-lg border border-[var(--border)] p-6 text-[var(--muted)]">
          Open or create a project first, then return here to author layers.
        </p>
      ) : (
        <>
          <section className="grid gap-4 md:grid-cols-[220px_1fr]">
            <label className="flex flex-col gap-2 text-sm">
              Character
              <select
                className="rounded-md border border-[var(--border)] bg-[var(--bg-panel)] px-3 py-2"
                value={selected?.id ?? ''}
                onChange={(e) => setCharacterId(e.target.value)}
              >
                {characters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.kind})
                  </option>
                ))}
              </select>
            </label>
            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-4 text-sm">
              <p className="font-semibold">Live compose @ playhead {playhead.toFixed(2)}s</p>
              {preview ? (
                <ul className="mt-2 space-y-1 text-[var(--muted)]">
                  <li>Action: {preview.action}</li>
                  <li>Expression: {preview.expression}</li>
                  <li>Layers: {preview.activeLayerIds.join(', ') || 'none'}</li>
                  <li>IK: {preview.ikApplied.join(', ') || 'none'}</li>
                  <li>Acting cue: {preview.actingCueId ?? 'none'}</li>
                </ul>
              ) : (
                <p className="mt-2 text-[var(--muted)]">No character in scenes.</p>
              )}
            </div>
          </section>

          <section className="flex flex-wrap gap-2">
            <button
              className="rounded-lg bg-[var(--accent)] px-4 py-2 font-semibold text-white"
              onClick={addLayer}
              type="button"
            >
              Add facial layer
            </button>
            <button
              className="rounded-lg border border-[var(--border)] px-4 py-2 font-semibold"
              onClick={addIk}
              type="button"
            >
              Add IK target
            </button>
            <button
              className="rounded-lg border border-[var(--border)] px-4 py-2 font-semibold"
              onClick={addCue}
              type="button"
            >
              Add acting cue
            </button>
            <button
              className="rounded-lg border border-[var(--border)] px-4 py-2 font-semibold"
              onClick={addRetarget}
              type="button"
            >
              Add retarget map
            </button>
            <button
              className="rounded-lg border border-[var(--border)] px-4 py-2 font-semibold"
              onClick={() => setView('studio')}
              type="button"
            >
              Open studio viewport
            </button>
          </section>

          <section className="grid gap-6 md:grid-cols-2">
            <div>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-[var(--muted)]">
                Layers ({intel.layers.filter((l) => l.characterId === selected?.id).length})
              </h2>
              <ul className="space-y-2">
                {intel.layers
                  .filter((l) => !selected || l.characterId === selected.id)
                  .map((layer) => (
                    <li
                      key={layer.id}
                      className="rounded-md border border-[var(--border)] bg-[var(--bg-panel)] px-3 py-2 text-sm"
                    >
                      <div className="font-medium">
                        {layer.name} · {layer.kind}
                      </div>
                      <div className="text-[var(--muted)]">
                        t={layer.start}
                        {layer.duration !== undefined ? `–${layer.start + layer.duration}` : '+'} · w=
                        {layer.weight}
                        {layer.expression ? ` · ${layer.expression}` : ''}
                        {layer.action ? ` · ${layer.action}` : ''}
                      </div>
                    </li>
                  ))}
              </ul>
            </div>
            <div>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-[var(--muted)]">
                Compatible clips
              </h2>
              <ul className="grid grid-cols-2 gap-2 text-sm">
                {listAnimationClips(selected?.kind).map((clip) => (
                  <li
                    key={clip.id}
                    className="rounded-md border border-[var(--border)] px-2 py-1.5 text-[var(--muted)]"
                  >
                    {clip.name}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-[var(--muted)]">
                Layer kinds: {LAYER_KINDS.join(', ')}. IK: {IK_CHAINS.join(', ')}. Cues:{' '}
                {CUE_KINDS.join(', ')}. Expressions: {EXPRESSIONS.length} supported.
              </p>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
