-- Public, read-only init SQL: no executable bind-mounted shell script.
-- Used on empty storage, or explicitly to recover this failed Phase 2 init.
-- Password comes from the container environment; never print this variable.
\set ON_ERROR_STOP on
\getenv app_password APP_DB_PASSWORD
\if :{?app_password}
  SELECT current_database() = 'showtime_phase2'
     AND current_user = 'postgres'
     AND length(:'app_password') >= 24 AS phase2_target_ok
  \gset
\else
  DO $$ BEGIN RAISE EXCEPTION 'Phase 2 app password is missing'; END $$;
\endif

\if :phase2_target_ok
  BEGIN;
  SELECT pg_advisory_xact_lock(20261210);
  SELECT NOT EXISTS (
    SELECT 1 FROM pg_roles WHERE rolname = 'showtime_phase2_app'
  ) AS phase2_role_missing
  \gset
  \if :phase2_role_missing
    CREATE ROLE showtime_phase2_app WITH LOGIN PASSWORD :'app_password'
      NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
  \else
    \echo 'Phase 2 app role exists; password kept unchanged.'
  \endif
  ALTER ROLE showtime_phase2_app WITH LOGIN
    NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
  ALTER DATABASE showtime_phase2 OWNER TO showtime_phase2_app;
  COMMIT;
\else
  DO $$ BEGIN RAISE EXCEPTION 'Phase 2 initialization refused: unexpected target'; END $$;
\endif
\unset app_password
