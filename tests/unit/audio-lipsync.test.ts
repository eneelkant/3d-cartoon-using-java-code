import { describe, expect, it } from 'vitest';
import {
  DEFAULT_VOICE_PROFILES,
  clipGainAt,
  dialogueEmotionToExpression,
  dialoguePlaybackAt,
  dialogueToSubtitles,
  estimateSpeechDuration,
  exportSrt,
  exportVtt,
  generateApproximateLipSync,
  generateProceduralPcm,
  mixPcmTracks,
  pcmToWavBuffer,
  validateAudioUpload,
  visemeAtTime,
  visemeMouthShape,
} from '@cartoon/audio-engine/node';
import { DialogueClipSchema, VoiceProfileSchema } from '@cartoon/shared-types';

describe('audio schemas', () => {
  it('validates voice profiles and dialogue clips', () => {
    for (const v of DEFAULT_VOICE_PROFILES) {
      expect(VoiceProfileSchema.parse(v).id).toBe(v.id);
    }
    const clip = DialogueClipSchema.parse({
      id: 'dlg_1',
      characterId: 'char_elephant',
      text: 'Hello!',
      start: 0,
      duration: 1.5,
    });
    expect(clip.speechSource).toBe('tts');
  });
});

describe('audio asset validation', () => {
  it('accepts wav and rejects path traversal', () => {
    expect(
      validateAudioUpload({ filename: 'line.wav', mimeType: 'audio/wav', byteSize: 1024 }).extension,
    ).toBe('.wav');
    expect(() =>
      validateAudioUpload({
        filename: '../secret.wav',
        mimeType: 'audio/wav',
        byteSize: 10,
      }),
    ).toThrow(/Invalid filename/);
  });
});

describe('visemes and lip-sync', () => {
  it('maps text to approximate viseme events', () => {
    const data = generateApproximateLipSync('Hello Max!', 2);
    expect(data.method).toBe('approximate');
    expect(data.events.length).toBeGreaterThan(3);
    expect(visemeAtTime(data, 0.1)?.visemeId).toBeTruthy();
    expect(visemeMouthShape('AI').open).toBeGreaterThan(visemeMouthShape('MBP').open);
  });

  it('interpolates dialogue playback state', () => {
    const lipSync = generateApproximateLipSync('Hi', 1);
    const states = dialoguePlaybackAt(
      [
        {
          id: 'd1',
          characterId: 'c1',
          text: 'Hi',
          start: 1,
          duration: 1,
          playbackRate: 1,
          volume: 1,
          language: 'en',
          emotion: 'happy',
          speechSource: 'tts',
          lipSync,
        },
      ],
      1.2,
    );
    expect(states[0]?.expression).toBe('happy');
    expect(states[0]?.visemeId).toBeTruthy();
  });
});

describe('subtitles', () => {
  it('exports srt and vtt', () => {
    const cues = dialogueToSubtitles([
      {
        id: 'd1',
        characterId: 'c1',
        text: 'Hello',
        start: 0,
        duration: 1.25,
        playbackRate: 1,
        volume: 1,
        language: 'en',
        emotion: 'neutral',
        speechSource: 'tts',
      },
    ]);
    const srt = exportSrt(cues);
    const vtt = exportVtt(cues);
    expect(srt).toContain('-->');
    expect(vtt.startsWith('WEBVTT')).toBe(true);
  });
});

describe('mixer and volume', () => {
  it('applies fades and ducking', () => {
    const music = generateProceduralPcm('bounce', 2);
    const voice = generateProceduralPcm('beep', 0.5);
    const mixed = mixPcmTracks(
      [
        {
          start: 0,
          duration: 2,
          volume: 0.5,
          fadeIn: 0.2,
          fadeOut: 0.2,
          pcm: music,
          sampleRate: 44100,
          isDialogue: false,
        },
        {
          start: 0.5,
          duration: 0.5,
          volume: 1,
          fadeIn: 0,
          fadeOut: 0,
          pcm: voice,
          sampleRate: 44100,
          isDialogue: true,
        },
      ],
      2,
      44100,
      {
        masterVolume: 1,
        dialogueDuckDb: -12,
        duckingEnabled: true,
        musicFadeIn: 0,
        musicFadeOut: 0,
      },
    );
    expect(mixed.length).toBe(88200);
    const wav = pcmToWavBuffer(mixed);
    expect(wav.byteLength).toBeGreaterThan(1000);
    expect(
      clipGainAt(
        {
          id: 'c',
          name: 'c',
          kind: 'sfx',
          start: 0,
          duration: 1,
          volume: 1,
          fadeIn: 0.5,
          fadeOut: 0.5,
          loop: false,
          muted: false,
        },
        0.25,
      ),
    ).toBeCloseTo(0.5, 2);
  });
});

describe('speech timing', () => {
  it('estimates duration from word count', () => {
    expect(estimateSpeechDuration('Hello there friend', 1)).toBeGreaterThan(0.8);
  });
});

describe('emotion mapping', () => {
  it('maps dialogue emotions to expressions', () => {
    expect(dialogueEmotionToExpression('excited')).toBe('happy');
    expect(dialogueEmotionToExpression('calm')).toBe('neutral');
  });
});
