/** Stages that may safely resume from completed PNG frames without re-capturing. */
export const RESUMABLE_STAGES = new Set(['encoding', 'muxing', 'validating_output', 'verifying']);

/** Stages that require a full restart (scene/time continuity or browser session). */
export const FULL_RESTART_STAGES = new Set([
  'queued',
  'validating',
  'preparing',
  'rendering',
  'cancelling',
]);

export type ErrorClass =
  | 'validation'
  | 'transient'
  | 'resource'
  | 'ffmpeg'
  | 'browser'
  | 'asset'
  | 'timeout'
  | 'cancelled'
  | 'unknown';

export function classifyRenderError(message: string): ErrorClass {
  const m = message.toLowerCase();
  if (m.includes('cancel')) return 'cancelled';
  if (m.includes('timed out') || m.includes('timeout')) return 'timeout';
  if (m.includes('ffmpeg')) return 'ffmpeg';
  if (m.includes('pageerror') || m.includes('chromium') || m.includes('browser')) return 'browser';
  if (m.includes('enoent') || m.includes('missing') || m.includes('not found')) return 'asset';
  if (m.includes('oom') || m.includes('memory') || m.includes('enospc') || m.includes('disk')) {
    return 'resource';
  }
  if (m.includes('invalid') || m.includes('schema') || m.includes('validate')) return 'validation';
  if (m.includes('econn') || m.includes('epipe') || m.includes('spawn')) return 'transient';
  return 'unknown';
}

export function isRetryable(
  errorClass: ErrorClass,
  retryCount: number,
  maxRetries: number,
): boolean {
  if (retryCount >= maxRetries) return false;
  return (
    errorClass === 'transient' ||
    errorClass === 'timeout' ||
    errorClass === 'browser' ||
    errorClass === 'ffmpeg'
  );
}
