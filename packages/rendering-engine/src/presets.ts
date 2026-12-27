import {
  RENDER_PRESETS,
  type AspectRatio,
  type RenderConfig,
  type RenderPreset,
  type RenderPresetId,
} from '@cartoon/shared-types';

export function getRenderPreset(id: RenderPresetId): RenderPreset {
  return RENDER_PRESETS[id];
}

export function resolveDimensions(config: RenderConfig): {
  width: number;
  height: number;
  fps: number;
} {
  const preset = getRenderPreset(config.preset);
  let width = config.width ?? preset.width;
  let height = config.height ?? preset.height;

  if (config.aspectRatio !== 'custom') {
    const dims = aspectToSize(config.aspectRatio, Math.max(width, height));
    width = dims.width;
    height = dims.height;
    if (config.preset === 'preview') {
      width = Math.round(width * (480 / 1080));
      height = Math.round(height * (480 / 1080));
    } else if (config.preset === 'standard') {
      width = Math.round(width * (720 / 1080));
      height = Math.round(height * (720 / 1080));
    } else if (config.preset === 'high') {
      width = Math.round(width * (1440 / 1080));
      height = Math.round(height * (1440 / 1080));
    } else if (config.preset === 'ultraHd') {
      width = Math.round(width * (2160 / 1080));
      height = Math.round(height * (2160 / 1080));
    }
  }

  return {
    width: Math.max(16, Math.round(width / 2) * 2),
    height: Math.max(16, Math.round(height / 2) * 2),
    fps: config.fps || preset.fps,
  };
}

export function aspectToSize(
  aspect: AspectRatio,
  longEdge: number,
): { width: number; height: number } {
  switch (aspect) {
    case '16:9':
      return { width: longEdge, height: Math.round((longEdge * 9) / 16) };
    case '9:16':
      return { width: Math.round((longEdge * 9) / 16), height: longEdge };
    case '1:1':
      return { width: longEdge, height: longEdge };
    default:
      return { width: longEdge, height: Math.round((longEdge * 9) / 16) };
  }
}
