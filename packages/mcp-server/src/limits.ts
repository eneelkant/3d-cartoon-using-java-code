export const LIMITS = {
  maxBodyBytes: Number(process.env.CARTOON_MCP_MAX_BODY_BYTES ?? 1_000_000),
  maxConcurrentRenders: Number(process.env.CARTOON_MCP_MAX_CONCURRENT_RENDERS ?? 1),
  maxRenderSeconds: Number(process.env.CARTOON_MCP_MAX_RENDER_SECONDS ?? 30),
  /** Defaults allow High 1440p; Ultra 4K requires raising these (hardware-dependent). */
  maxWidth: Number(process.env.CARTOON_MCP_MAX_WIDTH ?? 2560),
  maxHeight: Number(process.env.CARTOON_MCP_MAX_HEIGHT ?? 1440),
  renderTimeoutMs: Number(process.env.CARTOON_MCP_RENDER_TIMEOUT_MS ?? 600_000),
  maxRenderRetries: Number(process.env.CARTOON_MCP_MAX_RENDER_RETRIES ?? 2),
  httpRateLimitPerMinute: Number(process.env.CARTOON_MCP_RATE_LIMIT_PER_MIN ?? 60),
  allowedOrigins: (process.env.CARTOON_MCP_ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  allowedHosts: (process.env.CARTOON_MCP_ALLOWED_HOSTS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
} as const;
