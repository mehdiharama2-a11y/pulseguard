-- The role created by POSTGRES_USER is a PostgreSQL superuser and therefore
-- bypasses RLS. Runtime traffic must use a dedicated non-superuser role.
DO $$ BEGIN
  CREATE ROLE pulseguard_app LOGIN PASSWORD 'pulseguard_app';
EXCEPTION WHEN duplicate_object THEN
  ALTER ROLE pulseguard_app WITH LOGIN PASSWORD 'pulseguard_app' NOSUPERUSER NOBYPASSRLS;
END $$;

GRANT CONNECT ON DATABASE pulseguard TO pulseguard_app;
GRANT USAGE ON SCHEMA public TO pulseguard_app;
GRANT SELECT ON organizations TO pulseguard_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON users, events, anomaly_scores, audit_logs, dead_letters, event_outbox TO pulseguard_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO pulseguard_app;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO pulseguard_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO pulseguard_app;
