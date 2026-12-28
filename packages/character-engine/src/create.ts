import type { CharacterInstance } from '@cartoon/shared-types';
import { DEFAULT_APPEARANCES } from './defaults.js';
import {
  BearRig,
  BirdRig,
  CatRig,
  DogRig,
  ElephantRig,
  FantasyRig,
  GenericAnimalRig,
  GiraffeRig,
  GorillaRig,
  HumanRig,
  LionRig,
  MonkeyRig,
  RabbitRig,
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
      rig = new LionRig(instance.id, appearance);
      break;
    case 'tiger':
      rig = new GenericAnimalRig(instance.id, 'tiger', appearance, {
        earScale: 0.12,
        snout: true,
      });
      break;
    case 'bear':
      rig = new BearRig(instance.id, appearance);
      break;
    case 'giraffe':
      rig = new GiraffeRig(instance.id, appearance);
      break;
    case 'gorilla':
      rig = new GorillaRig(instance.id, appearance);
      break;
    case 'dog':
      rig = new DogRig(instance.id, appearance);
      break;
    case 'cat':
      rig = new CatRig(instance.id, appearance);
      break;
    case 'rabbit':
      rig = new RabbitRig(instance.id, appearance);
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
