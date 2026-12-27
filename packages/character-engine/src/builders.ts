import * as THREE from 'three';
import type { CharacterAppearance, CharacterKind } from '@cartoon/shared-types';
import { CharacterRig } from './rig.js';
import { mat } from './materials.js';

function addShadow(mesh: THREE.Mesh): THREE.Mesh {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export class ElephantRig extends CharacterRig {
  constructor(id: string, appearance: CharacterAppearance) {
    super(id, 'elephant', appearance);
    const primary = mat(appearance.primaryColor);
    const secondary = mat(appearance.secondaryColor);
    const accent = mat(appearance.accentColor);

    const torso = addShadow(new THREE.Mesh(new THREE.SphereGeometry(1.1, 24, 16), primary));
    torso.scale.set(1.3, 1, 1);
    torso.position.y = 1.2;
    this.body.add(torso);

    for (const x of [-0.55, 0.55]) {
      for (const z of [-0.45, 0.45]) {
        const leg = addShadow(
          new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 1.1, 12), secondary),
        );
        leg.position.set(x, 0.55, z);
        this.body.add(leg);
      }
    }

    const headMesh = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.7, 24, 16), primary));
    headMesh.position.set(0.9, 1.55, 0);
    this.head.position.set(0, 0, 0);
    this.head.add(headMesh);

    for (const side of [-1, 1]) {
      const ear = addShadow(new THREE.Mesh(new THREE.CircleGeometry(0.7, 16), secondary));
      ear.position.set(0.7, 1.7, side * 0.75);
      ear.rotation.y = side * 0.6;
      this.head.add(ear);
    }

    const trunk = addShadow(
      new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 1.2, 12), primary),
    );
    trunk.position.set(1.45, 1.0, 0);
    trunk.rotation.z = 0.6;
    this.head.add(trunk);

    for (const side of [-1, 1]) {
      const tusk = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.45, 8), accent));
      tusk.position.set(1.2, 1.15, side * 0.25);
      tusk.rotation.z = Math.PI;
      this.head.add(tusk);
    }

    this.setupFace(1.35, 1.75, 0.35, appearance);
    this.root.scale.setScalar(appearance.scale);
  }

  private setupFace(x: number, y: number, zSpread: number, appearance: CharacterAppearance): void {
    const eyeMat = mat(appearance.eyeColor);
    const eyeGeo = new THREE.SphereGeometry(0.1, 12, 12);
    this.leftEye.geometry = eyeGeo;
    this.leftEye.material = eyeMat;
    this.rightEye.geometry = eyeGeo.clone();
    this.rightEye.material = eyeMat;
    this.leftEye.position.set(x, y, zSpread);
    this.rightEye.position.set(x, y, -zSpread);
    this.head.add(this.leftEye, this.rightEye);

    this.mouth.geometry = new THREE.TorusGeometry(0.12, 0.03, 8, 16, Math.PI);
    this.mouth.material = mat('#331111');
    this.mouth.position.set(x + 0.15, y - 0.25, 0);
    this.mouth.rotation.y = Math.PI / 2;
    this.head.add(this.mouth);
  }
}

export class MonkeyRig extends CharacterRig {
  constructor(id: string, appearance: CharacterAppearance) {
    super(id, 'monkey', appearance);
    const primary = mat(appearance.primaryColor);
    const face = mat(appearance.accentColor);
    const secondary = mat(appearance.secondaryColor);

    const torso = addShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.55, 6, 12), primary));
    torso.position.y = 1.0;
    this.body.add(torso);

    for (const x of [-0.18, 0.18]) {
      const leg = addShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.35, 4, 8), primary));
      leg.position.set(x, 0.35, 0);
      this.body.add(leg);
    }

    for (const x of [-1, 1]) {
      const arm = addShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.55, 4, 8), primary));
      arm.position.set(x * 0.45, 1.15, 0);
      arm.rotation.z = x * 0.4;
      this.body.add(arm);
    }

    const headMesh = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 16), primary));
    headMesh.position.set(0, 1.7, 0);
    this.head.add(headMesh);
    const muzzle = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), face));
    muzzle.position.set(0, 1.58, 0.25);
    this.head.add(muzzle);

    const tail = addShadow(
      new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.06, 8, 16, Math.PI), secondary),
    );
    tail.position.set(0, 0.9, -0.35);
    tail.rotation.y = Math.PI;
    this.body.add(tail);

    const eyeMat = mat(appearance.eyeColor);
    const eyeGeo = new THREE.SphereGeometry(0.07, 10, 10);
    this.leftEye.geometry = eyeGeo;
    this.rightEye.geometry = eyeGeo.clone();
    this.leftEye.material = eyeMat;
    this.rightEye.material = eyeMat;
    this.leftEye.position.set(-0.12, 1.78, 0.3);
    this.rightEye.position.set(0.12, 1.78, 0.3);
    this.head.add(this.leftEye, this.rightEye);

    this.mouth.geometry = new THREE.SphereGeometry(0.06, 8, 8);
    this.mouth.material = mat('#661122');
    this.mouth.position.set(0, 1.52, 0.4);
    this.head.add(this.mouth);

    this.root.scale.setScalar(appearance.scale);
  }
}

export class GenericAnimalRig extends CharacterRig {
  constructor(
    id: string,
    kind: CharacterKind,
    appearance: CharacterAppearance,
    opts: {
      bodyColor?: string;
      earScale?: number;
      snout?: boolean;
      neckLength?: number;
      bodyScale?: { x: number; y: number; z: number };
    } = {},
  ) {
    super(id, kind, appearance);
    const style = appearance.materialStyle ?? 'toon';
    const primary = mat(opts.bodyColor ?? appearance.primaryColor, style);
    const secondary = mat(appearance.secondaryColor, style);

    const body = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 16), primary));
    body.position.y = 0.9;
    const bs = opts.bodyScale ?? { x: 1.1, y: 0.9, z: 1.3 };
    body.scale.set(bs.x, bs.y, bs.z);
    this.body.add(body);

    if (opts.neckLength) {
      const neck = addShadow(
        new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, opts.neckLength, 10), primary),
      );
      neck.position.set(0, 1.2 + opts.neckLength / 2, 0.2);
      this.head.add(neck);
    }

    const headMesh = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 14), primary));
    headMesh.position.set(0, 1.45 + (opts.neckLength ?? 0), 0.45);
    this.head.add(headMesh);

    for (const x of [-0.25, 0.25]) {
      for (const z of [-0.3, 0.3]) {
        const leg = addShadow(
          new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.7, 8), secondary),
        );
        leg.position.set(x, 0.35, z);
        this.body.add(leg);
      }
    }

    const neck = opts.neckLength ?? 0;
    const earScale = (opts.earScale ?? 0.15) * (appearance.proportions?.earSize ?? 1);
    for (const x of [-1, 1]) {
      const ear = addShadow(new THREE.Mesh(new THREE.SphereGeometry(earScale, 10, 10), primary));
      ear.position.set(x * 0.25, 1.7 + neck, 0.35);
      this.head.add(ear);
    }

    if (opts.snout) {
      const snout = addShadow(
        new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), mat(appearance.accentColor, style)),
      );
      snout.position.set(0, 1.35 + neck, 0.7);
      this.head.add(snout);
    }

    const eyeMat = mat(appearance.eyeColor, style);
    this.leftEye.geometry = new THREE.SphereGeometry(0.06, 8, 8);
    this.rightEye.geometry = this.leftEye.geometry.clone();
    this.leftEye.material = eyeMat;
    this.rightEye.material = eyeMat;
    this.leftEye.position.set(-0.12, 1.52 + neck, 0.72);
    this.rightEye.position.set(0.12, 1.52 + neck, 0.72);
    this.head.add(this.leftEye, this.rightEye);

    this.mouth.geometry = new THREE.SphereGeometry(0.05, 8, 8);
    this.mouth.material = mat('#441111', style);
    this.mouth.position.set(0, 1.3 + neck, 0.78);
    this.head.add(this.mouth);

    this.root.scale.setScalar(appearance.scale);
  }
}

export class HumanRig extends CharacterRig {
  constructor(id: string, appearance: CharacterAppearance) {
    super(id, 'human', appearance);
    const style = appearance.materialStyle ?? 'toon';
    const skin = mat(appearance.primaryColor, style);
    const clothes = mat(appearance.secondaryColor, style);
    const hair = mat(appearance.hairColor ?? appearance.accentColor, style);
    const preset = appearance.humanPreset ?? 'cartoonMan';
    const child = preset === 'cartoonBoy' || preset === 'cartoonGirl' || preset === 'cartoonChild';
    const scaleY = child ? 0.85 : preset === 'cartoonWoman' ? 0.98 : 1;

    const torso = addShadow(
      new THREE.Mesh(new THREE.CapsuleGeometry(0.28, child ? 0.45 : 0.6, 6, 12), clothes),
    );
    torso.position.y = 1.15 * scaleY;
    this.body.add(torso);
    const headMesh = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), skin));
    headMesh.position.y = 1.85 * scaleY;
    this.head.add(headMesh);

    const hairMesh = addShadow(
      new THREE.Mesh(
        new THREE.SphereGeometry(
          preset === 'cartoonWoman' || preset === 'cartoonGirl' ? 0.3 : 0.26,
          12,
          10,
        ),
        hair,
      ),
    );
    hairMesh.position.y = 2.0 * scaleY;
    hairMesh.scale.set(1, preset === 'cartoonWoman' || preset === 'cartoonGirl' ? 1.2 : 0.7, 1);
    this.head.add(hairMesh);

    const leftLegMesh = addShadow(
      new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.45, 4, 8), clothes),
    );
    leftLegMesh.position.set(0, 0.4 * scaleY, 0);
    this.leftLeg.position.set(-0.15, 0, 0);
    this.leftLeg.add(leftLegMesh);
    const rightLegMesh = addShadow(
      new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.45, 4, 8), clothes),
    );
    rightLegMesh.position.set(0, 0.4 * scaleY, 0);
    this.rightLeg.position.set(0.15, 0, 0);
    this.rightLeg.add(rightLegMesh);

    const leftArmMesh = addShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.4, 4, 8), skin));
    this.leftArm.position.set(-0.4, 1.3 * scaleY, 0);
    this.leftArm.add(leftArmMesh);
    const rightArmMesh = addShadow(
      new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.4, 4, 8), skin),
    );
    this.rightArm.position.set(0.4, 1.3 * scaleY, 0);
    this.rightArm.add(rightArmMesh);

    const eyeMat = mat(appearance.eyeColor, style);
    this.leftEye.geometry = new THREE.SphereGeometry(0.05, 8, 8);
    this.rightEye.geometry = this.leftEye.geometry.clone();
    this.leftEye.material = eyeMat;
    this.rightEye.material = eyeMat;
    this.leftEye.position.set(-0.09, 1.9 * scaleY, 0.24);
    this.rightEye.position.set(0.09, 1.9 * scaleY, 0.24);
    this.head.add(this.leftEye, this.rightEye);

    this.leftBrow.geometry = new THREE.BoxGeometry(0.08, 0.015, 0.02);
    this.rightBrow.geometry = this.leftBrow.geometry.clone();
    this.leftBrow.material = mat(appearance.accentColor, style);
    this.rightBrow.material = this.leftBrow.material;
    this.leftBrow.position.set(-0.09, 1.98 * scaleY, 0.24);
    this.rightBrow.position.set(0.09, 1.98 * scaleY, 0.24);
    this.head.add(this.leftBrow, this.rightBrow);

    this.mouth.geometry = new THREE.SphereGeometry(0.04, 8, 8);
    this.mouth.material = mat('#883333', style);
    this.mouth.position.set(0, 1.72 * scaleY, 0.25);
    this.head.add(this.mouth);
    this.root.scale.setScalar(appearance.scale * scaleY);
  }
}

export class RobotRig extends CharacterRig {
  constructor(id: string, appearance: CharacterAppearance) {
    super(id, 'robot', appearance);
    const metal = mat(appearance.primaryColor, 'standard');
    const accent = mat(appearance.secondaryColor, 'standard');
    const body = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.8, 1, 0.5), metal));
    body.position.y = 1.1;
    this.body.add(body);
    const headMesh = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.45), accent));
    headMesh.position.y = 1.85;
    this.head.add(headMesh);
    const eyeMat = mat(appearance.eyeColor);
    this.leftEye.geometry = new THREE.BoxGeometry(0.12, 0.08, 0.05);
    this.rightEye.geometry = this.leftEye.geometry.clone();
    this.leftEye.material = eyeMat;
    this.rightEye.material = eyeMat;
    this.leftEye.position.set(-0.12, 1.9, 0.24);
    this.rightEye.position.set(0.12, 1.9, 0.24);
    this.head.add(this.leftEye, this.rightEye);
    this.mouth.geometry = new THREE.BoxGeometry(0.25, 0.04, 0.04);
    this.mouth.material = eyeMat;
    this.mouth.position.set(0, 1.72, 0.24);
    this.head.add(this.mouth);
    this.root.scale.setScalar(appearance.scale);
  }
}

export class BirdRig extends CharacterRig {
  constructor(id: string, appearance: CharacterAppearance) {
    super(id, 'bird', appearance);
    const primary = mat(appearance.primaryColor);
    const accent = mat(appearance.accentColor);
    const body = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12), primary));
    body.position.y = 1;
    this.body.add(body);
    const headMesh = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), primary));
    headMesh.position.set(0.2, 1.3, 0);
    this.head.add(headMesh);
    const beak = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.25, 8), accent));
    beak.rotation.z = -Math.PI / 2;
    beak.position.set(0.45, 1.25, 0);
    this.head.add(beak);
    for (const side of [-1, 1]) {
      const wing = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), primary));
      wing.scale.set(1.4, 0.3, 0.8);
      wing.position.set(0, 1, side * 0.35);
      this.body.add(wing);
    }
    this.leftEye.geometry = new THREE.SphereGeometry(0.04, 8, 8);
    this.rightEye.geometry = this.leftEye.geometry.clone();
    const eyeMat = mat(appearance.eyeColor);
    this.leftEye.material = eyeMat;
    this.rightEye.material = eyeMat;
    this.leftEye.position.set(0.28, 1.38, 0.12);
    this.rightEye.position.set(0.28, 1.38, -0.12);
    this.head.add(this.leftEye, this.rightEye);
    this.mouth.geometry = new THREE.SphereGeometry(0.02, 6, 6);
    this.mouth.material = accent;
    this.mouth.position.set(0.4, 1.22, 0);
    this.head.add(this.mouth);
    this.root.scale.setScalar(appearance.scale);
  }
}

export class FantasyRig extends CharacterRig {
  constructor(id: string, appearance: CharacterAppearance) {
    super(id, 'fantasy', appearance);
    const primary = mat(appearance.primaryColor);
    const secondary = mat(appearance.secondaryColor);
    const body = addShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 0.7, 6, 12), primary));
    body.position.y = 1.1;
    this.body.add(body);
    const headMesh = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), primary));
    headMesh.position.y = 1.9;
    this.head.add(headMesh);
    for (const x of [-1, 1]) {
      const horn = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.4, 8), secondary));
      horn.position.set(x * 0.2, 2.25, 0);
      this.head.add(horn);
      const wing = addShadow(new THREE.Mesh(new THREE.CircleGeometry(0.55, 12), secondary));
      wing.position.set(x * 0.6, 1.3, -0.1);
      wing.rotation.y = x * 0.8;
      this.body.add(wing);
    }
    const eyeMat = mat(appearance.eyeColor);
    this.leftEye.geometry = new THREE.SphereGeometry(0.07, 8, 8);
    this.rightEye.geometry = this.leftEye.geometry.clone();
    this.leftEye.material = eyeMat;
    this.rightEye.material = eyeMat;
    this.leftEye.position.set(-0.12, 1.95, 0.32);
    this.rightEye.position.set(0.12, 1.95, 0.32);
    this.head.add(this.leftEye, this.rightEye);
    this.mouth.geometry = new THREE.SphereGeometry(0.06, 8, 8);
    this.mouth.material = mat(appearance.accentColor);
    this.mouth.position.set(0, 1.75, 0.35);
    this.head.add(this.mouth);
    this.root.scale.setScalar(appearance.scale);
  }
}
