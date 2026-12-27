import type { ProjectDocument } from '@cartoon/shared-types';

export interface QcIssue {
  code: string;
  severity: 'error' | 'warning' | 'info';
  message: string;
}

export interface QcReport {
  passed: boolean;
  issues: QcIssue[];
}

export function runQualityChecks(project: ProjectDocument): QcReport {
  const issues: QcIssue[] = [];

  if (project.scenes.length === 0) {
    issues.push({
      code: 'NO_SCENES',
      severity: 'error',
      message: 'Project has no scenes',
    });
  }

  for (const scene of project.scenes) {
    if (scene.characters.length === 0) {
      issues.push({
        code: 'EMPTY_SCENE',
        severity: 'warning',
        message: `Scene "${scene.title}" has no characters`,
      });
    }
    for (const character of scene.characters) {
      if (!Number.isFinite(character.position.x)) {
        issues.push({
          code: 'BAD_POSITION',
          severity: 'error',
          message: `Character ${character.name} has invalid position`,
        });
      }
    }
    if (scene.duration <= 0) {
      issues.push({
        code: 'BAD_DURATION',
        severity: 'error',
        message: `Scene "${scene.title}" has non-positive duration`,
      });
    }
  }

  const sceneDuration = project.scenes.reduce((sum, s) => sum + s.duration, 0);
  if (project.timeline.duration > 0 && Math.abs(project.timeline.duration - sceneDuration) > 0.05) {
    issues.push({
      code: 'DURATION_MISMATCH',
      severity: 'warning',
      message: `Timeline duration (${project.timeline.duration}s) differs from scene sum (${sceneDuration}s)`,
    });
  }

  for (const clip of project.audio.clips) {
    if (clip.start + clip.duration > sceneDuration + 0.5) {
      issues.push({
        code: 'AUDIO_OVERFLOW',
        severity: 'warning',
        message: `Audio clip "${clip.name}" extends past film duration`,
      });
    }
  }

  const passed = !issues.some((i) => i.severity === 'error');
  return { passed, issues };
}

export function inspectFrames(meta: {
  frameCount: number;
  expectedFrames: number;
  blackFrameIndices?: number[];
}): QcIssue[] {
  const issues: QcIssue[] = [];
  if (meta.frameCount === 0) {
    issues.push({
      code: 'NO_FRAMES',
      severity: 'error',
      message: 'No frames were captured',
    });
  }
  if (meta.expectedFrames > 0 && Math.abs(meta.frameCount - meta.expectedFrames) > 2) {
    issues.push({
      code: 'FRAME_COUNT_MISMATCH',
      severity: 'warning',
      message: `Expected ~${meta.expectedFrames} frames, got ${meta.frameCount}`,
    });
  }
  for (const index of meta.blackFrameIndices ?? []) {
    issues.push({
      code: 'BLACK_FRAME',
      severity: 'warning',
      message: `Possible black frame at index ${index}`,
    });
  }
  return issues;
}
