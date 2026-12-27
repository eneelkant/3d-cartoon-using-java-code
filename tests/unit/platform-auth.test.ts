import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AuthService, FileProjectStore, UserStore } from '@cartoon/platform';

describe('platform auth', () => {
  let workspace: string;

  beforeEach(() => {
    workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'cartoon-auth-'));
    process.env.CARTOON_WORKSPACE = workspace;
    process.env.CARTOON_AUTH_MODE = 'local';
    process.env.CARTOON_JWT_SECRET = 'test-secret';
  });

  afterEach(() => {
    fs.rmSync(workspace, { recursive: true, force: true });
    delete process.env.CARTOON_WORKSPACE;
    delete process.env.CARTOON_AUTH_MODE;
    delete process.env.CARTOON_JWT_SECRET;
  });

  it('registers, logs in, and resolves bearer sessions', async () => {
    const auth = new AuthService({ mode: 'local', users: new UserStore() });
    const registered = await auth.register({
      email: 'creator@example.com',
      password: 'password123',
      displayName: 'Creator',
    });
    expect(registered.user.email).toBe('creator@example.com');
    expect(registered.token.length).toBeGreaterThan(20);

    const subject = await auth.resolveBearer(`Bearer ${registered.token}`);
    expect(subject?.userId).toBe(registered.user.id);
    expect(subject?.role).toBe('editor');

    const login = await auth.login('creator@example.com', 'password123');
    expect(login?.user.id).toBe(registered.user.id);
  });

  it('isolates projects via owner tag + ACL', async () => {
    const auth = new AuthService({ mode: 'local', users: new UserStore() });
    const a = await auth.register({ email: 'a@example.com', password: 'password123' });
    const b = await auth.register({ email: 'b@example.com', password: 'password123' });
    const store = new FileProjectStore();
    const project = await store.createAsync({ name: 'A only', ownerId: a.user.id });
    await auth.grantProjectOwner(project.metadata.id, a.user.id);

    const subA = (await auth.resolveBearer(`Bearer ${a.token}`))!;
    const subB = (await auth.resolveBearer(`Bearer ${b.token}`))!;
    expect(await auth.canAccessProject(subA, project, 'viewer')).toBe(true);
    expect(await auth.canAccessProject(subB, project, 'viewer')).toBe(false);
  });

  it('issues JWT subjects in jwt mode', async () => {
    const auth = new AuthService({ mode: 'jwt', users: new UserStore() });
    const registered = await auth.register({
      email: 'jwt@example.com',
      password: 'password123',
    });
    const subject = await auth.resolveBearer(`Bearer ${registered.token}`);
    expect(subject?.mode).toBe('jwt');
    expect(subject?.email).toBe('jwt@example.com');
  });
});
