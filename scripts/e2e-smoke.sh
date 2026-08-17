#!/usr/bin/env bash
set -euo pipefail

api_url="${API_URL:-http://localhost:3001}"
demo_key="${DEMO_API_KEY:-pg_demo_ingest_key}"
acme_key="${ACME_API_KEY:-pg_acme_ingest_key}"

login() {
  curl --fail --silent --show-error "$api_url/api/auth/login" \
    -H 'content-type: application/json' -d "$1" \
    | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>process.stdout.write(JSON.parse(d).accessToken))"
}

demo_token="$(login '{"organizationSlug":"demo","email":"admin@pulseguard.dev","password":"PulseGuard123!"}')"
acme_token="$(login '{"organizationSlug":"acme","email":"analyst@acme.test","password":"AcmePulse123!"}')"
unique="smoke-$(date +%s)"

demo_event="$(curl --fail --silent --show-error "$api_url/api/events" -H 'content-type: application/json' -H "x-api-key: $demo_key" -d "{\"idempotencyKey\":\"$unique-demo\",\"type\":\"latency\",\"source\":\"smoke-demo\",\"latencyMs\":321,\"occurredAt\":\"$(date -u +%FT%TZ)\"}")"
curl --fail --silent --show-error "$api_url/api/events" -H 'content-type: application/json' -H "x-api-key: $acme_key" -d "{\"idempotencyKey\":\"$unique-acme\",\"type\":\"system\",\"source\":\"smoke-acme\",\"latencyMs\":42,\"occurredAt\":\"$(date -u +%FT%TZ)\"}" >/dev/null
demo_id="$(printf '%s' "$demo_event" | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>process.stdout.write(JSON.parse(d).id))")"

acme_events="$(curl --fail --silent --show-error "$api_url/api/events?limit=200" -H "authorization: Bearer $acme_token")"
if printf '%s' "$acme_events" | grep -q "$demo_id"; then echo 'FAIL: cross-tenant event exposed'; exit 1; fi
curl --fail --silent --show-error "$api_url/api/events?limit=200" -H "authorization: Bearer $demo_token" | grep -q "$demo_id"
echo "E2E ingestion and API tenant isolation passed ($demo_id)"
