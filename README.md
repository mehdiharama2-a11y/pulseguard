# PulseGuard

PulseGuard is a public, multi-tenant real-time event monitoring platform built entirely with synthetic data. It ingests operational events, processes them asynchronously, scores anomalies, and streams updates to an operations dashboard.

## What it demonstrates

- NestJS ingestion API with validation, JWT authentication, RBAC, idempotency, Swagger, and Socket.IO
- PostgreSQL tenant isolation using forced Row-Level Security
- Redis Streams consumer groups, retries, and a dead-letter stream/table
- FastAPI rolling statistics: mean, standard deviation, P50/P95/P99, Z-score, and risk levels
- Next.js responsive live dashboard
- Docker Compose, health checks, unit tests, and GitHub Actions

## Run locally

Prerequisites: Docker with Compose v2.

```bash
cp .env.example .env
docker compose up --build -d
docker compose --profile generator up generator
```

Open [http://localhost:3000](http://localhost:3000) and sign in with:

```text
Organization: demo
Email: admin@pulseguard.dev
Password: PulseGuard123!
```

Swagger is available at [http://localhost:3001/docs](http://localhost:3001/docs), and FastAPI docs at [http://localhost:8000/docs](http://localhost:8000/docs).

## Architecture

```mermaid
flowchart LR
  G[Synthetic generator] --> A[NestJS ingestion API]
  A --> P[(PostgreSQL + RLS)]
  A --> O[Transactional outbox]
  O --> R[(Redis Streams)]
  R --> W[NestJS workers]
  W --> F[FastAPI analytics]
  W --> P
  W --> S[Organization WebSocket room]
  S --> D[Next.js dashboard]
  W --> Q[Retry set / dead-letter queue]
```

![PulseGuard operations dashboard with live synthetic events](docs/assets/dashboard.png)

The screenshot above was captured from the complete local Docker stack after synthetic events had travelled through the ingestion API, transactional outbox, Redis Streams, analytics worker, PostgreSQL, and the authenticated WebSocket channel.

To stop the stack:

```bash
docker compose down
```

Use `docker compose down -v` only when you deliberately want to delete local database and Redis data.

## API example

```bash
curl -X POST http://localhost:3001/api/events \
  -H 'content-type: application/json' \
  -H 'x-api-key: pg_demo_ingest_key' \
  -d '{
    "idempotencyKey":"example-001",
    "type":"latency",
    "source":"checkout",
    "latencyMs":142.5,
    "statusCode":200,
    "metadata":{"synthetic":true},
    "occurredAt":"2026-01-01T12:00:00Z"
  }'
```

Posting the same idempotency key twice returns HTTP `409` for that organization.

## Development

```bash
npm install
npm run build
npm test

python3 -m venv apps/analytics/.venv
apps/analytics/.venv/bin/pip install -r apps/analytics/requirements.txt
PYTHONPATH=apps/analytics apps/analytics/.venv/bin/pytest apps/analytics/tests

# With the Docker stack running
./scripts/e2e-smoke.sh
docker compose exec -T postgres psql -U pulseguard -d pulseguard \
  -f /dev/stdin < database/tests/rls_isolation.sql
```

## Failure drill

To verify analytics retries, generate traffic, stop analytics, wait for the exponential retries, and inspect the DLQ:

```bash
docker compose --profile generator up -d generator
docker compose stop analytics
docker compose logs -f api
docker compose exec redis redis-cli XLEN pulseguard:dead-letter
docker compose exec postgres psql -U pulseguard -d pulseguard \
  -c "SELECT event_id, error, attempts, created_at FROM dead_letters ORDER BY created_at DESC LIMIT 10"
docker compose start analytics
```

To verify the transactional outbox, stop Redis and ingest an event. The API still commits it. After Redis restarts, the publisher delivers the pending outbox row. To test worker recovery, stop the API while a message is being processed; another worker claims entries idle for 30 seconds with `XAUTOCLAIM`.

## Technical trade-offs

- Redis Streams keeps the local stack small while providing consumer groups, acknowledgements, replay, and a natural fit for operational caching. Kafka is a better choice when long retention, very high throughput, or partition-level ordering dominates.
- PostgreSQL is the durable source of truth. A transactional outbox closes the database-to-stream failure window at the cost of up to one second of publishing latency.
- Z-score is deterministic, explainable, and cheap. It is less effective for multimodal traffic than Isolation Forest or a tenant-specific seasonal model.
- Socket.IO simplifies authenticated tenant rooms and reconnection, with more protocol overhead than a raw WebSocket.

## Current limitations

- Analytics windows are held in memory and reset when FastAPI restarts. Multiple analytics replicas require sticky tenant routing or shared feature state.
- Retry scheduling uses a Redis sorted set; a dedicated scheduler would be preferable at very large scale.
- Authentication has no refresh tokens, revocation list, self-service user management, or API-key rotation UI.
- Worker health currently reflects Redis connectivity, not consumer lag or analytics saturation.
- The supplied credentials are demo-only and must never be used for an internet-facing deployment.

The default credentials and API key are intentionally public demo values. Replace every secret and seeded credential before exposing the stack beyond local development.

## Repository map

```text
apps/api          NestJS API, worker, WebSocket gateway
apps/dashboard    Next.js operations dashboard
apps/analytics    FastAPI anomaly scoring service
packages          Shared TypeScript contracts and synthetic generator
database          SQL schema and RLS policies
docs              Architecture, security model, and decisions
```

See [Architecture](docs/ARCHITECTURE.md), [Security](docs/SECURITY.md), and [Contributing](CONTRIBUTING.md).

## License

MIT
