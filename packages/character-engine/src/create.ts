import type { CharacterInstance } from '@cartoon/shared-types';
import { DEFAULT_APPEARANCES } from './defaults.js';
import {
  BirdRig,
  ElephantRig,
  FantasyRig,
  GenericAnimalRig,
  HumanRig,
  MonkeyRig,
  RobotRig,
} from './builders.js';
import type { CharacterRig } from './rig.js';

export function createCharacter(instance: CharacterInstance): CharacterRig {
  const appearance = {
    ...DEFAULT_APPEARANCES[instance.kind],
    ...instance.appearance,
  };

  let rig: CharacterRig;
  switch (instance.kind) {
    case 'elephant':
      rig = new ElephantRig(instance.id, appearance);
      break;
    case 'monkey':
      rig = new MonkeyRig(instance.id, appearance);
      break;
    case 'lion':
      rig = new GenericAnimalRig(instance.id, 'lion', appearance, {
        earScale: 0.12,
        snout: true,
      });
      break;
    case 'tiger':
      rig = new GenericAnimalRig(instance.id, 'tiger', appearance, {
        earScale: 0.12,
        snout: true,
      });
      break;
    case 'bear':
      rig = new GenericAnimalRig(instance.id, 'bear', appearance, {
        earScale: 0.14,
        snout: true,
        bodyScale: { x: 1.25, y: 1.05, z: 1.15 },
      });
      break;
    case 'giraffe':
      rig = new GenericAnimalRig(instance.id, 'giraffe', appearance, {
        earScale: 0.1,
        snout: true,
        neckLength: 1.2,
        bodyScale: { x: 0.85, y: 1.1, z: 1.2 },
      });
      break;
    case 'gorilla':
      rig = new GenericAnimalRig(instance.id, 'gorilla', appearance, {
        earScale: 0.1,
        snout: true,
        bodyScale: { x: 1.3, y: 1.1, z: 1.1 },
      });
      break;
    case 'dog':
      rig = new GenericAnimalRig(instance.id, 'dog', appearance, {
        earScale: 0.14,
        snout: true,
      });
      break;
    case 'cat':
      rig = new GenericAnimalRig(instance.id, 'cat', appearance, {
        earScale: 0.16,
        snout: true,
      });
      break;
    case 'rabbit':
      rig = new GenericAnimalRig(instance.id, 'rabbit', appearance, {
        earScale: 0.28,
        snout: true,
      });
      break;
    case 'bird':
      rig = new BirdRig(instance.id, appearance);
      break;
    case 'human':
      rig = new HumanRig(instance.id, appearance);
      break;
    case 'robot':
      rig = new RobotRig(instance.id, appearance);
      break;
    case 'fantasy':
      rig = new FantasyRig(instance.id, appearance);
      break;
    default:
      rig = new HumanRig(instance.id, appearance);
  }

  rig.libraryCharacterId = instance.libraryCharacterId;
  rig.setPose(instance.position, instance.rotation);
  rig.applyAppearance(appearance);
  rig.setExpression(instance.expression);
  rig.setAction(instance.action, instance.actionStart, instance.actionDuration);
  return rig;
}
