import { useStudioStore } from '../store';

export function Timeline() {
  const project = useStudioStore((s) => s.project);
  const playhead = useStudioStore((s) => s.playhead);
  const playing = useStudioStore((s) => s.playing);
  const setPlayhead = useStudioStore((s) => s.setPlayhead);
  const setPlaying = useStudioStore((s) => s.setPlaying);
  const fps = project?.timeline.fps ?? 24;
  const duration = project?.timeline.duration ?? 0;
  const frame = Math.round(playhead * fps);

  return (
    <div className="flex h-full flex-col gap-2 border-t border-[var(--border)] bg-[var(--bg-panel)] p-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-sm font-medium text-white"
          onClick={() => setPlaying(!playing)}
          type="button"
        >
          {playing ? 'Pause' : 'Play'}
        </button>
        <button
          className="rounded-md border border-[var(--border)] px-3 py-1.5 text-sm"
          onClick={() => {
            setPlaying(false);
            setPlayhead(0);
          }}
          type="button"
        >
          Stop
        </button>
        <button
          className="rounded-md border border-[var(--border)] px-3 py-1.5 text-sm"
          onClick={() => setPlayhead(Math.max(0, playhead - 1 / fps))}
          type="button"
        >
          −1f
        </button>
        <button
          className="rounded-md border border-[var(--border)] px-3 py-1.5 text-sm"
          onClick={() => setPlayhead(Math.min(duration, playhead + 1 / fps))}
          type="button"
        >
          +1f
        </button>
        <span className="text-sm text-[var(--muted)]">
          Frame {frame} · {playhead.toFixed(2)}s / {duration.toFixed(2)}s · {fps} fps
        </span>
      </div>
      <input
        aria-label="Timeline scrubber"
        className="w-full accent-[var(--accent)]"
        max={duration || 1}
        min={0}
        onChange={(e) => {
          setPlaying(false);
          setPlayhead(Number(e.target.value));
        }}
        step={1 / fps}
        type="range"
        value={Math.min(playhead, duration || 1)}
      />
      <div className="flex gap-1 overflow-x-auto pb-1">
        {project?.scenes.map((scene) => (
          <div
            key={scene.id}
            className="min-w-40 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1 text-xs"
            style={{ flex: scene.duration }}
          >
            <div className="font-medium">{scene.title}</div>
            <div className="text-[var(--muted)]">{scene.duration}s · {scene.characters.length} chars</div>
          </div>
        ))}
      </div>
    </div>
  );
}
