import type { DialogueClip, SubtitleCue } from '@cartoon/shared-types';

export function dialogueToSubtitles(dialogue: DialogueClip[]): SubtitleCue[] {
  return dialogue.map((d) => ({
    id: `sub_${d.id}`,
    text: d.subtitleText?.trim() || d.text,
    start: d.start,
    end: d.start + d.duration,
    sceneId: d.sceneId,
    dialogueId: d.id,
    language: d.language,
  }));
}

function srtTimestamp(seconds: number): string {
  const ms = Math.max(0, Math.round(seconds * 1000));
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  const milli = ms % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(milli).padStart(3, '0')}`;
}

function vttTimestamp(seconds: number): string {
  return srtTimestamp(seconds).replace(',', '.');
}

export function exportSrt(cues: SubtitleCue[]): string {
  return cues
    .slice()
    .sort((a, b) => a.start - b.start)
    .map((c, i) => `${i + 1}\n${srtTimestamp(c.start)} --> ${srtTimestamp(c.end)}\n${c.text}\n`)
    .join('\n');
}

export function exportVtt(cues: SubtitleCue[]): string {
  const body = cues
    .slice()
    .sort((a, b) => a.start - b.start)
    .map((c) => `${vttTimestamp(c.start)} --> ${vttTimestamp(c.end)}\n${c.text}\n`)
    .join('\n');
  return `WEBVTT\n\n${body}`;
}
