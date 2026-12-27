import {
  PRODUCTION_RENDER_PROFILES,
  type ProductionProfileId,
  type ProductionRenderProfile,
} from '@cartoon/shared-types';

export function listProductionProfiles(): ProductionRenderProfile[] {
  return Object.values(PRODUCTION_RENDER_PROFILES);
}

export function getProductionProfile(id: ProductionProfileId): ProductionRenderProfile {
  const profile = PRODUCTION_RENDER_PROFILES[id];
  if (!profile) throw new Error(`Unknown render profile: ${id}`);
  return profile;
}

export function validateProductionProfile(
  id: ProductionProfileId,
  limits: { maxWidth: number; maxHeight: number },
): { ok: true; profile: ProductionRenderProfile } | { ok: false; error: string } {
  const profile = getProductionProfile(id);
  if (profile.width > limits.maxWidth || profile.height > limits.maxHeight) {
    return {
      ok: false,
      error: `Profile ${id} (${profile.width}×${profile.height}) exceeds host limits ${limits.maxWidth}×${limits.maxHeight}. ${
        profile.hardwareDependent
          ? '4K/ultra is hardware-dependent and not operational on this host.'
          : 'Choose a lower profile or raise CARTOON_MCP_MAX_WIDTH/HEIGHT.'
      }`,
    };
  }
  return { ok: true, profile };
}

export function frameProgress(currentFrame: number, totalFrames: number): number {
  if (totalFrames <= 0) return 0;
  return Math.min(1, Math.max(0, currentFrame / totalFrames));
}

export function estimateRemainingSeconds(options: {
  startedAt?: string;
  currentFrame: number;
  totalFrames: number;
}): number | undefined {
  if (!options.startedAt || options.currentFrame <= 0 || options.totalFrames <= 0) return undefined;
  const elapsedMs = Date.now() - Date.parse(options.startedAt);
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) return undefined;
  const perFrame = elapsedMs / options.currentFrame;
  const remaining = (options.totalFrames - options.currentFrame) * perFrame;
  return Math.max(0, Math.round(remaining / 1000));
}
