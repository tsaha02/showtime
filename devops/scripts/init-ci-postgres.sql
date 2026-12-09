\set ON_ERROR_STOP on
-- Only mounted by the disposable CI stack. These are public test credentials.
BEGIN;
CREATE ROLE showtime_ci_app WITH LOGIN PASSWORD 'ci-app-only'
  NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
ALTER DATABASE showtime_ci OWNER TO showtime_ci_app;
COMMENT ON DATABASE showtime_ci IS 'showtime-disposable-ci';
COMMIT;
