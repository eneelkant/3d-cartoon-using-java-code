import { CartoonScene } from '@cartoon/animation-engine';
import { createCharacter } from '@cartoon/character-engine';
import { buildEnvironment, buildProp } from '@cartoon/scene-engine';
import type { ProjectDocument, SceneConfig } from '@cartoon/shared-types';
import { transitionOverlayOpacity } from '@cartoon/timeline-engine';

declare global {
  interface Window {
    __CARTOON_PROJECT__?: ProjectDocument;
    __CARTOON_SIZE__?: { width: number; height: number; fps: number };
    __CARTOON_READY__?: boolean;
    __CARTOON_SET_TIME__?: (time: number) => void;
  }
}

function sceneAtTime(
  project: ProjectDocument,
  time: number,
): { scene: SceneConfig; local: number } {
  let acc = 0;
  for (const scene of project.scenes) {
    if (time < acc + scene.duration) {
      return { scene, local: Math.max(0, time - acc) };
    }
    acc += scene.duration;
  }
  const last = project.scenes[project.scenes.length - 1];
  if (!last) throw new Error('No scenes');
  return { scene: last, local: last.duration };
}

function main(): void {
  const project = window.__CARTOON_PROJECT__;
  const size = window.__CARTOON_SIZE__ ?? { width: 854, height: 480, fps: 24 };
  if (!project) throw new Error('Missing project payload');

  const canvas = document.getElementById('viewport') as HTMLCanvasElement | null;
  if (!canvas) throw new Error('Missing canvas');

  let currentSceneId = '';
  let cartoon: CartoonScene | null = null;
  let characters: ReturnType<typeof createCharacter>[] = [];
  let bridges: { update: (t: number) => void }[] = [];

  const overlay = document.createElement('div');
  overlay.id = 'transition-overlay';
  overlay.style.cssText =
    'position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;z-index:5;';
  const parent = canvas.parentElement;
  if (parent) {
    parent.style.position = parent.style.position || 'relative';
    parent.appendChild(overlay);
  }

  const mountScene = (scene: SceneConfig) => {
    cartoon?.dispose();
    cartoon = new CartoonScene({
      width: size.width,
      height: size.height,
      canvas,
      camera: scene.camera,
      lighting: scene.lighting,
      background: scene.backgroundColor,
      antialias: false,
    });
    const env = buildEnvironment(scene.environment, project.style);
    cartoon.add(env.root);
    bridges = [...env.bridges];
    for (const prop of scene.props) {
      const built = buildProp(prop);
      cartoon.add(built.object);
      if (built.bridge) bridges.push(built.bridge);
    }
    characters = scene.characters.map((c) => {
      const rig = createCharacter(c);
      cartoon!.add(rig.root);
      return rig;
    });
    currentSceneId = scene.id;
  };

  window.__CARTOON_SET_TIME__ = (time: number) => {
    const { scene, local } = sceneAtTime(project, time);
    if (scene.id !== currentSceneId || !cartoon) mountScene(scene);
    for (const character of characters) character.update(local);
    for (const bridge of bridges) bridge.update(local);
    cartoon!.update(local);
    cartoon!.render();
    overlay.style.opacity = String(transitionOverlayOpacity(project, time));
  };

  const first = project.scenes[0];
  if (first) {
    mountScene(first);
    window.__CARTOON_SET_TIME__(0);
  }
  window.__CARTOON_READY__ = true;
}

main();
