import * as THREE from 'three';
import {
  CHARACTER_PRESETS,
  createCharacter,
  definitionToInstance,
  createDefinitionFromPreset,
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
scene.background = new THREE.Color('#0b1c33');
scene.fog = new THREE.Fog('#0b1c33', 12, 28);

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
camera.position.set(0, 2.4, 6.4);
camera.lookAt(0, 1.2, 0);

const hemi = new THREE.HemisphereLight(0xc5e4ff, 0x2a3a28, 0.95);
scene.add(hemi);
const key = new THREE.DirectionalLight(0xfff1d6, 1.55);
key.position.set(4.5, 9, 5);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
scene.add(key);
const fill = new THREE.DirectionalLight(0x6ec8ff, 0.55);
fill.position.set(-5, 3, -2);
scene.add(fill);
const rim = new THREE.DirectionalLight(0xffc978, 0.35);
rim.position.set(-2, 4, -6);
scene.add(rim);

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(8, 64),
  new THREE.MeshStandardMaterial({ color: '#163528', roughness: 0.92 }),
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

function addTree(x: number, z: number, scale = 1) {
  const group = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12 * scale, 0.16 * scale, 1.4 * scale, 10),
    new THREE.MeshStandardMaterial({ color: '#5b3a1e', roughness: 0.85 }),
  );
  trunk.position.y = 0.7 * scale;
  trunk.castShadow = true;
  group.add(trunk);
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.85 * scale, 16, 12),
    new THREE.MeshStandardMaterial({ color: '#2f7a45', roughness: 0.7 }),
  );
  canopy.position.y = 1.7 * scale;
  canopy.castShadow = true;
  group.add(canopy);
  group.position.set(x, 0, z);
  scene.add(group);
}

addTree(-3.2, -2.2, 1.1);
addTree(3.4, -1.8, 0.95);
addTree(-2.4, 2.6, 0.8);
addTree(2.8, 2.2, 1.05);

const rigs: ReturnType<typeof createCharacter>[] = [];
let raf = 0;
let t0 = performance.now();

function clearRigs() {
  for (const r of rigs) {
    scene.remove(r.root);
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

function makeInstance(presetId: string, expression: string, action: string, pos: { x: number; y: number; z: number }) {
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
  camera.position.set(0, 2.2, 5.6);
  camera.lookAt(0, 1.15, 0);
  t0 = performance.now();
  for (let i = 0; i < 12; i += 1) {
    rig.update(i * 0.04);
    renderer.render(scene, camera);
  }
}

async function loadHeroDuo() {
  clearRigs();
  const elephant = makeInstance('preset_elephant', 'happy', 'wave', { x: -1.35, y: 0, z: 0.2 });
  const monkey = makeInstance('preset_monkey', 'laughing', 'dance', { x: 1.45, y: 0, z: 0.4 });
  scene.add(elephant.root, monkey.root);
  rigs.push(elephant, monkey);
  camera.position.set(0.2, 2.6, 7.2);
  camera.lookAt(0, 1.2, 0);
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
