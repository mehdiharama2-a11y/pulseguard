# Security model

## Tenant isolation

Tenant-owned tables have forced PostgreSQL Row-Level Security. The application sets the tenant with transaction-local `set_config`, preventing connection-pool leakage. Policies apply to reads and writes. The application role should remain separate from a migration superuser in a production deployment.

## Authentication and authorization

- API keys are stored as bcrypt hashes using PostgreSQL `crypt`.
- Passwords are bcrypt hashes; plaintext credentials are never persisted.
- JWTs expire after thirty minutes, validate issuer/audience, remain in browser memory only, and are checked by HTTP and WebSocket guards.
- HTTP and Socket.IO origins use the same exact allowlist; production startup fails closed when it is absent.
- Login and ingestion have per-IP limits; inbound Socket.IO frames are capped at 64 KiB.
- Roles are `admin`, `analyst`, and `viewer`; event reads allow all three. New privileged endpoints should declare roles explicitly.

## Production checklist

- Rotate `JWT_SECRET`, the demo password, and ingestion key.
- Use TLS for every external connection and managed secret storage.
- Create separate migration and application database roles.
- Restrict CORS to the deployed dashboard origin.
- Rate-limit login and ingestion routes at the gateway.
- Add key identifiers and rotation for organization API keys.
- Persist revocation state if immediate JWT invalidation is required.
- Connect audit and DLQ alerts to the on-call system.

## Reporting

Do not open a public issue for a suspected vulnerability. Contact the repository owner privately with reproduction details and impact.
