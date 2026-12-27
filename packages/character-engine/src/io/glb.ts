import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { CharacterRig } from '../rig.js';

export interface GlbImportResult {
  root: THREE.Group;
  animations: THREE.AnimationClip[];
  box: { width: number; height: number; depth: number };
  source: 'imported';
}

export async function importGlb(buffer: ArrayBuffer): Promise<GlbImportResult> {
  if (buffer.byteLength > 25_000_000) {
    throw new Error('GLB exceeds 25MB size limit');
  }
  const loader = new GLTFLoader();
  const gltf = await loader.parseAsync(buffer, '');
  const box3 = new THREE.Box3().setFromObject(gltf.scene);
  const size = new THREE.Vector3();
  box3.getSize(size);
  return {
    root: gltf.scene,
    animations: gltf.animations ?? [],
    box: { width: size.x, height: size.y, depth: size.z },
    source: 'imported',
  };
}

export async function exportRigToGlb(rig: CharacterRig): Promise<ArrayBuffer> {
  const exporter = new GLTFExporter();
  const result = await exporter.parseAsync(rig.root, {
    binary: true,
    onlyVisible: true,
  });
  if (result instanceof ArrayBuffer) return result;
  throw new Error('GLB export did not produce binary output');
}

export function validateGlbMagic(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 4) return false;
  const view = new Uint8Array(buffer, 0, 4);
  return view[0] === 0x67 && view[1] === 0x6c && view[2] === 0x54 && view[3] === 0x46; // glTF
}
