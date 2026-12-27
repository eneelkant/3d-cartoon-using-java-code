import * as THREE from 'three';
import type { LightingConfig } from '@cartoon/shared-types';

export function applyLighting(scene: THREE.Scene, config: LightingConfig): THREE.Object3D[] {
  const created: THREE.Object3D[] = [];
  const ambient = new THREE.AmbientLight(config.ambient.color, config.ambient.intensity);
  scene.add(ambient);
  created.push(ambient);

  for (const light of config.lights) {
    let obj: THREE.Light;
    switch (light.type) {
      case 'directional': {
        const dir = new THREE.DirectionalLight(light.color, light.intensity);
        if (light.position) dir.position.set(light.position.x, light.position.y, light.position.z);
        if (light.target) dir.target.position.set(light.target.x, light.target.y, light.target.z);
        dir.castShadow = light.castShadow && config.shadows;
        if (dir.castShadow) {
          dir.shadow.mapSize.set(2048, 2048);
          dir.shadow.camera.near = 0.5;
          dir.shadow.camera.far = 80;
          dir.shadow.camera.left = -20;
          dir.shadow.camera.right = 20;
          dir.shadow.camera.top = 20;
          dir.shadow.camera.bottom = -20;
          dir.shadow.bias = -0.0001;
        }
        obj = dir;
        break;
      }
      case 'point': {
        const point = new THREE.PointLight(
          light.color,
          light.intensity,
          light.distance ?? 40,
        );
        if (light.position) point.position.set(light.position.x, light.position.y, light.position.z);
        point.castShadow = light.castShadow && config.shadows;
        obj = point;
        break;
      }
      case 'spot': {
        const spot = new THREE.SpotLight(
          light.color,
          light.intensity,
          light.distance ?? 50,
          light.angle ?? Math.PI / 6,
          light.penumbra ?? 0.3,
        );
        if (light.position) spot.position.set(light.position.x, light.position.y, light.position.z);
        spot.castShadow = light.castShadow && config.shadows;
        obj = spot;
        break;
      }
      default: {
        obj = new THREE.AmbientLight(light.color, light.intensity);
      }
    }
    scene.add(obj);
    created.push(obj);
  }

  if (config.fog?.enabled) {
    scene.fog = new THREE.Fog(config.fog.color, config.fog.near, config.fog.far);
  }

  return created;
}
