# Architecture

## Runtime flow

```mermaid
flowchart LR
  G[Synthetic generator] -->|API key + JSON| A[NestJS API]
  A -->|tenant transaction| P[(PostgreSQL + RLS)]
  A -->|XADD| R[(Redis Streams)]
  R --> W[NestJS worker]
  W --> F[FastAPI analytics]
  F --> W
  W -->|score + audit| P
  W -->|tenant room| S[Socket.IO]
  S --> D[Next.js dashboard]
  D -->|JWT queries| A
  W -->|after 3 retries| Q[Dead-letter stream + table]
```

The API first commits the immutable raw event, then appends its identifier to Redis. Consumer groups let multiple workers divide the stream. Scoring remains stateless from the API's perspective; the analytics service keeps a bounded rolling window per tenant. PostgreSQL is the durable source of truth.

## Trust boundaries

- Ingestion uses an organization-scoped API key.
- Human access uses an eight-hour JWT containing user, organization, and role claims.
- Every tenant query runs inside a transaction that sets `app.current_tenant` locally.
- WebSocket clients are verified and join only `org:<organizationId>`.
- The dashboard never receives another tenant's room or rows.

## Delivery semantics

Ingestion is idempotent at the database boundary with `(organization_id, idempotency_key)`. Stream processing is at-least-once, while anomaly score upserts make processing effectively idempotent. Failures are acknowledged and re-enqueued up to three times, then copied to both the Redis dead-letter stream and durable `dead_letters` table.

## Scaling

The API is horizontally scalable. Worker replicas receive unique consumer names and share one Redis consumer group. The in-memory analytics window is suitable for the MVP; production deployment should store rolling features in Redis or route a tenant consistently to one analytics replica.
