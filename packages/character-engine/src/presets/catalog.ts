import {
  categoryForKind,
  type CharacterDefinition,
  type CharacterKind,
  type HumanPreset,
} from '@cartoon/shared-types';
import { DEFAULT_APPEARANCES } from '../defaults.js';

export interface CharacterPresetInfo {
  id: string;
  name: string;
  kind: CharacterKind;
  category: CharacterDefinition['category'];
  description: string;
  humanPreset?: HumanPreset;
  tags: string[];
}

export const CHARACTER_PRESETS: CharacterPresetInfo[] = [
  {
    id: 'preset_elephant',
    name: 'Ellie the Elephant',
    kind: 'elephant',
    category: 'animal',
    description: 'Friendly round elephant with large ears',
    tags: ['demo', 'jungle', 'friendly'],
  },
  {
    id: 'preset_monkey',
    name: 'Miko the Monkey',
    kind: 'monkey',
    category: 'animal',
    description: 'Playful monkey with a looping tail',
    tags: ['demo', 'jungle', 'funny'],
  },
  {
    id: 'preset_bear',
    name: 'Bruno the Bear',
    kind: 'bear',
    category: 'animal',
    description: 'Stocky cartoon bear',
    tags: ['forest', 'friendly'],
  },
  {
    id: 'preset_giraffe',
    name: 'Gigi the Giraffe',
    kind: 'giraffe',
    category: 'animal',
    description: 'Tall spotted giraffe',
    tags: ['safari', 'tall'],
  },
  {
    id: 'preset_gorilla',
    name: 'Goro the Gorilla',
    kind: 'gorilla',
    category: 'animal',
    description: 'Strong bipedal gorilla',
    tags: ['jungle', 'strong'],
  },
  {
    id: 'preset_lion',
    name: 'Leo the Lion',
    kind: 'lion',
    category: 'animal',
    description: 'Classic cartoon lion',
    tags: ['safari'],
  },
  {
    id: 'preset_rabbit',
    name: 'Ruby Rabbit',
    kind: 'rabbit',
    category: 'animal',
    description: 'Soft white rabbit with long ears',
    tags: ['cute'],
  },
  {
    id: 'preset_dog',
    name: 'Dash the Dog',
    kind: 'dog',
    category: 'animal',
    description: 'Loyal cartoon dog',
    tags: ['pet'],
  },
  {
    id: 'preset_cat',
    name: 'Cleo the Cat',
    kind: 'cat',
    category: 'animal',
    description: 'Sleek cartoon cat',
    tags: ['pet'],
  },
  {
    id: 'preset_boy',
    name: 'Cartoon Boy',
    kind: 'human',
    category: 'human',
    description: 'Stylized cartoon boy',
    humanPreset: 'cartoonBoy',
    tags: ['human', 'child'],
  },
  {
    id: 'preset_girl',
    name: 'Cartoon Girl',
    kind: 'human',
    category: 'human',
    description: 'Stylized cartoon girl',
    humanPreset: 'cartoonGirl',
    tags: ['human', 'child'],
  },
  {
    id: 'preset_man',
    name: 'Cartoon Man',
    kind: 'human',
    category: 'human',
    description: 'Stylized cartoon man',
    humanPreset: 'cartoonMan',
    tags: ['human'],
  },
  {
    id: 'preset_woman',
    name: 'Cartoon Woman',
    kind: 'human',
    category: 'human',
    description: 'Stylized cartoon woman',
    humanPreset: 'cartoonWoman',
    tags: ['human'],
  },
  {
    id: 'preset_child',
    name: 'Cartoon Child',
    kind: 'human',
    category: 'human',
    description: 'Small stylized child',
    humanPreset: 'cartoonChild',
    tags: ['human', 'child'],
  },
  {
    id: 'preset_fantasy',
    name: 'Spark the Fantasy',
    kind: 'fantasy',
    category: 'fantasy',
    description: 'Horned winged fantasy creature',
    tags: ['fantasy'],
  },
];

export function createDefinitionFromPreset(
  presetId: string,
  overrides: Partial<CharacterDefinition> & { id: string; createdAt: string; updatedAt: string },
): CharacterDefinition {
  const preset = CHARACTER_PRESETS.find((p) => p.id === presetId);
  if (!preset) throw new Error(`Unknown preset: ${presetId}`);
  const appearance = {
    ...DEFAULT_APPEARANCES[preset.kind],
    humanPreset: preset.humanPreset,
  };
  return {
    id: overrides.id,
    version: 1,
    name: overrides.name ?? preset.name,
    description: overrides.description ?? preset.description,
    kind: preset.kind,
    category: preset.category ?? categoryForKind(preset.kind),
    tags: overrides.tags ?? preset.tags,
    appearance: { ...appearance, ...overrides.appearance },
    defaultAction: overrides.defaultAction ?? 'idle',
    defaultExpression: overrides.defaultExpression ?? 'neutral',
    source: 'procedural',
    createdAt: overrides.createdAt,
    updatedAt: overrides.updatedAt,
    notes: overrides.notes,
  };
}
