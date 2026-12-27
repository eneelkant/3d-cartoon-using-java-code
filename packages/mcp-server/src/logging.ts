export type LogFields = Record<string, unknown>;

function sanitize(fields: LogFields): LogFields {
  const out: LogFields = {};
  for (const [key, value] of Object.entries(fields)) {
    const lower = key.toLowerCase();
    if (
      lower.includes('token') ||
      lower.includes('secret') ||
      lower.includes('password') ||
      lower.includes('authorization') ||
      lower.includes('apikey') ||
      lower.includes('api_key')
    ) {
      out[key] = '[redacted]';
      continue;
    }
    out[key] = value;
  }
  return out;
}

/** MCP protocol traffic must stay on stdout; diagnostics go to stderr. */
export function logInfo(message: string, fields: LogFields = {}): void {
  console.error(
    JSON.stringify({
      level: 'info',
      ts: new Date().toISOString(),
      message,
      ...sanitize(fields),
    }),
  );
}

export function logError(message: string, fields: LogFields = {}): void {
  console.error(
    JSON.stringify({
      level: 'error',
      ts: new Date().toISOString(),
      message,
      ...sanitize(fields),
    }),
  );
}

export function createRequestId(): string {
  return `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
