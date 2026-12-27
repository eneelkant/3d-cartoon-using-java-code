import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { CartoonScene } from '@cartoon/animation-engine';
import {
  createCharacter,
  evaluateCharacterAnimation,
  type CharacterRig,
} from '@cartoon/character-engine';
import { buildEnvironment, buildProp, type BreakableBridge } from '@cartoon/scene-engine';
import type { ProjectDocument, SceneConfig } from '@cartoon/shared-types';
import { useStudioStore } from '../store';

function absoluteSceneTime(project: ProjectDocument, sceneId: string, globalTime: number): number {
  let acc = 0;
  for (const scene of project.scenes) {
    if (scene.id === sceneId) return Math.max(0, globalTime - acc);
    acc += scene.duration;
  }
  return 0;
}

function sceneAtTime(project: ProjectDocument, time: number): SceneConfig | null {
  let acc = 0;
  for (const scene of project.scenes) {
    if (time < acc + scene.duration) return scene;
    acc += scene.duration;
  }
  return project.scenes[project.scenes.length - 1] ?? null;
}

export function Viewport() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const project = useStudioStore((s) => s.project);
  const playhead = useStudioStore((s) => s.playhead);
  const playing = useStudioStore((s) => s.playing);
  const selectedSceneId = useStudioStore((s) => s.selectedSceneId);
  const setPlayhead = useStudioStore((s) => s.setPlayhead);
  const setPlaying = useStudioStore((s) => s.setPlaying);

  const runtime = useRef<{
    cartoon: CartoonScene;
    characters: CharacterRig[];
    bridges: BreakableBridge[];
    sceneId: string;
  } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !project) return;

    const active =
      (selectedSceneId && project.scenes.find((s) => s.id === selectedSceneId)) ||
      sceneAtTime(project, playhead) ||
      project.scenes[0];
    if (!active) return;

    const width = canvas.clientWidth || 960;
    const height = canvas.clientHeight || 540;
    const cartoon = new CartoonScene({
      width,
      height,
      canvas,
      camera: active.camera,
      lighting: active.lighting,
      background: active.backgroundColor,
    });

    const { root, bridges: envBridges } = buildEnvironment(active.environment, project.style);
    cartoon.add(root);
    const bridges = [...envBridges];
    for (const prop of active.props) {
      const built = buildProp(prop);
      cartoon.add(built.object);
      if (built.bridge) bridges.push(built.bridge);
    }

    const characters = active.characters.map((c) => {
      const rig = createCharacter(c);
      cartoon.add(rig.root);
      return rig;
    });

    const grid = new THREE.GridHelper(40, 40, 0x1f9e8a, 0x243338);
    grid.position.y = 0.01;
    cartoon.add(grid);

    runtime.current = { cartoon, characters, bridges, sceneId: active.id };

    const onResize = () => {
      const w = canvas.clientWidth || 960;
      const h = canvas.clientHeight || 540;
      cartoon.resize(w, h);
      cartoon.render();
    };
    onResize();
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      cartoon.dispose();
      runtime.current = null;
    };
  }, [project?.metadata.id, selectedSceneId, project?.scenes.map((s) => s.id).join(',')]);

  useEffect(() => {
    const rt = runtime.current;
    const proj = project;
    if (!rt || !proj) return;

    const scene =
      (selectedSceneId && proj.scenes.find((s) => s.id === selectedSceneId)) ||
      sceneAtTime(proj, playhead);
    if (!scene) return;

    const localTime = selectedSceneId
      ? absoluteSceneTime(proj, selectedSceneId, playhead)
      : absoluteSceneTime(proj, scene.id, playhead);

    for (const rig of rt.characters) {
      const instance = scene.characters.find((c) => c.id === rig.id);
      if (instance) {
        evaluateCharacterAnimation(rig, instance, localTime, {
          intelligence: proj.animationIntelligence,
        });
      } else {
        rig.update(localTime);
      }
    }
    for (const bridge of rt.bridges) bridge.update(localTime);
    rt.cartoon.update(localTime);
    rt.cartoon.render();
  }, [playhead, project, selectedSceneId]);

  useEffect(() => {
    if (!playing || !project) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      const next = playhead + dt;
      if (next >= project.timeline.duration) {
        setPlayhead(project.timeline.duration);
        setPlaying(false);
        return;
      }
      setPlayhead(next);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, project, playhead, setPlayhead, setPlaying]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-[var(--border)] bg-black/40">
      <canvas ref={canvasRef} className="h-full w-full touch-none" />
      {!project?.scenes.length && (
        <div className="absolute inset-0 grid place-items-center text-[var(--muted)]">
          Create or load a project to preview the viewport.
        </div>
      )}
    </div>
  );
}
