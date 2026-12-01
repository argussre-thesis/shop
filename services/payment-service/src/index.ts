import express from "express";
import { config } from "./config.ts";
import { scorePayment } from "./clients/fraud.ts";
import { query } from "./db.ts";
import { errorFields, log } from "./log.ts";
import { httpMetrics, metricsHandler } from "./metrics.ts";

try {
  await query(`
    CREATE TABLE IF NOT EXISTS payments (
      id          serial PRIMARY KEY,
      order_id    text NOT NULL,
      amount      numeric(12, 2) NOT NULL,
      fraud_score real NOT NULL,
      created_at  timestamptz NOT NULL DEFAULT now()
    )`);
} catch (err) {
  log("fatal", "database setup failed", errorFields(err));
  process.exit(1);
}

const recentPayments = new Map<string, { amount: number; score: number; at: number; request: unknown }>();

const app = express();
app.use(express.json());

app.get("/healthz", (_req, res) => {
  res.send("ok");
});
app.get("/ready", async (_req, res) => {
  try {
    await query("SELECT 1");
    res.send("ok");
  } catch (err) {
    log("warn", "not ready", errorFields(err));
    res.status(503).send("database unavailable");
  }
});
app.get("/metrics", metricsHandler);

app.use(httpMetrics);

app.post("/payments", async (req, res) => {
  const { orderId, amount } = req.body ?? {};
  if (typeof orderId !== "string" || typeof amount !== "number") {
    res.status(400).json({ error: "orderId and amount are required" });
    return;
  }
  if (recentPayments.has(orderId)) {
    res.status(200).json({ orderId, status: "captured" });
    return;
  }

  let score: number;
  try {
    score = await scorePayment(orderId, amount);
  } catch (err) {
    log("error", "fraud check failed", { orderId, ...errorFields(err) });
    res.status(502).json({ orderId, error: "fraud check failed" });
    return;
  }

  try {
    await query("INSERT INTO payments (order_id, amount, fraud_score) VALUES ($1, $2, $3)", [orderId, amount, score]);
  } catch (err) {
    log("error", "saving payment failed", { orderId, ...errorFields(err) });
    res.status(500).json({ orderId, error: "saving payment failed" });
    return;
  }

  recentPayments.set(orderId, { amount, score, at: Date.now(), request: req });
  log("info", "payment captured", { orderId, amount });
  res.status(201).json({ orderId, status: "captured" });
});

const server = app.listen(config.port, () => {
  log("info", "listening", { port: config.port });
});

process.on("SIGTERM", () => {
  server.close(() => process.exit(0));
});
