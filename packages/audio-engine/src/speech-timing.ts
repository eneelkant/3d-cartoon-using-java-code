/** Words-per-minute estimate for dialogue duration (browser-safe). */
export function estimateSpeechDuration(text: string, speed = 1): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const wpm = 150 * Math.max(0.5, speed);
  return Math.max(0.8, (words / wpm) * 60 + 0.35);
}
