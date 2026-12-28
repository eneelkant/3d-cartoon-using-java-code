import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  createCharacter,
  createDefinitionFromPreset,
  definitionToInstance,
  listAnimationClips,
  CharacterRig,
} from '@cartoon/character-engine';
import { createId, nowIso } from '@cartoon/project-core';
import type { Action, Expression } from '@cartoon/shared-types';
import { SHOWCASE_CHARACTERS, SHOWCASE_EXPRESSIONS } from './showcaseData';

const BACKGROUNDS = {
  midnight: '#0b1c33',
  charcoal: '#141820',
  dawn: '#1a3348',
  studio: '#1e293b',
} as const;

type BgKey = keyof typeof BACKGROUNDS;
type LightMode = 'day' | 'night';

interface Props {
  initialPresetId?: string;
  compact?: boolean;
}

export function ShowcaseCharacterViewer({
  initialPresetId = 'preset_elephant',
  compact = false,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [presetId, setPresetId] = useState(initialPresetId);
  const [action, setAction] = useState<Action>('idle');
  const [expression, setExpression] = useState<Expression>('happy');
  const [bg, setBg] = useState<BgKey>('midnight');
  const [light, setLight] = useState<LightMode>('day');
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  const character = SHOWCASE_CHARACTERS.find((c) => c.presetId === presetId) ?? SHOWCASE_CHARACTERS[0]!;
  const clips = listAnimationClips(character.kind as never);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    setPresetId(initialPresetId);
  }, [initialPresetId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    let raf = 0;
    let rig: CharacterRig | null = null;
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !compact,
      alpha: false,
      powerPreference: compact ? 'low-power' : 'default',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, compact ? 1.25 : 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(BACKGROUNDS[bg]);
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 80);
    camera.position.set(0, 2.2, 5.8);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.target.set(0, 1.15, 0);
    controls.minDistance = 2.2;
    controls.maxDistance = 12;
    controls.maxPolarAngle = Math.PI * 0.49;

    const hemi = new THREE.HemisphereLight(0xc5e4ff, 0x2a3a28, 1);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff1d6, 1.45);
    key.position.set(4, 8, 5);
    key.castShadow = true;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x6ec8ff, 0.5);
    fill.position.set(-5, 3, -2);
    scene.add(fill);

    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(7, 48),
      new THREE.MeshStandardMaterial({ color: '#163528', roughness: 0.92 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const w = parent.clientWidth || 640;
      const h = parent.clientHeight || 420;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const applyLight = (mode: LightMode) => {
      if (mode === 'day') {
        hemi.intensity = 1;
        key.intensity = 1.45;
        key.color.set('#fff1d6');
        fill.intensity = 0.5;
      } else {
        hemi.intensity = 0.45;
        key.intensity = 0.55;
        key.color.set('#9bb7ff');
        fill.intensity = 0.25;
      }
    };
    applyLight(light);

    const load = (nextPreset: string, nextExpr: Expression, nextAction: Action) => {
      setStatus('loading');
      setError(null);
      try {
        if (rig) {
          scene.remove(rig.root);
          rig = null;
        }
        const def = createDefinitionFromPreset(nextPreset, {
          id: createId('char'),
          createdAt: nowIso(),
          updatedAt: nowIso(),
        });
        const instance = definitionToInstance(def, {
          id: def.id,
          action: nextAction,
          expression: nextExpr,
          position: { x: 0, y: 0, z: 0 },
        });
        rig = createCharacter(instance);
        rig.setExpression(nextExpr);
        const clip = listAnimationClips(def.kind).find((c) => c.action === nextAction);
        rig.setAction(nextAction, 0, clip?.duration ?? 2);
        scene.add(rig.root);
        setStatus('ready');
      } catch (e) {
        setStatus('error');
        setError(e instanceof Error ? e.message : 'Failed to load character');
      }
    };

    load(presetId, expression, action);

    const t0 = performance.now();
    const tick = (now: number) => {
      if (disposed) return;
      const t = (now - t0) / 1000;
      if (rig && !reducedMotion) rig.update(t);
      else if (rig) rig.update(0);
      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const api = {
      setView: (mode: 'front' | 'side' | 'back' | 'reset') => {
        if (mode === 'front') camera.position.set(0, 2.2, 5.8);
        if (mode === 'side') camera.position.set(5.8, 2.1, 0.2);
        if (mode === 'back') camera.position.set(0, 2.2, -5.8);
        if (mode === 'reset') camera.position.set(0, 2.2, 5.8);
        controls.target.set(0, 1.15, 0);
        controls.update();
      },
      setBackground: (keyName: BgKey) => {
        scene.background = new THREE.Color(BACKGROUNDS[keyName]);
      },
      setLightMode: (mode: LightMode) => applyLight(mode),
      reload: (p: string, e: Expression, a: Action) => load(p, e, a),
    };
    (canvas as HTMLCanvasElement & { __viewer?: typeof api }).__viewer = api;

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      if (rig) scene.remove(rig.root);
      renderer.dispose();
      delete (canvas as HTMLCanvasElement & { __viewer?: typeof api }).__viewer;
    };
  }, [compact, reducedMotion]);

  useEffect(() => {
    const canvas = canvasRef.current as (HTMLCanvasElement & {
      __viewer?: {
        reload: (p: string, e: Expression, a: Action) => void;
        setBackground: (k: BgKey) => void;
        setLightMode: (m: LightMode) => void;
      };
    }) | null;
    canvas?.__viewer?.reload(presetId, expression, action);
  }, [presetId, expression, action]);

  useEffect(() => {
    const canvas = canvasRef.current as (HTMLCanvasElement & {
      __viewer?: { setBackground: (k: BgKey) => void };
    }) | null;
    canvas?.__viewer?.setBackground(bg);
  }, [bg]);

  useEffect(() => {
    const canvas = canvasRef.current as (HTMLCanvasElement & {
      __viewer?: { setLightMode: (m: LightMode) => void };
    }) | null;
    canvas?.__viewer?.setLightMode(light);
  }, [light]);

  const callView = (mode: 'front' | 'side' | 'back' | 'reset') => {
    const canvas = canvasRef.current as (HTMLCanvasElement & {
      __viewer?: { setView: (m: typeof mode) => void };
    }) | null;
    canvas?.__viewer?.setView(mode);
  };

  return (
    <div className={`showcase-viewer ${compact ? 'showcase-viewer--compact' : ''}`}>
      <div className="showcase-viewer__stage" aria-busy={status === 'loading'}>
        <canvas ref={canvasRef} aria-label={`${character.name} interactive 3D preview`} />
        {status === 'loading' && <div className="showcase-viewer__overlay">Loading character…</div>}
        {status === 'error' && (
          <div className="showcase-viewer__overlay showcase-viewer__overlay--error" role="alert">
            {error ?? 'WebGL preview unavailable'}
          </div>
        )}
      </div>
      <div className="showcase-viewer__controls">
        <div className="showcase-viewer__meta">
          <p className="showcase-viewer__name">{character.name}</p>
          <p className="showcase-viewer__sub">
            Animation: <strong>{action}</strong> · Expression: <strong>{expression}</strong>
          </p>
        </div>
        <label className="showcase-field">
          <span>Character</span>
          <select
            value={presetId}
            onChange={(e) => setPresetId(e.target.value)}
            aria-label="Switch character"
          >
            {SHOWCASE_CHARACTERS.map((c) => (
              <option key={c.presetId} value={c.presetId}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="showcase-field">
          <span>Animation</span>
          <select
            value={action}
            onChange={(e) => setAction(e.target.value as Action)}
            aria-label="Play animation clip"
          >
            {clips.map((c) => (
              <option key={c.id} value={c.action}>
                {c.action}
              </option>
            ))}
          </select>
        </label>
        <label className="showcase-field">
          <span>Expression</span>
          <select
            value={expression}
            onChange={(e) => setExpression(e.target.value as Expression)}
            aria-label="Set facial expression"
          >
            {SHOWCASE_EXPRESSIONS.map((expr) => (
              <option key={expr} value={expr}>
                {expr}
              </option>
            ))}
          </select>
        </label>
        <label className="showcase-field">
          <span>Lighting</span>
          <select
            value={light}
            onChange={(e) => setLight(e.target.value as LightMode)}
            aria-label="Change lighting"
          >
            <option value="day">Day</option>
            <option value="night">Night</option>
          </select>
        </label>
        <label className="showcase-field">
          <span>Background</span>
          <select
            value={bg}
            onChange={(e) => setBg(e.target.value as BgKey)}
            aria-label="Change background"
          >
            {Object.keys(BACKGROUNDS).map((key) => (
              <option key={key} value={key}>
                {key}
              </option>
            ))}
          </select>
        </label>
        <div className="showcase-viewer__buttons" role="group" aria-label="Camera views">
          <button type="button" onClick={() => callView('front')}>
            Front
          </button>
          <button type="button" onClick={() => callView('side')}>
            Side
          </button>
          <button type="button" onClick={() => callView('back')}>
            Back
          </button>
          <button type="button" onClick={() => callView('reset')}>
            Reset camera
          </button>
          <button type="button" onClick={() => setAction('idle')}>
            Play idle
          </button>
        </div>
        <p className="showcase-viewer__hint">
          Drag to orbit · Scroll to zoom · Right-drag to pan. Procedural character from the live
          engine — not a static placeholder.
        </p>
      </div>
    </div>
  );
}
