#!/usr/bin/env node
// Prepare private settings for the isolated Phase 1 Docker lesson.
// This script does not read existing secrets or run Docker/database commands.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.resolve(__dirname, '../..');
const localRoot = path.join(root, 'devops/local/phase1');
const targets = {
  postgres: path.join(localRoot, 'postgres/.env'),
  api: path.join(localRoot, 'api/.env'),
  role: path.join(localRoot, 'postgres/create-app-role.sql'),
};

function main() {
  const files = Object.values(targets);
  const existing = files.filter(file => fs.existsSync(file));
  if (existing.length === files.length) {
    console.log('Existing Phase 1 local settings kept unchanged.');
    return;
  }
  if (existing.length !== 0) {
    throw new Error('Some Phase 1 local settings already exist. Nothing was changed; report this message without sharing file contents.');
  }

  const adminPassword = crypto.randomBytes(24).toString('hex');
  const appPassword = crypto.randomBytes(24).toString('hex');
  const jwtSecret = crypto.randomBytes(32).toString('hex');
  const appUser = 'showtime_phase1_app';
  const database = 'showtime_phase1';
  const contents = new Map([
    [targets.postgres, [
      '# Local lesson only. Keep private; never commit or paste this file.',
      'POSTGRES_USER=postgres',
      `POSTGRES_DB=${database}`,
      `POSTGRES_PASSWORD=${adminPassword}`,
      '',
    ].join('\n')],
    [targets.api, [
      '# Local lesson only. Keep private; never commit or paste this file.',
      `DATABASE_URL=postgresql://${appUser}:${appPassword}@postgres:5432/${database}?schema=public`,
      'REDIS_URL=redis://redis:6379',
      `JWT_SECRET=${jwtSecret}`,
      '',
    ].join('\n')],
    [targets.role, [
      '-- Apply only to the dedicated Phase 1 local PostgreSQL container.',
      '-- The application gets its own role, separate from the bootstrap admin.',
      'BEGIN;',
      `CREATE ROLE ${appUser} WITH LOGIN PASSWORD '${appPassword}'`,
      '  NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;',
      `ALTER DATABASE ${database} OWNER TO ${appUser};`,
      'COMMIT;',
      '',
    ].join('\n')],
  ]);

  const created = [];
  try {
    for (const [file, content] of contents) {
      fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
      const fd = fs.openSync(file, 'wx', 0o600);
      created.push(file);
      try {
        fs.writeFileSync(fd, content);
      } finally {
        fs.closeSync(fd);
      }
    }
  } catch (error) {
    for (const file of created.reverse()) {
      try { fs.unlinkSync(file); } catch {}
    }
    throw error;
  }

  console.log('Phase 1 private local settings prepared. No secret values printed.');
  console.log('PostgreSQL and API settings use separate credentials. No containers or database roles were created.');
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
