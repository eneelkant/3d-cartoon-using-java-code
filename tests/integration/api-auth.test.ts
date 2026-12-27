import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApiApp } from '../../apps/api/src/app.js';
import type { UsageStore } from '@cartoon/platform';

describe('API auth + persistence', () => {
  let workspace: string;
  let usage: UsageStore | undefined;
  const unhandled: unknown[] = [];
  let onUnhandled: ((reason: unknown) => void) | undefined;

  beforeEach(() => {
    workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'cartoon-api-'));
    usage = undefined;
    unhandled.length = 0;
    onUnhandled = (reason) => {
      unhandled.push(reason);
    };
    process.on('unhandledRejection', onUnhandled);
  });

  afterEach(async () => {
    if (usage) {
      await usage.flush().catch(() => undefined);
      await usage.close().catch(() => undefined);
    }
    fs.rmSync(workspace, { recursive: true, force: true });
    delete process.env.CARTOON_AUTH_MODE;
    delete process.env.CARTOON_WORKSPACE;
    if (onUnhandled) process.off('unhandledRejection', onUnhandled);
    expect(unhandled).toEqual([]);
  });

  it('persists projects with auth=none', async () => {
    process.env.CARTOON_AUTH_MODE = 'none';
    const createdApp = await createApiApp({ workspace });
    usage = createdApp.usage;
    const { app } = createdApp;
    const created = await app.request('/projects', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Persisted', prompt: 'hi' }),
    });
    expect(created.status).toBe(201);
    const body = (await created.json()) as { project: { metadata: { id: string } } };
    const id = body.project.metadata.id;
    expect(fs.existsSync(path.join(workspace, 'data', 'projects', `${id}.json`))).toBe(true);

    const { app: app2, usage: usage2 } = await createApiApp({ workspace });
    await usage?.flush();
    usage = usage2;
    const listed = await app2.request('/projects');
    const listBody = (await listed.json()) as { projects: Array<{ metadata: { id: string } }> };
    expect(listBody.projects.some((p) => p.metadata.id === id)).toBe(true);

    const ready = await app2.request('/ready');
    expect(ready.status).toBe(200);

    await usage.flush();
    const usageFile = path.join(workspace, 'data', 'usage', 'usage.json');
    expect(fs.existsSync(usageFile)).toBe(true);
    const parsed = JSON.parse(fs.readFileSync(usageFile, 'utf8')) as { events: unknown[] };
    expect(parsed.events.length).toBeGreaterThan(0);
  });

  it('requires bearer when auth=local and isolates projects', async () => {
    process.env.CARTOON_AUTH_MODE = 'local';
    const createdApp = await createApiApp({ workspace });
    usage = createdApp.usage;
    const { app } = createdApp;

    const denied = await app.request('/projects');
    expect(denied.status).toBe(401);

    const regA = await app.request('/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'a@ex.com', password: 'password123' }),
    });
    expect(regA.status).toBe(201);
    const a = (await regA.json()) as { token: string };

    const regB = await app.request('/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'b@ex.com', password: 'password123' }),
    });
    const b = (await regB.json()) as { token: string };

    const create = await app.request('/projects', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${a.token}`,
      },
      body: JSON.stringify({ name: 'Secret' }),
    });
    expect(create.status).toBe(201);
    const project = (await create.json()) as { project: { metadata: { id: string } } };

    const listB = await app.request('/projects', {
      headers: { authorization: `Bearer ${b.token}` },
    });
    const listBody = (await listB.json()) as { projects: unknown[] };
    expect(listBody.projects).toHaveLength(0);

    const forbid = await app.request(`/projects/${project.project.metadata.id}`, {
      headers: { authorization: `Bearer ${b.token}` },
    });
    expect(forbid.status).toBe(403);
  });

  it('drains background usage writes before teardown (ENOENT regression)', async () => {
    process.env.CARTOON_AUTH_MODE = 'none';
    const createdApp = await createApiApp({ workspace });
    usage = createdApp.usage;
    const { app } = createdApp;

    await Promise.all(
      Array.from({ length: 20 }, (_, i) =>
        app.request('/projects', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ name: `P${i}` }),
        }),
      ),
    );

    await usage.flush();
    const usageFile = path.join(workspace, 'data', 'usage', 'usage.json');
    const parsed = JSON.parse(fs.readFileSync(usageFile, 'utf8')) as { events: unknown[] };
    expect(parsed.events.length).toBeGreaterThanOrEqual(20);
    expect(unhandled).toEqual([]);
  });
});
