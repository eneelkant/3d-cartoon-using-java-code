import { createId } from '@cartoon/project-core';
import type { RenderWorker, WorkerCapability } from '@cartoon/shared-types';
import { LIMITS } from '../limits.js';

const workers = new Map<string, RenderWorker>();

const DEFAULT_CAPS: WorkerCapability = {
  maxWidth: LIMITS.maxWidth,
  maxHeight: LIMITS.maxHeight,
  formats: ['mp4', 'webm', 'pngSequence'],
  includeAudio: true,
  profiles: ['preview', 'standard', 'high', 'ultra'],
};

export function ensureLocalWorker(): RenderWorker {
  const existing = [...workers.values()].find((w) => w.kind === 'local' && w.status !== 'offline');
  if (existing) {
    existing.lastHeartbeatAt = new Date().toISOString();
    return existing;
  }
  const worker: RenderWorker = {
    id: createId('worker'),
    kind: 'local',
    status: 'idle',
    hostname: process.env.HOSTNAME || 'localhost',
    capabilities: {
      ...DEFAULT_CAPS,
      maxWidth: LIMITS.maxWidth,
      maxHeight: LIMITS.maxHeight,
    },
    lastHeartbeatAt: new Date().toISOString(),
    registeredAt: new Date().toISOString(),
  };
  workers.set(worker.id, worker);
  return worker;
}

export function listWorkers(): RenderWorker[] {
  ensureLocalWorker();
  return [...workers.values()];
}

export function getWorker(id: string): RenderWorker | undefined {
  return workers.get(id);
}

export function heartbeat(workerId: string, currentJobId?: string): RenderWorker {
  const worker = workers.get(workerId) ?? ensureLocalWorker();
  worker.lastHeartbeatAt = new Date().toISOString();
  worker.currentJobId = currentJobId;
  worker.status = currentJobId ? 'busy' : 'idle';
  workers.set(worker.id, worker);
  return worker;
}

export function markWorkerIdle(workerId: string): void {
  const worker = workers.get(workerId);
  if (!worker) return;
  worker.currentJobId = undefined;
  worker.status = 'idle';
  worker.lastHeartbeatAt = new Date().toISOString();
}

export function workerSystemStatus() {
  const list = listWorkers();
  return {
    workers: list,
    localImplemented: true,
    remoteImplemented: false,
    note: 'Only local in-process workers are implemented. Remote workers are a documented extension point.',
  };
}
