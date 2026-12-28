import * as THREE from 'three';
import {
  CHARACTER_PRESETS,
  createCharacter,
  createDefinitionFromPreset,
  createStudioGround,
  createStudioLights,
  definitionToInstance,
  listAnimationClips,
} from '../packages/character-engine/src/index.ts';
import { createId, nowIso } from '../packages/project-core/src/id.ts';

declare global {
  interface Window {
    __SHOWCASE__?: {
      loadPreset: (presetId: string, expression?: string, action?: string) => Promise<void>;
      loadHeroDuo: () => Promise<void>;
      ready: boolean;
      presets: string[];
    };
  }
}

const canvas = document.getElementById('c') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(1);
renderer.setSize(800, 800, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
createStudioLights(scene, 'neutral');
scene.add(createStudioGround());

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
camera.position.set(0, 2.2, 5.8);
camera.lookAt(0, 1.15, 0);

const rigs: ReturnType<typeof createCharacter>[] = [];
let raf = 0;
let t0 = performance.now();

function clearRigs() {
  for (const r of rigs) {
    scene.remove(r.root);
    r.dispose();
  }
  rigs.length = 0;
}

function tick(now: number) {
  const t = (now - t0) / 1000;
  for (const r of rigs) r.update(t);
  renderer.render(scene, camera);
  raf = requestAnimationFrame(tick);
}
raf = requestAnimationFrame(tick);

function makeInstance(
  presetId: string,
  expression: string,
  action: string,
  pos: { x: number; y: number; z: number },
) {
  const def = createDefinitionFromPreset(presetId, {
    id: createId('char'),
    createdAt: nowIso(),
    updatedAt: nowIso(),
  });
  const instance = definitionToInstance(def, {
    id: def.id,
    action: action as never,
    expression: expression as never,
    position: pos,
  });
  const rig = createCharacter(instance);
  rig.setExpression(expression as never);
  const clip = listAnimationClips(def.kind).find((c) => c.action === action);
  rig.setAction(action as never, 0, clip?.duration ?? 2);
  return rig;
}

async function loadPreset(presetId: string, expression = 'happy', action = 'idle') {
  clearRigs();
  const rig = makeInstance(presetId, expression, action, { x: 0, y: 0, z: 0 });
  scene.add(rig.root);
  rigs.push(rig);
  // Frame taller characters
  const kind = CHARACTER_PRESETS.find((p) => p.id === presetId)?.kind;
  const camZ = kind === 'giraffe' ? 7.2 : kind === 'elephant' ? 6.5 : 5.6;
  const lookY = kind === 'giraffe' ? 1.8 : 1.2;
  camera.position.set(0, lookY + 1.0, camZ);
  camera.lookAt(0, lookY, 0);
  t0 = performance.now();
  for (let i = 0; i < 12; i += 1) {
    rig.update(i * 0.04);
    renderer.render(scene, camera);
  }
}

async function loadHeroDuo() {
  clearRigs();
  const elephant = makeInstance('preset_elephant', 'happy', 'wave', { x: -1.4, y: 0, z: 0.2 });
  const monkey = makeInstance('preset_monkey', 'laughing', 'dance', { x: 1.5, y: 0, z: 0.35 });
  scene.add(elephant.root, monkey.root);
  rigs.push(elephant, monkey);
  camera.position.set(0.2, 2.5, 7.5);
  camera.lookAt(0, 1.25, 0);
  t0 = performance.now();
  for (let i = 0; i < 16; i += 1) {
    elephant.update(i * 0.05);
    monkey.update(i * 0.05);
    renderer.render(scene, camera);
  }
}

window.__SHOWCASE__ = {
  ready: true,
  loadPreset,
  loadHeroDuo,
  presets: CHARACTER_PRESETS.map((p) => p.id),
};

await loadHeroDuo();
renderer.render(scene, camera);
void raf;
