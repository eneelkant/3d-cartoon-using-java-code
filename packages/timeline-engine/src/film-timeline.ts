import type { ProjectDocument, SceneConfig, TransitionEffect } from '@cartoon/shared-types';

export interface SceneWindow {
  scene: SceneConfig;
  globalStart: number;
  globalEnd: number;
}

export interface TransitionWindow {
  sceneId: string;
  kind: 'in' | 'out';
  effect: TransitionEffect;
  globalStart: number;
  globalEnd: number;
}

export function secondsToFrame(time: number, fps: number): number {
  return Math.round(time * fps);
}

export function frameToSeconds(frame: number, fps: number): number {
  return frame / Math.max(1, fps);
}

export function totalFilmDuration(project: ProjectDocument): number {
  return project.scenes.reduce((sum, s) => sum + s.duration, 0);
}

export function buildSceneWindows(project: ProjectDocument): SceneWindow[] {
  let acc = 0;
  return project.scenes.map((scene) => {
    const globalStart = acc;
    const globalEnd = acc + scene.duration;
    acc = globalEnd;
    return { scene, globalStart, globalEnd };
  });
}

export function sceneAtGlobalTime(
  project: ProjectDocument,
  time: number,
): { scene: SceneConfig; local: number; globalStart: number } {
  const windows = buildSceneWindows(project);
  for (const w of windows) {
    if (time < w.globalEnd || w === windows[windows.length - 1]) {
      if (time >= w.globalStart && time < w.globalEnd) {
        return { scene: w.scene, local: time - w.globalStart, globalStart: w.globalStart };
      }
    }
  }
  const last = windows[windows.length - 1];
  if (!last) throw new Error('No scenes in film');
  return {
    scene: last.scene,
    local: last.scene.duration,
    globalStart: last.globalStart,
  };
}

export function resolveTransitionEffect(scene: SceneConfig, side: 'in' | 'out'): TransitionEffect {
  if (side === 'in') {
    return (
      scene.transitionInEffect ?? {
        type: scene.transitionIn,
        duration: scene.transitionIn === 'cut' ? 0 : 0.4,
        easing: 'easeInOut',
      }
    );
  }
  return (
    scene.transitionOutEffect ?? {
      type: scene.transitionOut,
      duration: scene.transitionOut === 'cut' ? 0 : 0.4,
      easing: 'easeInOut',
    }
  );
}

export function buildTransitionWindows(project: ProjectDocument): TransitionWindow[] {
  const windows = buildSceneWindows(project);
  const result: TransitionWindow[] = [];
  for (const w of windows) {
    const tin = resolveTransitionEffect(w.scene, 'in');
    if (tin.type !== 'cut' && tin.duration > 0) {
      result.push({
        sceneId: w.scene.id,
        kind: 'in',
        effect: tin,
        globalStart: w.globalStart,
        globalEnd: w.globalStart + tin.duration,
      });
    }
    const tout = resolveTransitionEffect(w.scene, 'out');
    if (tout.type !== 'cut' && tout.duration > 0) {
      result.push({
        sceneId: w.scene.id,
        kind: 'out',
        effect: tout,
        globalStart: Math.max(w.globalStart, w.globalEnd - tout.duration),
        globalEnd: w.globalEnd,
      });
    }
  }
  return result;
}

/** Opacity of black overlay for fade/dissolve/wipe approximation (0 = clear, 1 = black). */
export function transitionOverlayOpacity(project: ProjectDocument, globalTime: number): number {
  const windows = buildTransitionWindows(project);
  let opacity = 0;
  for (const w of windows) {
    if (globalTime < w.globalStart || globalTime > w.globalEnd) continue;
    const span = w.globalEnd - w.globalStart || 1;
    const t = (globalTime - w.globalStart) / span;
    if (w.kind === 'out') {
      opacity = Math.max(opacity, t);
    } else {
      opacity = Math.max(opacity, 1 - t);
    }
  }
  return Math.min(1, Math.max(0, opacity));
}

export function syncTimelineDuration(project: ProjectDocument): ProjectDocument {
  const duration = totalFilmDuration(project);
  return {
    ...project,
    timeline: {
      ...project.timeline,
      duration,
      fps: project.film?.fps ?? project.timeline.fps ?? 24,
    },
  };
}
