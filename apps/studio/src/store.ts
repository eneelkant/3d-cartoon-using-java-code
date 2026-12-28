import { create } from 'zustand';
import type { ProjectDocument, StylePresetId } from '@cartoon/shared-types';
import { ProjectStore } from '@cartoon/project-core';
import { DeterministicMockDirector, storyboardToProject } from '@cartoon/storyboard-engine';

const projectStore = new ProjectStore();

export type StudioView =
  | 'showcase'
  | 'dashboard'
  | 'new'
  | 'studio'
  | 'characters'
  | 'director'
  | 'dialogue'
  | 'render'
  | 'agents'
  | 'animation';

interface StudioState {
  theme: 'dark' | 'light';
  view: StudioView;
  project: ProjectDocument | null;
  selectedSceneId: string | null;
  playhead: number;
  playing: boolean;
  status: string;
  error: string | null;
  history: ProjectDocument[];
  future: ProjectDocument[];
  setTheme: (theme: 'dark' | 'light') => void;
  setView: (view: StudioView) => void;
  setPlayhead: (time: number) => void;
  setPlaying: (playing: boolean) => void;
  selectScene: (id: string | null) => void;
  pushHistory: () => void;
  undo: () => void;
  redo: () => void;
  saveProject: () => void;
  createBlank: (name: string) => void;
  createFromPrompt: (input: {
    name: string;
    prompt: string;
    style: StylePresetId;
  }) => Promise<void>;
  loadDemo: () => Promise<void>;
  updateProject: (updater: (project: ProjectDocument) => ProjectDocument) => void;
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

export const useStudioStore = create<StudioState>((set, get) => ({
  theme: 'dark',
  view: 'showcase',
  project: null,
  selectedSceneId: null,
  playhead: 0,
  playing: false,
  status: 'Ready',
  error: null,
  history: [],
  future: [],
  setTheme: (theme) => set({ theme }),
  setView: (view) => set({ view }),
  setPlayhead: (playhead) => set({ playhead }),
  setPlaying: (playing) => set({ playing }),
  selectScene: (selectedSceneId) => set({ selectedSceneId }),
  pushHistory: () => {
    const { project, history } = get();
    if (!project) return;
    set({ history: [...history.slice(-49), clone(project)], future: [] });
  },
  undo: () => {
    const { history, project, future } = get();
    const prev = history[history.length - 1];
    if (!prev || !project) return;
    set({
      project: prev,
      history: history.slice(0, -1),
      future: [clone(project), ...future],
      selectedSceneId: prev.selectedSceneId ?? prev.scenes[0]?.id ?? null,
    });
  },
  redo: () => {
    const { future, project, history } = get();
    const next = future[0];
    if (!next || !project) return;
    set({
      project: next,
      future: future.slice(1),
      history: [...history, clone(project)],
      selectedSceneId: next.selectedSceneId ?? next.scenes[0]?.id ?? null,
    });
  },
  saveProject: () => {
    const { project } = get();
    if (!project) return;
    const saved = projectStore.save(project);
    set({ project: saved, status: `Saved ${saved.metadata.name}` });
  },
  createBlank: (name) => {
    const project = projectStore.create({ name });
    set({
      project,
      view: 'studio',
      selectedSceneId: null,
      playhead: 0,
      history: [],
      future: [],
      status: 'Blank project created',
    });
  },
  createFromPrompt: async ({ name, prompt, style }) => {
    set({ status: 'Generating storyboard…', error: null });
    try {
      const director = new DeterministicMockDirector();
      const storyboard = await director.generate({ prompt, title: name, style });
      const project = storyboardToProject(storyboard, name);
      projectStore.save(project);
      set({
        project,
        view: 'studio',
        selectedSceneId: project.scenes[0]?.id ?? null,
        playhead: 0,
        history: [],
        future: [],
        status: `Loaded ${project.scenes.length} scenes`,
      });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : String(error),
        status: 'Storyboard failed',
      });
    }
  },
  loadDemo: async () => {
    await get().createFromPrompt({
      name: 'Elephant and Monkey Jungle Adventure',
      prompt:
        'Create a funny 3D cartoon animation of an elephant and a monkey in a jungle. The elephant crosses a wooden bridge, the bridge breaks, the elephant falls into the river and the monkey laughs. Add cinematic camera movements, funny facial expressions, colorful lighting and sound effects.',
      style: 'classicCartoon',
    });
  },
  updateProject: (updater) => {
    const { project } = get();
    if (!project) return;
    get().pushHistory();
    const next = updater(clone(project));
    projectStore.save(next);
    set({ project: next });
  },
}));
