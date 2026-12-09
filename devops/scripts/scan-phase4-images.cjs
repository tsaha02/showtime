#!/usr/bin/env node
// Scan the recorded publication images by immutable ID. No app rebuild or registry access.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');
const { spawn } = require('node:child_process');
const { evaluateReport } = require('./scan-images.cjs');
const root = path.resolve(__dirname, '../..');
const manifestFile = path.join(root, 'devops/phase4-images.json');
const digest = text => createHash('sha256').update(text).digest('hex');
const sourcePaths = ['apps', 'packages', 'package.json', 'package-lock.json', '.dockerignore', 'devops/nginx'];

function validateManifest(manifest) {
  assert.equal(manifest.schemaVersion, 1, 'Unsupported image manifest schema.');
  assert.match(manifest.sourceRevision || '', /^[a-f0-9]{40}$/, 'Invalid source revision.');
  assert.equal(manifest.platform, 'linux/amd64', 'Expected cloud target linux/amd64.');
  assert.deepEqual(manifest.images?.map(image => image.app), ['api', 'web', 'admin'], 'Need exactly API/web/admin.');
  for (const image of manifest.images) {
    assert.equal(image.tag, `showtime-${image.app}:phase4-amd64`, 'Unexpected publication tag.');
    assert.match(image.imageId || '', /^sha256:[a-f0-9]{64}$/, 'Invalid immutable image ID.');
  }
  assert.equal(new Set(manifest.images.map(image => image.imageId)).size, 3, 'Image IDs must be distinct.');
}

function validateIdentity(actual, expected, manifest) {
  assert.equal(actual.imageId, expected.imageId, `${expected.app}: image ID changed; review before scanning.`);
  assert.equal(`${actual.os}/${actual.arch}`, manifest.platform, `${expected.app}: wrong image platform.`);
  assert.equal(actual.revision, manifest.sourceRevision, `${expected.app}: wrong source revision label.`);
}

function evaluatePinnedReport(report, code, image, manifest) {
  assert.equal(report.Metadata?.ImageID, image.imageId, `${image.app}: report image identity mismatch.`);
  assert.equal(`${report.Metadata?.ImageConfig?.os}/${report.Metadata?.ImageConfig?.architecture}`,
    manifest.platform, `${image.app}: report platform mismatch.`);
  return evaluateReport(report, code, image.app === 'api');
}

async function main() {
  assert.equal(process.argv.length, 2, 'This command takes no arguments; review devops/phase4-images.json.');
  const manifestText = fs.readFileSync(manifestFile, 'utf8');
  const manifest = JSON.parse(manifestText);
  validateManifest(manifest);
  const runId = new Date().toISOString().replace(/[:.]/g, '-') + '-' + randomUUID().slice(0, 8);
  const reports = path.join(root, 'devops/local/ci/phase4-image-scans', runId);
  const cache = path.join(root, 'devops/local/ci/trivy-cache');
  const input = fs.mkdtempSync(path.join(os.tmpdir(), 'showtime-phase4-scan-'));
  fs.mkdirSync(reports, { recursive: true, mode: 0o700 });
  fs.mkdirSync(cache, { recursive: true, mode: 0o700 });
  const summary = {
    startedAt: new Date().toISOString(), sourceRevision: manifest.sourceRevision,
    platform: manifest.platform, manifestSha256: digest(manifestText),
    inputs: Object.fromEntries(['devops/scripts/scan-phase4-images.cjs', 'devops/scripts/scan-images.cjs',
      'devops/scanner/Dockerfile'].map(file => [file, digest(fs.readFileSync(path.join(root, file)))])),
    images: [], interrupted: false, cleanupExitCode: 0, passed: false,
  };
  let running;
  let activeContainer;
  const stop = () => { summary.interrupted = true; running?.kill('SIGTERM'); };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  function run(command, args, capture = false, cleanup = false) {
    if (summary.interrupted && !cleanup) throw new Error('Publication scan interrupted.');
    return new Promise((resolve, reject) => {
      let output = '';
      running = spawn(command, args, { cwd: root, stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit' });
      if (capture) running.stdout.on('data', chunk => { output += chunk; });
      running.once('error', reject);
      running.once('exit', code => resolve({ code: code ?? 1, output: output.trim() }));
    });
  }
  async function must(command, args, capture = false) {
    const result = await run(command, args, capture);
    assert.equal(result.code, 0, `${command} command failed; scan cannot pass.`);
    return result.output;
  }
  const inspectFormat = '{"imageId":{{json .Id}},"os":{{json .Os}},"arch":{{json .Architecture}},"revision":{{json (index .Config.Labels "org.opencontainers.image.revision")}}}';
  const inspect = async ref => JSON.parse(await must('docker', ['image', 'inspect', ref, '--format', inspectFormat], true));
  try {
    // Public source paths only; never read gcloud/Docker credentials or private settings.
    await must('git', ['cat-file', '-e', `${manifest.sourceRevision}^{commit}`]);
    await must('git', ['diff', '--quiet', manifest.sourceRevision, '--', ...sourcePaths]);
    const extra = await must('git', ['ls-files', '--others', '--exclude-standard', '--', ...sourcePaths], true);
    assert.equal(extra, '', 'Untracked runtime input; review source revision before scanning.');
    for (const image of manifest.images) validateIdentity(await inspect(image.tag), image, manifest);

    console.log('Scanning the three recorded linux/amd64 images; app images are not rebuilt.');
    await must('docker', ['buildx', 'build', '--pull', '--load', '-f', 'devops/scanner/Dockerfile',
      '-t', 'showtime-trivy:phase4', 'devops/scanner']);
    summary.scannerImageId = await must('docker', ['image', 'inspect', 'showtime-trivy:phase4', '--format', '{{.Id}}'], true);
    for (const image of manifest.images) {
      const archive = path.join(input, 'image.tar');
      try {
        console.log(`Scanning ${image.app}: ${image.imageId}`);
        // Save by immutable ID, so a concurrent tag replacement cannot change scan input.
        await must('docker', ['image', 'save', '--output', archive, image.imageId]);
        activeContainer = `showtime-phase4-scan-${randomUUID()}`;
        const scan = await run('docker', ['run', '--rm', '--name', activeContainer,
          '--mount', `type=bind,source=${input},target=/input,readonly`,
          '--mount', `type=bind,source=${reports},target=/reports`,
          '--mount', `type=bind,source=${cache},target=/cache`,
          summary.scannerImageId, 'image', '--input', '/input/image.tar', '--cache-dir', '/cache',
          '--scanners', 'vuln', '--severity', 'HIGH,CRITICAL', '--ignore-unfixed=false',
          '--ignorefile', '/dev/null', '--disable-telemetry', '--exit-code', '1',
          '--exit-on-eol', '1', '--timeout', '10m', '--format', 'json', '--output', `/reports/${image.app}.json`]);
        const file = path.join(reports, image.app + '.json');
        assert.ok(fs.existsSync(file), `${image.app}: scan report missing.`);
        const result = evaluatePinnedReport(JSON.parse(fs.readFileSync(file, 'utf8')), scan.code, image, manifest);
        summary.images.push({ ...image, ...result });
        console.log(`${result.passed ? 'PASS' : 'FAIL'}: ${image.app} — HIGH ${result.high}, CRITICAL ${result.critical}`);
        if (result.findings.length) console.table(result.findings.slice(0, 10));
      } catch (error) {
        summary.images.push({ ...image, passed: false, error: error.message });
        throw error;
      } finally {
        fs.rmSync(archive, { force: true });
      }
    }
    for (const image of manifest.images) validateIdentity(await inspect(image.tag), image, manifest);
    assert.equal(digest(fs.readFileSync(manifestFile, 'utf8')), summary.manifestSha256, 'Manifest changed during scan.');
    for (const [file, hash] of Object.entries(summary.inputs)) {
      assert.equal(digest(fs.readFileSync(path.join(root, file))), hash, 'Scan implementation changed during scan.');
    }
    summary.passed = !summary.interrupted && summary.images.length === 3 && summary.images.every(image => image.passed);
  } catch (error) {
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
    console.log('Publication scan reports:', path.relative(root, reports));
    console.log(summary.passed ? 'PASS: all three Phase 4 publication image scans.' : 'FAIL: Phase 4 publication scan gate.');
    process.exitCode = summary.passed ? 0 : 1;
  }
}

module.exports = { validateManifest, validateIdentity, evaluatePinnedReport };
if (require.main === module) main().catch(error => { console.error('Publication scan failed:', error.message); process.exitCode = 1; });
