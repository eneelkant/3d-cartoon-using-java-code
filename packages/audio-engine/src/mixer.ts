import type { AudioClip, DialogueClip, MixSettings } from '@cartoon/shared-types';
import { clipGainAt } from './volume.js';
import { generateProceduralPcm, pcmToWavBuffer } from './procedural.js';

export interface MixInputClip {
  start: number;
  duration: number;
  volume: number;
  fadeIn: number;
  fadeOut: number;
  muted?: boolean;
  pcm: Float32Array;
  sampleRate: number;
  /** When true, ducks music/ambiance */
  isDialogue?: boolean;
}

function resampleLinear(pcm: Float32Array, fromRate: number, toRate: number): Float32Array {
  if (fromRate === toRate) return pcm;
  const ratio = toRate / fromRate;
  const outLen = Math.max(1, Math.floor(pcm.length * ratio));
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i += 1) {
    const src = i / ratio;
    const i0 = Math.floor(src);
    const i1 = Math.min(pcm.length - 1, i0 + 1);
    const frac = src - i0;
    out[i] = (pcm[i0] ?? 0) * (1 - frac) + (pcm[i1] ?? 0) * frac;
  }
  return out;
}

export function mixPcmTracks(
  tracks: MixInputClip[],
  durationSec: number,
  sampleRate = 44100,
  mix: MixSettings = {
    masterVolume: 1,
    dialogueDuckDb: -9,
    duckingEnabled: true,
    musicFadeIn: 0.5,
    musicFadeOut: 0.5,
  },
): Float32Array {
  const n = Math.max(1, Math.floor(durationSec * sampleRate));
  const out = new Float32Array(n);
  const duckGain = mix.duckingEnabled ? Math.pow(10, mix.dialogueDuckDb / 20) : 1;

  const dialogueWindows = tracks
    .filter((t) => t.isDialogue && !t.muted)
    .map((t) => ({ start: t.start, end: t.start + t.duration }));

  const isDucked = (time: number) =>
    dialogueWindows.some((w) => time >= w.start && time <= w.end);

  for (const track of tracks) {
    if (track.muted) continue;
    const pcm = resampleLinear(track.pcm, track.sampleRate, sampleRate);
    const startSample = Math.floor(track.start * sampleRate);
    for (let i = 0; i < pcm.length; i += 1) {
      const outIndex = startSample + i;
      if (outIndex < 0 || outIndex >= n) continue;
      const localTime = i / sampleRate;
      const clipLike: AudioClip = {
        id: 'mix',
        name: 'mix',
        kind: 'sfx',
        start: 0,
        duration: track.duration,
        volume: 1,
        fadeIn: track.fadeIn,
        fadeOut: track.fadeOut,
        loop: false,
        muted: false,
      };
      let gain = clipGainAt(clipLike, localTime) * track.volume * mix.masterVolume;
      if (!track.isDialogue && isDucked(outIndex / sampleRate)) {
        gain *= duckGain;
      }
      out[outIndex] = (out[outIndex] ?? 0) + (pcm[i] ?? 0) * gain;
    }
  }

  // Soft clip
  for (let i = 0; i < n; i += 1) {
    const s = out[i] ?? 0;
    out[i] = Math.max(-1, Math.min(1, s));
  }
  return out;
}

export function proceduralClipToPcm(clip: AudioClip, sampleRate = 44100): Float32Array {
  if (!clip.procedural) return new Float32Array(Math.floor(clip.duration * sampleRate));
  return generateProceduralPcm(clip.procedural.type, clip.duration, sampleRate);
}

export async function decodeWavFile(filePath: string): Promise<{ pcm: Float32Array; sampleRate: number }> {
  const fs = await import('node:fs/promises');
  const buf = Buffer.from(await fs.readFile(filePath));
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error('Only PCM WAV is supported for mixing');
  }
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let offset = 12;
  let sampleRate = 44100;
  let channels = 1;
  let bits = 16;
  let dataOffset = 0;
  let dataSize = 0;
  while (offset + 8 <= buf.length) {
    const id = buf.toString('ascii', offset, offset + 4);
    const size = view.getUint32(offset + 4, true);
    if (id === 'fmt ') {
      channels = view.getUint16(offset + 10, true);
      sampleRate = view.getUint32(offset + 12, true);
      bits = view.getUint16(offset + 22, true);
    } else if (id === 'data') {
      dataOffset = offset + 8;
      dataSize = size;
      break;
    }
    offset += 8 + size;
  }
  if (!dataOffset) throw new Error('WAV data chunk missing');
  const samples = Math.floor(dataSize / (bits / 8) / channels);
  const pcm = new Float32Array(samples);
  let p = dataOffset;
  for (let i = 0; i < samples; i += 1) {
    let sample = 0;
    if (bits === 16) {
      sample = view.getInt16(p, true) / 0x8000;
      p += 2 * channels;
    } else if (bits === 8) {
      sample = (view.getUint8(p) - 128) / 128;
      p += channels;
    } else {
      throw new Error(`Unsupported WAV bit depth: ${bits}`);
    }
    pcm[i] = sample;
  }
  return { pcm, sampleRate };
}

export function mixProjectAudioToWav(options: {
  clips: AudioClip[];
  dialogue: DialogueClip[];
  dialogueWavPaths: Record<string, string>;
  duration: number;
  mix?: MixSettings;
}): Promise<ArrayBuffer> {
  return (async () => {
    const sampleRate = 44100;
    const tracks: MixInputClip[] = [];

    for (const clip of options.clips) {
      if (clip.muted) continue;
      let pcm: Float32Array;
      let rate = sampleRate;
      if (clip.procedural) {
        pcm = proceduralClipToPcm(clip, sampleRate);
      } else if (clip.src) {
        const decoded = await decodeWavFile(clip.src);
        pcm = decoded.pcm;
        rate = decoded.sampleRate;
      } else {
        continue;
      }
      tracks.push({
        start: clip.start,
        duration: clip.duration,
        volume: clip.volume,
        fadeIn: clip.fadeIn,
        fadeOut: clip.fadeOut,
        muted: clip.muted,
        pcm,
        sampleRate: rate,
        isDialogue: clip.kind === 'voice',
      });
    }

    for (const d of options.dialogue) {
      const wav = options.dialogueWavPaths[d.id] ?? options.dialogueWavPaths[d.audioAssetId ?? ''];
      if (!wav) continue;
      const decoded = await decodeWavFile(wav);
      tracks.push({
        start: d.start,
        duration: d.duration,
        volume: d.volume,
        fadeIn: 0.02,
        fadeOut: 0.05,
        pcm: decoded.pcm,
        sampleRate: decoded.sampleRate,
        isDialogue: true,
      });
    }

    if (tracks.length === 0) {
      const ambience = generateProceduralPcm('birds', Math.max(1, options.duration), sampleRate);
      tracks.push({
        start: 0,
        duration: options.duration,
        volume: 0.35,
        fadeIn: 0.5,
        fadeOut: 0.5,
        pcm: ambience,
        sampleRate,
      });
    }

    const mixed = mixPcmTracks(tracks, options.duration, sampleRate, options.mix);
    return pcmToWavBuffer(mixed, sampleRate);
  })();
}
