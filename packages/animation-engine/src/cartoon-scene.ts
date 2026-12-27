import * as THREE from 'three';
import type { CameraConfig, LightingConfig } from '@cartoon/shared-types';
import { CameraController } from './camera-controller.js';
import { applyLighting } from './lighting.js';

export interface CartoonSceneOptions {
  width: number;
  height: number;
  camera?: CameraConfig;
  lighting?: LightingConfig;
  background?: string;
  canvas?: HTMLCanvasElement;
  antialias?: boolean;
}

export class CartoonScene {
  readonly scene: THREE.Scene;
  readonly renderer: THREE.WebGLRenderer;
  readonly cameraController: CameraController;
  private lights: THREE.Object3D[] = [];
  private disposed = false;

  constructor(private readonly options: CartoonSceneOptions) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(options.background ?? '#87ceeb');

    const aspect = options.width / Math.max(1, options.height);
    this.cameraController = new CameraController(
      options.camera ?? {
        type: 'perspective',
        position: { x: 8, y: 6, z: 12 },
        lookAt: { x: 0, y: 1, z: 0 },
        fov: 45,
        near: 0.1,
        far: 500,
        keyframes: [],
      },
      aspect,
    );

    this.renderer = new THREE.WebGLRenderer({
      canvas: options.canvas,
      antialias: options.antialias ?? true,
      preserveDrawingBuffer: true,
      alpha: false,
    });
    this.renderer.setSize(options.width, options.height, false);
    this.renderer.setPixelRatio(1); // deterministic frames
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    if (options.lighting) {
      this.lights = applyLighting(this.scene, options.lighting);
    }
  }

  setBackground(color: string): void {
    this.scene.background = new THREE.Color(color);
  }

  add(object: THREE.Object3D): void {
    this.scene.add(object);
  }

  remove(object: THREE.Object3D): void {
    this.scene.remove(object);
  }

  resize(width: number, height: number): void {
    this.renderer.setSize(width, height, false);
    this.cameraController.setAspect(width / Math.max(1, height));
  }

  /** Deterministic evaluation at absolute film time (seconds). */
  update(timeSeconds: number): void {
    this.cameraController.update(timeSeconds);
  }

  render(): void {
    this.renderer.render(this.scene, this.cameraController.camera);
  }

  captureDataUrl(): string {
    this.render();
    return this.renderer.domElement.toDataURL('image/png');
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    for (const light of this.lights) {
      this.scene.remove(light);
    }
    this.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      if (mesh.material) {
        if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
        else mesh.material.dispose();
      }
    });
    this.renderer.dispose();
  }
}
