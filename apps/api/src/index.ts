import { serve } from '@hono/node-server';
import { createApiApp } from './app.js';

const port = Number(process.env.PORT ?? 8787);

const { app, usage } = await createApiApp();

const server = serve({ fetch: app.fetch, port }, () => {
  console.log(`API listening on http://127.0.0.1:${port}`);
  console.log(`Auth mode: ${process.env.CARTOON_AUTH_MODE ?? 'none'}`);
  console.log(`Storage mode: ${process.env.CARTOON_STORAGE_MODE ?? 'local'}`);
});

let shuttingDown = false;
async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`Shutting down on ${signal}; flushing usage…`);
  try {
    await usage.close();
  } catch (err) {
    console.error('usage flush failed', err instanceof Error ? err.message : err);
  }
  server.close(() => process.exit(0));
  // Force exit if close hangs
  setTimeout(() => process.exit(0), 5_000).unref();
}

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    void shutdown(signal);
  });
}
