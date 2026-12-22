const { test } = require('node:test');
const assert = require('node:assert/strict');
const { evaluateToolingReport } = require('./scan-phase5-tools.cjs');
const id = 'sha256:' + '1'.repeat(64);
const report = () => ({ ArtifactType: 'container_image', Metadata: {
  ImageID: id, ImageConfig: { os: 'linux', architecture: 'amd64' },
  OS: { Family: 'alpine', EOSL: false },
}, Results: [{ Class: 'os-pkgs' }, { Class: 'lang-pkgs' }] });

test('passes only successful matching OS and dependency scan', () => {
  assert.equal(evaluateToolingReport(report(), 0, id).passed, true);
});
test('rejects another image config or platform', () => {
  const other = report(); other.Metadata.ImageID = 'sha256:' + '2'.repeat(64);
  assert.throws(() => evaluateToolingReport(other, 0, id));
  const arm = report(); arm.Metadata.ImageConfig.architecture = 'arm64';
  assert.throws(() => evaluateToolingReport(arm, 0, id));
});
test('findings fail even when scanner exit code is zero', () => {
  const high = report(); high.Results[0].Vulnerabilities = [{ Severity: 'HIGH', VulnerabilityID: 'test', PkgName: 'test' }];
  assert.equal(evaluateToolingReport(high, 0, id).passed, false);
});
test('missing dependency coverage and EOL OS block passing', () => {
  const missing = report(); missing.Results.pop();
  assert.throws(() => evaluateToolingReport(missing, 0, id));
  const eol = report(); eol.Metadata.OS.EOSL = true;
  assert.throws(() => evaluateToolingReport(eol, 0, id));
});
test('scanner failure never becomes a pass', () => {
  assert.equal(evaluateToolingReport(report(), 1, id).passed, false);
  assert.throws(() => evaluateToolingReport(report(), 2, id));
});
