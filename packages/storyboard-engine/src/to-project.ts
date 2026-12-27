import type { ProjectDocument, StoryboardDocument } from '@cartoon/shared-types';
import { ProjectDocumentSchema } from '@cartoon/shared-types';
import { createId, nowIso } from '@cartoon/project-core';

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
        position,
        rotation: { x: 0, y: 0, z: 0 },
        expression: action?.expression ?? ('neutral' as const),
        action: action?.action ?? ('idle' as const),
        actionStart: action?.start ?? 0,
        actionDuration: action?.duration ?? scene.duration,
      };
    });

    const cameraKeyframes = scene.camera.map((cam, index) => {
      const t = cam.start;
      const radius = cam.shot === 'close' ? 4 : cam.shot === 'medium' ? 8 : 14;
      const height = cam.shot === 'close' ? 2 : 5;
      const angle = (index / Math.max(1, scene.camera.length)) * Math.PI * 0.5;
      return {
        time: t,
        position: {
          x: Math.cos(angle) * radius,
          y: height,
          z: Math.sin(angle) * radius + 6,
        },
        lookAt: { x: 0, y: 1, z: 0 },
        fov: cam.shot === 'close' ? 35 : 45,
      };
    });

    const props =
      scene.environment === 'jungle'
        ? [
            {
              id: `${scene.id}_bridge`,
              kind: 'bridge' as const,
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
      characters,
      props,
      camera: {
        type: 'perspective' as const,
        position: cameraKeyframes[0]?.position ?? { x: 8, y: 6, z: 12 },
        lookAt: { x: 0, y: 1, z: 0 },
        fov: 45,
        near: 0.1,
        far: 500,
        keyframes: cameraKeyframes,
      },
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
      tracks: scenes.flatMap((scene) =>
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
    },
    audio: {
      clips: [
        {
          id: createId('audio'),
          name: 'Jungle Ambience',
          kind: 'ambiance',
          procedural: { type: 'birds', duration: storyboard.totalDuration },
          start: 0,
          duration: storyboard.totalDuration,
          volume: 0.4,
          fadeIn: 0.5,
          fadeOut: 0.5,
        },
        {
          id: createId('audio'),
          name: 'Splash',
          kind: 'sfx',
          procedural: { type: 'splash', duration: 0.8 },
          start: 9.5,
          duration: 0.8,
          volume: 0.8,
          fadeIn: 0,
          fadeOut: 0.2,
          sceneId: 'scene_03',
        },
        {
          id: createId('audio'),
          name: 'Laugh',
          kind: 'sfx',
          procedural: { type: 'laugh', duration: 2 },
          start: 13,
          duration: 2,
          volume: 0.7,
          fadeIn: 0,
          fadeOut: 0.3,
          sceneId: 'scene_04',
        },
      ],
      subtitles: [
        {
          id: createId('sub'),
          text: 'Watch your step, Ellie!',
          start: 4.5,
          end: 7,
          sceneId: 'scene_02',
        },
        {
          id: createId('sub'),
          text: 'Ha ha ha!',
          start: 13.2,
          end: 15.5,
          sceneId: 'scene_04',
        },
      ],
      masterVolume: 1,
    },
    selectedSceneId: scenes[0]?.id,
  });
}
