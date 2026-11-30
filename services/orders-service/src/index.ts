import express from "express";
import { randomUUID } from "node:crypto";
import { errorFields, log } from "./log.ts";
import { httpMetrics, metricsHandler } from "./metrics.ts";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    log("fatal", `missing required environment variable ${name}`);
    process.exit(1);
  }
  return value;
}

const paymentUrl = requireEnv("PAYMENT_URL");
const port = Number(process.env.PORT ?? 8080);

const app = express();
app.use(express.json());

app.get("/healthz", (_req, res) => {
  res.send("ok");
});
app.get("/ready", (_req, res) => {
  res.send("ok");
});
app.get("/metrics", metricsHandler);

app.use(httpMetrics);

app.post("/orders", async (req, res) => {
  const { items, amount, customerNote } = req.body ?? {};
  if (!Array.isArray(items) || typeof amount !== "number") {
    res.status(400).json({ error: "items and amount are required" });
    return;
  }

  const orderId = randomUUID();
  log("info", "order received", { orderId, items: items.length, amount, customerNote });

  try {
    const payment = await fetch(`${paymentUrl}/payments`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ orderId, amount }),
      signal: AbortSignal.timeout(5000),
    });
    if (!payment.ok) {
      log("error", "payment failed", { orderId, status: payment.status });
      res.status(502).json({ orderId, error: "payment failed" });
      return;
    }
  } catch (err) {
    log("error", "payment request failed", { orderId, ...errorFields(err) });
    res.status(502).json({ orderId, error: "payment failed" });
    return;
  }

  log("info", "order placed", { orderId });
  res.status(201).json({ orderId, status: "placed" });
});

const server = app.listen(port, () => {
  log("info", "listening", { port });
});

process.on("SIGTERM", () => {
  server.close(() => process.exit(0));
});
