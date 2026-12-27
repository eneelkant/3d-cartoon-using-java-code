import type { LipSyncData, VisemeEvent, VisemeId } from '@cartoon/shared-types';

/** Grapheme → approximate viseme mapping for text-duration lip-sync. */
const CHAR_VISEME: Record<string, VisemeId> = {
  a: 'AI',
  e: 'E',
  i: 'AI',
  o: 'O',
  u: 'U',
  y: 'AI',
  f: 'FV',
  v: 'FV',
  m: 'MBP',
  b: 'MBP',
  p: 'MBP',
  l: 'L',
  w: 'WQ',
  q: 'WQ',
  c: 'CH',
  j: 'CH',
  h: 'CH',
  s: 'SZ',
  z: 'SZ',
  x: 'SZ',
  t: 'DTN',
  d: 'DTN',
  n: 'DTN',
  k: 'KG',
  g: 'KG',
  r: 'DTN',
};

/**
 * Approximate lip-sync from dialogue text and duration.
 * Clearly labeled — not phoneme-aligned provider timing.
 */
export function generateApproximateLipSync(text: string, duration: number): LipSyncData {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned || duration <= 0) {
    return {
      method: 'approximate',
      events: [{ start: 0, end: duration || 0.1, visemeId: 'rest', intensity: 0.2, easing: 'easeInOut' }],
      notes: 'Empty text — rest pose',
    };
  }

  const tokens = cleaned.split(/(\s+|[.,!?;:])/).filter((t) => t.length > 0);
  const totalWeight = tokens.reduce((sum, t) => sum + Math.max(1, t.replace(/\s/g, '').length), 0);
  const events: VisemeEvent[] = [];
  let cursor = 0;

  for (const token of tokens) {
    const weight = Math.max(1, token.replace(/\s/g, '').length);
    const span = (weight / totalWeight) * duration;
    const start = cursor;
    const end = Math.min(duration, cursor + span);
    cursor = end;

    if (/^\s+$/.test(token) || /^[.,!?;:]+$/.test(token)) {
      events.push({
        start,
        end,
        visemeId: 'rest',
        intensity: 0.15,
        easing: 'easeInOut',
      });
      continue;
    }

    const letters = token.toLowerCase().replace(/[^a-z]/g, '');
    if (!letters) continue;
    const step = (end - start) / letters.length;
    for (let i = 0; i < letters.length; i += 1) {
      const ch = letters[i]!;
      const visemeId = CHAR_VISEME[ch] ?? 'rest';
      events.push({
        start: start + i * step,
        end: start + (i + 1) * step,
        visemeId,
        intensity: 0.85,
        easing: 'easeInOut',
      });
    }
  }

  if (events.length === 0) {
    events.push({ start: 0, end: duration, visemeId: 'rest', intensity: 0.2, easing: 'easeInOut' });
  }

  return {
    method: 'approximate',
    events,
    notes: 'Approximate text-duration visemes (not phoneme-aligned)',
  };
}

export function visemeAtTime(data: LipSyncData | undefined, localTime: number): VisemeEvent | null {
  if (!data?.events.length) return null;
  for (const event of data.events) {
    if (localTime >= event.start && localTime < event.end) return event;
  }
  return null;
}

/** Mouth scale/open factors for procedural mouth mesh (not blendshapes). */
export function visemeMouthShape(visemeId: VisemeId): { open: number; width: number } {
  switch (visemeId) {
    case 'rest':
      return { open: 0.35, width: 1 };
    case 'AI':
      return { open: 1.1, width: 1.05 };
    case 'E':
      return { open: 0.85, width: 1.2 };
    case 'O':
      return { open: 1.0, width: 0.75 };
    case 'U':
      return { open: 0.7, width: 0.65 };
    case 'FV':
      return { open: 0.45, width: 1.1 };
    case 'MBP':
      return { open: 0.15, width: 1 };
    case 'L':
      return { open: 0.55, width: 1.05 };
    case 'WQ':
      return { open: 0.5, width: 0.7 };
    case 'CH':
      return { open: 0.65, width: 0.9 };
    case 'TH':
      return { open: 0.5, width: 1.05 };
    case 'DTN':
      return { open: 0.55, width: 1 };
    case 'KG':
      return { open: 0.7, width: 0.95 };
    case 'SZ':
      return { open: 0.4, width: 1.15 };
    default:
      return { open: 0.4, width: 1 };
  }
}
