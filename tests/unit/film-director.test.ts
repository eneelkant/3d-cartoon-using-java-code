import { describe, expect, it } from 'vitest';
import { shotsToCameraConfig } from '@cartoon/animation-engine';
import {
  ContinuityReportSchema,
  FilmSettingsSchema,
  FilmShotSchema,
  ProjectDocumentSchema,
} from '@cartoon/shared-types';
import {
  DeterministicFilmDirector,
  pickTemplate,
  validateFilmContinuity,
} from '@cartoon/storyboard-engine';
import {
  frameToSeconds,
  secondsToFrame,
  syncTimelineDuration,
  totalFilmDuration,
  transitionOverlayOpacity,
} from '@cartoon/timeline-engine';

describe('film schema', () => {
  it('parses film settings and shots', () => {
    const film = FilmSettingsSchema.parse({
      title: 'Test',
      genre: 'comedy',
      targetDuration: 60,
    });
    expect(film.schemaVersion).toBe(1);
    expect(film.fps).toBe(24);
    const shot = FilmShotSchema.parse({
      id: 'shot_1',
      name: 'Wide',
      shotType: 'establishing',
      movement: 'dollyIn',
      start: 0,
      duration: 3,
    });
    expect(shot.easing).toBe('easeInOut');
  });
});

describe('storyboard generation', () => {
  it('creates multi-scene film from NL story', async () => {
    const director = new DeterministicFilmDirector();
    const { project, storyboard, continuity } = await director.createFilmProject({
      prompt:
        'Create a 60-second funny jungle story where a baby elephant meets a monkey, they compete in a race, the elephant slips, and both characters laugh together.',
      title: 'Jungle Race',
      genre: 'comedy',
      targetDuration: 60,
    });
    expect(storyboard.scenes.length).toBeGreaterThanOrEqual(3);
    expect(project.scenes.length).toBe(storyboard.scenes.length);
    expect(project.film?.genre).toBe('comedy');
    expect(totalFilmDuration(project)).toBeCloseTo(60, 0);
    expect(project.scenes.every((s) => s.shots.length >= 1)).toBe(true);
    expect(project.scenes[0]?.characters[0]?.libraryCharacterId).toBeTruthy();
    expect(ContinuityReportSchema.parse(continuity).ok).toBe(true);
    const parsed = ProjectDocumentSchema.parse(project);
    expect(parsed.scenes[0]?.transitionOutEffect?.type).toBeTruthy();
  });

  it('picks templates from keywords', () => {
    expect(pickTemplate('funny laugh comedy').id).toBe('comedy');
    expect(pickTemplate('epic adventure quest').id).toBe('adventure');
  });
});

describe('camera director', () => {
  it('expands shots into continuous keyframes', () => {
    const cam = shotsToCameraConfig(
      [
        {
          id: 'a',
          name: 'Est',
          description: '',
          shotType: 'establishing',
          movement: 'dollyIn',
          start: 0,
          duration: 2,
          environmentFocus: true,
          animationRefs: [],
          easing: 'easeInOut',
        },
        {
          id: 'b',
          name: 'Close',
          description: '',
          shotType: 'close',
          movement: 'static',
          start: 2,
          duration: 2,
          characterFocusId: 'char_elephant',
          environmentFocus: false,
          animationRefs: [],
          easing: 'easeInOut',
        },
      ],
      { char_elephant: { x: 1, y: 0, z: 0 } },
    );
    expect(cam.keyframes.length).toBeGreaterThanOrEqual(2);
    expect(cam.keyframes[0]?.time).toBe(0);
  });
});

describe('timeline + transitions', () => {
  it('converts frames and computes overlay opacity', async () => {
    expect(secondsToFrame(1, 24)).toBe(24);
    expect(frameToSeconds(48, 24)).toBe(2);
    const director = new DeterministicFilmDirector();
    const { project } = await director.createFilmProject({
      prompt: 'elephant monkey jungle funny',
      targetDuration: 20,
    });
    const synced = syncTimelineDuration(project);
    expect(synced.timeline.duration).toBe(totalFilmDuration(synced));
    const opacity = transitionOverlayOpacity(synced, 0.1);
    expect(opacity).toBeGreaterThanOrEqual(0);
    expect(opacity).toBeLessThanOrEqual(1);
  });
});

describe('continuity', () => {
  it('flags missing camera targets', async () => {
    const director = new DeterministicFilmDirector();
    const { project } = await director.createFilmProject({
      prompt: 'elephant monkey jungle',
      targetDuration: 20,
    });
    project.scenes[0]!.shots[0]!.characterFocusId = 'missing_char';
    const report = validateFilmContinuity(project);
    expect(report.issues.some((i) => i.code === 'missing_camera_target')).toBe(true);
  });
});
