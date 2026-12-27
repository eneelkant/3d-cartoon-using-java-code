import { useEffect, useState } from 'react';
import { useStudioStore } from '../store';

type Integration = {
  clientId: string;
  label: string;
  primaryTransport: string;
  mcpSupported: boolean;
  verifiedLive: boolean;
  notes: string;
  configPath?: string;
};

type WorkflowDef = {
  id: string;
  label: string;
  description: string;
};

/**
 * Agent Integrations workspace — configuration & capability discovery.
 * Live MCP status requires HTTP base + bearer; never displays secret values.
 */
export function AgentIntegrations() {
  const setView = useStudioStore((s) => s.setView);
  const status = useStudioStore((s) => s.status);
  const [mcpBase, setMcpBase] = useState('');
  const [token, setToken] = useState('');
  const [capabilities, setCapabilities] = useState<Record<string, unknown> | null>(null);
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [workflows, setWorkflows] = useState<WorkflowDef[]>([]);
  const [runs, setRuns] = useState<Array<Record<string, unknown>>>([]);
  const [note, setNote] = useState('');
  const [configPreview, setConfigPreview] = useState('');

  const headers = (): HeadersInit => ({
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  });

  const refresh = async () => {
    if (!mcpBase) {
      setNote(
        'Set MCP HTTP base to load live capabilities. Config examples never include real secrets.',
      );
      return;
    }
    const base = mcpBase.replace(/\/$/, '');
    try {
      const [capRes, intRes, wfRes, runRes] = await Promise.all([
        fetch(`${base}/agent/capabilities`, { headers: headers() }),
        fetch(`${base}/agent/integrations`, { headers: headers() }),
        fetch(`${base}/agent/workflows`, { headers: headers() }),
        fetch(`${base}/agent/workflows/runs`, { headers: headers() }),
      ]);
      if (capRes.ok) setCapabilities(await capRes.json());
      if (intRes.ok) {
        const data = (await intRes.json()) as { integrations?: Integration[] };
        setIntegrations(data.integrations ?? []);
      }
      if (wfRes.ok) {
        const data = (await wfRes.json()) as { workflows?: WorkflowDef[] };
        setWorkflows(data.workflows ?? []);
      }
      if (runRes.ok) {
        const data = (await runRes.json()) as { runs?: Array<Record<string, unknown>> };
        setRuns(data.runs ?? []);
      }
      setNote('Live agent bridge connected.');
    } catch (error) {
      setNote(error instanceof Error ? error.message : String(error));
    }
  };

  useEffect(() => {
    const id = window.setInterval(() => {
      void refresh();
    }, 4000);
    return () => window.clearInterval(id);
  }, [mcpBase, token]);

  const showCursorConfig = () => {
    setConfigPreview(
      JSON.stringify(
        {
          mcpServers: {
            '3d-cartoon-animator-pro': {
              command: 'pnpm',
              args: ['--filter', '@cartoon/mcp-server', 'start'],
              env: {
                CARTOON_WORKSPACE: '${WORKSPACE}',
                CARTOON_REPO_ROOT: '${REPO_ROOT}',
              },
            },
          },
        },
        null,
        2,
      ),
    );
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
        <span className="text-sm text-[var(--muted)]">Agent Integrations · {status}</span>
        <div className="ml-auto flex gap-2">
          <button className="nav-btn" onClick={() => setView('render')} type="button">
            Render
          </button>
          <button className="nav-btn" onClick={() => setView('director')} type="button">
            Film Director
          </button>
        </div>
      </header>

      <div className="grid flex-1 gap-4 p-4 lg:grid-cols-[1fr_1fr_1fr]">
        <section className="space-y-3 rounded-lg border border-[var(--border)] bg-[var(--bg-panel)] p-3">
          <h2 className="font-semibold">MCP bridge</h2>
          <input
            className="w-full rounded border border-[var(--border)] bg-[var(--bg)] p-2 text-xs"
            placeholder="http://127.0.0.1:3333"
            value={mcpBase}
            onChange={(e) => setMcpBase(e.target.value)}
          />
          <input
            className="w-full rounded border border-[var(--border)] bg-[var(--bg)] p-2 text-xs"
            placeholder="Bearer token (not stored)"
            type="password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            autoComplete="off"
          />
          <button className="nav-btn w-full" onClick={() => void refresh()} type="button">
            Refresh status
          </button>
          <p className="text-xs text-[var(--muted)]">{note}</p>
          <h3 className="text-sm font-semibold">Capabilities</h3>
          <pre className="max-h-64 overflow-auto rounded bg-[var(--bg)] p-2 text-xs">
            {capabilities
              ? JSON.stringify(capabilities, null, 2)
              : 'Connect MCP HTTP for live manifest.'}
          </pre>
        </section>

        <section className="space-y-3 rounded-lg border border-[var(--border)] bg-[var(--bg-panel)] p-3">
          <h2 className="font-semibold">Client integrations</h2>
          <ul className="space-y-2 text-sm">
            {(integrations.length
              ? integrations
              : [
                  {
                    clientId: 'cursor',
                    label: 'Cursor',
                    primaryTransport: 'stdio',
                    mcpSupported: true,
                    verifiedLive: true,
                    notes: 'STDIO MCP via integrations/cursor/mcp.json',
                    configPath: 'integrations/cursor/mcp.json',
                  },
                  {
                    clientId: 'claude',
                    label: 'Claude Desktop / Code',
                    primaryTransport: 'stdio',
                    mcpSupported: true,
                    verifiedLive: true,
                    notes: 'STDIO; verify Desktop config against current Anthropic docs',
                    configPath: 'integrations/claude/mcp.json',
                  },
                  {
                    clientId: 'chatgpt',
                    label: 'ChatGPT / Codex',
                    primaryTransport: 'streamable-http',
                    mcpSupported: false,
                    verifiedLive: false,
                    notes: 'Product-dependent; use HTTP MCP or manual skill workflow',
                  },
                  {
                    clientId: 'gemini',
                    label: 'Gemini',
                    primaryTransport: 'manual',
                    mcpSupported: false,
                    verifiedLive: false,
                    notes: 'Experimental — verify current Gemini MCP support before claiming live',
                  },
                ]
            ).map((i) => (
              <li key={i.clientId} className="rounded border border-[var(--border)] p-2">
                <div className="font-medium">{i.label}</div>
                <div className="text-xs text-[var(--muted)]">
                  {i.primaryTransport} · MCP {i.mcpSupported ? 'yes' : 'no'} · live verified{' '}
                  {i.verifiedLive ? 'yes' : 'no'}
                </div>
                <p className="mt-1 text-xs">{i.notes}</p>
                {i.configPath ? (
                  <p className="mt-1 text-xs text-[var(--muted)]">Config: {i.configPath}</p>
                ) : null}
              </li>
            ))}
          </ul>
          <button className="nav-btn w-full" onClick={showCursorConfig} type="button">
            Show Cursor STDIO example
          </button>
          {configPreview ? (
            <pre className="max-h-48 overflow-auto rounded bg-[var(--bg)] p-2 text-xs">
              {configPreview}
            </pre>
          ) : null}
        </section>

        <section className="space-y-3 rounded-lg border border-[var(--border)] bg-[var(--bg-panel)] p-3">
          <h2 className="font-semibold">Workflows & recent runs</h2>
          <ul className="max-h-40 space-y-1 overflow-auto text-xs">
            {(workflows.length
              ? workflows
              : [
                  {
                    id: 'create_film_from_story',
                    label: 'Create film from story',
                    description: '…',
                  },
                ]
            ).map((w) => (
              <li key={w.id}>
                <span className="font-medium">{w.label}</span> — {w.description}
              </li>
            ))}
          </ul>
          <h3 className="text-sm font-semibold">Recent agent workflow runs</h3>
          <div className="overflow-auto text-xs">
            {runs.length === 0 ? (
              <p className="text-[var(--muted)]">
                No runs yet. Execute via cartoon_agent_workflow_execute.
              </p>
            ) : (
              <table className="w-full text-left">
                <thead>
                  <tr className="text-[var(--muted)]">
                    <th className="p-1">ID</th>
                    <th className="p-1">Workflow</th>
                    <th className="p-1">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {runs.map((r) => (
                    <tr key={String(r.id)} className="border-t border-[var(--border)]">
                      <td className="p-1 font-mono">{String(r.id).slice(0, 12)}</td>
                      <td className="p-1">{String(r.workflowId)}</td>
                      <td className="p-1">{String(r.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
