import {
  CharacterAppearanceSchema,
  CharacterKindSchema,
  categoryForKind,
  type CharacterAppearance,
  type CharacterKind,
} from '@cartoon/shared-types';
import { DEFAULT_APPEARANCES } from '../defaults.js';
import { CHARACTER_PRESETS } from '../presets/catalog.js';

export interface ParsedCharacterPrompt {
  kind: CharacterKind;
  presetId: string;
  name: string;
  appearance: CharacterAppearance;
  tags: string[];
  description: string;
}

const KIND_KEYWORDS: Array<{ kind: CharacterKind; words: string[] }> = [
  { kind: 'elephant', words: ['elephant', 'ellie'] },
  { kind: 'monkey', words: ['monkey', 'ape'] },
  { kind: 'gorilla', words: ['gorilla'] },
  { kind: 'giraffe', words: ['giraffe'] },
  { kind: 'bear', words: ['bear'] },
  { kind: 'lion', words: ['lion'] },
  { kind: 'tiger', words: ['tiger'] },
  { kind: 'rabbit', words: ['rabbit', 'bunny'] },
  { kind: 'dog', words: ['dog', 'puppy'] },
  { kind: 'cat', words: ['cat', 'kitten'] },
  { kind: 'bird', words: ['bird'] },
  { kind: 'robot', words: ['robot'] },
  { kind: 'fantasy', words: ['dragon', 'fantasy', 'creature'] },
  { kind: 'human', words: ['boy', 'girl', 'man', 'woman', 'child', 'human', 'person'] },
];

const COLOR_MAP: Record<string, string> = {
  grey: '#9aa3b2',
  gray: '#9aa3b2',
  brown: '#8b5a2b',
  white: '#f5f5f5',
  black: '#222222',
  blue: '#3b82f6',
  green: '#34d399',
  pink: '#f7c0d0',
  gold: '#d4a017',
  orange: '#e07020',
  purple: '#a78bfa',
};

/**
 * Deterministic natural-language → character config (no external AI).
 */
export function parseCharacterPrompt(prompt: string): ParsedCharacterPrompt {
  const text = prompt.toLowerCase();
  let kind: CharacterKind = 'elephant';
  for (const entry of KIND_KEYWORDS) {
    if (entry.words.some((w) => text.includes(w))) {
      kind = entry.kind;
      break;
    }
  }
  CharacterKindSchema.parse(kind);

  const preset = CHARACTER_PRESETS.find((p) => p.kind === kind) ?? CHARACTER_PRESETS[0]!;
  const appearance = { ...DEFAULT_APPEARANCES[kind] };

  for (const [name, hex] of Object.entries(COLOR_MAP)) {
    if (
      text.includes(name) &&
      (text.includes('skin') ||
        text.includes('fur') ||
        text.includes('body') ||
        text.includes(name))
    ) {
      appearance.primaryColor = hex;
    }
    if (text.includes(`${name} eye`) || text.includes(`${name} eyes`)) {
      appearance.eyeColor = hex;
    }
  }
  if (text.includes('brown eye') || text.includes('brown eyes')) appearance.eyeColor = '#5c3317';
  if (text.includes('large ear') || text.includes('big ear')) {
    appearance.proportions = { ...appearance.proportions, earSize: 1.6 };
  }
  if (text.includes('small') || text.includes('baby') || text.includes('round body')) {
    appearance.proportions = {
      ...appearance.proportions,
      height: 0.85,
      bodyWidth: 1.25,
      headSize: 1.15,
    };
    appearance.scale = Math.min(appearance.scale, 0.95);
  }
  if (text.includes('tall')) {
    appearance.proportions = { ...appearance.proportions, height: 1.4 };
  }
  if (text.includes('boy')) appearance.humanPreset = 'cartoonBoy';
  if (text.includes('girl')) appearance.humanPreset = 'cartoonGirl';
  if (text.includes('woman')) appearance.humanPreset = 'cartoonWoman';
  if (text.includes('man') && !text.includes('woman')) appearance.humanPreset = 'cartoonMan';
  if (text.includes('child') || text.includes('kid')) appearance.humanPreset = 'cartoonChild';

  const friendly = text.includes('friendly') ? 'Friendly ' : '';
  const name = `${friendly}${preset.name}`.trim();

  return {
    kind,
    presetId: preset.id,
    name,
    appearance: CharacterAppearanceSchema.parse(appearance),
    tags: [...preset.tags, 'nl'],
    description: prompt.trim(),
  };
}

export function categoryFromParsed(parsed: ParsedCharacterPrompt) {
  return categoryForKind(parsed.kind);
}
