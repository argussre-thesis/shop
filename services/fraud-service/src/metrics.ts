import client from "prom-client";
import type { RequestHandler } from "express";

client.collectDefaultMetrics();

const labelNames = ["route", "method", "status"];

const requests = new client.Counter({
  name: "http_server_requests_total",
  help: "HTTP requests handled",
  labelNames,
});

const duration = new client.Histogram({
  name: "http_server_request_duration_seconds",
  help: "HTTP request duration in seconds",
  labelNames,
});

export const httpMetrics: RequestHandler = (req, res, next) => {
  const end = duration.startTimer();
  res.on("finish", () => {
    const labels = { route: req.route?.path ?? "unmatched", method: req.method, status: String(res.statusCode) };
    requests.inc(labels);
    end(labels);
  });
  next();
};

export const metricsHandler: RequestHandler = async (_req, res) => {
  res.type(client.register.contentType).send(await client.register.metrics());
};
