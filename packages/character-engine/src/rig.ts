import * as THREE from 'three';
import type {
  Action,
  CharacterAppearance,
  CharacterInstance,
  Expression,
  Vec3,
  VisemeId,
} from '@cartoon/shared-types';

/** Mouth open/width for procedural mouth mesh (kept local to avoid Node TTS imports). */
function visemeMouthShape(visemeId: VisemeId): { open: number; width: number } {
  switch (visemeId) {
    case 'rest':
      return { open: 0.35, width: 1 };
    case 'AI':
      return { open: 1.1, width: 1.05 };
    case 'E':
      return { open: 0.85, width: 1.2 };
    case 'O':
      return { open: 1.0, width: 0.75 };
    case 'U':
      return { open: 0.7, width: 0.65 };
    case 'FV':
      return { open: 0.45, width: 1.1 };
    case 'MBP':
      return { open: 0.15, width: 1 };
    case 'L':
      return { open: 0.55, width: 1.05 };
    case 'WQ':
      return { open: 0.5, width: 0.7 };
    case 'CH':
      return { open: 0.65, width: 0.9 };
    case 'TH':
      return { open: 0.5, width: 1.05 };
    case 'DTN':
      return { open: 0.55, width: 1 };
    case 'KG':
      return { open: 0.7, width: 0.95 };
    case 'SZ':
      return { open: 0.4, width: 1.15 };
    default:
      return { open: 0.4, width: 1 };
  }
}

export abstract class CharacterRig {
  readonly root = new THREE.Group();
  readonly head = new THREE.Group();
  readonly body = new THREE.Group();
  readonly leftArm = new THREE.Group();
  readonly rightArm = new THREE.Group();
  readonly leftLeg = new THREE.Group();
  readonly rightLeg = new THREE.Group();
  readonly tail = new THREE.Group();
  readonly leftEye = new THREE.Mesh();
  readonly rightEye = new THREE.Mesh();
  readonly mouth = new THREE.Mesh();
  readonly leftBrow = new THREE.Mesh();
  readonly rightBrow = new THREE.Mesh();
  protected expression: Expression = 'neutral';
  protected action: Action = 'idle';
  protected actionStart = 0;
  protected actionDuration = 2;
  protected basePosition: Vec3 = { x: 0, y: 0, z: 0 };
  protected appearance: CharacterAppearance;
  protected blinkPhase = 0;
  libraryCharacterId?: string;

  constructor(
    readonly id: string,
    readonly kind: CharacterInstance['kind'],
    appearance: CharacterAppearance,
  ) {
    this.appearance = appearance;
    this.root.name = id;
    this.body.add(this.leftArm, this.rightArm, this.leftLeg, this.rightLeg, this.tail);
    this.root.add(this.body);
    this.root.add(this.head);
  }

  setPose(position: Vec3, rotation: Vec3 = { x: 0, y: 0, z: 0 }): void {
    this.basePosition = position;
    this.root.position.set(position.x, position.y, position.z);
    this.root.rotation.set(rotation.x, rotation.y, rotation.z);
  }

  applyAppearance(appearance: CharacterAppearance): void {
    this.appearance = appearance;
    const p = appearance.proportions;
    this.root.scale.setScalar(appearance.scale * (p?.height ?? 1));
    this.head.scale.setScalar(p?.headSize ?? 1);
    this.body.scale.set(p?.bodyWidth ?? 1, 1, p?.bodyWidth ?? 1);
    this.leftArm.scale.setScalar(p?.armLength ?? 1);
    this.rightArm.scale.setScalar(p?.armLength ?? 1);
    this.leftLeg.scale.setScalar(p?.legLength ?? 1);
    this.rightLeg.scale.setScalar(p?.legLength ?? 1);
    this.tail.scale.setScalar(p?.tailSize ?? 1);
    const eye = p?.eyeSize ?? 1;
    this.leftEye.scale.set(eye, eye, eye);
    this.rightEye.scale.set(eye, eye, eye);
  }

  setExpression(expression: Expression): void {
    this.expression = expression;
    const eyeScaleY =
      expression === 'surprised' || expression === 'scared'
        ? 1.45
        : expression === 'sad' || expression === 'crying'
          ? 0.55
          : expression === 'angry'
            ? 0.8
            : expression === 'sleepy'
              ? 0.28
              : expression === 'curious'
                ? 1.15
                : expression === 'laughing'
                  ? 0.75
                  : 1;
    const eyeBase = this.appearance.proportions?.eyeSize ?? 1;
    this.leftEye.scale.set(eyeBase, eyeBase * eyeScaleY, eyeBase);
    this.rightEye.scale.set(eyeBase, eyeBase * eyeScaleY, eyeBase);

    const mouthScaleY =
      expression === 'laughing'
        ? 2.1
        : expression === 'happy'
          ? 1.55
          : expression === 'surprised' || expression === 'scared'
            ? 1.9
            : expression === 'sad' || expression === 'crying'
              ? 0.65
              : expression === 'angry'
                ? 0.85
                : expression === 'sleepy'
                  ? 0.45
                  : expression === 'curious'
                    ? 1.15
                    : 1;
    const mouthScaleX =
      expression === 'laughing' || expression === 'happy'
        ? 1.55
        : expression === 'angry'
          ? 0.75
          : 1;
    const mouthW = this.appearance.facial?.mouthWidth ?? 1;
    this.mouth.scale.set(mouthScaleX * mouthW, mouthScaleY, 1);
    this.mouth.rotation.z = expression === 'sad' || expression === 'crying' ? Math.PI : 0;

    const browTilt =
      expression === 'angry'
        ? 0.55
        : expression === 'sad' || expression === 'crying'
          ? -0.4
          : expression === 'curious'
            ? 0.25
            : expression === 'surprised' || expression === 'scared'
              ? 0.05
              : 0.12;
    const browPitch =
      expression === 'surprised' || expression === 'scared' || expression === 'curious'
        ? -0.25
        : expression === 'sleepy'
          ? 0.35
          : 0;
    this.leftBrow.rotation.z = browTilt;
    this.rightBrow.rotation.z = -browTilt;
    this.leftBrow.rotation.x = browPitch;
    this.rightBrow.rotation.x = browPitch;
  }

  /**
   * Apply a lip-sync viseme without wiping expression brows/eyes.
   * Blends mouth open/width on top of the current expression baseline.
   */
  setViseme(visemeId: VisemeId, intensity = 1): void {
    const shape = visemeMouthShape(visemeId);
    const mouthW = this.appearance.facial?.mouthWidth ?? 1;
    const t = Math.min(1, Math.max(0, intensity));
    const open = 0.35 * (1 - t) + shape.open * t;
    const width = 1 * (1 - t) + shape.width * t;
    this.mouth.scale.set(width * mouthW, open, 1);
    if (this.expression === 'sad' || this.expression === 'crying') {
      this.mouth.rotation.z = Math.PI * (1 - t * 0.85);
    } else {
      this.mouth.rotation.z = 0;
    }
  }

  clearViseme(): void {
    this.setExpression(this.expression);
  }

  setAction(action: Action, start = 0, duration = 2): void {
    this.action = action;
    this.actionStart = start;
    this.actionDuration = duration;
  }

  update(time: number): void {
    const local = Math.max(0, time - this.actionStart);
    const t = this.actionDuration > 0 ? local / this.actionDuration : 0;
    this.applyAction(local, Math.min(1, Math.max(0, t)));
    if (this.appearance.facial?.blinkEnabled !== false) {
      this.blinkPhase += 0.016;
      if (Math.sin(this.blinkPhase * 2.3) > 0.97 && this.expression !== 'sleepy') {
        this.leftEye.scale.y *= 0.15;
        this.rightEye.scale.y *= 0.15;
      }
    }
  }

  dispose(): void {
    this.root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const mat = mesh.material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else if (mat) (mat as THREE.Material).dispose();
    });
  }

  protected applyAction(localTime: number, progress: number): void {
    const bob = Math.sin(localTime * 6) * 0.05;
    const walkPhase = localTime * 8;
    // reset limbs lightly
    this.leftArm.rotation.x = 0;
    this.rightArm.rotation.x = 0;
    this.leftLeg.rotation.x = 0;
    this.rightLeg.rotation.x = 0;
    this.tail.rotation.y = Math.sin(localTime * 3) * 0.15;

    switch (this.action) {
      case 'idle':
        this.root.position.y = this.basePosition.y + Math.sin(localTime * 2) * 0.03;
        this.head.rotation.y = Math.sin(localTime * 1.2) * 0.1;
        break;
      case 'walk':
      case 'crossBridge':
        this.root.position.x = this.basePosition.x + progress * 4;
        this.root.position.y = this.basePosition.y + Math.abs(Math.sin(walkPhase)) * 0.08;
        this.body.rotation.z = Math.sin(walkPhase) * 0.08;
        this.leftLeg.rotation.x = Math.sin(walkPhase) * 0.5;
        this.rightLeg.rotation.x = Math.sin(walkPhase + Math.PI) * 0.5;
        this.leftArm.rotation.x = Math.sin(walkPhase + Math.PI) * 0.4;
        this.rightArm.rotation.x = Math.sin(walkPhase) * 0.4;
        break;
      case 'run':
        this.root.position.x = this.basePosition.x + progress * 7;
        this.root.position.y = this.basePosition.y + Math.abs(Math.sin(walkPhase * 1.5)) * 0.14;
        this.leftLeg.rotation.x = Math.sin(walkPhase * 1.5) * 0.7;
        this.rightLeg.rotation.x = Math.sin(walkPhase * 1.5 + Math.PI) * 0.7;
        break;
      case 'jump':
        this.root.position.y = this.basePosition.y + Math.sin(Math.min(1, progress) * Math.PI) * 2;
        break;
      case 'fall':
        this.root.position.y = this.basePosition.y - progress * 3.5;
        this.root.rotation.z = progress * 0.8;
        this.root.rotation.x = progress * 0.4;
        break;
      case 'dance':
        this.root.rotation.y = Math.sin(localTime * 5) * 0.4;
        this.root.position.y = this.basePosition.y + Math.abs(Math.sin(localTime * 8)) * 0.2;
        this.leftArm.rotation.z = Math.sin(localTime * 6) * 0.6;
        this.rightArm.rotation.z = -Math.sin(localTime * 6) * 0.6;
        break;
      case 'wave':
        this.rightArm.rotation.z = -1.2 + Math.sin(localTime * 10) * 0.4;
        this.head.rotation.z = Math.sin(localTime * 8) * 0.15;
        break;
      case 'lookAround':
        this.head.rotation.y = Math.sin(localTime * 1.5) * 0.6;
        break;
      case 'sit':
        this.root.position.y = this.basePosition.y - 0.35;
        this.body.rotation.x = 0.35;
        this.leftLeg.rotation.x = -0.8;
        this.rightLeg.rotation.x = -0.8;
        break;
      case 'stand':
        this.root.position.y = this.basePosition.y - 0.35 * (1 - progress);
        this.body.rotation.x = 0.35 * (1 - progress);
        break;
      case 'turn':
        this.root.rotation.y = progress * Math.PI;
        break;
      case 'laugh':
        this.root.position.y = this.basePosition.y + Math.abs(Math.sin(localTime * 12)) * 0.12;
        this.head.rotation.x = -0.2 + Math.sin(localTime * 10) * 0.1;
        this.setExpression('laughing');
        break;
      case 'cry':
        this.head.rotation.x = 0.2;
        this.setExpression('crying');
        this.root.position.y = this.basePosition.y + Math.sin(localTime * 4) * 0.02;
        break;
      case 'celebrate':
        this.root.position.y = this.basePosition.y + Math.abs(Math.sin(localTime * 9)) * 0.25;
        this.leftArm.rotation.z = 1.2;
        this.rightArm.rotation.z = -1.2;
        this.setExpression('happy');
        break;
      case 'swim':
        this.root.position.y = this.basePosition.y + Math.sin(localTime * 3) * 0.15;
        this.root.rotation.z = Math.sin(localTime * 2) * 0.15;
        break;
      case 'climb':
        this.root.position.y = this.basePosition.y + progress * 2;
        this.body.rotation.z = Math.sin(walkPhase) * 0.1;
        break;
      default:
        this.root.position.y = this.basePosition.y + bob;
    }
  }
}
