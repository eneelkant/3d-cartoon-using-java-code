import { describe, expect, it } from 'vitest';
import { runProductionPipeline } from '@cartoon/agent-orchestrator';

describe('production pipeline', () => {
  it('returns a project with QC for the demo prompt', async () => {
    const result = await runProductionPipeline({
      prompt:
        'Create a funny 3D cartoon of an elephant and a monkey in a jungle with a bridge that breaks',
      title: 'Integration Demo',
      style: 'classicCartoon',
      maxIterations: 2,
    });
    expect(result.project.scenes.length).toBeGreaterThan(1);
    expect(result.qc.passed).toBe(true);
    expect(result.iterations).toBeGreaterThanOrEqual(1);
  });
});
