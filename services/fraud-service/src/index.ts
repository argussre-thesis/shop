import express from "express";
import { setTimeout as sleep } from "node:timers/promises";
import { log } from "./log.ts";
import { httpMetrics, metricsHandler } from "./metrics.ts";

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

app.post("/score", async (req, res) => {
  const { orderId, amount } = req.body ?? {};
  if (typeof orderId !== "string" || typeof amount !== "number") {
    res.status(400).json({ error: "orderId and amount are required" });
    return;
  }

  await sleep(150 + Math.random() * 100);
  const score = Math.min(1, amount / 5000 + Math.random() * 0.2);

  res.json({ orderId, score: Math.round(score * 1000) / 1000 });
});

const server = app.listen(port, () => {
  log("info", "listening", { port });
});

process.on("SIGTERM", () => {
  server.close(() => process.exit(0));
});
