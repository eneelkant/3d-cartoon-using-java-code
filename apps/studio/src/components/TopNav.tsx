import type { ReactNode } from 'react';
import { useStudioStore } from '../store';

export function TopNav() {
  const project = useStudioStore((s) => s.project);
  const theme = useStudioStore((s) => s.theme);
  const status = useStudioStore((s) => s.status);
  const setTheme = useStudioStore((s) => s.setTheme);
  const setView = useStudioStore((s) => s.setView);
  const saveProject = useStudioStore((s) => s.saveProject);
  const undo = useStudioStore((s) => s.undo);
  const redo = useStudioStore((s) => s.redo);
  const setPlaying = useStudioStore((s) => s.setPlaying);

  const exportProject = () => {
    if (!project) return;
    const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.metadata.name.replace(/\s+/g, '-').toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-[var(--border)] bg-[var(--bg-elevated)]/90 px-4 py-3 backdrop-blur">
      <button
        className="brand text-left text-lg font-extrabold"
        onClick={() => setView('showcase')}
        type="button"
      >
        3D Cartoon Animator Pro
      </button>
      <NavButton onClick={() => setView('dashboard')}>Studio Home</NavButton>
      <div className="min-w-0 flex-1 truncate text-sm text-[var(--muted)]">
        {project?.metadata.name ?? 'No project'} · {status}
      </div>
      <div className="flex flex-wrap gap-2">
        <NavButton onClick={() => setView('characters')}>Characters</NavButton>
        <NavButton onClick={() => setView('director')}>Film Director</NavButton>
        <NavButton onClick={() => setView('dialogue')}>Dialogue Studio</NavButton>
        <NavButton onClick={() => setView('render')}>Render</NavButton>
        <NavButton onClick={() => setView('agents')}>Agents</NavButton>
        <NavButton onClick={() => setView('animation')}>Animation</NavButton>
        <NavButton onClick={saveProject}>Save</NavButton>
        <NavButton onClick={undo}>Undo</NavButton>
        <NavButton onClick={redo}>Redo</NavButton>
        <NavButton onClick={() => setPlaying(true)}>Preview</NavButton>
        <NavButton onClick={exportProject}>Export</NavButton>
        <NavButton onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
          {theme === 'dark' ? 'Light' : 'Dark'}
        </NavButton>
      </div>
    </header>
  );
}

function NavButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      className="rounded-md border border-[var(--border)] bg-[var(--bg-panel)] px-3 py-1.5 text-sm hover:border-[var(--accent)]"
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  );
}
