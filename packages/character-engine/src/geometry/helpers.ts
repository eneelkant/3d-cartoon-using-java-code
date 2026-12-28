import * as THREE from 'three';
import { mat, softMat, glossyMat } from '../materials.js';

export function shadow(mesh: THREE.Mesh): THREE.Mesh {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function limbCapsule(
  radius: number,
  length: number,
  material: THREE.Material,
  segs = 10,
): THREE.Mesh {
  return shadow(new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 6, segs), material));
}

export function paw(
  material: THREE.Material,
  scale = 1,
): THREE.Mesh {
  const mesh = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.09 * scale, 12, 10), material));
  mesh.scale.set(1.2, 0.55, 1.35);
  return mesh;
}

export function footHuman(material: THREE.Material, scale = 1): THREE.Mesh {
  const mesh = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14 * scale, 0.07 * scale, 0.26 * scale), material));
  return mesh;
}

export function handHuman(material: THREE.Material, scale = 1): THREE.Mesh {
  return shadow(new THREE.Mesh(new THREE.SphereGeometry(0.07 * scale, 10, 8), material));
}

/** Lathe-based soft ear / petal shape in XZ, tip along +Y. */
export function earLeaf(width: number, height: number, material: THREE.Material): THREE.Mesh {
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(width * 0.55, height * 0.15),
    new THREE.Vector2(width * 0.7, height * 0.45),
    new THREE.Vector2(width * 0.35, height * 0.85),
    new THREE.Vector2(0.01, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 12);
  const mesh = shadow(new THREE.Mesh(geo, material));
  return mesh;
}

export function triangleEar(size: number, material: THREE.Material): THREE.Mesh {
  const mesh = shadow(new THREE.Mesh(new THREE.ConeGeometry(size * 0.55, size, 3), material));
  return mesh;
}

export function attachCartoonFace(
  leftEye: THREE.Mesh,
  rightEye: THREE.Mesh,
  leftBrow: THREE.Mesh,
  rightBrow: THREE.Mesh,
  mouth: THREE.Mesh,
  head: THREE.Group,
  opts: {
    eyeColor: string;
    eyeY: number;
    eyeZ: number;
    eyeSpread: number;
    eyeRadius?: number;
    mouthY: number;
    mouthZ: number;
    browColor?: string;
    style?: 'toon' | 'standard';
  },
): void {
  const style = opts.style ?? 'toon';
  const r = opts.eyeRadius ?? 0.085;
  const sclera = softMat('#ffffff');
  const pupil = mat(opts.eyeColor, style);
  const glint = glossyMat('#ffffff');

  const eyeGeo = new THREE.SphereGeometry(r, 18, 14);
  leftEye.geometry = eyeGeo;
  rightEye.geometry = eyeGeo.clone();
  leftEye.material = sclera;
  rightEye.material = sclera;
  leftEye.position.set(-opts.eyeSpread, opts.eyeY, opts.eyeZ);
  rightEye.position.set(opts.eyeSpread, opts.eyeY, opts.eyeZ);
  head.add(leftEye, rightEye);

  for (const eye of [leftEye, rightEye]) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(r * 0.52, 12, 10), pupil);
    p.position.set(0, 0, r * 0.55);
    eye.add(p);
    const g = new THREE.Mesh(new THREE.SphereGeometry(r * 0.16, 8, 8), glint);
    g.position.set(r * 0.2, r * 0.25, r * 0.88);
    eye.add(g);
    // simple eyelid (upper)
    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(r * 1.05, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.45),
      softMat('#f5e6d3'),
    );
    lid.name = 'eyelid';
    lid.rotation.x = -0.15;
    lid.position.y = r * 0.15;
    eye.add(lid);
  }

  leftBrow.geometry = new THREE.CapsuleGeometry(0.012, 0.08, 2, 6);
  rightBrow.geometry = leftBrow.geometry.clone();
  const browMat = mat(opts.browColor ?? '#2a1a12', style);
  leftBrow.material = browMat;
  rightBrow.material = browMat;
  leftBrow.position.set(-opts.eyeSpread, opts.eyeY + r * 1.35, opts.eyeZ + 0.02);
  rightBrow.position.set(opts.eyeSpread, opts.eyeY + r * 1.35, opts.eyeZ + 0.02);
  leftBrow.rotation.z = 0.15;
  rightBrow.rotation.z = -0.15;
  head.add(leftBrow, rightBrow);

  mouth.geometry = new THREE.CapsuleGeometry(0.035, 0.02, 4, 8);
  mouth.material = mat('#8b3a3a', style);
  mouth.position.set(0, opts.mouthY, opts.mouthZ);
  head.add(mouth);
}

export function whiskers(parent: THREE.Object3D, y: number, z: number, color = '#222222'): void {
  const m = mat(color);
  for (const side of [-1, 1]) {
    for (const dy of [-0.04, 0, 0.04]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.28, 4), m);
      w.rotation.z = side * (Math.PI / 2);
      w.rotation.y = side * 0.25;
      w.position.set(side * 0.22, y + dy, z);
      parent.add(w);
    }
  }
}

export function curvedTail(
  segments: number,
  radius: number,
  length: number,
  material: THREE.Material,
  curl = 0.35,
): THREE.Group {
  const g = new THREE.Group();
  let cursor = new THREE.Object3D();
  g.add(cursor);
  const segLen = length / segments;
  for (let i = 0; i < segments; i += 1) {
    const r = radius * (1 - i * 0.08);
    const mesh = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(r, segLen * 0.7, 4, 8), material));
    mesh.position.y = segLen * 0.5;
    cursor.add(mesh);
    const next = new THREE.Object3D();
    next.position.y = segLen;
    next.rotation.x = curl;
    cursor.add(next);
    cursor = next;
  }
  return g;
}
