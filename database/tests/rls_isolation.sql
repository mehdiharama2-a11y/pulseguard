\set ON_ERROR_STOP on

BEGIN;
SELECT set_config('app.current_tenant', '00000000-0000-4000-8000-000000000001', true);
INSERT INTO events (organization_id,idempotency_key,type,source,latency_ms,occurred_at)
VALUES ('00000000-0000-4000-8000-000000000001','rls-demo-test','system','rls-test',1,now())
ON CONFLICT DO NOTHING;
COMMIT;

BEGIN;
SELECT set_config('app.current_tenant', '00000000-0000-4000-8000-000000000011', true);
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM events WHERE idempotency_key='rls-demo-test') THEN
    RAISE EXCEPTION 'RLS isolation failure: Acme can read Demo data';
  END IF;
END $$;
ROLLBACK;

\echo 'RLS isolation test passed'
