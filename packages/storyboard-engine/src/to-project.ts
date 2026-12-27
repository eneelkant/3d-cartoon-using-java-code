import {
  DEFAULT_VOICE_PROFILES,
  estimateSpeechDuration,
  generateApproximateLipSync,
} from '@cartoon/audio-engine';
import type { AudioProject, FilmShot, ProjectDocument, StoryboardDocument } from '@cartoon/shared-types';
import { ProjectDocumentSchema } from '@cartoon/shared-types';
import { createId, nowIso } from '@cartoon/project-core';
import { legacyShotToFilmType, shotsToCameraConfig } from '@cartoon/animation-engine';

function buildDemoAudio(
  storyboard: StoryboardDocument,
  scenes: Array<{ id: string; duration: number }>,
): AudioProject {
  const duration = storyboard.totalDuration;
  const elephant = storyboard.characters.find((c) => c.kind === 'elephant');
  const monkey = storyboard.characters.find((c) => c.kind === 'monkey');
  const scene0 = scenes[0];
  const sceneLast = scenes[scenes.length - 1] ?? scene0;

  const ellieText = 'Hello Max! Where are you going?';
  const maxText = 'Across the bridge! Race you there!';
  const ellieDur = estimateSpeechDuration(ellieText, 1.05);
  const maxDur = estimateSpeechDuration(maxText, 1.15);
  const ellieStart = Math.min(1.2, Math.max(0.4, (scene0?.duration ?? 4) * 0.25));
  const maxStart = Math.min(
    duration - maxDur - 0.5,
    (sceneLast?.duration ?? 4) > 0
      ? scenes.slice(0, -1).reduce((a, s) => a + s.duration, 0) + 0.6
      : ellieStart + ellieDur + 0.4,
  );

  const dialogue = [];
  if (elephant) {
    dialogue.push({
      id: createId('dlg'),
      characterId: elephant.id,
      text: ellieText,
      voiceProfileId: 'voice_ellie',
      start: ellieStart,
      duration: ellieDur,
      playbackRate: 1,
      volume: 1,
      language: 'en',
      emotion: 'happy' as const,
      subtitleText: ellieText,
      sceneId: scene0?.id,
      speechSource: 'tts' as const,
      lipSync: generateApproximateLipSync(ellieText, ellieDur),
    });
  }
  if (monkey) {
    dialogue.push({
      id: createId('dlg'),
      characterId: monkey.id,
      text: maxText,
      voiceProfileId: 'voice_miko',
      start: maxStart,
      duration: maxDur,
      playbackRate: 1,
      volume: 1,
      language: 'en',
      emotion: 'laughing' as const,
      subtitleText: maxText,
      sceneId: sceneLast?.id,
      speechSource: 'tts' as const,
      lipSync: generateApproximateLipSync(maxText, maxDur),
    });
  }

  return {
    clips: [
      {
        id: createId('audio'),
        name: 'Jungle ambience',
        kind: 'ambiance' as const,
        procedural: { type: 'birds' as const, duration },
        start: 0,
        duration,
        volume: 0.35,
        fadeIn: 0.5,
        fadeOut: 0.5,
        loop: false,
        muted: false,
      },
      {
        id: createId('audio'),
        name: 'Playful sting',
        kind: 'music' as const,
        procedural: { type: 'bounce' as const, duration: 1.2 },
        start: Math.max(0, maxStart - 0.2),
        duration: 1.2,
        volume: 0.25,
        fadeIn: 0.1,
        fadeOut: 0.3,
        loop: false,
        muted: false,
      },
      {
        id: createId('audio'),
        name: 'Whoosh',
        kind: 'sfx' as const,
        procedural: { type: 'whoosh' as const, duration: 0.6 },
        start: Math.max(0.5, duration * 0.45),
        duration: 0.6,
        volume: 0.5,
        fadeIn: 0.05,
        fadeOut: 0.1,
        loop: false,
        muted: false,
      },
    ],
    subtitles: dialogue.map((d) => ({
      id: `sub_${d.id}`,
      text: d.subtitleText ?? d.text,
      start: d.start,
      end: d.start + d.duration,
      sceneId: d.sceneId,
      dialogueId: d.id,
      language: 'en',
    })),
    subtitleStyle: {
      fontSize: 28,
      position: 'bottom',
      align: 'center',
      color: '#ffffff',
      background: '#00000099',
      outline: '#000000',
    },
    masterVolume: 1,
    assets: [],
    voiceProfiles: structuredClone(DEFAULT_VOICE_PROFILES),
    dialogue,
    tracks: [
      {
        id: 'track_dialogue',
        name: 'Dialogue',
        kind: 'dialogue' as const,
        clipIds: [],
        dialogueIds: dialogue.map((d) => d.id),
        volume: 1,
        muted: false,
        solo: false,
        order: 0,
      },
      {
        id: 'track_music',
        name: 'Music',
        kind: 'music' as const,
        clipIds: [],
        dialogueIds: [],
        volume: 0.7,
        muted: false,
        solo: false,
        order: 1,
      },
      {
        id: 'track_sfx',
        name: 'SFX',
        kind: 'sfx' as const,
        clipIds: [],
        dialogueIds: [],
        volume: 1,
        muted: false,
        solo: false,
        order: 2,
      },
    ],
    mix: {
      masterVolume: 1,
      dialogueDuckDb: -9,
      duckingEnabled: true,
      musicFadeIn: 0.5,
      musicFadeOut: 0.5,
    },
  };
}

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
    audio: buildDemoAudio(storyboard, scenes),
    selectedSceneId: scenes[0]?.id,
    selectedShotId: scenes[0]?.shots[0]?.id,
  });
}
