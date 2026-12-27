import * as THREE from 'three';

export function toonMaterial(color: string): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({ color });
}

export function standardMaterial(color: string): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.55,
    metalness: 0.04,
    envMapIntensity: 0.35,
  });
}

/** Soft cartoon plastic look — preferred for showcase lighting. */
export function cartoonMaterial(color: string): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.42,
    metalness: 0.02,
  });
}

export function mat(color: string, style: 'toon' | 'standard' = 'toon'): THREE.Material {
  // Prefer lit standard materials so directional/hemi lights read on surfaces.
  return style === 'toon' ? cartoonMaterial(color) : standardMaterial(color);
}
