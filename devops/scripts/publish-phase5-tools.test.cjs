const { test } = require('node:test');
const assert = require('node:assert/strict');
const { repositoryFromApi, validateScan, inputFiles } = require('./publish-phase5-tools.cjs');
const digest = 'sha256:' + '1'.repeat(64);
const inputs = Object.fromEntries(inputFiles.map(file => [file, 'example-hash']));
const summary = () => ({ passed: true, interrupted: false, cleanupExitCode: 0,
  tag: 'showtime-api-tools:phase5-amd64', platform: 'linux/amd64', imageId: digest,
  configDigest: digest, high: 0, critical: 0, inputs: { ...inputs } });
const report = () => ({ ArtifactType: 'container_image', Metadata: { ImageID: digest,
  ImageConfig: { os: 'linux', architecture: 'amd64' }, OS: { Family: 'alpine', EOSL: false } },
  Results: [{ Class: 'os-pkgs' }, { Class: 'lang-pkgs' }] });

test('uses existing Mumbai repository for API-tools destination', () => {
  const base = 'asia-south1-docker.pkg.dev/example-demo/showtime/';
  for (const ref of [base + 'api:source-tag', base + 'api@' + digest]) {
    assert.equal(repositoryFromApi(ref), base + 'api-tools');
  }
});
test('rejects missing/foreign/private reference without echoing it', () => {
  for (const value of ['', 'private-example', 'evil.example/api:tag']) {
    assert.throws(() => repositoryFromApi(value), error => !value || !error.message.includes(value));
  }
});
test('accepts a complete clean unchanged scan', () => {
  assert.doesNotThrow(() => validateScan(summary(), report(), inputs));
});
test('failed/interrupted/unclean latest receipt blocks publication', () => {
  for (const patch of [{ passed: false }, { interrupted: true }, { cleanupExitCode: 1 },
    { high: 1 }, { critical: 1 }]) {
    assert.throws(() => validateScan({ ...summary(), ...patch }, report(), inputs));
  }
});
test('changed or unexpected scan inputs block publication', () => {
  assert.throws(() => validateScan(summary(), report(), { ...inputs, 'package.json': 'changed' }));
  const invalid = summary(); invalid.inputs['unexpected-file'] = 'hash';
  assert.throws(() => validateScan(invalid, report(), inputs));
});
test('report findings and mismatched config block a fabricated passing summary', () => {
  const high = report(); high.Results[1].Vulnerabilities = [{ Severity: 'CRITICAL', PkgName: 'test' }];
  assert.throws(() => validateScan(summary(), high, inputs));
  const wrong = report(); wrong.Metadata.ImageID = 'sha256:' + '2'.repeat(64);
  assert.throws(() => validateScan(summary(), wrong, inputs));
});
