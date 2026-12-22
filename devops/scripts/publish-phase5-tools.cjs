#!/usr/bin/env node
// Learner-run upload of a passing tools artifact; no rebuild or cloud provisioning.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');
const { spawn } = require('node:child_process');
const { evaluateToolingReport } = require('./scan-phase5-tools.cjs');
const { selectPlatformDigest, validateRemoteImage } = require('./verify-phase4-images.cjs');
const root = path.resolve(__dirname, '../..');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const inputFiles = ['devops/scripts/scan-phase5-tools.cjs', 'devops/scripts/scan-images.cjs',
  'devops/scanner/Dockerfile', 'apps/api/Dockerfile', 'devops/scripts/migrate-phase5.cjs',
  'package.json', 'package-lock.json', 'apps/api/prisma/schema.prisma'];

function repositoryFromApi(ref) {
  if (typeof ref !== 'string' || !/^asia-south1-docker\.pkg\.dev\/[a-z0-9-]+\/showtime\/api(?:@sha256:[a-f0-9]{64}|:[A-Za-z0-9._-]+)$/.test(ref)) {
    throw new Error('Expected the private API image reference from the previous step; set its variable again if missing.');
  }
  return ref.split('/').slice(0, 3).join('/') + '/api-tools';
}

function validateScan(summary, report, currentInputs) {
  assert.equal(summary.passed, true, 'Latest tools scan failed; do not use an older pass.');
  assert.equal(summary.interrupted, false, 'Tools scan interrupted.');
  assert.equal(summary.cleanupExitCode, 0, 'Tools scan cleanup failed.');
  assert.equal(summary.tag, 'showtime-api-tools:phase5-amd64', 'Unexpected tools tag.');
  assert.equal(summary.platform, 'linux/amd64', 'Unexpected tools platform.');
  for (const key of ['imageId', 'configDigest']) assert.match(summary[key] || '', /^sha256:[a-f0-9]{64}$/, 'Missing tools identity.');
  assert.deepEqual(Object.keys(summary.inputs || {}).sort(), [...inputFiles].sort(), 'Unexpected scan inputs.');
  assert.deepEqual(summary.inputs, currentInputs, 'Inputs changed since scan; rebuild/scan before upload.');
  assert.equal(summary.high, 0, 'High findings block upload.');
  assert.equal(summary.critical, 0, 'Critical findings block upload.');
  assert.equal(evaluateToolingReport(report, 0, summary.configDigest).passed, true, 'Report fails scan gate.');
}

function latestScan() {
  const base = path.join(root, 'devops/local/ci/phase5-tools-scans');
  const dirs = fs.readdirSync(base).filter(name => /^\d{4}-\d{2}-\d{2}T[\d-]+Z-[a-f0-9]{8}$/.test(name)).sort();
  assert.ok(dirs.length, 'No tools scan receipt found.');
  const run = dirs.at(-1);
  const file = path.join(base, run, 'summary.json');
  const summaryBytes = fs.readFileSync(file);
  const summary = JSON.parse(summaryBytes);
  const reportBytes = fs.readFileSync(path.join(base, run, 'tools.json'));
  validateScan(summary, JSON.parse(reportBytes), Object.fromEntries(inputFiles.map(file =>
    [file, hash(fs.readFileSync(path.join(root, file)))])));
  return { run, summary, receiptHash: hash(summaryBytes), reportHash: hash(reportBytes) };
}

async function main() {
  if (process.argv.length !== 3) throw new Error('Pass the existing private API-reference variable as one argument.');
  const repository = repositoryFromApi(process.argv[2]);
  const scan = latestScan();
  const versionTag = 'phase5-' + scan.summary.configDigest.slice(7);
  const destination = repository + ':' + versionTag;
  const runId = new Date().toISOString().replace(/[:.]/g, '-') + '-' + randomUUID().slice(0, 8);
  const reports = path.join(root, 'devops/local/ci/phase5-tools-publications', runId);
  fs.mkdirSync(reports, { recursive: true, mode: 0o700 });
  const receipt = { startedAt: new Date().toISOString(), scanRun: scan.run,
    imageId: scan.summary.imageId, configDigest: scan.summary.configDigest,
    versionTag, platform: 'linux/amd64', high: 0, critical: 0,
    uploadCompleted: false, interrupted: false, passed: false };
  let running;
  const stop = () => { receipt.interrupted = true; running?.kill('SIGTERM'); };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  function docker(args, step) {
    if (receipt.interrupted) throw new Error('Publication interrupted.');
    return new Promise((resolve, reject) => {
      let stdout = '';
      running = spawn('docker', args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
      running.stdout.on('data', chunk => { stdout += chunk; });
      running.stderr.on('data', () => {}); // Contains private destination aliases.
      running.once('error', () => reject(new Error(`${step} could not run; private output suppressed.`)));
      running.once('exit', code => code === 0 ? resolve(stdout.trim()) :
        reject(new Error(`${step} failed; check Docker/registry authentication privately. Do not share raw credentials.`)));
    });
  }
  const parse = value => { try { return JSON.parse(value); } catch { throw new Error('Invalid registry response; private output suppressed.'); } };
  const describe = async ref => parse(await docker(['buildx', 'imagetools', 'inspect', ref,
    '--format', '{{json .Manifest}}'], 'Registry lookup'));
  const raw = async ref => parse(await docker(['buildx', 'imagetools', 'inspect', ref, '--raw'], 'Registry manifest check'));
  try {
    const identity = parse(await docker(['image', 'inspect', scan.summary.imageId, '--format',
      '{"id":{{json .Id}},"os":{{json .Os}},"arch":{{json .Architecture}}}'], 'Local tools inspection'));
    assert.equal(identity.id, scan.summary.imageId, 'Local tools identity mismatch.');
    assert.equal(`${identity.os}/${identity.arch}`, 'linux/amd64', 'Local tools platform mismatch.');
    console.log('Uploading the scanned tools image to the existing private repository...');
    await docker(['tag', scan.summary.imageId, destination], 'Private tools tag');
    await docker(['push', destination], 'Tools upload');
    receipt.uploadCompleted = true;
    const descriptor = await describe(destination);
    assert.match(descriptor.digest || '', /^sha256:[a-f0-9]{64}$/, 'Registry digest missing.');
    const top = await raw(repository + '@' + descriptor.digest);
    const platformDigest = selectPlatformDigest(descriptor, top);
    const platformManifest = platformDigest === descriptor.digest ? top : await raw(repository + '@' + platformDigest);
    validateRemoteImage(platformManifest, { app: 'phase5-tools', imageId: scan.summary.configDigest });
    assert.equal((await describe(destination)).digest, descriptor.digest, 'Remote tag changed during verification.');
    const after = latestScan();
    assert.equal(after.run, scan.run, 'Scan run changed during upload.');
    assert.equal(after.receiptHash, scan.receiptHash, 'Scan receipt changed during upload.');
    assert.equal(after.reportHash, scan.reportHash, 'Scan report changed during upload.');
    receipt.registryDigest = descriptor.digest;
    receipt.platformManifestDigest = platformDigest;
    receipt.passed = !receipt.interrupted;
  } catch (error) {
    receipt.error = error.message;
    console.error('FAIL:', error.message);
  } finally {
    receipt.finishedAt = new Date().toISOString();
    fs.writeFileSync(path.join(reports, 'summary.json'), JSON.stringify(receipt, null, 2) + '\n', { mode: 0o600 });
    process.removeListener('SIGINT', stop);
    process.removeListener('SIGTERM', stop);
    console.log('Tools publication receipt:', path.relative(root, reports));
    console.log(receipt.passed ? 'PASS: Phase 5 tools uploaded; registry manifest matches the scanned image.' :
      'FAIL: Phase 5 tools publication gate.');
    process.exitCode = receipt.passed ? 0 : 1;
  }
}

module.exports = { repositoryFromApi, validateScan, inputFiles };
if (require.main === module) main().catch(error => { console.error('Tools publication blocked:', error.message); process.exitCode = 1; });
