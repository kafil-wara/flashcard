type LogPayload = Record<string, unknown>;

export function logEvent(event: string, payload: LogPayload) {
  const entry = {
    level: "info",
    event,
    ts: new Date().toISOString(),
    ...payload,
  };
  console.info(JSON.stringify(entry));
}

export function logError(event: string, error: unknown, payload: LogPayload) {
  const message = error instanceof Error ? error.message : String(error);
  const entry = {
    level: "error",
    event,
    message,
    ts: new Date().toISOString(),
    ...payload,
  };
  console.error(JSON.stringify(entry));
}
