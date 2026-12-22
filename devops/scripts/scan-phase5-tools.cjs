#!/usr/bin/env node
// Learner-run exact-image scan. No application rebuild, registry push or socket mount.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');
const { spawn } = require('node:child_process');
const { evaluateReport } = require('./scan-images.cjs');
const root = path.resolve(__dirname, '../..');
const tag = 'showtime-api-tools:phase5-amd64';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

function evaluateToolingReport(report, code, configDigest) {
  assert.equal(report.Metadata?.ImageID, configDigest, 'Scan report configuration identity mismatch.');
  assert.equal(`${report.Metadata?.ImageConfig?.os}/${report.Metadata?.ImageConfig?.architecture}`,
    'linux/amd64', 'Scan report platform mismatch.');
  return evaluateReport(report, code, true);
}

async function main() {
  assert.equal(process.argv.length, 2, 'This scan takes no arguments.');
  const runId = new Date().toISOString().replace(/[:.]/g, '-') + '-' + randomUUID().slice(0, 8);
  const reports = path.join(root, 'devops/local/ci/phase5-tools-scans', runId);
  const cache = path.join(root, 'devops/local/ci/trivy-cache');
  const input = fs.mkdtempSync(path.join(os.tmpdir(), 'showtime-phase5-tools-'));
  for (const dir of [reports, cache]) fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const inputs = ['devops/scripts/scan-phase5-tools.cjs', 'devops/scripts/scan-images.cjs',
    'devops/scanner/Dockerfile', 'apps/api/Dockerfile', 'devops/scripts/migrate-phase5.cjs',
    'package.json', 'package-lock.json', 'apps/api/prisma/schema.prisma'];
  const summary = { startedAt: new Date().toISOString(), tag, imageId: null, platform: 'linux/amd64',
    inputs: Object.fromEntries(inputs.map(file => [file, hash(fs.readFileSync(path.join(root, file)))])),
    interrupted: false, cleanupExitCode: 0, passed: false };
  let running;
  let activeContainer;
  const stop = () => { summary.interrupted = true; running?.kill('SIGTERM'); };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  function run(command, args, capture = false, cleanup = false) {
    if (summary.interrupted && !cleanup) throw new Error('Scan interrupted.');
    return new Promise((resolve, reject) => {
      const chunks = [];
      running = spawn(command, args, { cwd: root, stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit' });
      if (capture) running.stdout.on('data', chunk => { chunks.push(chunk); });
      running.once('error', reject);
      running.once('exit', code => {
        const raw = Buffer.concat(chunks);
        resolve({ code: code ?? 1, output: raw.toString('utf8').trim(), raw });
      });
    });
  }
  async function must(command, args, capture = false) {
    const result = await run(command, args, capture);
    assert.equal(result.code, 0, `${command} command failed; scan cannot pass.`);
    return result.output;
  }
  const inspect = async ref => JSON.parse(await must('docker', ['image', 'inspect', ref, '--format',
    '{"id":{{json .Id}},"os":{{json .Os}},"arch":{{json .Architecture}},"user":{{json .Config.User}},"cmd":{{json .Config.Cmd}}}'], true));
  try {
    const actual = await inspect(tag);
    // Freeze this run's built artifact before export; rebuilding changes identity.
    assert.match(actual.id, /^sha256:[a-f0-9]{64}$/, 'Missing immutable tools image ID.');
    const imageId = actual.id;
    summary.imageId = imageId;
    assert.equal(`${actual.os}/${actual.arch}`, 'linux/amd64', 'Wrong tools platform.');
    assert.equal(actual.user, 'node', 'Expected non-root tools user.');
    assert.deepEqual(actual.cmd, ['node', '/app/devops/scripts/migrate-phase5.cjs'], 'Wrong tools command.');
    console.log('Exporting the built tools image; no application images rebuilt.');
    const archive = path.join(input, 'tools.tar');
    await must('docker', ['image', 'save', '--output', archive, imageId]);
    // Docker store IDs can mean config or manifest. Read the actual export config
    // to compare the scanner's config-based ImageID without confusing the two.
    const manifests = JSON.parse(await must('tar', ['-xOf', archive, 'manifest.json'], true));
    assert.equal(manifests.length, 1, 'Expected one exported tools image.');
    const configPath = manifests[0].Config;
    assert.match(configPath, /^(?:[a-f0-9]{64}\.json|blobs\/sha256\/[a-f0-9]{64})$/, 'Unexpected export config path.');
    const configResult = await run('tar', ['-xOf', archive, configPath], true);
    assert.equal(configResult.code, 0, 'Export config read failed.');
    const config = JSON.parse(configResult.raw.toString('utf8'));
    assert.equal(`${config.os}/${config.architecture}`, 'linux/amd64', 'Wrong exported platform.');
    // Hash raw bytes, including whitespace; no archive files extracted to disk.
    summary.configDigest = 'sha256:' + hash(configResult.raw);
    console.log('Preparing pinned scanner; scanning OS and all tools dependencies.');
    await must('docker', ['buildx', 'build', '--pull', '--load', '-f', 'devops/scanner/Dockerfile',
      '-t', 'showtime-trivy:phase5', 'devops/scanner']);
    summary.scannerImageId = await must('docker', ['image', 'inspect', 'showtime-trivy:phase5', '--format', '{{.Id}}'], true);
    activeContainer = `showtime-phase5-scan-${randomUUID()}`;
    const scan = await run('docker', ['run', '--rm', '--name', activeContainer,
      '--mount', `type=bind,source=${input},target=/input,readonly`,
      '--mount', `type=bind,source=${reports},target=/reports`,
      '--mount', `type=bind,source=${cache},target=/cache`,
      summary.scannerImageId, 'image', '--input', '/input/tools.tar', '--cache-dir', '/cache',
      '--scanners', 'vuln', '--severity', 'HIGH,CRITICAL', '--ignore-unfixed=false',
      '--ignorefile', '/dev/null', '--disable-telemetry', '--exit-code', '1',
      '--exit-on-eol', '1', '--timeout', '15m', '--format', 'json', '--output', '/reports/tools.json']);
    const report = JSON.parse(fs.readFileSync(path.join(reports, 'tools.json'), 'utf8'));
    Object.assign(summary, evaluateToolingReport(report, scan.code, summary.configDigest));
    assert.equal((await inspect(tag)).id, imageId, 'Tools tag changed during scan.');
    for (const [file, before] of Object.entries(summary.inputs)) {
      assert.equal(hash(fs.readFileSync(path.join(root, file))), before, 'Scan input changed during scan.');
    }
    console.log(`Tools findings: HIGH ${summary.high}, CRITICAL ${summary.critical}`);
    if (summary.findings.length) console.table(summary.findings.slice(0, 15));
  } catch (error) {
    summary.passed = false;
    summary.error = error.message;
    console.error('FAIL:', error.message);
  } finally {
    if (activeContainer) {
      try {
        const leftover = await run('docker', ['ps', '-aq', '--filter', `name=^/${activeContainer}$`], true, true);
        summary.cleanupExitCode = leftover.code;
        if (leftover.code === 0 && leftover.output) {
          summary.cleanupExitCode = (await run('docker', ['rm', '-f', activeContainer], true, true)).code;
        }
      } catch { summary.cleanupExitCode = 1; }
    }
    summary.passed = summary.passed && !summary.interrupted && summary.cleanupExitCode === 0;
    summary.finishedAt = new Date().toISOString();
    fs.writeFileSync(path.join(reports, 'summary.json'), JSON.stringify(summary, null, 2) + '\n', { mode: 0o600 });
    fs.rmSync(input, { recursive: true, force: true });
    process.removeListener('SIGINT', stop);
    process.removeListener('SIGTERM', stop);
    console.log('Tools scan reports:', path.relative(root, reports));
    console.log(summary.passed ? 'PASS: Phase 5 tools image scan.' : 'FAIL: Phase 5 tools image scan gate.');
    process.exitCode = summary.passed ? 0 : 1;
  }
}

module.exports = { evaluateToolingReport };
if (require.main === module) main().catch(error => { console.error('Tools scan failed:', error.message); process.exitCode = 1; });
