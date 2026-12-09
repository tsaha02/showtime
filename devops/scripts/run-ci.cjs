#!/usr/bin/env node
// One reproducible test command locally and in GitHub. Never uses root Compose.
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const { createHash, randomUUID } = require('node:crypto');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const args = ['compose', '--env-file', '/dev/null', '-p', 'showtime-ci',
  '-f', path.join(root, 'devops/compose/ci.yml')];
let running;
let interrupted = false;
function command(extra) {
  return new Promise((resolve, reject) => {
    running = spawn('docker', [...args, ...extra], { cwd: root, stdio: 'inherit' });
    running.once('error', reject);
    running.once('exit', code => resolve(code ?? 1));
  });
}
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => {
  interrupted = true;
  running?.kill('SIGTERM');
});
(async () => {
  const runId = new Date().toISOString().replace(/[:.]/g, '-') + '-' + randomUUID().slice(0, 8);
  const dir = path.join(root, 'devops/local/ci/behaviour-runs', runId);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const result = { startedAt: new Date().toISOString(), runExitCode: null, cleanupExitCode: null,
    deliberateConstraintFailure: process.env.SHOWTIME_CI_BREAK_CONSTRAINT === '1', inputs: {} };
  // Only public source/configuration files, never local settings or environment.
  for (const file of ['package-lock.json', 'apps/api/Dockerfile', 'apps/api/scripts/race-test.ts',
    'apps/api/scripts/ci/suite.cjs', 'apps/api/scripts/ci/support.cjs',
    'apps/api/scripts/ci/legacy-bcrypt.json', 'devops/compose/ci.yml']) {
    result.inputs[file] = createHash('sha256').update(fs.readFileSync(path.join(root, file))).digest('hex');
  }
  try {
    console.log('Starting disposable showtime-ci tests (separate from Phase 2).');
    result.runExitCode = await command(['up', '--build', '--abort-on-container-exit', '--exit-code-from', 'tests']);
  } catch (error) {
    result.runError = error.code || 'RUNNER_ERROR';
  } finally {
    console.log('Removing only disposable showtime-ci containers/network/storage.');
    try { result.cleanupExitCode = await command(['down', '--volumes', '--remove-orphans']); }
    catch (error) { result.cleanupError = error.code || 'CLEANUP_ERROR'; }
    result.interrupted = interrupted;
    result.finishedAt = new Date().toISOString();
    result.passed = !interrupted && result.runExitCode === 0 && result.cleanupExitCode === 0;
    fs.writeFileSync(path.join(dir, 'summary.json'), JSON.stringify(result, null, 2) + '\n', { mode: 0o600 });
    console.log('Behaviour test result:', path.relative(root, path.join(dir, 'summary.json')));
    process.exitCode = result.passed ? 0 : 1;
  }
})().catch(() => { console.error('CI command failed; check Docker output above.'); process.exitCode = 1; });
