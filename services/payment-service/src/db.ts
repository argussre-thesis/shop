import pg from "pg";
import client from "prom-client";
import { config } from "./config.ts";
import { errorFields, log } from "./log.ts";

const pool = new pg.Pool({ connectionString: config.databaseUrl, max: 5, connectionTimeoutMillis: 3000 });

// Without a listener, an idle connection dropped by Postgres crashes the process.
pool.on("error", (err) => {
  log("error", "idle database connection error", errorFields(err));
});

const queryDuration = new client.Histogram({
  name: "db_query_duration_seconds",
  help: "Database query duration in seconds",
});

export async function query(text: string, values: unknown[] = []): Promise<pg.QueryResult> {
  const end = queryDuration.startTimer();
  try {
    return await pool.query(text, values);
  } finally {
    end();
  }
}
