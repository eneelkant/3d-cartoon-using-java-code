import type { FilmShot, ProjectDocument, StoryboardDocument } from '@cartoon/shared-types';
import { ProjectDocumentSchema } from '@cartoon/shared-types';
import { createId, nowIso } from '@cartoon/project-core';
import { legacyShotToFilmType, shotsToCameraConfig } from '@cartoon/animation-engine';

function storyboardToScenes(storyboard: StoryboardDocument) {
  return storyboard.scenes.map((scene) => {
    const characters = scene.characters.map((charId) => {
      const profile = storyboard.characters.find((c) => c.id === charId);
      const action = scene.actions.find((a) => a.characterId === charId);
      const position = scene.characterPositions[charId] ?? { x: 0, y: 0, z: 0 };
      return {
        id: charId,
        kind: profile?.kind ?? ('human' as const),
        name: profile?.name ?? charId,
        libraryCharacterId: charId,
        position,
        rotation: { x: 0, y: 0, z: 0 },
        expression: action?.expression ?? ('neutral' as const),
        action: action?.action ?? ('idle' as const),
        actionStart: action?.start ?? 0,
        actionDuration: action?.duration ?? scene.duration,
      };
    });

    const positions: Record<string, { x: number; y: number; z: number }> = {
      ...scene.characterPositions,
    };

    const shots: FilmShot[] = scene.camera.map((cam, index) => {
      const mapped = cam.shotType
        ? { shotType: cam.shotType, movement: cam.movement ?? ('static' as const) }
        : legacyShotToFilmType(cam.shot);
      return {
        id: `${scene.id}_shot_${index + 1}`,
        name: cam.description.slice(0, 48) || `Shot ${index + 1}`,
        description: cam.description,
        shotType: mapped.shotType,
        movement: mapped.movement,
        start: cam.start,
        duration: cam.duration,
        characterFocusId: cam.characterFocusId,
        environmentFocus: false,
        animationRefs: [],
        easing: 'easeInOut' as const,
      };
    });

    const camera = shots.length
      ? shotsToCameraConfig(shots, positions)
      : {
          type: 'perspective' as const,
          position: { x: 8, y: 6, z: 12 },
          lookAt: { x: 0, y: 1, z: 0 },
          fov: 45,
          near: 0.1,
          far: 500,
          keyframes: [],
        };

    const props =
      scene.environment === 'jungle' || scene.environment === 'river'
        ? [
            {
              id: `${scene.id}_bridge`,
              kind: 'bridge' as const,
              libraryPropId: 'prop_bridge_main',
              position: { x: 0, y: 0.2, z: 0 },
              rotation: { x: 0, y: 0, z: 0 },
              scale: { x: 1, y: 1, z: 1 },
              color: '#8b5a2b',
              breakAt: scene.title.toLowerCase().includes('break') ? 0.8 : undefined,
            },
          ]
        : [];

    return {
      id: scene.id,
      title: scene.title,
      description: scene.description,
      duration: scene.duration,
      environment: scene.environment,
      backgroundColor: '#87ceeb',
      timeOfDay: 'day' as const,
      weather: 'clear' as const,
      characters,
      props,
      camera,
      shots,
      lighting: {
        ambient: { color: '#99bbdd', intensity: 0.5 },
        lights: [
          {
            id: 'key',
            type: 'directional' as const,
            color: '#fff2dd',
            intensity: 1.2,
            position: { x: 8, y: 14, z: 6 },
            castShadow: true,
          },
          {
            id: 'rim',
            type: 'directional' as const,
            color: '#88ccff',
            intensity: 0.4,
            position: { x: -6, y: 8, z: -4 },
            castShadow: false,
          },
        ],
        fog: { enabled: true, color: '#a8d8a8', near: 25, far: 70 },
        shadows: true,
      },
      transitionIn: scene.transitionIn,
      transitionOut: scene.transitionOut,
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
      audioTrackIds: [],
      subtitleIds: [],
    };
  });
}

export function storyboardToProject(
  storyboard: StoryboardDocument,
  name?: string,
): ProjectDocument {
  const scenes = storyboardToScenes(storyboard);
  const timestamp = nowIso();
  return ProjectDocumentSchema.parse({
    metadata: {
      id: createId('proj'),
      name: name ?? storyboard.title,
      description: storyboard.summary,
      createdAt: timestamp,
      updatedAt: timestamp,
      schemaVersion: 1,
      tags: ['storyboard'],
    },
    prompt: storyboard.prompt,
    style: storyboard.style,
    storyboard,
    scenes,
    characterProfiles: storyboard.characters.map((c) => ({
      id: c.id,
      kind: c.kind,
      name: c.name,
      appearance: {},
      notes: c.role,
    })),
    timeline: {
      fps: 24,
      duration: storyboard.totalDuration,
      tracks: [
        ...scenes.flatMap((scene) =>
          scene.characters.map((character) => ({
            id: createId('track'),
            name: `${character.name} / ${scene.title}`,
            kind: 'character' as const,
            targetId: character.id,
            keyframes: [
              {
                id: createId('kf'),
                time: character.actionStart,
                property: 'position' as const,
                value: character.position,
                easing: 'easeInOut' as const,
              },
            ],
            muted: false,
            locked: false,
          })),
        ),
        ...scenes.flatMap((scene) =>
          scene.shots.map((shot) => ({
            id: createId('track'),
            name: `Camera / ${shot.name}`,
            kind: 'camera' as const,
            targetId: shot.id,
            keyframes: [
              {
                id: createId('kf'),
                time: shot.start,
                property: 'fov' as const,
                value: 45,
                easing: shot.easing,
              },
            ],
            muted: false,
            locked: false,
          })),
        ),
      ],
    },
    audio: {
      clips: [
        {
          id: createId('audio'),
          name: 'Ambience',
          kind: 'ambiance',
          procedural: { type: 'birds', duration: storyboard.totalDuration },
          start: 0,
          duration: storyboard.totalDuration,
          volume: 0.4,
          fadeIn: 0.5,
          fadeOut: 0.5,
        },
      ],
      subtitles: [],
      masterVolume: 1,
    },
    selectedSceneId: scenes[0]?.id,
    selectedShotId: scenes[0]?.shots[0]?.id,
  });
}
