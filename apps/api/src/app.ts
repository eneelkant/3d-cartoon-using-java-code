import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { runProductionPipeline } from '@cartoon/agent-orchestrator';
import {
  AuthService,
  FileProjectStore,
  UsageStore,
  buildHealth,
  buildReady,
  createStorageAdapter,
  getAuthMode,
  roleAtLeast,
  type AuthSubject,
} from '@cartoon/platform';
import { StylePresetIdSchema } from '@cartoon/shared-types';
import { z } from 'zod';

export type ApiVariables = {
  subject: AuthSubject;
};

export interface CreateApiOptions {
  auth?: AuthService;
  store?: FileProjectStore;
  usage?: UsageStore;
  workspace?: string;
}

export async function createApiApp(options: CreateApiOptions = {}) {
  if (options.workspace) {
    process.env.CARTOON_WORKSPACE = options.workspace;
  }

  const auth = options.auth ?? new AuthService();
  const store = options.store ?? new FileProjectStore();
  const usage = options.usage ?? new UsageStore();
  const storage = createStorageAdapter();

  await auth.bootstrap();
  await store.init();

  const app = new Hono<{ Variables: ApiVariables }>();
  app.use('*', cors());

  app.use('*', async (c, next) => {
    const subject = await auth.resolveBearer(c.req.header('authorization'));
    if (auth.enabled && !subject) {
      // Public endpoints allowed without auth
      const path = c.req.path;
      const open =
        path === '/health' ||
        path === '/ready' ||
        path === '/auth/mode' ||
        path === '/auth/register' ||
        path === '/auth/login' ||
        path === '/auth/oauth/stub';
      if (!open) {
        return c.json({ error: 'Unauthorized' }, 401);
      }
    }
    if (subject) c.set('subject', subject);
    await next();
    if (c.res.status < 500) {
      // Background metering: never unhandled; drain via usage.flush()/close() on shutdown/tests.
      usage.recordBackground({
        metric: 'api_request',
        amount: 1,
        userId: subject?.userId,
        metadata: { path: c.req.path, method: c.req.method, status: c.res.status },
      });
    }
  });

  app.get('/health', (c) => c.json(buildHealth('3d-cartoon-animator-pro-api', '0.2.0')));

  app.get('/ready', async (c) => {
    const report = await buildReady('3d-cartoon-animator-pro-api', '0.2.0');
    return c.json(report, report.ready ? 200 : 503);
  });

  app.get('/auth/mode', (c) =>
    c.json({
      mode: getAuthMode(),
      enabled: auth.enabled,
      storage: storage.kind,
      note:
        getAuthMode() === 'oauth_stub'
          ? 'OAuth stub only — wire a real IdP before production internet exposure'
          : undefined,
    }),
  );

  app.post('/auth/register', async (c) => {
    if (!auth.enabled) return c.json({ error: 'Auth disabled (CARTOON_AUTH_MODE=none)' }, 400);
    const body = z
      .object({
        email: z.string().email(),
        password: z.string().min(8),
        displayName: z.string().min(1).optional(),
      })
      .parse(await c.req.json());
    try {
      const result = await auth.register(body);
      await usage.record({ metric: 'auth_login', amount: 1, userId: result.user.id });
      return c.json(result, 201);
    } catch (err) {
      return c.json({ error: err instanceof Error ? err.message : String(err) }, 400);
    }
  });

  app.post('/auth/login', async (c) => {
    if (!auth.enabled) return c.json({ error: 'Auth disabled' }, 400);
    const body = z
      .object({
        email: z.string().email(),
        password: z.string().min(1),
      })
      .parse(await c.req.json());
    const result = await auth.login(body.email, body.password);
    if (!result) return c.json({ error: 'Invalid credentials' }, 401);
    await usage.record({ metric: 'auth_login', amount: 1, userId: result.user.id });
    return c.json(result);
  });

  app.post('/auth/oauth/stub', async (c) => {
    if (auth.mode !== 'oauth_stub' && auth.mode !== 'local') {
      return c.json({ error: 'OAuth stub not enabled' }, 400);
    }
    const body = z
      .object({
        email: z.string().email(),
        displayName: z.string().optional(),
      })
      .parse(await c.req.json());
    const result = await auth.oauthStubLogin(body.email, body.displayName);
    await usage.record({ metric: 'auth_login', amount: 1, userId: result.user.id });
    return c.json({
      ...result,
      warning: 'oauth_stub is for local demos only — not a production IdP',
    });
  });

  app.post('/auth/logout', async (c) => {
    await auth.logout(c.req.header('authorization'));
    return c.json({ ok: true });
  });

  app.get('/auth/me', async (c) => {
    const subject = c.get('subject');
    if (!subject || subject.userId === 'anonymous') return c.json({ error: 'Unauthorized' }, 401);
    const user = await auth.users.getUser(subject.userId);
    return c.json({ subject, user });
  });

  app.get('/projects', async (c) => {
    const subject = c.get('subject');
    const projects = await store.listAsync();
    if (!auth.enabled || !subject || roleAtLeast(subject.role, 'admin')) {
      return c.json({ projects });
    }
    const visible = [];
    for (const project of projects) {
      if (await auth.canAccessProject(subject, project, 'viewer')) visible.push(project);
    }
    return c.json({ projects: visible });
  });

  app.get('/projects/:id', async (c) => {
    const project = await store.getAsync(c.req.param('id'));
    if (!project) return c.json({ error: 'Not found' }, 404);
    const subject = c.get('subject');
    if (subject && !(await auth.canAccessProject(subject, project, 'viewer'))) {
      return c.json({ error: 'Forbidden' }, 403);
    }
    return c.json({ project });
  });

  app.post('/projects', async (c) => {
    const body = z
      .object({
        name: z.string().min(1),
        prompt: z.string().optional(),
        style: StylePresetIdSchema.optional(),
      })
      .parse(await c.req.json());
    const subject = c.get('subject');
    const project = await store.createAsync({
      ...body,
      ownerId: subject && subject.userId !== 'anonymous' ? subject.userId : undefined,
    });
    if (subject && subject.userId !== 'anonymous') {
      await auth.grantProjectOwner(project.metadata.id, subject.userId);
    }
    await usage.record({
      metric: 'project_create',
      amount: 1,
      userId: subject?.userId,
      projectId: project.metadata.id,
    });
    return c.json({ project }, 201);
  });

  app.post('/projects/:id/acl', async (c) => {
    if (!auth.enabled) return c.json({ error: 'Auth disabled' }, 400);
    const project = await store.getAsync(c.req.param('id'));
    if (!project) return c.json({ error: 'Not found' }, 404);
    const subject = c.get('subject');
    if (!subject || !(await auth.canAccessProject(subject, project, 'admin'))) {
      return c.json({ error: 'Forbidden' }, 403);
    }
    const body = z
      .object({
        userId: z.string().min(1),
        role: z.enum(['owner', 'admin', 'editor', 'viewer']),
      })
      .parse(await c.req.json());
    const entry = await auth.users.setProjectAcl(project.metadata.id, body.userId, body.role);
    return c.json({ entry });
  });

  app.get('/projects/:id/acl', async (c) => {
    if (!auth.enabled) return c.json({ acl: [] });
    const project = await store.getAsync(c.req.param('id'));
    if (!project) return c.json({ error: 'Not found' }, 404);
    const subject = c.get('subject');
    if (!subject || !(await auth.canAccessProject(subject, project, 'admin'))) {
      return c.json({ error: 'Forbidden' }, 403);
    }
    return c.json({ acl: await auth.users.listProjectAcl(project.metadata.id) });
  });

  app.post('/storyboard', async (c) => {
    const body = z
      .object({
        prompt: z.string().min(1),
        title: z.string().optional(),
        style: StylePresetIdSchema.optional(),
      })
      .parse(await c.req.json());
    const subject = c.get('subject');
    const result = await runProductionPipeline({ ...body, store });
    if (subject && subject.userId !== 'anonymous') {
      await auth.grantProjectOwner(result.project.metadata.id, subject.userId);
    }
    return c.json(result);
  });

  app.delete('/projects/:id', async (c) => {
    const project = await store.getAsync(c.req.param('id'));
    if (!project) return c.json({ deleted: false });
    const subject = c.get('subject');
    if (subject && !(await auth.canAccessProject(subject, project, 'admin'))) {
      return c.json({ error: 'Forbidden' }, 403);
    }
    const ok = await store.deleteAsync(c.req.param('id'));
    return c.json({ deleted: ok });
  });

  app.get('/usage', async (c) => {
    const subject = c.get('subject');
    if (auth.enabled && subject && !roleAtLeast(subject.role, 'admin')) {
      const summary = await usage.summarize({ userId: subject.userId });
      return c.json({ summary });
    }
    const summary = await usage.summarize();
    return c.json({ summary });
  });

  app.get('/storage', async (c) => {
    const subject = c.get('subject');
    if (auth.enabled && subject && !roleAtLeast(subject.role, 'admin')) {
      return c.json({ error: 'Forbidden' }, 403);
    }
    const objects = await storage.listObjects();
    return c.json({
      kind: storage.kind,
      count: objects.length,
      objects: objects.slice(0, 100),
    });
  });

  app.post('/storage/put', async (c) => {
    const subject = c.get('subject');
    if (auth.enabled && subject && !roleAtLeast(subject.role, 'editor')) {
      return c.json({ error: 'Forbidden' }, 403);
    }
    const body = z
      .object({
        key: z.string().min(1),
        content: z.string(),
        contentType: z.string().optional(),
        encoding: z.enum(['utf8', 'base64']).default('utf8'),
      })
      .parse(await c.req.json());
    const buf =
      body.encoding === 'base64' ? Buffer.from(body.content, 'base64') : Buffer.from(body.content, 'utf8');
    const meta = await storage.putObject(body.key, buf, body.contentType);
    await usage.record({
      metric: 'storage_bytes',
      amount: meta.size,
      userId: subject?.userId,
      metadata: { key: meta.key },
    });
    return c.json({ object: meta }, 201);
  });

  return { app, auth, store, usage, storage };
}
