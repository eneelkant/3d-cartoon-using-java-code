import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createId } from '@cartoon/project-core';
import { estimateRemainingSeconds, validateProductionProfile } from '@cartoon/rendering-engine';
import { classifyRenderError, isRetryable } from '@cartoon/rendering-engine';
import type { ProductionProfileId, RenderArtifact } from '@cartoon/shared-types';
import { PRODUCTION_RENDER_PROFILES } from '@cartoon/shared-types';
import { LIMITS } from '../limits.js';
import { logError, logInfo } from '../logging.js';
import { artifactStore } from '../store/artifact-store.js';
import { jobStore } from '../store/job-store.js';
import { projectRepo } from '../store/project-repo.js';
import { ensureDir, getWorkspaceRoot, resolveWorkspacePath } from '../workspace.js';
import type { RenderJob } from './types.js';
import { validateRenderOutput } from './validate-output.js';
import { ensureLocalWorker, heartbeat, listWorkers, markWorkerIdle } from './workers.js';

const activeChildren = new Map<string, ChildProcess>();
let pumping = false;
let queuePaused = false;
let recovered = false;

export interface CreateRenderJobInput {
  projectId: string;
  sceneId?: string;
  shotId?: string;
  frameStart?: number;
  frameEnd?: number;
  preset?: RenderJob['preset'];
  profileId?: ProductionProfileId;
  format?: RenderJob['format'];
  includeAudio?: boolean;
  burnSubtitles?: boolean;
  priority?: RenderJob['priority'];
  maxSeconds?: number;
  idempotencyKey?: string;
  maxRetries?: number;
}

function profileToPreset(profileId: ProductionProfileId): RenderJob['preset'] {
  const profile = PRODUCTION_RENDER_PROFILES[profileId];
  return profile.rendererPreset;
}

export class RenderService {
  async ensureRecovered(): Promise<void> {
    if (recovered) return;
    recovered = true;
    const n = await jobStore.recoverAbandoned(new Date().toISOString());
    if (n > 0) logInfo('render_jobs_recovered', { count: n });
    ensureLocalWorker();
    void this.pump();
  }

  async createJob(input: CreateRenderJobInput): Promise<RenderJob> {
    await this.ensureRecovered();
    await projectRepo.require(input.projectId);
    if (input.idempotencyKey) {
      const existing = await jobStore.getByIdempotencyKey(input.idempotencyKey);
      if (existing) return existing;
    }

    const profileId = input.profileId ?? 'preview';
    const validation = validateProductionProfile(profileId, {
      maxWidth: LIMITS.maxWidth,
      maxHeight: LIMITS.maxHeight,
    });
    if (!validation.ok) {
      throw new Error(validation.error);
    }

    const maxSeconds = Math.min(
      input.maxSeconds ?? LIMITS.maxRenderSeconds,
      LIMITS.maxRenderSeconds,
    );

    const job: RenderJob = {
      id: createId('job'),
      projectId: input.projectId,
      filmId: input.projectId,
      sceneId: input.sceneId,
      shotId: input.shotId,
      frameStart: input.frameStart,
      frameEnd: input.frameEnd,
      profileId,
      preset: input.preset ?? profileToPreset(profileId),
      format: input.format ?? (validation.profile.container === 'webm' ? 'webm' : 'mp4'),
      includeAudio: input.includeAudio ?? true,
      burnSubtitles: input.burnSubtitles ?? true,
      maxSeconds,
      priority: input.priority ?? 'normal',
      idempotencyKey: input.idempotencyKey,
      status: 'queued',
      progress: 0,
      stage: 'queued',
      currentFrame: 0,
      totalFrames: 0,
      retryCount: 0,
      maxRetries: input.maxRetries ?? LIMITS.maxRenderRetries,
      createdAt: new Date().toISOString(),
      artifactIds: [],
      cancelRequested: false,
    };
    await jobStore.insert(job);
    void this.pump();
    return job;
  }

  async getJob(id: string): Promise<RenderJob | undefined> {
    await this.ensureRecovered();
    return jobStore.get(id);
  }

  async listJobs(
    limit = 50,
    filter?: { projectId?: string; status?: RenderJob['status'] },
  ): Promise<RenderJob[]> {
    await this.ensureRecovered();
    return jobStore.list(limit, filter);
  }

  async cancelJob(id: string): Promise<RenderJob> {
    const job = await jobStore.get(id);
    if (!job) throw new Error(`Unknown job: ${id}`);
    if (['completed', 'failed', 'cancelled'].includes(job.status)) return job;
    job.cancelRequested = true;
    job.status = 'cancelling';
    job.stage = 'cancelling';
    job.errorClass = 'cancelled';
    await jobStore.update(job);
    const child = activeChildren.get(id);
    if (child) child.kill('SIGTERM');
    return job;
  }

  async retryJob(id: string): Promise<RenderJob> {
    const job = await jobStore.get(id);
    if (!job) throw new Error(`Unknown job: ${id}`);
    if (job.status !== 'failed' && job.status !== 'cancelled') {
      throw new Error(`Only failed/cancelled jobs can be retried (status=${job.status})`);
    }
    if (job.errorClass === 'validation') {
      throw new Error('Validation failures are not retryable');
    }
    job.status = 'queued';
    job.stage = 'queued';
    job.progress = 0;
    job.currentFrame = 0;
    job.error = undefined;
    job.errorCategory = undefined;
    job.errorClass = undefined;
    job.completedAt = undefined;
    job.startedAt = undefined;
    job.workerId = undefined;
    job.leaseExpiresAt = undefined;
    job.cancelRequested = false;
    job.retryCount += 1;
    await jobStore.update(job);
    void this.pump();
    return job;
  }

  async prioritizeJob(id: string, priority: RenderJob['priority']): Promise<RenderJob> {
    const job = await jobStore.get(id);
    if (!job) throw new Error(`Unknown job: ${id}`);
    if (job.status !== 'queued') throw new Error('Only queued jobs can be prioritized');
    job.priority = priority;
    await jobStore.update(job);
    return job;
  }

  async removeCompleted(id: string): Promise<{ removed: boolean }> {
    const job = await jobStore.get(id);
    if (!job) throw new Error(`Unknown job: ${id}`);
    if (job.status !== 'completed' && job.status !== 'failed' && job.status !== 'cancelled') {
      throw new Error('Only terminal jobs can be removed from the queue view');
    }
    return { removed: await jobStore.delete(id) };
  }

  pauseQueue(): { paused: boolean } {
    queuePaused = true;
    return { paused: true };
  }

  resumeQueue(): { paused: boolean } {
    queuePaused = false;
    void this.pump();
    return { paused: false };
  }

  isQueuePaused(): boolean {
    return queuePaused;
  }

  async systemStatus() {
    await this.ensureRecovered();
    const jobs = await jobStore.list(100);
    const active = await jobStore.countActive();
    const workers = listWorkers();
    return {
      queuePaused,
      activeJobs: active,
      queuedJobs: jobs.filter((j) => j.status === 'queued').length,
      completedRecent: jobs.filter((j) => j.status === 'completed').length,
      failedRecent: jobs.filter((j) => j.status === 'failed').length,
      maxConcurrentRenders: LIMITS.maxConcurrentRenders,
      maxWidth: LIMITS.maxWidth,
      maxHeight: LIMITS.maxHeight,
      maxRenderSeconds: LIMITS.maxRenderSeconds,
      workers,
      localWorkersImplemented: true,
      remoteWorkersImplemented: false,
    };
  }

  async pump(): Promise<void> {
    await this.ensureRecovered();
    if (pumping || queuePaused) return;
    pumping = true;
    try {
      while (!queuePaused) {
        const running = [...activeChildren.keys()].length;
        if (running >= LIMITS.maxConcurrentRenders) break;
        const queued = await jobStore.nextQueued();
        if (!queued) break;
        void this.runJob(queued.id);
        await new Promise((r) => setTimeout(r, 25));
        if ([...activeChildren.keys()].length >= LIMITS.maxConcurrentRenders) break;
      }
    } finally {
      pumping = false;
    }
  }

  private async runJob(jobId: string): Promise<void> {
    let job = await jobStore.get(jobId);
    if (!job || job.status !== 'queued') return;

    const worker = ensureLocalWorker();
    const leaseMs = LIMITS.renderTimeoutMs + 60_000;
    job.status = 'validating';
    job.stage = 'validating';
    job.startedAt = new Date().toISOString();
    job.progress = 0.05;
    job.workerId = worker.id;
    job.leaseExpiresAt = new Date(Date.now() + leaseMs).toISOString();
    heartbeat(worker.id, job.id);
    await jobStore.update(job);

    const logRel = path.posix.join('render-output', 'jobs', job.id, 'render.log');
    job.logRelativePath = logRel;
    await jobStore.update(job);

    try {
      const project = await projectRepo.require(job.projectId);
      const projectPath = resolveWorkspacePath('data', 'projects', `${project.metadata.id}.json`);
      const outRel = path.join('render-output', 'jobs', job.id);
      const outDir = resolveWorkspacePath(outRel);
      await ensureDir(outDir);

      const profileCheck = validateProductionProfile(job.profileId, {
        maxWidth: LIMITS.maxWidth,
        maxHeight: LIMITS.maxHeight,
      });
      if (!profileCheck.ok) throw new Error(profileCheck.error);

      if (job.cancelRequested) {
        await this.markCancelled(job);
        return;
      }

      job.status = 'preparing';
      job.stage = 'preparing';
      job.progress = 0.1;
      await jobStore.update(job);
      await projectRepo.save(project);

      job.status = 'rendering';
      job.stage = 'rendering';
      job.progress = 0.2;
      await jobStore.update(job);

      const repoRoot = findRepoRoot();
      const cliJs = path.join(repoRoot, 'apps/renderer/dist/cli.js');
      const profile = PRODUCTION_RENDER_PROFILES[job.profileId];
      const args = [
        cliJs,
        '--workspace',
        getWorkspaceRoot(),
        '--project',
        projectPath,
        '--preset',
        job.preset === 'high' ? 'fullHd' : job.preset,
        '--format',
        job.format === 'pngSequence' ? 'pngSequence' : job.format,
        '--out',
        outRel,
        '--max-seconds',
        String(job.maxSeconds ?? LIMITS.maxRenderSeconds),
      ];
      if (!job.includeAudio) args.push('--no-audio');
      // Explicit dimensions for high/standard production profiles
      if (job.profileId === 'high' || job.profileId === 'standard' || job.profileId === 'ultra') {
        args.push('--width', String(profile.width), '--height', String(profile.height));
      }

      await this.spawnAllowlistedNode(job.id, args, {
        onProgress: async (current, total) => {
          const currentJob = await jobStore.get(jobId);
          if (!currentJob) return;
          currentJob.currentFrame = current;
          currentJob.totalFrames = total;
          currentJob.progress = Math.min(0.85, 0.2 + (total ? current / total : 0) * 0.65);
          currentJob.stage = 'rendering';
          currentJob.estimatedRemainingSec = estimateRemainingSeconds({
            startedAt: currentJob.startedAt,
            currentFrame: current,
            totalFrames: total,
          });
          currentJob.leaseExpiresAt = new Date(Date.now() + leaseMs).toISOString();
          heartbeat(worker.id, jobId);
          await jobStore.update(currentJob);
          await appendLog(logRel, `Captured frame ${current}/${total}`);
        },
        onLog: async (line) => {
          await appendLog(logRel, line);
        },
      });

      job = (await jobStore.get(jobId))!;
      if (job.cancelRequested || job.status === 'cancelling') {
        await this.markCancelled(job);
        return;
      }

      job.status = 'encoding';
      job.stage = 'encoding';
      job.progress = 0.88;
      await jobStore.update(job);

      job.status = 'muxing';
      job.stage = 'muxing';
      job.progress = 0.92;
      await jobStore.update(job);

      const outputPath =
        job.format === 'pngSequence'
          ? path.join(outDir, 'frames')
          : path.join(outDir, `film.${job.format === 'webm' ? 'webm' : 'mp4'}`);

      job.status = 'verifying';
      job.stage = 'verifying';
      job.progress = 0.95;
      await jobStore.update(job);

      job.status = 'validating_output';
      job.stage = 'validating_output';
      await jobStore.update(job);

      if (job.format === 'pngSequence') {
        const frames = (await fs.readdir(outputPath)).filter((f) => f.endsWith('.png'));
        if (frames.length === 0) throw new Error('No frames produced');
        job.outputPath = outputPath;
        job.outputMeta = { sizeBytes: frames.length, formatName: 'pngSequence' };
        job.totalFrames = frames.length;
      } else {
        const meta = await validateRenderOutput(outputPath);
        if (job.includeAudio && !meta.audioCodec) {
          throw new Error('Expected audio stream missing from output (includeAudio=true)');
        }
        job.outputPath = outputPath;
        job.outputMeta = meta;
      }

      const artifacts = await this.registerArtifacts(job, outRel, outDir);
      job.artifactIds = artifacts.map((a) => a.id);
      job.status = 'completed';
      job.stage = 'completed';
      job.progress = 1;
      job.completedAt = new Date().toISOString();
      job.estimatedRemainingSec = 0;
      await jobStore.update(job);
      logInfo('render_job_completed', { jobId: job.id, outputPath: job.outputPath });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const current = (await jobStore.get(jobId))!;
      if (current.cancelRequested) {
        await this.markCancelled(current);
      } else {
        const errorClass = classifyRenderError(message);
        current.status = 'failed';
        current.stage = 'failed';
        current.error = message;
        current.errorCategory = 'render';
        current.errorClass = errorClass;
        current.completedAt = new Date().toISOString();
        await jobStore.update(current);
        logError('render_job_failed', { jobId, error: message, errorClass });
        if (isRetryable(errorClass, current.retryCount, current.maxRetries)) {
          // Auto-queue a retry for transient failures
          current.retryCount += 1;
          current.status = 'queued';
          current.stage = 'queued';
          current.progress = 0;
          current.workerId = undefined;
          current.leaseExpiresAt = undefined;
          current.completedAt = undefined;
          current.error = `Auto-retry ${current.retryCount}/${current.maxRetries} after: ${message}`;
          await jobStore.update(current);
        }
      }
    } finally {
      activeChildren.delete(jobId);
      markWorkerIdle(worker.id);
      void this.pump();
    }
  }

  private async registerArtifacts(
    job: RenderJob,
    outRel: string,
    outDir: string,
  ): Promise<RenderArtifact[]> {
    const created: RenderArtifact[] = [];
    const now = new Date().toISOString();
    const maybeAdd = async (
      kind: RenderArtifact['kind'],
      name: string,
      rel: string,
      mime: string,
    ) => {
      const abs = resolveWorkspacePath(rel);
      try {
        const stat = await fs.stat(abs);
        const artifact: RenderArtifact = {
          id: createId('art'),
          jobId: job.id,
          projectId: job.projectId,
          kind,
          name,
          relativePath: rel,
          mimeType: mime,
          byteSize: stat.size,
          createdAt: now,
        };
        await artifactStore.insert(artifact);
        created.push(artifact);
      } catch {
        /* optional artifact missing */
      }
    };

    if (job.format === 'pngSequence') {
      await maybeAdd('frameSequence', 'frames', path.posix.join(outRel, 'frames'), 'image/png');
    } else {
      const ext = job.format === 'webm' ? 'webm' : 'mp4';
      await maybeAdd(
        'video',
        `film.${ext}`,
        path.posix.join(outRel, `film.${ext}`),
        ext === 'webm' ? 'video/webm' : 'video/mp4',
      );
    }
    await maybeAdd('audioMix', 'audio.wav', path.posix.join(outRel, 'audio.wav'), 'audio/wav');
    await maybeAdd(
      'audioMix',
      'mix-only.wav',
      path.posix.join(outRel, 'mix-only.wav'),
      'audio/wav',
    );
    await maybeAdd('log', 'render.log', path.posix.join(outRel, 'render.log'), 'text/plain');
    try {
      await fs.writeFile(
        path.join(outDir, 'output-meta.json'),
        JSON.stringify(job.outputMeta ?? {}, null, 2),
        'utf8',
      );
      await maybeAdd(
        'report',
        'output-meta.json',
        path.posix.join(outRel, 'output-meta.json'),
        'application/json',
      );
    } catch {
      /* ignore */
    }
    return created;
  }

  private async markCancelled(job: RenderJob): Promise<void> {
    job.status = 'cancelled';
    job.stage = 'cancelled';
    job.errorClass = 'cancelled';
    job.completedAt = new Date().toISOString();
    job.workerId = undefined;
    job.leaseExpiresAt = undefined;
    await jobStore.update(job);
  }

  private spawnAllowlistedNode(
    jobId: string,
    args: string[],
    opts: {
      onProgress: (current: number, total: number) => Promise<void>;
      onLog: (line: string) => Promise<void>;
    },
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
        const text = String(buf);
        for (const line of text.split('\n')) {
          if (!line.trim()) continue;
          void opts.onLog(line);
          const match = /Captured frame (\d+)\/(\d+)/.exec(line);
          if (match?.[1] && match[2]) {
            void opts.onProgress(Number(match[1]), Number(match[2]));
          }
        }
      });
      child.stderr.on('data', (buf) => {
        stderr += String(buf);
        void opts.onLog(String(buf));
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

async function appendLog(rel: string, line: string): Promise<void> {
  try {
    const abs = resolveWorkspacePath(rel);
    await ensureDir(path.dirname(abs));
    await fs.appendFile(abs, `${new Date().toISOString()} ${line}\n`, 'utf8');
  } catch {
    /* best-effort logging */
  }
}

function findRepoRoot(): string {
  const fromEnv = process.env.CARTOON_REPO_ROOT;
  if (fromEnv) return path.resolve(fromEnv);
  const here = path.dirname(fileURLToPath(import.meta.url));
  return path.resolve(here, '../../../../');
}

export const renderService = new RenderService();
