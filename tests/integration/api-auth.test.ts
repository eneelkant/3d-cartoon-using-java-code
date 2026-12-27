import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApiApp } from '../../apps/api/src/app.js';

describe('API auth + persistence', () => {
  let workspace: string;

  beforeEach(() => {
    workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'cartoon-api-'));
  });

  afterEach(() => {
    fs.rmSync(workspace, { recursive: true, force: true });
    delete process.env.CARTOON_AUTH_MODE;
    delete process.env.CARTOON_WORKSPACE;
  });

  it('persists projects with auth=none', async () => {
    process.env.CARTOON_AUTH_MODE = 'none';
    const { app } = await createApiApp({ workspace });
    const created = await app.request('/projects', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Persisted', prompt: 'hi' }),
    });
    expect(created.status).toBe(201);
    const body = (await created.json()) as { project: { metadata: { id: string } } };
    const id = body.project.metadata.id;
    expect(fs.existsSync(path.join(workspace, 'data', 'projects', `${id}.json`))).toBe(true);

    const { app: app2 } = await createApiApp({ workspace });
    const listed = await app2.request('/projects');
    const listBody = (await listed.json()) as { projects: Array<{ metadata: { id: string } }> };
    expect(listBody.projects.some((p) => p.metadata.id === id)).toBe(true);

    const ready = await app2.request('/ready');
    expect(ready.status).toBe(200);
  });

  it('requires bearer when auth=local and isolates projects', async () => {
    process.env.CARTOON_AUTH_MODE = 'local';
    const { app } = await createApiApp({ workspace });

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
});
