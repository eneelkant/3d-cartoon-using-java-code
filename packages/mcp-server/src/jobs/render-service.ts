import { spawn, type ChildProcess } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createId } from '@cartoon/project-core';
import { LIMITS } from '../limits.js';
import { logError, logInfo } from '../logging.js';
import { jobStore } from '../store/job-store.js';
import { projectRepo } from '../store/project-repo.js';
import { ensureDir, getWorkspaceRoot, resolveWorkspacePath } from '../workspace.js';
import type { RenderJob } from './types.js';
import { validateRenderOutput } from './validate-output.js';

const activeChildren = new Map<string, ChildProcess>();
let pumping = false;

export interface CreateRenderJobInput {
  projectId: string;
  sceneId?: string;
  preset?: RenderJob['preset'];
  format?: RenderJob['format'];
  maxSeconds?: number;
  idempotencyKey?: string;
}

export class RenderService {
  async createJob(input: CreateRenderJobInput): Promise<RenderJob> {
    await projectRepo.require(input.projectId);
    if (input.idempotencyKey) {
      const existing = await jobStore.getByIdempotencyKey(input.idempotencyKey);
      if (existing) return existing;
    }

    const active = await jobStore.countActive();
    if (active >= LIMITS.maxConcurrentRenders) {
      // Still queue, but worker pump respects concurrency
    }

    const maxSeconds = Math.min(
      input.maxSeconds ?? LIMITS.maxRenderSeconds,
      LIMITS.maxRenderSeconds,
    );

    const job: RenderJob = {
      id: createId('job'),
      projectId: input.projectId,
      sceneId: input.sceneId,
      preset: input.preset ?? 'preview',
      format: input.format ?? 'mp4',
      maxSeconds,
      idempotencyKey: input.idempotencyKey,
      status: 'queued',
      progress: 0,
      stage: 'queued',
      createdAt: new Date().toISOString(),
      cancelRequested: false,
    };
    await jobStore.insert(job);
    void this.pump();
    return job;
  }

  async getJob(id: string): Promise<RenderJob | undefined> {
    return jobStore.get(id);
  }

  async listJobs(limit = 50): Promise<RenderJob[]> {
    return jobStore.list(limit);
  }

  async cancelJob(id: string): Promise<RenderJob> {
    const job = await jobStore.get(id);
    if (!job) throw new Error(`Unknown job: ${id}`);
    if (['completed', 'failed', 'cancelled'].includes(job.status)) return job;
    job.cancelRequested = true;
    job.status = 'cancelling';
    job.stage = 'cancelling';
    await jobStore.update(job);
    const child = activeChildren.get(id);
    if (child) child.kill('SIGTERM');
    return job;
  }

  async pump(): Promise<void> {
    if (pumping) return;
    pumping = true;
    try {
      while (true) {
        const active = await jobStore.countActive();
        const running = [...activeChildren.keys()].length;
        if (running >= LIMITS.maxConcurrentRenders) break;
        const queued = (await jobStore.list(100)).find((j) => j.status === 'queued');
        if (!queued) break;
        if (active > 0 && running >= LIMITS.maxConcurrentRenders) break;
        void this.runJob(queued.id);
        // small yield so status flips before next select
        await new Promise((r) => setTimeout(r, 25));
        if ([...activeChildren.keys()].length >= LIMITS.maxConcurrentRenders) break;
        const stillQueued = (await jobStore.list(100)).some((j) => j.status === 'queued');
        if (!stillQueued) break;
      }
    } finally {
      pumping = false;
    }
  }

  private async runJob(jobId: string): Promise<void> {
    let job = await jobStore.get(jobId);
    if (!job || job.status !== 'queued') return;

    job.status = 'validating';
    job.stage = 'validating';
    job.startedAt = new Date().toISOString();
    job.progress = 0.05;
    await jobStore.update(job);

    try {
      const project = await projectRepo.require(job.projectId);
      const projectPath = resolveWorkspacePath('data', 'projects', `${project.metadata.id}.json`);
      const outRel = path.join('render-output', 'jobs', job.id);
      const outDir = resolveWorkspacePath(outRel);
      await ensureDir(outDir);

      if (job.cancelRequested) {
        await this.markCancelled(job);
        return;
      }

      job.status = 'preparing';
      job.stage = 'preparing';
      job.progress = 0.1;
      await jobStore.update(job);

      // Persist latest project JSON for renderer
      await projectRepo.save(project);

      job.status = 'rendering';
      job.stage = 'rendering';
      job.progress = 0.2;
      await jobStore.update(job);

      const repoRoot = findRepoRoot();
      const cliJs = path.join(repoRoot, 'apps/renderer/dist/cli.js');
      const args = [
        cliJs,
        '--workspace',
        getWorkspaceRoot(),
        '--project',
        projectPath,
        '--preset',
        job.preset,
        '--format',
        job.format === 'pngSequence' ? 'pngSequence' : job.format,
        '--out',
        outRel,
        '--max-seconds',
        String(job.maxSeconds ?? LIMITS.maxRenderSeconds),
      ];

      await this.spawnAllowlistedNode(job.id, args, {
        onProgress: async (p) => {
          const current = await jobStore.get(jobId);
          if (!current) return;
          current.progress = Math.min(0.85, 0.2 + p * 0.65);
          current.stage = 'rendering';
          await jobStore.update(current);
        },
      });

      job = (await jobStore.get(jobId))!;
      if (job.cancelRequested || job.status === 'cancelling') {
        await this.markCancelled(job);
        return;
      }

      job.status = 'encoding';
      job.stage = 'encoding';
      job.progress = 0.9;
      await jobStore.update(job);

      const outputPath =
        job.format === 'pngSequence'
          ? path.join(outDir, 'frames')
          : path.join(outDir, `film.${job.format === 'webm' ? 'webm' : 'mp4'}`);

      job.status = 'validating_output';
      job.stage = 'validating_output';
      job.progress = 0.95;
      await jobStore.update(job);

      if (job.format === 'pngSequence') {
        const { default: fs } = await import('node:fs/promises');
        const frames = (await fs.readdir(outputPath)).filter((f) => f.endsWith('.png'));
        if (frames.length === 0) throw new Error('No frames produced');
        job.outputPath = outputPath;
        job.outputMeta = { sizeBytes: frames.length, formatName: 'pngSequence' };
      } else {
        const meta = await validateRenderOutput(outputPath);
        job.outputPath = outputPath;
        job.outputMeta = meta;
      }

      job.status = 'completed';
      job.stage = 'completed';
      job.progress = 1;
      job.completedAt = new Date().toISOString();
      await jobStore.update(job);
      logInfo('render_job_completed', { jobId: job.id, outputPath: job.outputPath });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const current = (await jobStore.get(jobId))!;
      if (current.cancelRequested) {
        await this.markCancelled(current);
      } else {
        current.status = 'failed';
        current.stage = 'failed';
        current.error = message;
        current.errorCategory = 'render';
        current.completedAt = new Date().toISOString();
        await jobStore.update(current);
        logError('render_job_failed', { jobId, error: message });
      }
    } finally {
      activeChildren.delete(jobId);
      void this.pump();
    }
  }

  private async markCancelled(job: RenderJob): Promise<void> {
    job.status = 'cancelled';
    job.stage = 'cancelled';
    job.completedAt = new Date().toISOString();
    await jobStore.update(job);
  }

  private spawnAllowlistedNode(
    jobId: string,
    args: string[],
    opts: { onProgress: (p: number) => Promise<void> },
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const child = spawn(process.execPath, args, {
        cwd: findRepoRoot(),
        env: { ...process.env, CARTOON_WORKSPACE: getWorkspaceRoot() },
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      activeChildren.set(jobId, child);
      let stderr = '';
      child.stdout.on('data', (buf) => {
        const line = String(buf);
        const match = /Captured frame (\d+)\/(\d+)/.exec(line);
        if (match?.[1] && match[2]) {
          void opts.onProgress(Number(match[1]) / Number(match[2]));
        }
      });
      child.stderr.on('data', (buf) => {
        stderr += String(buf);
      });
      const timer = setTimeout(() => {
        child.kill('SIGKILL');
        reject(new Error(`Render timed out after ${LIMITS.renderTimeoutMs}ms`));
      }, LIMITS.renderTimeoutMs);
      child.on('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });
      child.on('close', (code) => {
        clearTimeout(timer);
        if (code === 0) resolve();
        else reject(new Error(`Renderer exited ${code}: ${stderr.slice(-2000)}`));
      });
    });
  }
}

function findRepoRoot(): string {
  // Prefer monorepo root containing apps/renderer
  const fromEnv = process.env.CARTOON_REPO_ROOT;
  if (fromEnv) return path.resolve(fromEnv);
  const here = path.dirname(fileURLToPath(import.meta.url));
  return path.resolve(here, '../../../../');
}

export const renderService = new RenderService();
