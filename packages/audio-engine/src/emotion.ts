import type { DialogueEmotion, Expression } from '@cartoon/shared-types';

/** Map dialogue emotion labels onto CharacterRig Expression values. */
export function dialogueEmotionToExpression(emotion: DialogueEmotion | undefined): Expression {
  switch (emotion) {
    case 'happy':
    case 'excited':
      return 'happy';
    case 'sad':
      return 'sad';
    case 'angry':
      return 'angry';
    case 'surprised':
      return 'surprised';
    case 'scared':
      return 'scared';
    case 'curious':
      return 'curious';
    case 'laughing':
      return 'laughing';
    case 'calm':
    case 'neutral':
    default:
      return 'neutral';
  }
}
