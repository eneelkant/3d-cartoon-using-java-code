import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  LocalStorageAdapter,
  S3StorageAdapter,
  UsageStore,
  buildReady,
} from '@cartoon/platform';

describe('platform storage + usage + ready', () => {
  let workspace: string;

  beforeEach(() => {
    workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'cartoon-storage-'));
    process.env.CARTOON_WORKSPACE = workspace;
  });

  afterEach(() => {
    fs.rmSync(workspace, { recursive: true, force: true });
    delete process.env.CARTOON_WORKSPACE;
  });

  it('stores and lists local objects', async () => {
    const storage = new LocalStorageAdapter(path.join(workspace, 'data', 'artifacts'));
    const meta = await storage.putObject('clips/demo.txt', 'hello', 'text/plain');
    expect(meta.size).toBe(5);
    expect(await storage.exists('clips/demo.txt')).toBe(true);
    expect((await storage.getObject('clips/demo.txt')).toString('utf8')).toBe('hello');
    const listed = await storage.listObjects('clips/');
    expect(listed.some((o) => o.key === 'clips/demo.txt')).toBe(true);
  });

  it('s3 adapter falls back locally without credentials', async () => {
    delete process.env.CARTOON_S3_ENDPOINT;
    const storage = new S3StorageAdapter({ bucket: 'test-bucket', localFallbackRoot: path.join(workspace, 'fb') });
    expect(storage.isLive).toBe(false);
    const meta = await storage.putObject('a.bin', Buffer.from([1, 2, 3]));
    expect(meta.key.startsWith('s3://test-bucket/')).toBe(true);
  });

  it('records usage summaries', async () => {
    const usage = new UsageStore(path.join(workspace, 'data', 'usage', 'usage.json'));
    await usage.record({ metric: 'api_request', amount: 1, userId: 'u1' });
    await usage.record({ metric: 'project_create', amount: 1, userId: 'u1' });
    const summary = await usage.summarize({ userId: 'u1' });
    expect(summary.totals.api_request).toBe(1);
    expect(summary.totals.project_create).toBe(1);
    await usage.close();
  });

  it('ready probe passes when data dir is writable', async () => {
    const report = await buildReady('test-service', '0.2.0');
    expect(report.ready).toBe(true);
    expect(report.checks.data_dir?.ok).toBe(true);
  });
});
