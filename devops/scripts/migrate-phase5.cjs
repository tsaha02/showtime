#!/usr/bin/env node
// One-time, non-resetting migrations for the isolated Phase 5 database only.
const path = require('node:path');
const { spawnSync } = require('node:child_process');

function validateTarget(env) {
  let url;
  try { url = new URL(env.DATABASE_URL); }
  catch { throw new Error('Phase 5 migration refused: invalid database settings.'); }
  if (env.SHOWTIME_DEPLOYMENT !== 'phase5' ||
      !['postgres:', 'postgresql:'].includes(url.protocol) ||
      url.hostname !== 'postgres' || url.pathname !== '/showtime_phase5' ||
      url.username !== 'showtime_phase5_app' || (url.port && url.port !== '5432') ||
      !url.password || [...url.searchParams.keys()].some(k => k !== 'schema') ||
      url.searchParams.getAll('schema').length > 1 ||
      (url.searchParams.has('schema') && url.searchParams.get('schema') !== 'public')) {
    throw new Error('Phase 5 migration refused: expected the dedicated database/app role.');
  }
}

function main() {
  try { validateTarget(process.env); }
  catch (error) { console.error(error.message); return 1; }
  const result = spawnSync(process.execPath, [
    path.resolve(__dirname, '../../node_modules/prisma/build/index.js'), 'migrate', 'deploy',
  ], { cwd: path.resolve(__dirname, '../../apps/api'), env: process.env,
    encoding: 'utf8', maxBuffer: 1024 * 1024 });
  // Prisma diagnostics can contain private connection details; don't forward them.
  if (result.error || result.status !== 0) {
    console.error('FAIL: Phase 5 migration did not complete. Preserve data and inspect diagnostics privately; do not reset.');
    return 1;
  }
  console.log('PASS: Phase 5 migrate deploy completed. No reset or demo seed performed.');
  return 0;
}

if (require.main === module) process.exitCode = main();
module.exports = { validateTarget };
