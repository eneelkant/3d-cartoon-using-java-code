import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';

export function jsonResult(data: unknown): CallToolResult {
  return {
    content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
  };
}

export function errorResult(error: unknown): CallToolResult {
  const message = error instanceof Error ? error.message : String(error);
  return {
    isError: true,
    content: [{ type: 'text', text: JSON.stringify({ error: message }) }],
  };
}

export async function runTool(
  name: string,
  fn: () => Promise<unknown>,
): Promise<CallToolResult> {
  const started = Date.now();
  const { createRequestId, logInfo, logError } = await import('../logging.js');
  const { recordToolCall } = await import('../metrics.js');
  const requestId = createRequestId();
  try {
    const data = await fn();
    const durationMs = Date.now() - started;
    recordToolCall(durationMs, false);
    logInfo('tool_ok', { requestId, tool: name, durationMs });
    return jsonResult(data);
  } catch (error) {
    const durationMs = Date.now() - started;
    recordToolCall(durationMs, true);
    logError('tool_error', {
      requestId,
      tool: name,
      durationMs,
      error: error instanceof Error ? error.message : String(error),
    });
    return errorResult(error);
  }
}
