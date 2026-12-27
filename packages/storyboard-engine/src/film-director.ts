import { nowIso } from '@cartoon/project-core';
import {
  FilmGenreSchema,
  StoryboardDocumentSchema,
  type EnvironmentKind,
  type FilmGenre,
  type FilmSettings,
  type ProjectDocument,
  type StoryboardDocument,
  type StylePresetId,
} from '@cartoon/shared-types';
import { pickTemplate, type FilmTemplate } from './film-templates.js';
import { storyboardToProject } from './to-project.js';
import { validateFilmContinuity } from './continuity.js';
import { syncTimelineDuration } from '@cartoon/timeline-engine';

export interface FilmDirectorInput {
  prompt: string;
  title?: string;
  style?: StylePresetId;
  genre?: FilmGenre;
  targetDuration?: number;
  templateId?: string;
}

export interface AiFilmProvider {
  generateStoryboard?(input: FilmDirectorInput): Promise<StoryboardDocument | null>;
}

function mentions(prompt: string, words: string[]): boolean {
  const p = prompt.toLowerCase();
  return words.some((w) => p.includes(w.toLowerCase()));
}

function parseDuration(prompt: string, fallback: number): number {
  const m = prompt.match(/(\d+)\s*-?\s*second/);
  if (m) return Math.max(15, Math.min(180, Number(m[1])));
  const m2 = prompt.match(/(\d+)\s*s\b/);
  if (m2) return Math.max(15, Math.min(180, Number(m2[1])));
  return fallback;
}

function pickEnvironment(prompt: string, beatIndex: number): EnvironmentKind {
  const p = prompt.toLowerCase();
  if (mentions(p, ['beach', 'ocean', 'sea'])) return beatIndex === 0 ? 'beach' : 'ocean';
  if (mentions(p, ['village', 'town'])) return 'village';
  if (mentions(p, ['indoor', 'room', 'house'])) return 'indoor';
  if (mentions(p, ['grass', 'savanna', 'plain'])) return 'grassland';
  if (mentions(p, ['forest'])) return 'fantasyForest';
  if (mentions(p, ['desert'])) return 'desert';
  if (mentions(p, ['mountain'])) return 'mountain';
  if (mentions(p, ['city'])) return 'city';
  if (mentions(p, ['river', 'bridge'])) return beatIndex === 2 ? 'river' : 'jungle';
  return 'jungle';
}

function buildCharacters(prompt: string): StoryboardDocument['characters'] {
  const chars: StoryboardDocument['characters'] = [];
  const hasElephant = mentions(prompt, ['elephant', 'ellie']);
  const hasMonkey = mentions(prompt, ['monkey', 'miko', 'max']);
  if (hasElephant || (!hasElephant && !hasMonkey)) {
    chars.push({
      id: 'char_elephant',
      kind: 'elephant',
      name: mentions(prompt, ['ellie']) ? 'Ellie' : 'Ellie',
      role: 'protagonist',
    });
  }
  if (hasMonkey || (!hasElephant && !hasMonkey) || mentions(prompt, ['race', 'funny', 'jungle'])) {
    chars.push({
      id: 'char_monkey',
      kind: 'monkey',
      name: mentions(prompt, ['max']) ? 'Max' : 'Miko',
      role: 'comic relief',
    });
  }
  if (mentions(prompt, ['lion'])) {
    chars.push({ id: 'char_lion', kind: 'lion', name: 'Leo', role: 'supporting' });
  }
  if (chars.length === 0) {
    chars.push({ id: 'char_boy', kind: 'human', name: 'Hero', role: 'protagonist' });
  }
  return chars;
}

function beatShots(
  beatIndex: number,
  duration: number,
  charIds: string[],
  funny: boolean,
): StoryboardDocument['scenes'][0]['camera'] {
  const focus = charIds[beatIndex % charIds.length];
  const half = duration / 2;
  const shots: StoryboardDocument['scenes'][0]['camera'] = [
    {
      shot: beatIndex === 0 ? 'wide' : 'medium',
      shotType: beatIndex === 0 ? 'establishing' : 'medium',
      movement: beatIndex === 0 ? 'dollyIn' : 'static',
      description: beatIndex === 0 ? 'Establishing wide' : 'Medium coverage',
      start: 0,
      duration: half,
      characterFocusId: focus,
    },
    {
      shot: funny && beatIndex >= 2 ? 'close' : 'tracking',
      shotType: funny && beatIndex >= 2 ? 'close' : 'full',
      movement: beatIndex === 1 ? 'tracking' : beatIndex === 2 ? 'orbit' : 'dollyOut',
      description: funny ? 'Comic reaction' : 'Follow action',
      start: half,
      duration: duration - half,
      characterFocusId: charIds[(beatIndex + 1) % charIds.length],
    },
  ];
  return shots;
}

function beatActions(
  beatIndex: number,
  duration: number,
  characters: StoryboardDocument['characters'],
  prompt: string,
): StoryboardDocument['scenes'][0]['actions'] {
  const funny = mentions(prompt, ['funny', 'laugh', 'comedy', 'slip']);
  const race = mentions(prompt, ['race', 'compete', 'run']);
  const elephant = characters.find((c) => c.kind === 'elephant');
  const monkey = characters.find((c) => c.kind === 'monkey');
  const actions: StoryboardDocument['scenes'][0]['actions'] = [];

  if (beatIndex === 0) {
    if (elephant) {
      actions.push({
        characterId: elephant.id,
        action: 'walk',
        expression: 'curious',
        start: 0,
        duration,
        position: { x: -2, y: 0, z: 0 },
      });
    }
    if (monkey) {
      actions.push({
        characterId: monkey.id,
        action: 'wave',
        expression: 'happy',
        start: duration * 0.2,
        duration: duration * 0.8,
        position: { x: 3, y: 0, z: 1 },
      });
    }
  } else if (beatIndex === 1) {
    if (elephant) {
      actions.push({
        characterId: elephant.id,
        action: race ? 'run' : 'walk',
        expression: race ? 'surprised' : 'happy',
        start: 0,
        duration,
        position: { x: 1, y: 0, z: 0 },
      });
    }
    if (monkey) {
      actions.push({
        characterId: monkey.id,
        action: race ? 'run' : 'dance',
        expression: 'laughing',
        start: 0,
        duration,
        position: { x: 2.5, y: 0, z: 1.5 },
      });
    }
  } else if (beatIndex === 2) {
    if (elephant) {
      actions.push({
        characterId: elephant.id,
        action: funny || mentions(prompt, ['slip', 'fall']) ? 'fall' : 'jump',
        expression: 'scared',
        start: 0,
        duration,
        position: { x: 0, y: 0, z: 0 },
      });
    }
    if (monkey) {
      actions.push({
        characterId: monkey.id,
        action: 'laugh',
        expression: 'laughing',
        start: duration * 0.3,
        duration: duration * 0.7,
        position: { x: 2, y: 0, z: 2 },
      });
    }
  } else {
    for (const c of characters) {
      actions.push({
        characterId: c.id,
        action: funny ? 'laugh' : 'celebrate',
        expression: 'happy',
        start: 0,
        duration,
        position: c.kind === 'elephant' ? { x: -1.5, y: 0, z: 0 } : { x: 1.5, y: 0, z: 1 },
      });
    }
  }
  return actions;
}

/** Deterministic film storyboard generator with optional AI adapter hook. */
export class DeterministicFilmDirector {
  constructor(private readonly ai?: AiFilmProvider) {}

  async generate(input: FilmDirectorInput): Promise<StoryboardDocument> {
    const fromAi = await this.ai?.generateStoryboard?.(input);
    if (fromAi) return StoryboardDocumentSchema.parse(fromAi);

    const prompt = input.prompt.trim();
    const genre = input.genre ? FilmGenreSchema.parse(input.genre) : undefined;
    const template = pickTemplate(prompt, genre);
    const target = input.targetDuration ?? parseDuration(prompt, template.defaultDuration);
    const characters = buildCharacters(prompt);
    const charIds = characters.map((c) => c.id);
    const beatCount = template.beatTitles.length;
    const sceneDuration = target / beatCount;
    const funny = mentions(prompt, ['funny', 'laugh', 'comedy', 'slip']);
    const timestamp = nowIso();

    const scenes = template.beatTitles.map((title, index) => {
      const environment = pickEnvironment(prompt, index);
      const positions: Record<string, { x: number; y: number; z: number }> = {};
      characters.forEach((c, i) => {
        positions[c.id] = {
          x: -3 + i * 3,
          y: 0,
          z: i * 0.8,
        };
      });
      return {
        id: `scene_${String(index + 1).padStart(2, '0')}`,
        title,
        description: `${title}: ${prompt.slice(0, 120)}`,
        duration: sceneDuration,
        environment,
        characters: charIds,
        characterPositions: positions,
        actions: beatActions(index, sceneDuration, characters, prompt),
        camera: beatShots(index, sceneDuration, charIds, funny),
        lightingNotes: index === 0 ? 'Warm morning key light' : 'Match previous scene lighting',
        transitionIn: index === 0 ? ('fade' as const) : ('cut' as const),
        transitionOut: index === beatCount - 1 ? ('fade' as const) : ('dissolve' as const),
        audioNotes: funny ? 'Comedy sting' : 'Adventure underscore',
        timelineNotes: `Beat ${index + 1}/${beatCount}`,
      };
    });

    return StoryboardDocumentSchema.parse({
      version: 1,
      title: input.title ?? titleFromPrompt(prompt, template),
      prompt,
      style: input.style ?? 'classicCartoon',
      summary: `A ${template.label.toLowerCase()} (~${Math.round(target)}s) with ${characters
        .map((c) => c.name)
        .join(' and ')}.`,
      characters,
      scenes,
      totalDuration: target,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
  }

  async createFilmProject(input: FilmDirectorInput): Promise<{
    project: ProjectDocument;
    storyboard: StoryboardDocument;
    continuity: ReturnType<typeof validateFilmContinuity>;
  }> {
    const storyboard = await this.generate(input);
    let project = storyboardToProject(storyboard, input.title ?? storyboard.title);
    const template = pickTemplate(input.prompt, input.genre);
    const film: FilmSettings = {
      schemaVersion: 1,
      title: storyboard.title,
      description: storyboard.summary,
      genre: template.genre,
      targetDuration: storyboard.totalDuration,
      aspectRatio: '16:9',
      fps: 24,
      resolution: { width: 1280, height: 720 },
      visualStyle: storyboard.style,
      templateId: template.id,
    };
    project = {
      ...project,
      film,
      metadata: {
        ...project.metadata,
        tags: [...new Set([...(project.metadata.tags ?? []), 'film-director', template.id])],
      },
    };
    // Attach libraryCharacterId for continuity with P002
    project = {
      ...project,
      scenes: project.scenes.map((scene) => ({
        ...scene,
        characters: scene.characters.map((c) => ({
          ...c,
          libraryCharacterId: c.libraryCharacterId ?? c.id,
        })),
        transitionInEffect: {
          type: scene.transitionIn,
          duration: scene.transitionIn === 'cut' ? 0 : 0.5,
          easing: 'easeInOut' as const,
        },
        transitionOutEffect: {
          type: scene.transitionOut,
          duration: scene.transitionOut === 'cut' ? 0 : 0.5,
          easing: 'easeInOut' as const,
        },
      })),
    };
    project = syncTimelineDuration(project);
    const continuity = validateFilmContinuity(project);
    if (continuity.ok) {
      project = {
        ...project,
        film: { ...project.film!, continuityCheckedAt: continuity.checkedAt },
      };
    }
    return { project, storyboard, continuity };
  }
}

function titleFromPrompt(prompt: string, template: FilmTemplate): string {
  if (mentions(prompt, ['elephant']) && mentions(prompt, ['monkey'])) {
    return 'Jungle Friends Adventure';
  }
  return `${template.label}: ${prompt.slice(0, 40)}${prompt.length > 40 ? '…' : ''}`;
}
