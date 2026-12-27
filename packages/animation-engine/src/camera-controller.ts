import * as THREE from 'three';
import type { CameraConfig, CameraKeyframe, Vec3 } from '@cartoon/shared-types';
import { applyEasing } from '@cartoon/timeline-engine';

function vec(v: Vec3): THREE.Vector3 {
  return new THREE.Vector3(v.x, v.y, v.z);
}

function lerpVec(a: Vec3, b: Vec3, t: number): THREE.Vector3 {
  return new THREE.Vector3(
    a.x + (b.x - a.x) * t,
    a.y + (b.y - a.y) * t,
    a.z + (b.z - a.z) * t,
  );
}

export class CameraController {
  readonly camera: THREE.PerspectiveCamera | THREE.OrthographicCamera;

  constructor(
    private readonly config: CameraConfig,
    aspect: number,
  ) {
    if (config.type === 'orthographic') {
      const frustum = 8;
      this.camera = new THREE.OrthographicCamera(
        -frustum * aspect,
        frustum * aspect,
        frustum,
        -frustum,
        config.near,
        config.far,
      );
    } else {
      this.camera = new THREE.PerspectiveCamera(config.fov, aspect, config.near, config.far);
    }
    this.camera.position.copy(vec(config.position));
    this.camera.lookAt(vec(config.lookAt));
  }

  update(time: number): void {
    const keys = this.config.keyframes;
    if (!keys.length) {
      this.camera.position.copy(vec(this.config.position));
      this.camera.lookAt(vec(this.config.lookAt));
      return;
    }

    const sample = sampleCamera(keys, time);
    this.camera.position.copy(sample.position);
    this.camera.lookAt(sample.lookAt);
    if (this.camera instanceof THREE.PerspectiveCamera && sample.fov) {
      this.camera.fov = sample.fov;
      this.camera.updateProjectionMatrix();
    }
  }

  setAspect(aspect: number): void {
    if (this.camera instanceof THREE.PerspectiveCamera) {
      this.camera.aspect = aspect;
      this.camera.updateProjectionMatrix();
    } else {
      const frustum = 8;
      this.camera.left = -frustum * aspect;
      this.camera.right = frustum * aspect;
      this.camera.top = frustum;
      this.camera.bottom = -frustum;
      this.camera.updateProjectionMatrix();
    }
  }

  /** Dolly along view direction. */
  dolly(distance: number): void {
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    this.camera.position.addScaledVector(dir, distance);
  }

  pan(dx: number, dy: number): void {
    this.camera.position.x += dx;
    this.camera.position.y += dy;
  }

  orbit(azimuth: number, polar: number, target: Vec3, radius: number): void {
    const t = vec(target);
    this.camera.position.set(
      t.x + radius * Math.sin(azimuth) * Math.cos(polar),
      t.y + radius * Math.sin(polar),
      t.z + radius * Math.cos(azimuth) * Math.cos(polar),
    );
    this.camera.lookAt(t);
  }

  zoom(factor: number): void {
    if (this.camera instanceof THREE.PerspectiveCamera) {
      this.camera.fov = THREE.MathUtils.clamp(this.camera.fov / factor, 15, 90);
      this.camera.updateProjectionMatrix();
    } else {
      this.camera.zoom = THREE.MathUtils.clamp(this.camera.zoom * factor, 0.2, 8);
      this.camera.updateProjectionMatrix();
    }
  }
}

function sampleCamera(
  keys: CameraKeyframe[],
  time: number,
): { position: THREE.Vector3; lookAt: THREE.Vector3; fov?: number } {
  const sorted = [...keys].sort((a, b) => a.time - b.time);
  const first = sorted[0]!;
  const last = sorted[sorted.length - 1]!;
  if (time <= first.time) {
    return { position: vec(first.position), lookAt: vec(first.lookAt), fov: first.fov };
  }
  if (time >= last.time) {
    return { position: vec(last.position), lookAt: vec(last.lookAt), fov: last.fov };
  }
  for (let i = 0; i < sorted.length - 1; i += 1) {
    const a = sorted[i]!;
    const b = sorted[i + 1]!;
    if (time >= a.time && time <= b.time) {
      const t = applyEasing((time - a.time) / (b.time - a.time || 1), 'easeInOutCubic');
      return {
        position: lerpVec(a.position, b.position, t),
        lookAt: lerpVec(a.lookAt, b.lookAt, t),
        fov: a.fov && b.fov ? a.fov + (b.fov - a.fov) * t : a.fov ?? b.fov,
      };
    }
  }
  return { position: vec(last.position), lookAt: vec(last.lookAt), fov: last.fov };
}
