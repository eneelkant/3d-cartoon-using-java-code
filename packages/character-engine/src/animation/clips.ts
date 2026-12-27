import {
  AnimationClipDefinitionSchema,
  type AnimationClipDefinition,
  type AnimationClipId,
  type CharacterKind,
} from '@cartoon/shared-types';

const ALL: CharacterKind[] = [
  'elephant',
  'monkey',
  'lion',
  'tiger',
  'bear',
  'rabbit',
  'dog',
  'cat',
  'giraffe',
  'gorilla',
  'bird',
  'human',
  'robot',
  'fantasy',
];

const biped: CharacterKind[] = ['human', 'monkey', 'gorilla', 'robot', 'fantasy'];

export const ANIMATION_CLIPS: AnimationClipDefinition[] = [
  {
    id: 'idle',
    name: 'Idle',
    description: 'Natural standing movement',
    duration: 2,
    loop: true,
    action: 'idle',
    supportedKinds: ALL,
  },
  {
    id: 'walk',
    name: 'Walk',
    description: 'Walking cycle',
    duration: 2,
    loop: true,
    action: 'walk',
    supportedKinds: ALL,
  },
  {
    id: 'run',
    name: 'Run',
    description: 'Running cycle',
    duration: 1.5,
    loop: true,
    action: 'run',
    supportedKinds: ALL,
  },
  {
    id: 'jump',
    name: 'Jump',
    description: 'Jumping',
    duration: 1,
    loop: false,
    action: 'jump',
    supportedKinds: ALL,
  },
  {
    id: 'wave',
    name: 'Wave',
    description: 'Hand / head waving',
    duration: 1.5,
    loop: true,
    action: 'wave',
    supportedKinds: biped,
  },
  {
    id: 'dance',
    name: 'Dance',
    description: 'Simple dance',
    duration: 2,
    loop: true,
    action: 'dance',
    supportedKinds: ALL,
  },
  {
    id: 'sit',
    name: 'Sit',
    description: 'Sitting pose',
    duration: 1,
    loop: false,
    action: 'sit',
    supportedKinds: ALL,
  },
  {
    id: 'stand',
    name: 'Stand',
    description: 'Standing up from sit',
    duration: 1,
    loop: false,
    action: 'stand',
    supportedKinds: ALL,
  },
  {
    id: 'turn',
    name: 'Turn',
    description: 'Turning body',
    duration: 1.2,
    loop: false,
    action: 'turn',
    supportedKinds: ALL,
  },
  {
    id: 'lookAround',
    name: 'Look Around',
    description: 'Head movement',
    duration: 2,
    loop: true,
    action: 'lookAround',
    supportedKinds: ALL,
  },
  {
    id: 'laugh',
    name: 'Laugh',
    description: 'Facial/body laugh',
    duration: 1.5,
    loop: true,
    action: 'laugh',
    supportedKinds: ALL,
  },
  {
    id: 'cry',
    name: 'Cry',
    description: 'Facial/body cry',
    duration: 1.5,
    loop: true,
    action: 'cry',
    supportedKinds: ALL,
  },
  {
    id: 'fall',
    name: 'Fall',
    description: 'Falling',
    duration: 1.5,
    loop: false,
    action: 'fall',
    supportedKinds: ALL,
  },
  {
    id: 'celebrate',
    name: 'Celebrate',
    description: 'Celebration',
    duration: 2,
    loop: true,
    action: 'celebrate',
    supportedKinds: ALL,
  },
].map((c) => AnimationClipDefinitionSchema.parse(c));

export function listAnimationClips(kind?: CharacterKind): AnimationClipDefinition[] {
  if (!kind) return ANIMATION_CLIPS;
  return ANIMATION_CLIPS.filter((c) => c.supportedKinds.includes(kind));
}

export function getAnimationClip(id: AnimationClipId): AnimationClipDefinition | undefined {
  return ANIMATION_CLIPS.find((c) => c.id === id);
}

export function clipSupportsKind(id: AnimationClipId, kind: CharacterKind): boolean {
  const clip = getAnimationClip(id);
  return Boolean(clip?.supportedKinds.includes(kind));
}
