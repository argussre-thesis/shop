import { log } from "./log.ts";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    log("fatal", `missing required environment variable ${name}`);
    process.exit(1);
  }
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 8080),
  databaseUrl: requireEnv("DATABASE_URL"),
  fraudUrl: requireEnv("FRAUD_URL"),
};
