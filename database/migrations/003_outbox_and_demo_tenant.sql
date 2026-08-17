CREATE TABLE IF NOT EXISTS event_outbox (
  id bigserial PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  event_id uuid NOT NULL UNIQUE REFERENCES events(id) ON DELETE CASCADE,
  payload jsonb NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  available_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_outbox_pending ON event_outbox (organization_id, available_at)
WHERE published_at IS NULL;

ALTER TABLE event_outbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_outbox FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON event_outbox;
CREATE POLICY tenant_isolation ON event_outbox
USING (organization_id = current_tenant_id())
WITH CHECK (organization_id = current_tenant_id());

INSERT INTO organizations (id, name, slug, api_key_hash)
VALUES ('00000000-0000-4000-8000-000000000011', 'PulseGuard Acme', 'acme', crypt('pg_acme_ingest_key', gen_salt('bf')))
ON CONFLICT (slug) DO NOTHING;

INSERT INTO users (id, organization_id, email, password_hash, role)
VALUES (
  '00000000-0000-4000-8000-000000000012',
  '00000000-0000-4000-8000-000000000011',
  'analyst@acme.test',
  crypt('AcmePulse123!', gen_salt('bf')),
  'analyst'
)
ON CONFLICT (organization_id, email) DO NOTHING;
