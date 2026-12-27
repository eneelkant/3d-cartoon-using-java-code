import type { ProjectDocument, StylePresetId } from '@cartoon/shared-types';
import { ProjectStore } from '@cartoon/project-core';
import {
  DeterministicMockDirector,
  storyboardToProject,
  type Director,
} from '@cartoon/storyboard-engine';
import { runQualityChecks, type QcReport } from './qc.js';

export interface PipelineOptions {
  prompt: string;
  title?: string;
  style?: StylePresetId;
  maxIterations?: number;
  director?: Director;
  store?: ProjectStore;
}

export interface PipelineResult {
  project: ProjectDocument;
  qc: QcReport;
  iterations: number;
}

export async function runProductionPipeline(
  options: PipelineOptions,
): Promise<PipelineResult> {
  const maxIterations = Math.max(1, Math.min(options.maxIterations ?? 3, 8));
  const director = options.director ?? new DeterministicMockDirector();
  const store = options.store ?? new ProjectStore();

  let iterations = 0;
  let project: ProjectDocument | null = null;
  let qc: QcReport = { passed: false, issues: [] };

  while (iterations < maxIterations) {
    iterations += 1;
    const storyboard = await director.generate({
      prompt: options.prompt,
      title: options.title,
      style: options.style,
    });
    project = storyboardToProject(storyboard, options.title);
    qc = runQualityChecks(project);
    store.save(project);
    if (qc.passed) break;
    // Deterministic director cannot "fix" itself; stop after first failure cycle.
    if (director instanceof DeterministicMockDirector) break;
  }

  if (!project) throw new Error('Pipeline failed to produce a project');
  return { project, qc, iterations };
}
