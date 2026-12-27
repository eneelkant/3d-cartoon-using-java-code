import type { ContinuityIssue, ContinuityReport, ProjectDocument } from '@cartoon/shared-types';

export function validateFilmContinuity(project: ProjectDocument): ContinuityReport {
  const issues: ContinuityIssue[] = [];
  const profileIds = new Set(project.characterProfiles.map((p) => p.id));
  const libraryIds = new Set(
    project.characterProfiles
      .map((p) => p.id)
      .concat(
        project.scenes.flatMap((s) =>
          s.characters.map((c) => c.libraryCharacterId).filter((id): id is string => !!id),
        ),
      ),
  );

  let acc = 0;
  for (const scene of project.scenes) {
    if (scene.duration <= 0) {
      issues.push({
        code: 'invalid_scene_duration',
        severity: 'error',
        message: `Scene "${scene.title}" has non-positive duration`,
        sceneId: scene.id,
        fixHint: 'Set duration to a positive number of seconds',
      });
    }

    for (const character of scene.characters) {
      if (character.libraryCharacterId && !libraryIds.has(character.libraryCharacterId)) {
        if (!profileIds.has(character.libraryCharacterId)) {
          issues.push({
            code: 'missing_character_reference',
            severity: 'error',
            message: `Character "${character.name}" references missing library ID ${character.libraryCharacterId}`,
            sceneId: scene.id,
            characterId: character.id,
            fixHint: 'Link to a Character Studio library character or clear libraryCharacterId',
          });
        }
      }
    }

    for (const shot of scene.shots) {
      if (shot.start + shot.duration > scene.duration + 0.05) {
        issues.push({
          code: 'shot_exceeds_scene',
          severity: 'warning',
          message: `Shot "${shot.name}" extends past scene duration`,
          sceneId: scene.id,
          shotId: shot.id,
          fixHint: 'Shorten the shot or lengthen the scene',
        });
      }
      if (shot.characterFocusId) {
        const exists = scene.characters.some(
          (c) => c.id === shot.characterFocusId || c.libraryCharacterId === shot.characterFocusId,
        );
        if (!exists) {
          issues.push({
            code: 'missing_camera_target',
            severity: 'warning',
            message: `Shot "${shot.name}" focuses missing character ${shot.characterFocusId}`,
            sceneId: scene.id,
            shotId: shot.id,
            fixHint: 'Assign characterFocusId to a character in this scene',
          });
        }
      }
    }

    const shotIds = new Set(scene.shots.map((s) => s.id));
    if (shotIds.size !== scene.shots.length) {
      issues.push({
        code: 'broken_shot_reference',
        severity: 'error',
        message: `Scene "${scene.title}" has duplicate shot IDs`,
        sceneId: scene.id,
      });
    }

    const inFx = scene.transitionInEffect;
    const outFx = scene.transitionOutEffect;
    if (inFx && inFx.type !== 'cut' && inFx.duration > scene.duration / 2) {
      issues.push({
        code: 'invalid_transition',
        severity: 'warning',
        message: `Scene "${scene.title}" transitionIn is longer than half the scene`,
        sceneId: scene.id,
        fixHint: 'Reduce transition duration',
      });
    }
    if (outFx && outFx.type !== 'cut' && outFx.duration > scene.duration / 2) {
      issues.push({
        code: 'invalid_transition',
        severity: 'warning',
        message: `Scene "${scene.title}" transitionOut is longer than half the scene`,
        sceneId: scene.id,
      });
    }

    acc += scene.duration;
  }

  const timelineDuration = project.timeline.duration;
  if (project.scenes.length && Math.abs(timelineDuration - acc) > 0.2) {
    issues.push({
      code: 'inconsistent_timeline_duration',
      severity: 'warning',
      message: `Timeline duration (${timelineDuration}s) differs from scene sum (${acc}s)`,
      fixHint: 'Rebuild timeline duration from scene durations',
    });
  }

  if (project.film?.targetDuration && acc > project.film.targetDuration * 1.25) {
    issues.push({
      code: 'over_target_duration',
      severity: 'warning',
      message: `Film length ${acc}s exceeds target ${project.film.targetDuration}s by >25%`,
      fixHint: 'Trim scenes or raise targetDuration',
    });
  }

  // Appearance continuity: same library ID should not silently diverge without override flag
  const appearanceByLibrary = new Map<string, string>();
  for (const scene of project.scenes) {
    for (const character of scene.characters) {
      const lib = character.libraryCharacterId;
      if (!lib) continue;
      const fingerprint = JSON.stringify(character.appearanceOverride ?? null);
      const prev = appearanceByLibrary.get(lib);
      if (prev !== undefined && prev !== fingerprint && fingerprint !== 'null') {
        issues.push({
          code: 'appearance_override_divergence',
          severity: 'warning',
          message: `Library character ${lib} has scene-specific overrides in "${scene.title}"`,
          sceneId: scene.id,
          characterId: character.id,
          fixHint: 'Confirm appearanceOverride is intentional',
        });
      }
      appearanceByLibrary.set(lib, fingerprint);
    }
  }

  return {
    ok: !issues.some((i) => i.severity === 'error'),
    issues,
    checkedAt: new Date().toISOString(),
  };
}
