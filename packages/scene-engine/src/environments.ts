import * as THREE from 'three';
import type { EnvironmentKind, Prop, StylePresetId } from '@cartoon/shared-types';
import { getStylePreset } from './styles.js';

function ground(color: string, size = 60): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(size / 2, 48),
    new THREE.MeshStandardMaterial({ color, roughness: 0.95 }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  return mesh;
}

function tree(x: number, z: number, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15 * scale, 0.2 * scale, 1.4 * scale, 8),
    new THREE.MeshStandardMaterial({ color: '#6b3f1d' }),
  );
  trunk.position.y = 0.7 * scale;
  trunk.castShadow = true;
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.9 * scale, 12, 10),
    new THREE.MeshToonMaterial({ color: '#2f9e44' }),
  );
  canopy.position.y = 1.8 * scale;
  canopy.castShadow = true;
  g.add(trunk, canopy);
  g.position.set(x, 0, z);
  return g;
}

export class BreakableBridge {
  readonly group = new THREE.Group();
  private readonly planks: THREE.Mesh[] = [];
  private readonly breakAt?: number;
  private broken = false;

  constructor(prop: Prop) {
    this.breakAt = prop.breakAt;
    const color = prop.color ?? '#8b5a2b';
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.85 });
    for (let i = 0; i < 8; i += 1) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 2.2), mat.clone());
      plank.position.set(-3.15 + i * 0.9, 0.4, 0);
      plank.castShadow = true;
      plank.receiveShadow = true;
      this.planks.push(plank);
      this.group.add(plank);
    }
    for (const x of [-3.5, 3.5]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 1.2, 8),
        new THREE.MeshStandardMaterial({ color: '#5c3a1a' }),
      );
      post.position.set(x, 0.9, 1);
      this.group.add(post);
      const post2 = post.clone();
      post2.position.z = -1;
      this.group.add(post2);
    }
    this.group.position.set(prop.position.x, prop.position.y, prop.position.z);
    this.group.rotation.set(prop.rotation.x, prop.rotation.y, prop.rotation.z);
    this.group.scale.set(prop.scale.x, prop.scale.y, prop.scale.z);
  }

  update(time: number): void {
    if (this.breakAt === undefined || this.broken || time < this.breakAt) return;
    this.broken = true;
    this.planks.forEach((plank, i) => {
      plank.position.y -= 0.2 + i * 0.05;
      plank.rotation.z = (i % 2 === 0 ? -1 : 1) * (0.4 + i * 0.08);
      plank.rotation.x = (i % 3) * 0.2;
    });
  }
}

export function buildEnvironment(
  kind: EnvironmentKind,
  styleId: StylePresetId = 'classicCartoon',
): { root: THREE.Group; bridges: BreakableBridge[] } {
  const style = getStylePreset(styleId);
  const root = new THREE.Group();
  const bridges: BreakableBridge[] = [];

  switch (kind) {
    case 'jungle':
    case 'river': {
      root.add(ground('#3f7d3a'));
      const water = new THREE.Mesh(
        new THREE.PlaneGeometry(18, 8),
        new THREE.MeshStandardMaterial({
          color: '#2a9dcf',
          transparent: true,
          opacity: 0.85,
          roughness: 0.2,
          metalness: 0.1,
        }),
      );
      water.rotation.x = -Math.PI / 2;
      water.position.set(0, 0.05, 0);
      root.add(water);
      for (let i = 0; i < 14; i += 1) {
        const side = i % 2 === 0 ? -1 : 1;
        root.add(tree(side * (5 + (i % 5)), -6 + i * 1.1, 0.8 + (i % 3) * 0.2));
      }
      break;
    }
    case 'city': {
      root.add(ground('#6b7280', 80));
      for (let i = 0; i < 10; i += 1) {
        const height = 3 + (i % 5);
        const building = new THREE.Mesh(
          new THREE.BoxGeometry(2 + (i % 3), height, 2),
          new THREE.MeshToonMaterial({ color: i % 2 ? '#94a3b8' : '#64748b' }),
        );
        building.position.set(-12 + i * 2.6, height / 2, -8);
        building.castShadow = true;
        root.add(building);
      }
      break;
    }
    case 'ocean': {
      root.add(ground('#1d4e89', 100));
      const water = new THREE.Mesh(
        new THREE.PlaneGeometry(100, 100),
        new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.25 }),
      );
      water.rotation.x = -Math.PI / 2;
      water.position.y = 0.1;
      root.add(water);
      break;
    }
    case 'studio': {
      root.add(ground('#e5e7eb', 40));
      const backdrop = new THREE.Mesh(
        new THREE.PlaneGeometry(30, 16),
        new THREE.MeshStandardMaterial({ color: style.palette.background }),
      );
      backdrop.position.set(0, 8, -10);
      root.add(backdrop);
      break;
    }
    case 'fantasyForest': {
      root.add(ground('#14532d'));
      for (let i = 0; i < 18; i += 1) {
        root.add(tree(-10 + i * 1.2, -4 - (i % 4), 1 + (i % 2) * 0.4));
      }
      break;
    }
    case 'desert': {
      root.add(ground('#eab308'));
      break;
    }
    case 'mountain': {
      root.add(ground('#78716c'));
      const peak = new THREE.Mesh(
        new THREE.ConeGeometry(6, 10, 5),
        new THREE.MeshStandardMaterial({ color: '#a8a29e' }),
      );
      peak.position.set(-6, 5, -12);
      root.add(peak);
      break;
    }
    case 'grassland': {
      root.add(ground('#65a30d', 80));
      for (let i = 0; i < 6; i += 1) {
        root.add(tree(-14 + i * 5, -10, 0.6 + (i % 2) * 0.2));
      }
      break;
    }
    case 'beach': {
      root.add(ground('#f5d78e', 90));
      const water = new THREE.Mesh(
        new THREE.PlaneGeometry(90, 40),
        new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.3 }),
      );
      water.rotation.x = -Math.PI / 2;
      water.position.set(0, 0.05, -20);
      root.add(water);
      break;
    }
    case 'village': {
      root.add(ground('#a3a3a3', 70));
      for (let i = 0; i < 6; i += 1) {
        const house = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 1.8, 2),
          new THREE.MeshToonMaterial({ color: i % 2 ? '#fbbf24' : '#f87171' }),
        );
        house.position.set(-8 + i * 3.2, 0.9, -6);
        house.castShadow = true;
        root.add(house);
        const roof = new THREE.Mesh(
          new THREE.ConeGeometry(1.8, 1.2, 4),
          new THREE.MeshStandardMaterial({ color: '#7c2d12' }),
        );
        roof.position.set(-8 + i * 3.2, 2.4, -6);
        root.add(roof);
      }
      break;
    }
    case 'indoor': {
      root.add(ground('#d6d3d1', 30));
      const wall = new THREE.Mesh(
        new THREE.PlaneGeometry(28, 12),
        new THREE.MeshStandardMaterial({ color: '#fef3c7' }),
      );
      wall.position.set(0, 6, -8);
      root.add(wall);
      break;
    }
    default:
      root.add(ground(style.palette.background));
  }

  return { root, bridges };
}

export function buildProp(prop: Prop): { object: THREE.Object3D; bridge?: BreakableBridge } {
  if (prop.kind === 'bridge') {
    const bridge = new BreakableBridge(prop);
    return { object: bridge.group, bridge };
  }
  if (prop.kind === 'tree') {
    const t = tree(prop.position.x, prop.position.z, prop.scale.x);
    return { object: t };
  }
  if (prop.kind === 'rock') {
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.6 * prop.scale.x),
      new THREE.MeshStandardMaterial({ color: prop.color ?? '#7c7268' }),
    );
    rock.position.set(prop.position.x, prop.position.y + 0.3, prop.position.z);
    rock.castShadow = true;
    return { object: rock };
  }
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(prop.scale.x, prop.scale.y, prop.scale.z),
    new THREE.MeshStandardMaterial({ color: prop.color ?? '#aaaaaa' }),
  );
  box.position.set(prop.position.x, prop.position.y, prop.position.z);
  return { object: box };
}
