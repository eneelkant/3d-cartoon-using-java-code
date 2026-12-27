import path from 'node:path';

export function assertSafePath(root: string, target: string): string {
  const resolvedRoot = path.resolve(root);
  const resolvedTarget = path.resolve(resolvedRoot, target);
  if (
    resolvedTarget !== resolvedRoot &&
    !resolvedTarget.startsWith(resolvedRoot + path.sep)
  ) {
    throw new Error(`Path escapes workspace root: ${target}`);
  }
  return resolvedTarget;
}

export function frameFileName(index: number): string {
  return `frame_${String(index).padStart(6, '0')}.png`;
}
