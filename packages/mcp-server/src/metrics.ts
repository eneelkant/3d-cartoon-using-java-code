const state = {
  requests: 0,
  toolErrors: 0,
  toolDurationMsTotal: 0,
  toolCalls: 0,
  windowStartedAt: Date.now(),
};

export function recordToolCall(durationMs: number, error: boolean): void {
  state.requests += 1;
  state.toolCalls += 1;
  state.toolDurationMsTotal += durationMs;
  if (error) state.toolErrors += 1;
}

export function metricsSnapshot(): Record<string, number> {
  const elapsedMin = Math.max((Date.now() - state.windowStartedAt) / 60_000, 1 / 60);
  return {
    requestsPerMinute: state.requests / elapsedMin,
    toolErrorRate: state.toolCalls === 0 ? 0 : state.toolErrors / state.toolCalls,
    averageToolDurationMs:
      state.toolCalls === 0 ? 0 : state.toolDurationMsTotal / state.toolCalls,
    toolCalls: state.toolCalls,
  };
}
