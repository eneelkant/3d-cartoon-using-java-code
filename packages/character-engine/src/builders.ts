import * as THREE from 'three';
import type { CharacterAppearance, CharacterKind } from '@cartoon/shared-types';
import { CharacterRig } from './rig.js';
import { clothMat, glossyMat, mat, softMat } from './materials.js';
import {
  attachCartoonFace,
  curvedTail,
  earLeaf,
  footHuman,
  handHuman,
  limbCapsule,
  paw,
  shadow,
  triangleEar,
  whiskers,
} from './geometry/helpers.js';

/** Quadruped: front legs on arm groups, rear on leg groups — matches walk/wave cycles. */
function attachQuadLegs(
  rig: CharacterRig,
  material: THREE.Material,
  opts: { hipY?: number; stanceX?: number; stanceZ?: number; radius?: number; length?: number },
): void {
  const hipY = opts.hipY ?? 0.55;
  const sx = opts.stanceX ?? 0.28;
  const sz = opts.stanceZ ?? 0.32;
  const r = opts.radius ?? 0.1;
  const len = opts.length ?? 0.55;

  for (const [group, x, z] of [
    [rig.leftArm, -sx, sz],
    [rig.rightArm, sx, sz],
    [rig.leftLeg, -sx, -sz],
    [rig.rightLeg, sx, -sz],
  ] as const) {
    group.position.set(x, hipY, z);
    const leg = limbCapsule(r, len, material);
    leg.position.y = -len * 0.45;
    group.add(leg);
    const foot = paw(material, 1.1);
    foot.position.y = -len * 0.95;
    group.add(foot);
  }
}

export class ElephantRig extends CharacterRig {
  constructor(id: string, appearance: CharacterAppearance) {
    super(id, 'elephant', appearance);
    const primary = softMat(appearance.primaryColor);
    const secondary = softMat(appearance.secondaryColor);
    const accent = glossyMat(appearance.accentColor);

    const torso = shadow(new THREE.Mesh(new THREE.SphereGeometry(1.05, 36, 28), primary));
    torso.scale.set(1.45, 1.1, 1.25);
    torso.position.set(0, 1.35, 0);
    this.body.add(torso);

    attachQuadLegs(this, secondary, {
      hipY: 0.75,
      stanceX: 0.55,
      stanceZ: 0.5,
      radius: 0.22,
      length: 0.85,
    });

    const headMesh = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.78, 32, 24), primary));
    headMesh.position.set(0, 1.85, 1.05);
    this.head.add(headMesh);

    for (const side of [-1, 1]) {
      const ear = earLeaf(0.85, 1.1, secondary);
      ear.position.set(side * 0.55, 1.85, 0.85);
      ear.rotation.z = side * 0.9;
      ear.rotation.y = side * -0.4;
      ear.scale.set(1, 1, 0.35);
      this.head.add(ear);
    }

    // Segmented trunk in front of the head sphere (head center ~ z=1.05, r≈0.78)
    for (let i = 0; i < 5; i += 1) {
      const seg = shadow(
        new THREE.Mesh(new THREE.CapsuleGeometry(0.16 - i * 0.018, 0.2, 6, 12), primary),
      );
      seg.position.set(0, 1.65 - i * 0.2, 1.85 + i * 0.14);
      seg.rotation.x = 0.45 + i * 0.1;
      this.head.add(seg);
    }

    for (const side of [-1, 1]) {
      const tusk = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.55, 12), accent));
      tusk.position.set(side * 0.32, 1.4, 1.75);
      tusk.rotation.x = Math.PI * 0.85;
      this.head.add(tusk);
    }

    attachCartoonFace(this.leftEye, this.rightEye, this.leftBrow, this.rightBrow, this.mouth, this.head, {
      eyeColor: appearance.eyeColor,
      eyeY: 2.05,
      eyeZ: 1.82,
      eyeSpread: 0.28,
      eyeRadius: 0.11,
      mouthY: 1.6,
      mouthZ: 1.95,
    });

    this.root.scale.setScalar(appearance.scale);
  }
}

export class MonkeyRig extends CharacterRig {
  constructor(id: string, appearance: CharacterAppearance) {
    super(id, 'monkey', appearance);
    const fur = softMat(appearance.primaryColor);
    const face = softMat(appearance.accentColor);
    const secondary = softMat(appearance.secondaryColor);

    const torso = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.5, 8, 16), fur));
    torso.position.y = 1.05;
    this.body.add(torso);

    this.leftLeg.position.set(-0.16, 0.55, 0);
    this.rightLeg.position.set(0.16, 0.55, 0);
    for (const leg of [this.leftLeg, this.rightLeg]) {
      const mesh = limbCapsule(0.09, 0.4, fur);
      mesh.position.y = -0.25;
      leg.add(mesh);
      const foot = paw(fur, 0.9);
      foot.position.y = -0.55;
      leg.add(foot);
    }

    this.leftArm.position.set(-0.4, 1.35, 0);
    this.rightArm.position.set(0.4, 1.35, 0);
    for (const arm of [this.leftArm, this.rightArm]) {
      const mesh = limbCapsule(0.07, 0.55, fur);
      mesh.position.y = -0.2;
      arm.add(mesh);
      const hand = paw(face, 0.75);
      hand.position.y = -0.55;
      arm.add(hand);
    }

    const headMesh = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.38, 28, 20), fur));
    headMesh.position.set(0, 1.78, 0);
    this.head.add(headMesh);
    const muzzle = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 14), face));
    muzzle.scale.set(1.1, 0.85, 1.15);
    muzzle.position.set(0, 1.62, 0.28);
    this.head.add(muzzle);

    for (const side of [-1, 1]) {
      const ear = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), fur));
      ear.position.set(side * 0.34, 1.85, -0.02);
      this.head.add(ear);
    }

    const tail = curvedTail(6, 0.05, 0.9, secondary, 0.45);
    this.tail.position.set(0, 0.95, -0.28);
    this.tail.add(tail);

    attachCartoonFace(this.leftEye, this.rightEye, this.leftBrow, this.rightBrow, this.mouth, this.head, {
      eyeColor: appearance.eyeColor,
      eyeY: 1.88,
      eyeZ: 0.32,
      eyeSpread: 0.13,
      eyeRadius: 0.075,
      mouthY: 1.52,
      mouthZ: 0.42,
    });

    this.root.scale.setScalar(appearance.scale);
  }
}

export class CatRig extends CharacterRig {
  constructor(id: string, appearance: CharacterAppearance) {
    super(id, 'cat', appearance);
    const fur = softMat(appearance.primaryColor);
    const belly = softMat(appearance.secondaryColor);
    const accent = glossyMat(appearance.accentColor);

    const torso = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.55, 8, 16), fur));
    torso.rotation.z = Math.PI / 2;
    torso.position.set(0, 0.85, 0);
    this.body.add(torso);
    const chest = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 14), belly));
    chest.position.set(0, 0.78, 0.18);
    this.body.add(chest);

    attachQuadLegs(this, fur, { hipY: 0.55, stanceX: 0.2, stanceZ: 0.28, radius: 0.07, length: 0.42 });

    const headMesh = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 18), fur));
    headMesh.position.set(0, 1.25, 0.45);
    this.head.add(headMesh);
    for (const side of [-1, 1]) {
      const ear = triangleEar(0.28, fur);
      ear.position.set(side * 0.18, 1.52, 0.4);
      ear.rotation.z = side * 0.15;
      this.head.add(ear);
      const inner = triangleEar(0.16, belly);
      inner.position.set(side * 0.18, 1.48, 0.42);
      this.head.add(inner);
    }
    const muzzle = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 12), belly));
    muzzle.scale.set(1.2, 0.85, 1.1);
    muzzle.position.set(0, 1.15, 0.65);
    this.head.add(muzzle);
    const nose = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), accent));
    nose.position.set(0, 1.18, 0.76);
    this.head.add(nose);
    whiskers(this.head, 1.14, 0.68);

    const tail = curvedTail(7, 0.045, 0.85, fur, 0.4);
    this.tail.position.set(0, 0.85, -0.45);
    this.tail.add(tail);

    attachCartoonFace(this.leftEye, this.rightEye, this.leftBrow, this.rightBrow, this.mouth, this.head, {
      eyeColor: appearance.eyeColor,
      eyeY: 1.32,
      eyeZ: 0.68,
      eyeSpread: 0.12,
      eyeRadius: 0.07,
      mouthY: 1.08,
      mouthZ: 0.72,
    });

    this.root.scale.setScalar(appearance.scale);
  }
}

export class DogRig extends CharacterRig {
  constructor(id: string, appearance: CharacterAppearance) {
    super(id, 'dog', appearance);
    const fur = softMat(appearance.primaryColor);
    const belly = softMat(appearance.secondaryColor);
    const noseMat = glossyMat(appearance.accentColor);

    const torso = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.6, 8, 16), fur));
    torso.rotation.z = Math.PI / 2;
    torso.position.set(0, 0.9, 0);
    this.body.add(torso);

    attachQuadLegs(this, fur, { hipY: 0.58, stanceX: 0.24, stanceZ: 0.32, radius: 0.085, length: 0.48 });

    const headMesh = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 18), fur));
    headMesh.position.set(0, 1.3, 0.5);
    this.head.add(headMesh);
    const muzzle = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.22, 6, 12), belly));
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, 1.15, 0.78);
    this.head.add(muzzle);
    const nose = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), noseMat));
    nose.position.set(0, 1.18, 0.98);
    this.head.add(nose);

    for (const side of [-1, 1]) {
      const ear = earLeaf(0.22, 0.4, fur);
      ear.position.set(side * 0.28, 1.45, 0.4);
      ear.rotation.z = side * 0.5;
      ear.rotation.x = 0.4;
      ear.scale.set(1, 1, 0.25);
      this.head.add(ear);
    }

    const tail = curvedTail(5, 0.05, 0.55, fur, 0.25);
    this.tail.position.set(0, 0.95, -0.5);
    this.tail.rotation.x = -0.6;
    this.tail.add(tail);

    attachCartoonFace(this.leftEye, this.rightEye, this.leftBrow, this.rightBrow, this.mouth, this.head, {
      eyeColor: appearance.eyeColor,
      eyeY: 1.38,
      eyeZ: 0.72,
      eyeSpread: 0.14,
      eyeRadius: 0.07,
      mouthY: 1.05,
      mouthZ: 0.9,
    });

    this.root.scale.setScalar(appearance.scale);
  }
}

export class BearRig extends CharacterRig {
  constructor(id: string, appearance: CharacterAppearance) {
    super(id, 'bear', appearance);
    const fur = softMat(appearance.primaryColor);
    const snout = softMat(appearance.accentColor);

    const torso = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.7, 28, 20), fur));
    torso.scale.set(1.2, 1.05, 1.15);
    torso.position.set(0, 1.05, 0);
    this.body.add(torso);

    attachQuadLegs(this, fur, { hipY: 0.55, stanceX: 0.32, stanceZ: 0.3, radius: 0.12, length: 0.5 });

    const headMesh = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 18), fur));
    headMesh.position.set(0, 1.65, 0.55);
    this.head.add(headMesh);
    for (const side of [-1, 1]) {
      const ear = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), fur));
      ear.position.set(side * 0.28, 1.95, 0.45);
      this.head.add(ear);
    }
    const muzzle = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), snout));
    muzzle.position.set(0, 1.5, 0.85);
    this.head.add(muzzle);
    const nose = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), glossyMat('#1a1a1a')));
    nose.position.set(0, 1.55, 1.0);
    this.head.add(nose);

    const stub = curvedTail(2, 0.06, 0.2, fur, 0.1);
    this.tail.position.set(0, 0.95, -0.55);
    this.tail.add(stub);

    attachCartoonFace(this.leftEye, this.rightEye, this.leftBrow, this.rightBrow, this.mouth, this.head, {
      eyeColor: appearance.eyeColor,
      eyeY: 1.75,
      eyeZ: 0.85,
      eyeSpread: 0.15,
      eyeRadius: 0.075,
      mouthY: 1.4,
      mouthZ: 0.95,
    });

    this.root.scale.setScalar(appearance.scale);
  }
}

export class GiraffeRig extends CharacterRig {
  constructor(id: string, appearance: CharacterAppearance) {
    super(id, 'giraffe', appearance);
    const fur = softMat(appearance.primaryColor);
    const spots = softMat(appearance.secondaryColor);
    const accent = softMat(appearance.accentColor);

    const torso = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.7, 8, 16), fur));
    torso.rotation.z = Math.PI / 2;
    torso.position.set(0, 1.35, 0);
    this.body.add(torso);
    // coat spots
    for (let i = 0; i < 8; i += 1) {
      const spot = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), spots));
      spot.position.set((i % 3) * 0.2 - 0.2, 1.25 + (i % 2) * 0.15, (i % 4) * 0.15 - 0.2);
      this.body.add(spot);
    }

    attachQuadLegs(this, fur, { hipY: 0.85, stanceX: 0.22, stanceZ: 0.35, radius: 0.08, length: 1.1 });

    const neck = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.35, 14), fur));
    neck.position.set(0, 2.15, 0.15);
    this.head.add(neck);

    const headMesh = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), fur));
    headMesh.scale.set(0.9, 0.85, 1.35);
    headMesh.position.set(0, 2.85, 0.35);
    this.head.add(headMesh);
    for (const side of [-1, 1]) {
      const oss = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.18, 8), spots));
      oss.position.set(side * 0.1, 3.15, 0.25);
      this.head.add(oss);
      const tip = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), accent));
      tip.position.set(side * 0.1, 3.25, 0.25);
      this.head.add(tip);
      const ear = earLeaf(0.1, 0.22, fur);
      ear.position.set(side * 0.18, 3.0, 0.2);
      ear.rotation.z = side * 0.4;
      this.head.add(ear);
    }
    const muzzle = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), accent));
    muzzle.position.set(0, 2.75, 0.65);
    this.head.add(muzzle);

    const tail = curvedTail(4, 0.035, 0.55, spots, 0.2);
    this.tail.position.set(0, 1.25, -0.55);
    this.tail.add(tail);

    attachCartoonFace(this.leftEye, this.rightEye, this.leftBrow, this.rightBrow, this.mouth, this.head, {
      eyeColor: appearance.eyeColor,
      eyeY: 2.95,
      eyeZ: 0.55,
      eyeSpread: 0.12,
      eyeRadius: 0.055,
      mouthY: 2.7,
      mouthZ: 0.72,
    });

    this.root.scale.setScalar(appearance.scale);
  }
}

export class GorillaRig extends CharacterRig {
  constructor(id: string, appearance: CharacterAppearance) {
    super(id, 'gorilla', appearance);
    const fur = softMat(appearance.primaryColor);
    const face = softMat(appearance.accentColor);

    const chest = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.55, 28, 20), fur));
    chest.scale.set(1.35, 1.15, 1.0);
    chest.position.set(0, 1.25, 0.05);
    this.body.add(chest);
    const belly = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 16), face));
    belly.position.set(0, 0.95, 0.25);
    this.body.add(belly);

    this.leftLeg.position.set(-0.2, 0.55, 0);
    this.rightLeg.position.set(0.2, 0.55, 0);
    for (const leg of [this.leftLeg, this.rightLeg]) {
      const mesh = limbCapsule(0.12, 0.4, fur);
      mesh.position.y = -0.25;
      leg.add(mesh);
      const foot = paw(fur, 1.2);
      foot.position.set(0, -0.55, 0.05);
      leg.add(foot);
    }

    this.leftArm.position.set(-0.65, 1.45, 0);
    this.rightArm.position.set(0.65, 1.45, 0);
    for (const arm of [this.leftArm, this.rightArm]) {
      const mesh = limbCapsule(0.11, 0.7, fur);
      mesh.position.y = -0.25;
      arm.add(mesh);
      const hand = paw(face, 1.1);
      hand.position.y = -0.7;
      arm.add(hand);
    }

    const headMesh = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.38, 24, 18), fur));
    headMesh.position.set(0, 1.95, 0.1);
    this.head.add(headMesh);
    const brow = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.1, 0.2), fur));
    brow.position.set(0, 2.1, 0.28);
    this.head.add(brow);
    const muzzle = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), face));
    muzzle.scale.set(1.15, 0.9, 1.1);
    muzzle.position.set(0, 1.8, 0.35);
    this.head.add(muzzle);

    attachCartoonFace(this.leftEye, this.rightEye, this.leftBrow, this.rightBrow, this.mouth, this.head, {
      eyeColor: appearance.eyeColor,
      eyeY: 2.0,
      eyeZ: 0.38,
      eyeSpread: 0.12,
      eyeRadius: 0.065,
      mouthY: 1.7,
      mouthZ: 0.48,
      browColor: '#111111',
    });

    this.root.scale.setScalar(appearance.scale);
  }
}

export class LionRig extends CharacterRig {
  constructor(id: string, appearance: CharacterAppearance) {
    super(id, 'lion', appearance);
    const fur = softMat(appearance.primaryColor);
    const mane = softMat(appearance.secondaryColor);
    const accent = softMat(appearance.accentColor);

    const torso = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.65, 8, 16), fur));
    torso.rotation.z = Math.PI / 2;
    torso.position.set(0, 1.0, 0);
    this.body.add(torso);

    attachQuadLegs(this, fur, { hipY: 0.6, stanceX: 0.26, stanceZ: 0.34, radius: 0.09, length: 0.55 });

    const headMesh = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.4, 26, 20), fur));
    headMesh.position.set(0, 1.45, 0.55);
    this.head.add(headMesh);

    // Volumetric mane as layered spheres
    for (let i = 0; i < 14; i += 1) {
      const a = (i / 14) * Math.PI * 2;
      const tuft = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), mane));
      tuft.position.set(Math.cos(a) * 0.42, 1.45 + Math.sin(a * 2) * 0.08, 0.45 + Math.sin(a) * 0.35);
      this.head.add(tuft);
    }

    const muzzle = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), accent));
    muzzle.position.set(0, 1.3, 0.85);
    this.head.add(muzzle);
    const nose = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), glossyMat('#222')));
    nose.position.set(0, 1.35, 0.98);
    this.head.add(nose);
    for (const side of [-1, 1]) {
      const ear = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), fur));
      ear.position.set(side * 0.28, 1.68, 0.48);
      this.head.add(ear);
    }

    const tail = curvedTail(6, 0.04, 0.85, fur, 0.3);
    this.tail.position.set(0, 0.95, -0.55);
    this.tail.add(tail);
    const tuft = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), mane));
    tuft.position.set(0, 0, -0.85);
    this.tail.add(tuft);

    attachCartoonFace(this.leftEye, this.rightEye, this.leftBrow, this.rightBrow, this.mouth, this.head, {
      eyeColor: appearance.eyeColor,
      eyeY: 1.55,
      eyeZ: 0.85,
      eyeSpread: 0.14,
      eyeRadius: 0.07,
      mouthY: 1.22,
      mouthZ: 0.95,
    });

    this.root.scale.setScalar(appearance.scale);
  }
}

export class RabbitRig extends CharacterRig {
  constructor(id: string, appearance: CharacterAppearance) {
    super(id, 'rabbit', appearance);
    const fur = softMat(appearance.primaryColor);
    const pink = softMat(appearance.secondaryColor);
    const accent = glossyMat(appearance.accentColor);

    const torso = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.38, 24, 18), fur));
    torso.scale.set(1.0, 1.05, 1.2);
    torso.position.set(0, 0.75, 0);
    this.body.add(torso);

    // Short front / large hind
    this.leftArm.position.set(-0.16, 0.55, 0.22);
    this.rightArm.position.set(0.16, 0.55, 0.22);
    for (const arm of [this.leftArm, this.rightArm]) {
      const mesh = limbCapsule(0.06, 0.28, fur);
      mesh.position.y = -0.15;
      arm.add(mesh);
      const hand = paw(pink, 0.8);
      hand.position.set(0, -0.35, 0);
      arm.add(hand);
    }
    this.leftLeg.position.set(-0.18, 0.5, -0.18);
    this.rightLeg.position.set(0.18, 0.5, -0.18);
    for (const leg of [this.leftLeg, this.rightLeg]) {
      const thigh = limbCapsule(0.1, 0.35, fur);
      thigh.position.y = -0.15;
      leg.add(thigh);
      const foot = paw(pink, 1.3);
      foot.scale.set(1.4, 0.5, 1.8);
      foot.position.set(0, -0.45, 0.08);
      leg.add(foot);
    }

    const headMesh = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 18), fur));
    headMesh.position.set(0, 1.25, 0.35);
    this.head.add(headMesh);
    for (const side of [-1, 1]) {
      const ear = earLeaf(0.14, 0.7, fur);
      ear.position.set(side * 0.12, 1.55, 0.28);
      ear.scale.set(1, 1, 0.22);
      this.head.add(ear);
      const inner = earLeaf(0.08, 0.55, pink);
      inner.position.set(side * 0.12, 1.55, 0.3);
      inner.scale.set(1, 1, 0.15);
      this.head.add(inner);
    }
    const cheek = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), fur));
    cheek.position.set(0, 1.15, 0.5);
    this.head.add(cheek);
    const nose = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), accent));
    nose.position.set(0, 1.18, 0.62);
    this.head.add(nose);
    whiskers(this.head, 1.14, 0.55, '#444');

    const puff = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), fur));
    this.tail.position.set(0, 0.7, -0.4);
    this.tail.add(puff);

    attachCartoonFace(this.leftEye, this.rightEye, this.leftBrow, this.rightBrow, this.mouth, this.head, {
      eyeColor: appearance.eyeColor,
      eyeY: 1.34,
      eyeZ: 0.58,
      eyeSpread: 0.13,
      eyeRadius: 0.09,
      mouthY: 1.1,
      mouthZ: 0.62,
    });

    this.root.scale.setScalar(appearance.scale);
  }
}

export class HumanRig extends CharacterRig {
  constructor(id: string, appearance: CharacterAppearance) {
    super(id, 'human', appearance);
    const style = appearance.materialStyle ?? 'toon';
    const skin = softMat(appearance.primaryColor);
    const clothes = clothMat(appearance.secondaryColor);
    const hair = softMat(appearance.hairColor ?? appearance.accentColor);
    const preset = appearance.humanPreset ?? 'cartoonMan';
    const child = preset === 'cartoonBoy' || preset === 'cartoonGirl' || preset === 'cartoonChild';
    const scaleY = child ? 0.85 : preset === 'cartoonWoman' ? 0.98 : 1;

    const torso = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.26, child ? 0.4 : 0.55, 8, 16), clothes));
    torso.position.y = 1.2 * scaleY;
    this.body.add(torso);

    const neck = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.15, 12), skin));
    neck.position.y = 1.6 * scaleY;
    this.head.add(neck);

    const headMesh = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.26, 24, 18), skin));
    headMesh.position.y = 1.88 * scaleY;
    this.head.add(headMesh);

    const hairMesh = shadow(
      new THREE.Mesh(
        new THREE.SphereGeometry(preset === 'cartoonWoman' || preset === 'cartoonGirl' ? 0.28 : 0.25, 16, 12),
        hair,
      ),
    );
    hairMesh.position.y = 2.02 * scaleY;
    hairMesh.scale.set(1, preset === 'cartoonWoman' || preset === 'cartoonGirl' ? 1.25 : 0.65, 1);
    this.head.add(hairMesh);

    this.leftLeg.position.set(-0.14, 0.55, 0);
    this.rightLeg.position.set(0.14, 0.55, 0);
    for (const leg of [this.leftLeg, this.rightLeg]) {
      const mesh = limbCapsule(0.08, 0.5, clothes);
      mesh.position.y = -0.2;
      leg.add(mesh);
      const foot = footHuman(softMat('#2a2a2a'), scaleY);
      foot.position.set(0, -0.55, 0.05);
      leg.add(foot);
    }

    this.leftArm.position.set(-0.38, 1.4 * scaleY, 0);
    this.rightArm.position.set(0.38, 1.4 * scaleY, 0);
    for (const arm of [this.leftArm, this.rightArm]) {
      const mesh = limbCapsule(0.065, 0.42, skin);
      mesh.position.y = -0.15;
      arm.add(mesh);
      const hand = handHuman(skin, scaleY);
      hand.position.y = -0.45;
      arm.add(hand);
    }

    attachCartoonFace(this.leftEye, this.rightEye, this.leftBrow, this.rightBrow, this.mouth, this.head, {
      eyeColor: appearance.eyeColor,
      eyeY: 1.92 * scaleY,
      eyeZ: 0.22,
      eyeSpread: 0.09,
      eyeRadius: 0.05,
      mouthY: 1.75 * scaleY,
      mouthZ: 0.24,
      browColor: appearance.hairColor ?? '#222',
      style,
    });

    this.root.scale.setScalar(appearance.scale * scaleY);
  }
}

export class FantasyRig extends CharacterRig {
  constructor(id: string, appearance: CharacterAppearance) {
    super(id, 'fantasy', appearance);
    const bodyMat = softMat(appearance.primaryColor);
    const accent = glossyMat(appearance.secondaryColor);
    const glow = glossyMat(appearance.accentColor);

    const torso = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.65, 8, 16), bodyMat));
    torso.position.y = 1.15;
    this.body.add(torso);

    this.leftLeg.position.set(-0.18, 0.5, 0);
    this.rightLeg.position.set(0.18, 0.5, 0);
    for (const leg of [this.leftLeg, this.rightLeg]) {
      const mesh = limbCapsule(0.09, 0.45, bodyMat);
      mesh.position.y = -0.2;
      leg.add(mesh);
    }

    this.leftArm.position.set(-0.45, 1.4, 0);
    this.rightArm.position.set(0.45, 1.4, 0);
    for (const arm of [this.leftArm, this.rightArm]) {
      const mesh = limbCapsule(0.07, 0.45, bodyMat);
      mesh.position.y = -0.15;
      arm.add(mesh);
    }

    const headMesh = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.4, 24, 18), bodyMat));
    headMesh.position.y = 1.95;
    this.head.add(headMesh);
    for (const side of [-1, 1]) {
      const horn = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.45, 10), accent));
      horn.position.set(side * 0.18, 2.35, 0);
      horn.rotation.z = side * 0.2;
      this.head.add(horn);
    }

    // Articulated wings on tail group halves via body children + named groups
    for (const side of [-1, 1]) {
      const wingRoot = new THREE.Group();
      wingRoot.position.set(side * 0.35, 1.35, -0.1);
      wingRoot.rotation.y = side * 0.6;
      const wing = shadow(new THREE.Mesh(new THREE.CircleGeometry(0.55, 5), accent));
      wing.scale.set(1, 1.2, 1);
      wingRoot.add(wing);
      const membrane = shadow(new THREE.Mesh(new THREE.CircleGeometry(0.35, 5), glow));
      membrane.position.z = 0.02;
      wingRoot.add(membrane);
      this.body.add(wingRoot);
    }

    attachCartoonFace(this.leftEye, this.rightEye, this.leftBrow, this.rightBrow, this.mouth, this.head, {
      eyeColor: appearance.eyeColor,
      eyeY: 2.05,
      eyeZ: 0.35,
      eyeSpread: 0.14,
      eyeRadius: 0.08,
      mouthY: 1.8,
      mouthZ: 0.38,
    });

    this.root.scale.setScalar(appearance.scale);
  }
}

export class BirdRig extends CharacterRig {
  constructor(id: string, appearance: CharacterAppearance) {
    super(id, 'bird', appearance);
    const primary = softMat(appearance.primaryColor);
    const accent = glossyMat(appearance.accentColor);
    const body = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.35, 20, 16), primary));
    body.position.y = 1;
    this.body.add(body);
    const headMesh = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), primary));
    headMesh.position.set(0.15, 1.35, 0.1);
    this.head.add(headMesh);
    const beak = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.28, 10), accent));
    beak.rotation.z = -Math.PI / 2;
    beak.position.set(0.42, 1.28, 0.1);
    this.head.add(beak);
    this.leftArm.position.set(0, 1.05, 0.25);
    this.rightArm.position.set(0, 1.05, -0.25);
    for (const wing of [this.leftArm, this.rightArm]) {
      const mesh = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), primary));
      mesh.scale.set(1.5, 0.25, 0.7);
      wing.add(mesh);
    }
    this.leftLeg.position.set(-0.08, 0.55, 0);
    this.rightLeg.position.set(0.08, 0.55, 0);
    for (const leg of [this.leftLeg, this.rightLeg]) {
      const mesh = limbCapsule(0.03, 0.25, accent);
      mesh.position.y = -0.1;
      leg.add(mesh);
    }
    attachCartoonFace(this.leftEye, this.rightEye, this.leftBrow, this.rightBrow, this.mouth, this.head, {
      eyeColor: appearance.eyeColor,
      eyeY: 1.42,
      eyeZ: 0.22,
      eyeSpread: 0.08,
      eyeRadius: 0.04,
      mouthY: 1.22,
      mouthZ: 0.28,
    });
    this.root.scale.setScalar(appearance.scale);
  }
}

export class RobotRig extends CharacterRig {
  constructor(id: string, appearance: CharacterAppearance) {
    super(id, 'robot', appearance);
    const metal = mat(appearance.primaryColor, 'standard');
    const accent = glossyMat(appearance.secondaryColor);
    const body = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.95, 0.45), metal));
    body.position.y = 1.15;
    this.body.add(body);
    const headMesh = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.4), accent));
    headMesh.position.y = 1.9;
    this.head.add(headMesh);
    this.leftArm.position.set(-0.5, 1.35, 0);
    this.rightArm.position.set(0.5, 1.35, 0);
    for (const arm of [this.leftArm, this.rightArm]) {
      arm.add(shadow(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.55, 0.16), metal)));
    }
    this.leftLeg.position.set(-0.2, 0.55, 0);
    this.rightLeg.position.set(0.2, 0.55, 0);
    for (const leg of [this.leftLeg, this.rightLeg]) {
      leg.add(shadow(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, 0.2), metal)));
    }
    attachCartoonFace(this.leftEye, this.rightEye, this.leftBrow, this.rightBrow, this.mouth, this.head, {
      eyeColor: appearance.eyeColor,
      eyeY: 1.95,
      eyeZ: 0.22,
      eyeSpread: 0.12,
      eyeRadius: 0.06,
      mouthY: 1.75,
      mouthZ: 0.22,
      style: 'standard',
    });
    this.root.scale.setScalar(appearance.scale);
  }
}

/** @deprecated Prefer species-specific builders — kept for tiger fallback. */
export class GenericAnimalRig extends CharacterRig {
  constructor(
    id: string,
    kind: CharacterKind,
    appearance: CharacterAppearance,
    _opts: Record<string, unknown> = {},
  ) {
    super(id, kind, appearance);
    // Delegate silhouette to dog-like quadruped as safe fallback
    const fur = softMat(appearance.primaryColor);
    const torso = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.55, 8, 14), fur));
    torso.rotation.z = Math.PI / 2;
    torso.position.set(0, 0.9, 0);
    this.body.add(torso);
    attachQuadLegs(this, fur, {});
    const headMesh = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.35, 20, 16), fur));
    headMesh.position.set(0, 1.3, 0.5);
    this.head.add(headMesh);
    attachCartoonFace(this.leftEye, this.rightEye, this.leftBrow, this.rightBrow, this.mouth, this.head, {
      eyeColor: appearance.eyeColor,
      eyeY: 1.4,
      eyeZ: 0.7,
      eyeSpread: 0.13,
      mouthY: 1.15,
      mouthZ: 0.8,
    });
    this.root.scale.setScalar(appearance.scale);
  }
}
