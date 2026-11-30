# shop

Checkout backend: orders, payments and fraud scoring.

| Service | Endpoint | Calls |
|---|---|---|
| `orders-service` | `POST /orders` | payment-service |
| `payment-service` | `POST /payments` | fraud-service, Postgres |
| `fraud-service` | `POST /score` | none |

Every service also exposes `GET /healthz`, `GET /ready` and `GET /metrics` (Prometheus), and logs JSON lines to stdout.

## Run locally

```sh
docker compose up --build -d
curl -X POST localhost:8081/orders -H "content-type: application/json" \
  -d '{"items":["sku-1001"],"amount":42.5,"customerNote":""}'
```

Ports: orders 8081, payment 8082, fraud 8083, Postgres 5432.

## Development

Node 24 runs the TypeScript sources directly, so there is no build step.

```sh
cd services/payment-service
npm install
npm run typecheck
```

## Load

`deploy/loadtest/orders.js` is a k6 script that sends steady order traffic (`ORDERS_URL`, `RATE`, `DURATION`).
