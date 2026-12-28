import * as THREE from 'three';

export type MaterialStyle = 'toon' | 'standard';

/** Soft velvet / fur-like cartoon body. */
export function softMat(color: string): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.78,
    metalness: 0.02,
  });
}

/** Slightly glossier accent (nose, eyes, horns). */
export function glossyMat(color: string): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.28,
    metalness: 0.08,
  });
}

export function toonMaterial(color: string): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({ color });
}

export function standardMaterial(color: string): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.55,
    metalness: 0.04,
  });
}

/** Prefer soft standard materials so showcase key/fill/rim lights read. */
export function mat(color: string, style: MaterialStyle = 'toon'): THREE.Material {
  return style === 'standard' ? standardMaterial(color) : softMat(color);
}

export function clothMat(color: string): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.88,
    metalness: 0,
  });
}

/** Neutral studio lighting for character catalog / Character Studio. */
export function createStudioLights(scene: THREE.Scene, mode: 'neutral' | 'warm' | 'nature' = 'neutral'): THREE.Group {
  const group = new THREE.Group();
  group.name = 'studioLights';

  if (mode === 'neutral') {
    scene.background = new THREE.Color('#e8eef5');
    scene.fog = new THREE.Fog('#e8eef5', 14, 32);
    const hemi = new THREE.HemisphereLight(0xffffff, 0xb8c4d4, 0.75);
    const key = new THREE.DirectionalLight(0xfff6e8, 1.35);
    key.position.set(4.5, 8, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    const fill = new THREE.DirectionalLight(0xd8e8ff, 0.55);
    fill.position.set(-5, 3, -2);
    const rim = new THREE.DirectionalLight(0xffffff, 0.4);
    rim.position.set(-2, 5, -6);
    group.add(hemi, key, fill, rim);
  } else if (mode === 'warm') {
    scene.background = new THREE.Color('#1a1420');
    scene.fog = new THREE.Fog('#1a1420', 12, 28);
    const hemi = new THREE.HemisphereLight(0xffe0c0, 0x3a2818, 0.55);
    const key = new THREE.DirectionalLight(0xffd0a0, 1.5);
    key.position.set(3, 7, 4);
    key.castShadow = true;
    const fill = new THREE.DirectionalLight(0x8090ff, 0.35);
    fill.position.set(-4, 2, -3);
    const rim = new THREE.DirectionalLight(0xffaa66, 0.55);
    rim.position.set(-1, 4, -5);
    group.add(hemi, key, fill, rim);
  } else {
    scene.background = new THREE.Color('#87b8e0');
    scene.fog = new THREE.Fog('#87b8e0', 16, 40);
    const hemi = new THREE.HemisphereLight(0xd8f0ff, 0x4a7a40, 0.9);
    const key = new THREE.DirectionalLight(0xfff2d0, 1.4);
    key.position.set(5, 10, 3);
    key.castShadow = true;
    const fill = new THREE.DirectionalLight(0xa0d0ff, 0.45);
    fill.position.set(-4, 2, 2);
    group.add(hemi, key, fill);
  }

  scene.add(group);
  return group;
}

export function createStudioGround(color = '#d5dde8'): THREE.Mesh {
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(8, 64),
    new THREE.MeshStandardMaterial({ color, roughness: 0.95, metalness: 0 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.name = 'studioGround';
  return ground;
}
