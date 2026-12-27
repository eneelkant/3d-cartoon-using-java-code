import { LeftPanel } from '../components/LeftPanel';
import { RightPanel } from '../components/RightPanel';
import { Timeline } from '../components/Timeline';
import { TopNav } from '../components/TopNav';
import { Viewport } from '../components/Viewport';

export function StudioWorkspace() {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <TopNav />
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)_280px]">
        <LeftPanel />
        <div className="min-h-0 p-3">
          <Viewport />
        </div>
        <RightPanel />
      </div>
      <div className="h-40 shrink-0">
        <Timeline />
      </div>
    </div>
  );
}
