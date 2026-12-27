import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { runProductionPipeline } from '@cartoon/agent-orchestrator';
import { ProjectStore } from '@cartoon/project-core';
import { StylePresetIdSchema } from '@cartoon/shared-types';
import { z } from 'zod';

const app = new Hono();
const store = new ProjectStore();

app.use('*', cors());

app.get('/health', (c) => c.json({ ok: true, service: '3d-cartoon-animator-pro-api' }));

app.get('/projects', (c) => c.json({ projects: store.list() }));

app.get('/projects/:id', (c) => {
  const project = store.get(c.req.param('id'));
  if (!project) return c.json({ error: 'Not found' }, 404);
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
  const project = store.create(body);
  return c.json({ project }, 201);
});

app.post('/storyboard', async (c) => {
  const body = z
    .object({
      prompt: z.string().min(1),
      title: z.string().optional(),
      style: StylePresetIdSchema.optional(),
    })
    .parse(await c.req.json());
  const result = await runProductionPipeline({ ...body, store });
  return c.json(result);
});

app.delete('/projects/:id', (c) => {
  const ok = store.delete(c.req.param('id'));
  return c.json({ deleted: ok });
});

const port = Number(process.env.PORT ?? 8787);
serve({ fetch: app.fetch, port }, () => {
  console.log(`API listening on http://127.0.0.1:${port}`);
});
