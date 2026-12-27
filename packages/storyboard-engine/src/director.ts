import type { StoryboardDocument, StylePresetId } from '@cartoon/shared-types';
import { StoryboardDocumentSchema } from '@cartoon/shared-types';
import { createId, nowIso } from '@cartoon/project-core';

export interface DirectorInput {
  prompt: string;
  title?: string;
  style?: StylePresetId;
}

export interface Director {
  generate(input: DirectorInput): Promise<StoryboardDocument>;
}

function mentions(prompt: string, words: string[]): boolean {
  const lower = prompt.toLowerCase();
  return words.some((w) => lower.includes(w));
}

/** Deterministic mock director for tests and offline use. */
export class DeterministicMockDirector implements Director {
  async generate(input: DirectorInput): Promise<StoryboardDocument> {
    const prompt = input.prompt.trim();
    if (!prompt) throw new Error('Prompt is required');

    const style = input.style ?? 'classicCartoon';
    const timestamp = nowIso();
    const jungleStory =
      mentions(prompt, ['elephant']) && mentions(prompt, ['monkey', 'jungle', 'bridge']);

    if (jungleStory) {
      return StoryboardDocumentSchema.parse({
        version: 1,
        title: input.title ?? 'Elephant and Monkey Jungle Adventure',
        prompt,
        style,
        summary:
          'An elephant attempts to cross a wooden jungle bridge. The bridge breaks, the elephant falls into the river, and a mischievous monkey laughs from a tree.',
        characters: [
          { id: 'char_elephant', kind: 'elephant', name: 'Ellie', role: 'protagonist' },
          { id: 'char_monkey', kind: 'monkey', name: 'Miko', role: 'comic relief' },
        ],
        scenes: [
          {
            id: 'scene_01',
            title: 'Jungle Approach',
            description: 'Wide establishing shot of a lush jungle river and a wooden bridge.',
            duration: 4,
            environment: 'jungle',
            characters: ['char_elephant', 'char_monkey'],
            characterPositions: {
              char_elephant: { x: -6, y: 0, z: 0 },
              char_monkey: { x: 3, y: 2.5, z: -2 },
            },
            actions: [
              {
                characterId: 'char_elephant',
                action: 'walk',
                expression: 'curious',
                start: 0,
                duration: 4,
                position: { x: -2, y: 0, z: 0 },
              },
              {
                characterId: 'char_monkey',
                action: 'lookAround',
                expression: 'curious',
                start: 0.5,
                duration: 3.5,
              },
            ],
            camera: [
              {
                shot: 'wide',
                description: 'Slow dolly toward the bridge',
                start: 0,
                duration: 4,
              },
            ],
            lightingNotes: 'Warm golden key light through canopy',
            transitionIn: 'fade',
            transitionOut: 'cut',
            audioNotes: 'Jungle ambience, birds, soft footsteps',
            timelineNotes: 'Establish geography before the gag',
          },
          {
            id: 'scene_02',
            title: 'Bridge Crossing',
            description: 'Elephant steps onto the bridge; planks creak.',
            duration: 5,
            environment: 'jungle',
            characters: ['char_elephant', 'char_monkey'],
            characterPositions: {
              char_elephant: { x: -1, y: 0.4, z: 0 },
              char_monkey: { x: 3, y: 2.5, z: -2 },
            },
            actions: [
              {
                characterId: 'char_elephant',
                action: 'crossBridge',
                expression: 'curious',
                start: 0,
                duration: 5,
                position: { x: 1.5, y: 0.4, z: 0 },
              },
              {
                characterId: 'char_monkey',
                action: 'wave',
                expression: 'happy',
                start: 1,
                duration: 3,
              },
            ],
            camera: [
              {
                shot: 'tracking',
                description: 'Track beside elephant on bridge',
                start: 0,
                duration: 5,
              },
            ],
            lightingNotes: 'Stronger sidelight, soft shadows on water',
            transitionIn: 'cut',
            transitionOut: 'cut',
            audioNotes: 'Wood creaks, water below',
          },
          {
            id: 'scene_03',
            title: 'Bridge Breaks',
            description: 'The bridge collapses; elephant falls into the river.',
            duration: 4,
            environment: 'jungle',
            characters: ['char_elephant', 'char_monkey'],
            characterPositions: {
              char_elephant: { x: 0.5, y: 0.4, z: 0 },
              char_monkey: { x: 3, y: 2.5, z: -2 },
            },
            actions: [
              {
                characterId: 'char_elephant',
                action: 'fall',
                expression: 'surprised',
                start: 0.8,
                duration: 3,
                position: { x: 0.5, y: -2, z: 0 },
              },
              {
                characterId: 'char_monkey',
                action: 'lookAround',
                expression: 'surprised',
                start: 0,
                duration: 2,
              },
            ],
            camera: [
              {
                shot: 'close',
                description: 'Push in as planks snap, then tilt down to splash',
                start: 0,
                duration: 4,
              },
            ],
            lightingNotes: 'Quick contrast pulse on break',
            transitionIn: 'cut',
            transitionOut: 'cut',
            audioNotes: 'Crack, splash, thud',
          },
          {
            id: 'scene_04',
            title: 'Monkey Laughs',
            description: 'Monkey laughs while elephant resurfaces embarrassed.',
            duration: 4,
            environment: 'jungle',
            characters: ['char_elephant', 'char_monkey'],
            characterPositions: {
              char_elephant: { x: 0.5, y: -1.2, z: 0 },
              char_monkey: { x: 2.5, y: 2.2, z: -1.5 },
            },
            actions: [
              {
                characterId: 'char_monkey',
                action: 'laugh',
                expression: 'laughing',
                start: 0,
                duration: 4,
              },
              {
                characterId: 'char_elephant',
                action: 'swim',
                expression: 'sad',
                start: 0.5,
                duration: 3.5,
              },
            ],
            camera: [
              {
                shot: 'orbit',
                description: 'Playful orbit around laughing monkey, reveal elephant in river',
                start: 0,
                duration: 4,
              },
            ],
            lightingNotes: 'Bright colorful rim lights for comedy beat',
            transitionIn: 'cut',
            transitionOut: 'fade',
            audioNotes: 'Monkey laugh SFX, water laps, soft stinger',
            timelineNotes: 'Hold on laugh for punchline',
          },
        ],
        totalDuration: 17,
        createdAt: timestamp,
        updatedAt: timestamp,
      });
    }

    // Generic fallback: 2-scene short
    const hasRobot = mentions(prompt, ['robot']);
    const kind = hasRobot ? 'robot' : mentions(prompt, ['cat']) ? 'cat' : 'human';
    const env = mentions(prompt, ['ocean', 'sea'])
      ? 'ocean'
      : mentions(prompt, ['city'])
        ? 'city'
        : 'studio';

    return StoryboardDocumentSchema.parse({
      version: 1,
      title: input.title ?? 'Untitled Cartoon',
      prompt,
      style,
      summary: `Short cartoon derived from prompt: ${prompt.slice(0, 120)}`,
      characters: [
        {
          id: createId('char'),
          kind,
          name: kind === 'robot' ? 'Beep' : kind === 'cat' ? 'Whiskers' : 'Hero',
          role: 'lead',
        },
      ],
      scenes: [
        {
          id: createId('scene'),
          title: 'Opening',
          description: 'Character enters and looks around.',
          duration: 4,
          environment: env,
          characters: [],
          characterPositions: {},
          actions: [
            {
              characterId: 'lead',
              action: 'walk',
              expression: 'curious',
              start: 0,
              duration: 4,
            },
          ],
          camera: [
            { shot: 'wide', description: 'Establishing shot', start: 0, duration: 4 },
          ],
          transitionIn: 'fade',
          transitionOut: 'cut',
        },
        {
          id: createId('scene'),
          title: 'Finale',
          description: 'Character celebrates.',
          duration: 4,
          environment: env,
          characters: [],
          characterPositions: {},
          actions: [
            {
              characterId: 'lead',
              action: 'dance',
              expression: 'happy',
              start: 0,
              duration: 4,
            },
          ],
          camera: [
            { shot: 'orbit', description: 'Orbit celebration', start: 0, duration: 4 },
          ],
          transitionIn: 'cut',
          transitionOut: 'fade',
        },
      ],
      totalDuration: 8,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
  }
}

export class OptionalAiDirector implements Director {
  constructor(
    private readonly fallback: Director = new DeterministicMockDirector(),
    private readonly adapter?: (input: DirectorInput) => Promise<StoryboardDocument>,
  ) {}

  async generate(input: DirectorInput): Promise<StoryboardDocument> {
    if (!this.adapter) return this.fallback.generate(input);
    try {
      const result = await this.adapter(input);
      return StoryboardDocumentSchema.parse(result);
    } catch {
      return this.fallback.generate(input);
    }
  }
}
