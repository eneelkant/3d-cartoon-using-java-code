import { useEffect } from 'react';
import { CharacterStudio } from './pages/CharacterStudio';
import { Dashboard } from './pages/Dashboard';
import { DialogueStudio } from './pages/DialogueStudio';
import { FilmDirector } from './pages/FilmDirector';
import { NewProject } from './pages/NewProject';
import { AgentIntegrations } from './pages/AgentIntegrations';
import { AnimationIntelligence } from './pages/AnimationIntelligence';
import { RenderDashboard } from './pages/RenderDashboard';
import { StudioWorkspace } from './pages/StudioWorkspace';
import { useStudioStore } from './store';

export function App() {
  const view = useStudioStore((s) => s.view);
  const theme = useStudioStore((s) => s.theme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return (
    <div className="h-full min-h-screen">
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
