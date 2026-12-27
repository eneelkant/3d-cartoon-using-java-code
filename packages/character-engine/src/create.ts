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

  rig.setPose(instance.position, instance.rotation);
  rig.setExpression(instance.expression);
  rig.setAction(instance.action, instance.actionStart, instance.actionDuration);
  return rig;
}
