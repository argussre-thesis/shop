# shop

Checkout backend: orders, payments and fraud scoring.

| Service | Endpoint | Calls |
|---|---|---|
| `orders-service` | `POST /orders` | payment-service |
| `payment-service` | `POST /payments` | fraud-service, Postgres |
| `fraud-service` | `POST /score` | none |

`POST /orders` takes `{ items, amount, customerNote }`. `POST /payments` and `POST /score` take `{ orderId, amount }`.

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

## Deploy (staging)

Manifests are in `deploy/` (Kustomize):

```sh
kubectl apply -k deploy/
```

Images are tagged with the commit SHA. After the first deploy, CI rolls out new images on push to `main`.

## Load

`deploy/loadtest/` runs k6 in the `loadtest` namespace with steady order traffic (`orders.js`; `ORDERS_URL`, `RATE`, `DURATION`).
