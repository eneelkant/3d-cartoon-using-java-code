import { describe, expect, it } from 'vitest';
import { ProjectStore } from '@cartoon/project-core';

describe('ProjectStore', () => {
  it('creates, renames, duplicates, and exports', () => {
    const store = new ProjectStore();
    const project = store.create({ name: 'Demo', prompt: 'hello' });
    expect(project.metadata.name).toBe('Demo');
    const renamed = store.rename(project.metadata.id, 'Demo 2');
    expect(renamed.metadata.name).toBe('Demo 2');
    const copy = store.duplicate(project.metadata.id);
    expect(copy.metadata.id).not.toBe(project.metadata.id);
    const archive = store.exportArchive(project.metadata.id);
    expect(archive.format).toBe('cartoon-animator-pro');
  });
});
