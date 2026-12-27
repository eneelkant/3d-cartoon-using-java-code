import { describe, expect, it } from 'vitest';
import { DeterministicMockDirector, storyboardToProject } from '@cartoon/storyboard-engine';
import { runQualityChecks } from '@cartoon/agent-orchestrator';

describe('DeterministicMockDirector', () => {
  it('builds the elephant-monkey jungle film', async () => {
    const director = new DeterministicMockDirector();
    const board = await director.generate({
      prompt:
        'elephant and monkey in a jungle, wooden bridge breaks, elephant falls, monkey laughs',
    });
    expect(board.scenes.length).toBeGreaterThanOrEqual(4);
    expect(board.characters.map((c) => c.kind).sort()).toEqual(['elephant', 'monkey']);
    const project = storyboardToProject(board);
    const qc = runQualityChecks(project);
    expect(qc.passed).toBe(true);
    expect(project.scenes.some((s) => s.props.some((p) => p.kind === 'bridge'))).toBe(true);
  });
});
