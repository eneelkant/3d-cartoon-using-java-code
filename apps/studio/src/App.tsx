import { useEffect } from 'react';
import { CharacterStudio } from './pages/CharacterStudio';
import { Dashboard } from './pages/Dashboard';
import { DialogueStudio } from './pages/DialogueStudio';
import { FilmDirector } from './pages/FilmDirector';
import { NewProject } from './pages/NewProject';
import { AgentIntegrations } from './pages/AgentIntegrations';
import { AnimationIntelligence } from './pages/AnimationIntelligence';
import { RenderDashboard } from './pages/RenderDashboard';
import { ShowcaseHome } from './pages/ShowcaseHome';
import { StudioWorkspace } from './pages/StudioWorkspace';
import { useStudioStore } from './store';

export function App() {
  const view = useStudioStore((s) => s.view);
  const theme = useStudioStore((s) => s.theme);
  const setView = useStudioStore((s) => s.setView);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const syncHash = () => {
      const hash = window.location.hash.replace(/^#/, '');
      if (hash === 'studio-app' || hash === 'launch-studio') {
        setView('dashboard');
      }
    };
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, [setView]);

  return (
    <div className="h-full min-h-screen">
      {view === 'showcase' && <ShowcaseHome />}
      {view === 'dashboard' && <Dashboard />}
      {view === 'new' && <NewProject />}
      {view === 'studio' && <StudioWorkspace />}
      {view === 'characters' && <CharacterStudio />}
      {view === 'director' && <FilmDirector />}
      {view === 'dialogue' && <DialogueStudio />}
      {view === 'render' && <RenderDashboard />}
      {view === 'agents' && <AgentIntegrations />}
      {view === 'animation' && <AnimationIntelligence />}
    </div>
  );
}
