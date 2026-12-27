import * as THREE from 'three';

export function toonMaterial(color: string): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({ color });
}

export function standardMaterial(color: string): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.65, metalness: 0.05 });
}

export function mat(color: string, style: 'toon' | 'standard' = 'toon'): THREE.Material {
  return style === 'toon' ? toonMaterial(color) : standardMaterial(color);
}
