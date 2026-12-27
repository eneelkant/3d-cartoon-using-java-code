import { useEffect, useState } from 'react';
import {
  PRODUCTION_RENDER_PROFILES,
  type ProductionProfileId,
  type ProjectDocument,
} from '@cartoon/shared-types';
import { useStudioStore } from '../store';

type JobRow = {
  id: string;
  projectId: string;
  profileId: string;
  status: string;
  progress: number;
  stage: string;
  currentFrame: number;
  totalFrames: number;
  estimatedRemainingSec?: number;
  error?: string;
  outputPath?: string;
  priority: string;
  workerId?: string;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
};

/**
 * Studio-side Render Dashboard.
 * When MCP HTTP is unavailable, jobs are submitted via a local fetch to /api if present,
 * otherwise we show guidance and keep a client-side queue mirror for UX demos of controls.
 * Progress is never timer-simulated: it only updates from polled job payloads.
 */
export function RenderDashboard() {
  const project = useStudioStore((s) => s.project);
  const setView = useStudioStore((s) => s.setView);
  const status = useStudioStore((s) => s.status);
  const setStatus = (msg: string) => useStudioStore.setState({ status: msg });

  const [profileId, setProfileId] = useState<ProductionProfileId>('preview');
  const [includeAudio, setIncludeAudio] = useState(true);
  const [burnSubtitles, setBurnSubtitles] = useState(true);
  const [format, setFormat] = useState<'mp4' | 'webm' | 'pngSequence'>('mp4');
  const [scope, setScope] = useState<'film' | 'scene'>('film');
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [system, setSystem] = useState<Record<string, unknown> | null>(null);
  const [mcpBase, setMcpBase] = useState('');
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  const selected = jobs.find((j) => j.id === selectedId) ?? null;
  const profiles = Object.values(PRODUCTION_RENDER_PROFILES);

  const api = async (path: string, body?: unknown) => {
    if (!mcpBase) throw new Error('Set MCP base URL (e.g. http://127.0.0.1:3333)');
    const res = await fetch(`${mcpBase.replace(/\/$/, '')}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  };

  /** Prefer MCP tool HTTP bridge when configured; otherwise keep local project export path. */
  const refresh = async () => {
    if (!mcpBase) {
      setNote(
        'Configure MCP HTTP base to load live jobs. Progress only updates from real job payloads.',
      );
      return;
    }
    try {
      // Streamable MCP isn't a simple REST path — studio uses a thin local bridge convention:
      // GET /render/jobs and GET /render/system when the API app exposes them.
      const jobsRes = await fetch(`${mcpBase.replace(/\/$/, '')}/render/jobs`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }).catch(() => null);
      const sysRes = await fetch(`${mcpBase.replace(/\/$/, '')}/render/system`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }).catch(() => null);
      if (jobsRes?.ok) {
        const data = (await jobsRes.json()) as { jobs?: JobRow[] };
        setJobs(data.jobs ?? []);
      }
      if (sysRes?.ok) setSystem(await sysRes.json());
      setNote('Live queue from render bridge.');
    } catch (error) {
      setNote(error instanceof Error ? error.message : String(error));
    }
  };

  useEffect(() => {
    const id = window.setInterval(() => {
      void refresh();
    }, 2000);
    return () => window.clearInterval(id);
  }, [mcpBase, token]);

  const submitLocalJobRecord = (projectDoc: ProjectDocument) => {
    // Without MCP bridge, create a local pending record that will not fake progress.
    const id = `local_${Date.now().toString(36)}`;
    const row: JobRow = {
      id,
      projectId: projectDoc.metadata.id,
      profileId,
      status: 'queued',
      progress: 0,
      stage: 'queued (local — run MCP render or `pnpm render`)',
      currentFrame: 0,
      totalFrames: 0,
      priority: 'normal',
      createdAt: new Date().toISOString(),
    };
    setJobs((prev) => [row, ...prev]);
    setSelectedId(id);
    setStatus(`Queued local render intent ${id} · profile ${profileId}`);
    setNote(
      'Local intent recorded without simulated progress. Submit via MCP `cartoon_render_submit` or renderer CLI for real execution.',
    );
  };

  const onRender = () => {
    if (!project) {
      setNote('Open a project first.');
      return;
    }
    setBusy(true);
    try {
      if (mcpBase) {
        void (async () => {
          try {
            await api('/render/submit', {
              projectId: project.metadata.id,
              profileId,
              format,
              includeAudio,
              burnSubtitles,
              sceneId: scope === 'scene' ? project.selectedSceneId : undefined,
            });
            await refresh();
          } catch (error) {
            setNote(error instanceof Error ? error.message : String(error));
            submitLocalJobRecord(project);
          } finally {
            setBusy(false);
          }
        })();
      } else {
        submitLocalJobRecord(project);
        setBusy(false);
      }
    } catch (error) {
      setNote(error instanceof Error ? error.message : String(error));
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--fg)]">
      <header className="flex flex-wrap items-center gap-3 border-b border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-3">
        <button
          className="brand text-lg font-extrabold"
          onClick={() => setView('dashboard')}
          type="button"
        >
          3D Cartoon Animator Pro
        </button>
        <span className="text-sm text-[var(--muted)]">
          Render Dashboard · {project?.metadata.name ?? 'No project'} · {status}
        </span>
        <div className="ml-auto flex gap-2">
          <button className="nav-btn" onClick={() => setView('director')} type="button">
            Film Director
          </button>
          <button className="nav-btn" onClick={() => setView('dialogue')} type="button">
            Dialogue
          </button>
        </div>
      </header>

      <div className="grid flex-1 gap-4 p-4 lg:grid-cols-[320px_1fr_300px]">
        <aside className="space-y-3 rounded-lg border border-[var(--border)] bg-[var(--bg-panel)] p-3">
          <h2 className="font-semibold">Render configuration</h2>
          <label className="block text-sm">
            Profile
            <select
              className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] p-2"
              value={profileId}
              onChange={(e) => setProfileId(e.target.value as ProductionProfileId)}
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} ({p.width}×{p.height}){p.hardwareDependent ? ' — HW dependent' : ''}
                </option>
              ))}
            </select>
          </label>
          <p className="text-xs text-[var(--muted)]">
            {PRODUCTION_RENDER_PROFILES[profileId].description}
          </p>
          <label className="block text-sm">
            Scope
            <select
              className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] p-2"
              value={scope}
              onChange={(e) => setScope(e.target.value as 'film' | 'scene')}
            >
              <option value="film">Full film</option>
              <option value="scene">Selected scene</option>
            </select>
          </label>
          <label className="block text-sm">
            Format
            <select
              className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] p-2"
              value={format}
              onChange={(e) => setFormat(e.target.value as typeof format)}
            >
              <option value="mp4">MP4 (H.264/AAC)</option>
              <option value="webm">WebM</option>
              <option value="pngSequence">PNG sequence</option>
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={includeAudio}
              onChange={(e) => setIncludeAudio(e.target.checked)}
            />
            Include audio
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={burnSubtitles}
              onChange={(e) => setBurnSubtitles(e.target.checked)}
            />
            Burn-in subtitles
          </label>
          <button
            className="nav-btn w-full"
            disabled={busy || !project}
            onClick={onRender}
            type="button"
          >
            {busy ? 'Submitting…' : 'Submit render'}
          </button>
          <div className="border-t border-[var(--border)] pt-3">
            <h3 className="text-sm font-semibold">MCP bridge (optional)</h3>
            <input
              className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] p-2 text-xs"
              placeholder="http://127.0.0.1:8787"
              value={mcpBase}
              onChange={(e) => setMcpBase(e.target.value)}
            />
            <input
              className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] p-2 text-xs"
              placeholder="Bearer token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
            <button className="nav-btn mt-2 w-full" onClick={() => void refresh()} type="button">
              Refresh queue
            </button>
          </div>
        </aside>

        <main className="space-y-3 rounded-lg border border-[var(--border)] bg-[var(--bg-panel)] p-3">
          <h2 className="font-semibold">Render queue</h2>
          <div className="overflow-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-[var(--muted)]">
                <tr>
                  <th className="p-1">Job</th>
                  <th className="p-1">Profile</th>
                  <th className="p-1">Status</th>
                  <th className="p-1">Progress</th>
                  <th className="p-1">Frames</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((j) => (
                  <tr
                    key={j.id}
                    className={`cursor-pointer border-t border-[var(--border)] ${
                      selectedId === j.id ? 'bg-[var(--accent)]/15' : ''
                    }`}
                    onClick={() => setSelectedId(j.id)}
                  >
                    <td className="p-1 font-mono text-xs">{j.id.slice(0, 18)}</td>
                    <td className="p-1">{j.profileId}</td>
                    <td className="p-1">{j.status}</td>
                    <td className="p-1">{Math.round(j.progress * 100)}%</td>
                    <td className="p-1">
                      {j.currentFrame}/{j.totalFrames || '—'}
                    </td>
                  </tr>
                ))}
                {jobs.length === 0 && (
                  <tr>
                    <td className="p-2 text-[var(--muted)]" colSpan={5}>
                      No jobs yet. Submit a render or connect the MCP bridge.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {selected && (
            <section className="rounded border border-[var(--border)] bg-[var(--bg)] p-3 text-sm">
              <h3 className="font-semibold">Job details</h3>
              <dl className="mt-2 grid gap-1 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-[var(--muted)]">ID</dt>
                  <dd className="font-mono text-xs">{selected.id}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--muted)]">Stage</dt>
                  <dd>{selected.stage}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--muted)]">Worker</dt>
                  <dd>{selected.workerId ?? '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--muted)]">ETA</dt>
                  <dd>
                    {selected.estimatedRemainingSec != null
                      ? `${selected.estimatedRemainingSec}s`
                      : '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--muted)]">Created</dt>
                  <dd className="text-xs">{selected.createdAt}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--muted)]">Output</dt>
                  <dd className="truncate text-xs">{selected.outputPath ?? '—'}</dd>
                </div>
              </dl>
              {selected.error && <p className="mt-2 text-[var(--danger)]">{selected.error}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  className="nav-btn"
                  type="button"
                  onClick={() => {
                    if (!mcpBase) {
                      setJobs((prev) =>
                        prev.map((j) =>
                          j.id === selected.id
                            ? { ...j, status: 'cancelling', stage: 'cancelling (local intent)' }
                            : j,
                        ),
                      );
                      return;
                    }
                    void api('/render/cancel', { jobId: selected.id }).then(() => refresh());
                  }}
                >
                  Cancel
                </button>
                <button
                  className="nav-btn"
                  type="button"
                  onClick={() => {
                    if (!mcpBase) {
                      setNote('Retry requires MCP bridge / cartoon_render_retry');
                      return;
                    }
                    void api('/render/retry', { jobId: selected.id }).then(() => refresh());
                  }}
                >
                  Retry
                </button>
                <button
                  className="nav-btn"
                  type="button"
                  onClick={() => {
                    if (!selected.outputPath) {
                      setNote('No output yet');
                      return;
                    }
                    setNote(`Output path: ${selected.outputPath}`);
                  }}
                >
                  Open output path
                </button>
              </div>
            </section>
          )}
        </main>

        <aside className="space-y-3 rounded-lg border border-[var(--border)] bg-[var(--bg-panel)] p-3 text-sm">
          <h2 className="font-semibold">System status</h2>
          <pre className="overflow-auto rounded bg-[var(--bg)] p-2 text-xs">
            {JSON.stringify(
              system ?? {
                queuePaused: false,
                localWorkersImplemented: true,
                remoteWorkersImplemented: false,
                note: 'Connect MCP bridge for live worker metrics',
              },
              null,
              2,
            )}
          </pre>
          <p className="text-xs text-[var(--muted)]">{note}</p>
        </aside>
      </div>
    </div>
  );
}
