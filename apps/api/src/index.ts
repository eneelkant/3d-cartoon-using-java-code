import { serve } from '@hono/node-server';
import { createApiApp } from './app.js';

const port = Number(process.env.PORT ?? 8787);

const { app } = await createApiApp();

serve({ fetch: app.fetch, port }, () => {
  console.log(`API listening on http://127.0.0.1:${port}`);
  console.log(`Auth mode: ${process.env.CARTOON_AUTH_MODE ?? 'none'}`);
  console.log(`Storage mode: ${process.env.CARTOON_STORAGE_MODE ?? 'local'}`);
});
