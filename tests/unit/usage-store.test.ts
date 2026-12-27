import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { UsageStore } from '@cartoon/platform';

describe('UsageStore persistence', () => {
  let root: string;
  let filePath: string;

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'cartoon-usage-'));
    filePath = path.join(root, 'nested', 'missing', 'usage.json');
  });

  afterEach(async () => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('creates a missing parent directory on write', async () => {
    expect(fs.existsSync(path.dirname(filePath))).toBe(false);
    const store = new UsageStore(filePath);
    await store.record({ metric: 'api_request', amount: 1 });
    expect(fs.existsSync(filePath)).toBe(true);
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as { events: unknown[] };
    expect(parsed.events).toHaveLength(1);
  });

  it('records an event successfully', async () => {
    const store = new UsageStore(filePath);
    const event = await store.record({
      metric: 'project_create',
      amount: 1,
      userId: 'u1',
      projectId: 'p1',
    });
    expect(event.id).toBeTruthy();
    expect(event.metric).toBe('project_create');
    const summary = await store.summarize({ userId: 'u1' });
    expect(summary.totals.project_create).toBe(1);
    expect(summary.events).toBe(1);
  });

  it('preserves all events under concurrent record calls', async () => {
    const store = new UsageStore(filePath);
    const n = 80;
    await Promise.all(
      Array.from({ length: n }, (_, i) =>
        store.record({ metric: 'api_request', amount: 1, userId: `u${i % 5}` }),
      ),
    );
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as { events: unknown[] };
    expect(raw.events).toHaveLength(n);
    const summary = await store.summarize();
    expect(summary.totals.api_request).toBe(n);
  });

  it('writes valid JSON under concurrent stress (atomic persistence)', async () => {
    const store = new UsageStore(filePath);
    await Promise.all(
      Array.from({ length: 40 }, () => store.record({ metric: 'storage_bytes', amount: 3 })),
    );
    const text = fs.readFileSync(filePath, 'utf8');
    expect(() => JSON.parse(text)).not.toThrow();
    const parsed = JSON.parse(text) as { events: Array<{ amount: number }> };
    expect(parsed.events).toHaveLength(40);
    expect(parsed.events.every((e) => e.amount === 3)).toBe(true);
    // no leftover tmp files
    const dir = path.dirname(filePath);
    const leftovers = fs.readdirSync(dir).filter((f) => f.endsWith('.tmp'));
    expect(leftovers).toEqual([]);
  });

  it('flush waits for pending background writes', async () => {
    const store = new UsageStore(filePath);
    for (let i = 0; i < 25; i += 1) {
      store.recordBackground({ metric: 'api_request', amount: 1 });
    }
    await store.flush();
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as { events: unknown[] };
    expect(parsed.events).toHaveLength(25);
  });

  it('flush rethrows background persistence failures', async () => {
    const store = new UsageStore(filePath);
    await store.record({ metric: 'api_request', amount: 1 });
    // Make the path a directory so subsequent rename/write fails
    fs.rmSync(filePath);
    fs.mkdirSync(filePath);
    store.recordBackground({ metric: 'api_request', amount: 1 });
    await expect(store.flush()).rejects.toBeTruthy();
  });

  it('close flushes then rejects further records', async () => {
    const store = new UsageStore(filePath);
    store.recordBackground({ metric: 'auth_login', amount: 1 });
    await store.close();
    await expect(store.record({ metric: 'api_request', amount: 1 })).rejects.toThrow(/closed/i);
  });

  it('recreates directories if the tree is removed between queued writes', async () => {
    const store = new UsageStore(filePath);
    await store.record({ metric: 'api_request', amount: 1 });
    fs.rmSync(root, { recursive: true, force: true });
    await store.record({ metric: 'api_request', amount: 1 });
    await store.flush();
    expect(fs.existsSync(filePath)).toBe(true);
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as { events: unknown[] };
    // Fresh file after wipe contains the post-wipe event (read saw ENOENT → empty)
    expect(parsed.events.length).toBeGreaterThanOrEqual(1);
  });
});

