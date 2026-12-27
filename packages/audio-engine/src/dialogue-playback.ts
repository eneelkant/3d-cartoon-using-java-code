import type { DialogueClip, Expression, VisemeId } from '@cartoon/shared-types';
import { dialogueEmotionToExpression } from './emotion.js';
import { visemeAtTime } from './visemes.js';

export interface DialoguePlaybackState {
  characterId: string;
  expression: Expression;
  visemeId: VisemeId;
  intensity: number;
  dialogueId: string;
  subtitle?: string;
}

/** Resolve active dialogue-driven face state at global timeline time. */
export function dialoguePlaybackAt(
  dialogue: DialogueClip[],
  globalTime: number,
): DialoguePlaybackState[] {
  const active: DialoguePlaybackState[] = [];
  for (const clip of dialogue) {
    if (globalTime < clip.start || globalTime >= clip.start + clip.duration) continue;
    const local = (globalTime - clip.start) * (clip.playbackRate || 1);
    const event = visemeAtTime(clip.lipSync, local);
    active.push({
      characterId: clip.characterId,
      expression: dialogueEmotionToExpression(clip.emotion),
      visemeId: event?.visemeId ?? 'rest',
      intensity: event?.intensity ?? 0.3,
      dialogueId: clip.id,
      subtitle: clip.subtitleText ?? clip.text,
    });
  }
  return active;
}
