#!/usr/bin/env node
// Learner-run remote inspection/pull. The private registry base is never logged or saved.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');
const { spawn } = require('node:child_process');
const { validateManifest, evaluatePinnedReport } = require('./scan-phase4-images.cjs');
const root = path.resolve(__dirname, '../..');
const hash = value => createHash('sha256').update(value).digest('hex');
const isDigest = value => typeof value === 'string' && /^sha256:[a-f0-9]{64}$/.test(value);
const imageTypes = new Set(['application/vnd.oci.image.manifest.v1+json', 'application/vnd.docker.distribution.manifest.v2+json']);
const indexTypes = new Set(['application/vnd.oci.image.index.v1+json', 'application/vnd.docker.distribution.manifest.list.v2+json']);

function validateBase(value) {
  if (typeof value !== 'string' || !/^asia-south1-docker\.pkg\.dev\/[a-z][a-z0-9-]{4,28}[a-z0-9]\/showtime$/.test(value)) {
    throw new Error('Supply the prepared private Mumbai/showtime registry base as one argument; keep its value local.');
  }
}

function selectPlatformDigest(descriptor, manifest) {
  if (manifest.schemaVersion !== 2 || !isDigest(descriptor.digest)) throw new Error('Invalid registry manifest descriptor.');
  if (imageTypes.has(descriptor.mediaType)) {
    if (!imageTypes.has(manifest.mediaType)) throw new Error('Registry manifest type mismatch.');
    return descriptor.digest;
  }
  if (!indexTypes.has(descriptor.mediaType) || !indexTypes.has(manifest.mediaType) || !Array.isArray(manifest.manifests)) {
    throw new Error('Unsupported registry manifest/index.');
  }
  const candidates = manifest.manifests.filter(item => item.platform?.os === 'linux' && item.platform?.architecture === 'amd64');
  if (candidates.length !== 1 || !isDigest(candidates[0].digest) || !imageTypes.has(candidates[0].mediaType)) {
    throw new Error('Registry index must contain one unambiguous linux/amd64 image.');
  }
  return candidates[0].digest;
}

function validateRemoteImage(manifest, expected) {
  if (manifest.schemaVersion !== 2 || !imageTypes.has(manifest.mediaType) || manifest.config?.digest !== expected.imageId ||
      !Array.isArray(manifest.layers) || manifest.layers.length === 0 || manifest.layers.some(layer => !isDigest(layer.digest))) {
    throw new Error(`${expected.app}: registry image configuration does not match the scanned image.`);
  }
}

function validatePulledImage(actual, expected, revision) {
  if (actual.imageId !== expected.imageId || actual.os !== 'linux' || actual.arch !== 'amd64' || actual.revision !== revision) {
    throw new Error(`${expected.app}: pulled ID/platform/revision does not match the scanned image.`);
  }
}

function latestScan(manifest, manifestHash) {
  const base = path.join(root, 'devops/local/ci/phase4-image-scans');
  const dirs = fs.readdirSync(base, { withFileTypes: true }).filter(item => item.isDirectory() &&
    /^\d{4}-\d{2}-\d{2}T[\d-]+Z-[a-f0-9]{8}$/.test(item.name)).map(item => item.name).sort();
  if (!dirs.length) throw new Error('No actual publication scan receipt found.');
  const run = dirs.at(-1);
  const summary = JSON.parse(fs.readFileSync(path.join(base, run, 'summary.json')));
  assert.equal(summary.passed, true, 'Latest publication scan must pass; do not fall back to an older result.');
  assert.equal(summary.interrupted, false, 'Scan was interrupted.');
  assert.equal(summary.cleanupExitCode, 0, 'Scan cleanup failed.');
  assert.equal(summary.manifestSha256, manifestHash, 'Image manifest changed after scan.');
  assert.equal(summary.sourceRevision, manifest.sourceRevision, 'Scan source revision mismatch.');
  assert.equal(summary.platform, manifest.platform, 'Scan platform mismatch.');
  assert.equal(summary.images?.length, 3, 'Scan must cover all three images.');
  const files = ['devops/scripts/scan-phase4-images.cjs', 'devops/scripts/scan-images.cjs', 'devops/scanner/Dockerfile'];
  assert.deepEqual(Object.keys(summary.inputs || {}).sort(), [...files].sort(), 'Unexpected scan-tool receipt inputs.');
  for (const file of files) assert.equal(hash(fs.readFileSync(path.join(root, file))), summary.inputs[file], 'Scan tool changed.');
  for (const image of manifest.images) {
    const saved = summary.images.find(item => item.app === image.app);
    assert.ok(saved?.passed && saved.imageId === image.imageId && saved.high === 0 && saved.critical === 0, 'Scan receipt mismatch.');
    const report = JSON.parse(fs.readFileSync(path.join(base, run, image.app + '.json')));
    assert.equal(evaluatePinnedReport(report, 0, image, manifest).passed, true, 'Publication report no longer passes.');
  }
  return run;
}

async function main() {
  if (process.argv.length !== 3) throw new Error('Pass the private registry-base variable as one argument.');
  const privateBase = process.argv[2];
  validateBase(privateBase);
  const manifestFile = path.join(root, 'devops/phase4-images.json');
  const manifestText = fs.readFileSync(manifestFile, 'utf8');
  const manifest = JSON.parse(manifestText);
  validateManifest(manifest);
  const scanRun = latestScan(manifest, hash(manifestText));
  const runId = new Date().toISOString().replace(/[:.]/g, '-') + '-' + randomUUID().slice(0, 8);
  const directory = path.join(root, 'devops/local/ci/phase4-pull-checks', runId);
  fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
  const receipt = { startedAt: new Date().toISOString(), sourceRevision: manifest.sourceRevision,
    platform: manifest.platform, registryRegion: 'asia-south1', repository: 'showtime',
    manifestSha256: hash(manifestText), scanRun, verificationToolSha256: hash(fs.readFileSync(__filename)),
    method: 'Remote manifest inspection and digest-pinned platform pull; local layer reuse permitted.',
    images: [], interrupted: false, passed: false };
  let running;
  const stop = () => { receipt.interrupted = true; running?.kill('SIGTERM'); };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  function docker(args, step) {
    if (receipt.interrupted) throw new Error('Verification interrupted.');
    return new Promise((resolve, reject) => {
      let stdout = '', stderr = '';
      running = spawn('docker', args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
      running.stdout.on('data', chunk => { stdout += chunk; });
      running.stderr.on('data', chunk => { stderr += chunk; });
      running.once('error', () => reject(new Error(`${step}: could not start Docker.`)));
      running.once('exit', code => {
        if (code === 0) return resolve(stdout);
        // Raw Docker output can contain private URLs/accounts. Never log/save it.
        const reason = /unauthenticated|unauthorized|denied|permission/i.test(stderr) ? 'authentication/permission' :
          /not found|manifest unknown|name unknown/i.test(stderr) ? 'image/version not found' : 'Docker/network failure';
        reject(new Error(`${step}: ${reason}; inspect privately and share only a redacted error if needed.`));
      });
    });
  }
  const parse = (value, step) => {
    try { return JSON.parse(value); } catch { throw new Error(`${step}: invalid JSON; private output suppressed.`); }
  };
  const describe = async (ref, app) => parse(await docker(['buildx', 'imagetools', 'inspect', ref,
    '--format', '{{json .Manifest}}'], `${app} registry lookup`), `${app} descriptor`);
  const raw = async (ref, app) => parse(await docker(['buildx', 'imagetools', 'inspect', ref, '--raw'],
    `${app} registry manifest`), `${app} manifest`);
  try {
    for (const expected of manifest.images) {
      console.log(`Verifying ${expected.app} in the private registry...`);
      const repository = `${privateBase}/${expected.app}`;
      const tag = `${repository}:${manifest.sourceRevision}`;
      const descriptor = await describe(tag, expected.app);
      if (!isDigest(descriptor.digest)) throw new Error(`${expected.app}: missing registry digest.`);
      const top = await raw(`${repository}@${descriptor.digest}`, expected.app);
      const platformDigest = selectPlatformDigest(descriptor, top);
      const platformManifest = platformDigest === descriptor.digest ? top : await raw(`${repository}@${platformDigest}`, expected.app);
      validateRemoteImage(platformManifest, expected);
      const pinnedRef = `${repository}@${platformDigest}`;
      await docker(['pull', '--platform', 'linux/amd64', pinnedRef], `${expected.app} digest-pinned pull`);
      const format = '{"imageId":{{json .Id}},"os":{{json .Os}},"arch":{{json .Architecture}},"revision":{{json (index .Config.Labels "org.opencontainers.image.revision")}}}';
      const actual = parse(await docker(['image', 'inspect', pinnedRef, '--format', format], `${expected.app} local identity`), `${expected.app} identity`);
      validatePulledImage(actual, expected, manifest.sourceRevision);
      const after = await describe(tag, expected.app);
      if (after.digest !== descriptor.digest) throw new Error(`${expected.app}: registry tag changed during verification.`);
      receipt.images.push({ app: expected.app, sourceImageId: expected.imageId, pulledImageId: actual.imageId,
        registryDigest: descriptor.digest, platformManifestDigest: platformDigest,
        platform: manifest.platform, sourceRevision: manifest.sourceRevision, passed: true });
      console.log(`PASS: ${expected.app} — scanned ID, linux/amd64 and code revision match.`);
    }
    if (hash(fs.readFileSync(manifestFile, 'utf8')) !== receipt.manifestSha256 ||
        hash(fs.readFileSync(__filename)) !== receipt.verificationToolSha256) throw new Error('Verification inputs changed during the run.');
    latestScan(manifest, receipt.manifestSha256);
    receipt.passed = !receipt.interrupted && receipt.images.length === 3;
  } catch (error) {
    // All remote values are validated with fixed messages; no raw remote document is printed.
    receipt.error = error.message;
    console.error('FAIL:', error.message);
  } finally {
    receipt.passed = receipt.passed && !receipt.interrupted;
    receipt.finishedAt = new Date().toISOString();
    fs.writeFileSync(path.join(directory, 'summary.json'), JSON.stringify(receipt, null, 2) + '\n', { mode: 0o600 });
    process.removeListener('SIGINT', stop);
    process.removeListener('SIGTERM', stop);
    console.log('Pull verification receipt:', path.relative(root, directory));
    console.log(receipt.passed ? 'PASS: all three Phase 4 registry/pull identity checks.' : 'FAIL: Phase 4 registry/pull identity checks.');
    process.exitCode = receipt.passed ? 0 : 1;
  }
}

module.exports = { validateBase, selectPlatformDigest, validateRemoteImage, validatePulledImage };
if (require.main === module) main().catch(() => {
  console.error('Verification could not start. Check the private registry-base argument and latest actual scan receipt locally.');
  process.exitCode = 1;
});
