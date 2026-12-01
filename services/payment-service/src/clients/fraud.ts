import client from "prom-client";
import { config } from "../config.ts";

const TIMEOUT_MS = 2000;

const requests = new client.Counter({
  name: "fraud_client_requests_total",
  help: "Calls to fraud-service by outcome",
  labelNames: ["outcome"],
});

const duration = new client.Histogram({
  name: "fraud_client_duration_seconds",
  help: "Duration of calls to fraud-service in seconds",
});

export async function scorePayment(orderId: string, amount: number): Promise<number> {
  const end = duration.startTimer();
  try {
    const res = await fetch(`${config.fraudUrl}/score`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ orderId, amount }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`fraud-service responded with ${res.status}`);
    const { score } = (await res.json()) as { score: number };
    requests.inc({ outcome: "ok" });
    return score;
  } catch (err) {
    requests.inc({ outcome: err instanceof Error && err.name === "TimeoutError" ? "timeout" : "error" });
    throw err;
  } finally {
    end();
  }
}
