-- First initialization of the isolated Phase 5 volume only. No data reset.
\set ON_ERROR_STOP on
\getenv app_password APP_DB_PASSWORD
\if :{?app_password}
  SELECT current_database() = 'showtime_phase5'
     AND current_user = 'postgres'
     AND length(:'app_password') >= 24 AS phase5_target_ok
  \gset
\else
  DO $$ BEGIN RAISE EXCEPTION 'Phase 5 app password missing'; END $$;
\endif

\if :phase5_target_ok
  BEGIN;
  SELECT pg_advisory_xact_lock(20261220);
  SELECT NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'showtime_phase5_app') AS role_missing
  \gset
  \if :role_missing
    CREATE ROLE showtime_phase5_app WITH LOGIN PASSWORD :'app_password'
      NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
  \else
    \echo 'Phase 5 role exists; password preserved.'
  \endif
  ALTER ROLE showtime_phase5_app WITH LOGIN
    NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
  ALTER DATABASE showtime_phase5 OWNER TO showtime_phase5_app;
  COMMIT;
\else
  DO $$ BEGIN RAISE EXCEPTION 'Phase 5 initialization refused: unexpected target'; END $$;
\endif
\unset app_password
