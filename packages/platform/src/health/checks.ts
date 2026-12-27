import fs from 'node:fs';
import path from 'node:path';
import { getDataRoot } from '../paths.js';
import { getAuthMode } from '../auth/auth-service.js';

export interface HealthReport {
  ok: boolean;
  service: string;
  version: string;
  uptimeSec: number;
  checks: Record<string, { ok: boolean; detail?: string }>;
}

export interface ReadyReport extends HealthReport {
  ready: boolean;
}

const startedAt = Date.now();

export function buildHealth(service: string, version = process.env.npm_package_version ?? '0.2.0'): HealthReport {
  return {
    ok: true,
    service,
    version,
    uptimeSec: Math.floor((Date.now() - startedAt) / 1000),
    checks: {
      process: { ok: true },
    },
  };
}

export async function buildReady(
  service: string,
  version = process.env.npm_package_version ?? '0.2.0',
): Promise<ReadyReport> {
  const dataRoot = getDataRoot();
  const checks: ReadyReport['checks'] = {
    process: { ok: true },
    data_dir: { ok: false },
    auth_mode: { ok: true, detail: getAuthMode() },
    storage_mode: { ok: true, detail: process.env.CARTOON_STORAGE_MODE ?? 'local' },
  };

  try {
    await fs.promises.mkdir(dataRoot, { recursive: true });
    const probe = path.join(dataRoot, '.ready-probe');
    await fs.promises.writeFile(probe, String(Date.now()), 'utf8');
    await fs.promises.unlink(probe);
    checks.data_dir = { ok: true, detail: dataRoot };
  } catch (err) {
    checks.data_dir = {
      ok: false,
      detail: err instanceof Error ? err.message : String(err),
    };
  }

  const ready = Object.values(checks).every((c) => c.ok);
  return {
    ok: ready,
    ready,
    service,
    version,
    uptimeSec: Math.floor((Date.now() - startedAt) / 1000),
    checks,
  };
}
