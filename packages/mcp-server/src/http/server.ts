import { randomUUID } from 'node:crypto';
import type { Server as HttpServer } from 'node:http';
import {
  hostHeaderValidation,
  localhostHostValidation,
} from '@modelcontextprotocol/sdk/server/middleware/hostHeaderValidation.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import express from 'express';
import { authenticateBearer, requireScope } from '../auth/bearer.js';
import { checkSystemHealth } from '../jobs/validate-output.js';
import { LIMITS } from '../limits.js';
import { createRequestId, logError, logInfo } from '../logging.js';
import { metricsSnapshot } from '../metrics.js';
import { createMcpServer } from '../server.js';
import { jobStore } from '../store/job-store.js';
import { PACKAGE_VERSION } from '../version.js';

export interface HttpServerOptions {
  host?: string;
  port?: number;
  /** Prefer stateless for multi-instance; sessionful when sticky sessions exist. */
  mode?: 'stateless' | 'sessionful';
}

export async function startMcpHttp(options: HttpServerOptions = {}): Promise<{
  app: express.Express;
  server: HttpServer;
  host: string;
  port: number;
  close: () => Promise<void>;
}> {
  const host = options.host ?? process.env.CARTOON_MCP_HOST ?? '127.0.0.1';
  const port = Number(options.port ?? process.env.CARTOON_MCP_PORT ?? 3333);
  const mode =
    options.mode ??
    (process.env.CARTOON_MCP_HTTP_MODE === 'sessionful' ? 'sessionful' : 'stateless');

  if (!process.env.CARTOON_MCP_API_TOKEN && !process.env.CARTOON_MCP_JWT_ISSUER) {
    throw new Error(
      'Remote HTTP requires CARTOON_MCP_API_TOKEN or JWT issuer/audience/JWKS configuration',
    );
  }

  const app = express();

  if (LIMITS.allowedHosts.length > 0) {
    app.use(hostHeaderValidation(LIMITS.allowedHosts));
  } else if (host === '127.0.0.1' || host === 'localhost' || host === '::1') {
    app.use(localhostHostValidation());
  }

  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        if (LIMITS.allowedOrigins.length === 0) {
          // Deny browser cross-origin by default when unset
          return cb(null, false);
        }
        return cb(null, LIMITS.allowedOrigins.includes(origin));
      },
      exposedHeaders: ['Mcp-Session-Id'],
    }),
  );

  app.use(
    express.json({
      limit: LIMITS.maxBodyBytes,
      inflate: false,
    }),
  );

  app.use(
    (
      err: Error & { type?: string; status?: number },
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      if (err?.type === 'entity.too.large' || err?.status === 413) {
        res.status(413).json({
          jsonrpc: '2.0',
          error: { code: -32000, message: 'Request body too large' },
          id: null,
        });
        return;
      }
      next(err);
    },
  );

  app.use(
    rateLimit({
      windowMs: 60_000,
      limit: LIMITS.httpRateLimitPerMinute,
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        jsonrpc: '2.0',
        error: { code: -32000, message: 'Rate limit exceeded' },
        id: null,
      },
    }),
  );

  app.get('/health', async (_req, res) => {
    const bins = await checkSystemHealth();
    res.json({
      status: 'ok',
      ok: true,
      version: PACKAGE_VERSION,
      protocol: 'streamable-http',
      sdk: '@modelcontextprotocol/sdk@1.32.3',
      renderer: true,
      ...bins,
      metrics: metricsSnapshot(),
      queueSize: await jobStore.countActive(),
    });
  });

  app.get('/ready', async (_req, res) => {
    const { buildReady } = await import('@cartoon/platform');
    const bins = await checkSystemHealth();
    const report = await buildReady('3d-cartoon-animator-pro-mcp', PACKAGE_VERSION);
    const ready = report.ready && bins.ffmpeg;
    res.status(ready ? 200 : 503).json({
      ...report,
      ready,
      ok: ready,
      checks: {
        ...report.checks,
        ffmpeg: { ok: bins.ffmpeg, detail: bins.ffmpeg ? 'available' : 'missing' },
        auth: {
          ok: Boolean(process.env.CARTOON_MCP_API_TOKEN || process.env.CARTOON_MCP_JWT_ISSUER),
          detail: process.env.CARTOON_MCP_API_TOKEN
            ? 'api_token'
            : process.env.CARTOON_MCP_JWT_ISSUER
              ? 'jwt'
              : 'unconfigured',
        },
      },
    });
  });

  // Thin REST bridge for Render Dashboard (authenticated)
  const { renderService } = await import('../jobs/render-service.js');
  const { artifactStore } = await import('../store/artifact-store.js');

  async function authMiddleware(
    req: express.Request,
    res: express.Response,
    next: express.NextFunction,
  ): Promise<void> {
    const auth = await authenticateBearer(req.header('authorization') ?? undefined);
    if (!auth.ok || !requireScope(auth, 'cartoon:tools')) {
      res.status(401).json({
        jsonrpc: '2.0',
        error: { code: -32001, message: `Unauthorized: ${auth.error ?? 'forbidden'}` },
        id: null,
      });
      return;
    }
    (req as express.Request & { authSubject?: string }).authSubject = auth.subject;
    next();
  }

  app.get('/render/jobs', authMiddleware, async (req, res) => {
    const projectId = typeof req.query.projectId === 'string' ? req.query.projectId : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const jobs = await renderService.listJobs(50, {
      projectId,
      status: status as import('../jobs/types.js').RenderJobStatus | undefined,
    });
    res.json({ jobs });
  });
  app.get('/render/jobs/:id', authMiddleware, async (req, res) => {
    const job = await renderService.getJob(String(req.params.id));
    if (!job) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    res.json({ job });
  });
  app.post('/render/submit', authMiddleware, express.json(), async (req, res) => {
    try {
      const job = await renderService.createJob(req.body ?? {});
      res.status(201).json({ job });
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : String(error) });
    }
  });
  app.post('/render/cancel', authMiddleware, express.json(), async (req, res) => {
    try {
      const job = await renderService.cancelJob(String(req.body?.jobId ?? ''));
      res.json({ job });
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : String(error) });
    }
  });
  app.post('/render/retry', authMiddleware, express.json(), async (req, res) => {
    try {
      const job = await renderService.retryJob(String(req.body?.jobId ?? ''));
      res.json({ job });
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : String(error) });
    }
  });
  app.get('/render/system', authMiddleware, async (_req, res) => {
    res.json(await renderService.systemStatus());
  });
  app.get('/render/artifacts', authMiddleware, async (req, res) => {
    const artifacts = await artifactStore.list({
      projectId: typeof req.query.projectId === 'string' ? req.query.projectId : undefined,
      jobId: typeof req.query.jobId === 'string' ? req.query.jobId : undefined,
    });
    res.json({ artifacts });
  });

  // Agent Integrations bridge (authenticated)
  const { buildCapabilityManifest } = await import('../agent/capabilities.js');
  const { integrationStatus } = await import('../agent/integrations.js');
  const { listWorkflowDefinitions } = await import('../agent/workflows.js');
  const { workflowStore } = await import('../store/workflow-store.js');
  const { TOOL_COUNT } = await import('../tools/register.js');
  const { PROMPT_COUNT } = await import('../prompts/register.js');

  app.get('/agent/capabilities', authMiddleware, async (_req, res) => {
    res.json(buildCapabilityManifest({ toolCount: TOOL_COUNT, promptCount: PROMPT_COUNT }));
  });
  app.get('/agent/integrations', authMiddleware, async (_req, res) => {
    res.json(integrationStatus());
  });
  app.get('/agent/workflows', authMiddleware, async (_req, res) => {
    res.json({ workflows: listWorkflowDefinitions() });
  });
  app.get('/agent/workflows/runs', authMiddleware, async (req, res) => {
    const projectId = typeof req.query.projectId === 'string' ? req.query.projectId : undefined;
    res.json({ runs: await workflowStore.list(50, { projectId }) });
  });

  // Stateful sessions (optional)
  const sessions = new Map<
    string,
    { transport: StreamableHTTPServerTransport; server: ReturnType<typeof createMcpServer> }
  >();

  app.post('/mcp', authMiddleware, async (req, res) => {
    const requestId = createRequestId();
    logInfo('http_mcp_request', {
      requestId,
      method: req.method,
      subject: (req as express.Request & { authSubject?: string }).authSubject,
    });
    try {
      if (mode === 'stateless') {
        const mcp = createMcpServer();
        const transport = new StreamableHTTPServerTransport({
          sessionIdGenerator: undefined,
        });
        await mcp.connect(transport);
        await transport.handleRequest(req, res, req.body);
        res.on('close', () => {
          void transport.close();
          void mcp.close();
        });
        return;
      }

      const sessionId = req.header('mcp-session-id');
      let entry = sessionId ? sessions.get(sessionId) : undefined;
      if (!entry) {
        const mcp = createMcpServer();
        const transport = new StreamableHTTPServerTransport({
          sessionIdGenerator: () => randomUUID(),
          onsessioninitialized: (id) => {
            sessions.set(id, { transport, server: mcp });
          },
        });
        await mcp.connect(transport);
        entry = { transport, server: mcp };
        await transport.handleRequest(req, res, req.body);
      } else {
        await entry.transport.handleRequest(req, res, req.body);
      }
    } catch (error) {
      logError('http_mcp_error', {
        requestId,
        error: error instanceof Error ? error.message : String(error),
      });
      if (!res.headersSent) {
        res.status(500).json({
          jsonrpc: '2.0',
          error: { code: -32603, message: 'Internal server error' },
          id: null,
        });
      }
    }
  });

  app.get('/mcp', authMiddleware, async (req, res) => {
    if (mode === 'stateless') {
      res.status(405).json({
        jsonrpc: '2.0',
        error: { code: -32000, message: 'Method not allowed in stateless mode' },
        id: null,
      });
      return;
    }
    const sessionId = req.header('mcp-session-id');
    const entry = sessionId ? sessions.get(sessionId) : undefined;
    if (!entry) {
      res.status(404).json({
        jsonrpc: '2.0',
        error: { code: -32001, message: 'Unknown session' },
        id: null,
      });
      return;
    }
    await entry.transport.handleRequest(req, res);
  });

  app.delete('/mcp', authMiddleware, async (req, res) => {
    const sessionId = req.header('mcp-session-id');
    const entry = sessionId ? sessions.get(sessionId) : undefined;
    if (entry) {
      await entry.transport.close();
      await entry.server.close();
      if (sessionId) sessions.delete(sessionId);
    }
    res.status(200).end();
  });

  const server = await new Promise<HttpServer>((resolve, reject) => {
    const s = app.listen(port, host, () => resolve(s));
    s.on('error', reject);
  });

  logInfo('http_mcp_listening', { host, port, mode });

  const close = async () => {
    for (const [id, entry] of sessions) {
      await entry.transport.close();
      await entry.server.close();
      sessions.delete(id);
    }
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    await jobStore.close();
  };

  return { app, server, host, port, close };
}

/** CLI helper: start HTTP and wire process signals. */
export async function startMcpHttpCli(options?: HttpServerOptions): Promise<void> {
  const started = await startMcpHttp(options);
  const shutdown = () => {
    void started.close().finally(() => process.exit(0));
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}
