import * as THREE from 'three';
import type {
  Action,
  CharacterAppearance,
  CharacterInstance,
  Expression,
  Vec3,
} from '@cartoon/shared-types';

export abstract class CharacterRig {
  readonly root = new THREE.Group();
  readonly head = new THREE.Group();
  readonly body = new THREE.Group();
  readonly leftEye = new THREE.Mesh();
  readonly rightEye = new THREE.Mesh();
  readonly mouth = new THREE.Mesh();
  protected expression: Expression = 'neutral';
  protected action: Action = 'idle';
  protected actionStart = 0;
  protected actionDuration = 2;
  protected basePosition: Vec3 = { x: 0, y: 0, z: 0 };
  protected appearance: CharacterAppearance;

  constructor(
    readonly id: string,
    readonly kind: CharacterInstance['kind'],
    appearance: CharacterAppearance,
  ) {
    this.appearance = appearance;
    this.root.name = id;
    this.root.add(this.body);
    this.root.add(this.head);
  }

  setPose(position: Vec3, rotation: Vec3 = { x: 0, y: 0, z: 0 }): void {
    this.basePosition = position;
    this.root.position.set(position.x, position.y, position.z);
    this.root.rotation.set(rotation.x, rotation.y, rotation.z);
  }

  setExpression(expression: Expression): void {
    this.expression = expression;
    const eyeScaleY =
      expression === 'surprised' ? 1.3 : expression === 'sad' ? 0.7 : expression === 'angry' ? 0.85 : 1;
    this.leftEye.scale.set(1, eyeScaleY, 1);
    this.rightEye.scale.set(1, eyeScaleY, 1);
    const mouthScale =
      expression === 'laughing' || expression === 'happy'
        ? 1.4
        : expression === 'surprised'
          ? 1.6
          : expression === 'sad'
            ? 0.7
            : 1;
    this.mouth.scale.set(mouthScale, mouthScale, 1);
    if (expression === 'sad') this.mouth.rotation.z = Math.PI;
    else this.mouth.rotation.z = 0;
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
  }

  protected applyAction(localTime: number, progress: number): void {
    const bob = Math.sin(localTime * 6) * 0.05;
    const walkPhase = localTime * 8;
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
        break;
      case 'run':
        this.root.position.x = this.basePosition.x + progress * 7;
        this.root.position.y = this.basePosition.y + Math.abs(Math.sin(walkPhase * 1.5)) * 0.14;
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
        break;
      case 'wave':
        this.head.rotation.z = Math.sin(localTime * 8) * 0.25;
        break;
      case 'lookAround':
        this.head.rotation.y = Math.sin(localTime * 1.5) * 0.6;
        break;
      case 'sit':
        this.root.position.y = this.basePosition.y - 0.35;
        this.body.rotation.x = 0.35;
        break;
      case 'laugh':
        this.root.position.y = this.basePosition.y + Math.abs(Math.sin(localTime * 12)) * 0.12;
        this.head.rotation.x = -0.2 + Math.sin(localTime * 10) * 0.1;
        this.setExpression('laughing');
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
