type Level = "info" | "warn" | "error" | "fatal";

const SERVICE = "payment-service";

export function log(level: Level, msg: string, fields: Record<string, unknown> = {}): void {
  const line = { ts: new Date().toISOString(), level, service: SERVICE, msg, ...fields };
  process.stdout.write(JSON.stringify(line) + "\n");
}

export function errorFields(err: unknown): Record<string, string> {
  const fields: Record<string, string> = { error: String(err) };
  if (err instanceof Error && err.cause) fields.cause = String(err.cause);
  return fields;
}
