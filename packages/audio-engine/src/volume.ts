import type { AudioClip } from '@cartoon/shared-types';

export function clipGainAt(clip: AudioClip, time: number): number {
  if (time < clip.start || time > clip.start + clip.duration) return 0;
  const local = time - clip.start;
  let gain = clip.volume;
  if (clip.fadeIn > 0 && local < clip.fadeIn) {
    gain *= local / clip.fadeIn;
  }
  if (clip.fadeOut > 0 && local > clip.duration - clip.fadeOut) {
    gain *= (clip.duration - local) / clip.fadeOut;
  }
  return Math.min(1, Math.max(0, gain));
}

export function activeSubtitles(
  cues: { id: string; text: string; start: number; end: number }[],
  time: number,
): string[] {
  return cues.filter((c) => time >= c.start && time <= c.end).map((c) => c.text);
}
