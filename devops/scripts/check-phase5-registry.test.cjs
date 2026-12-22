const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const receipt = require('../phase4-verification.json').images.find(i => i.app === 'api');
const script = path.join(__dirname, 'check-phase5-registry.sh');

function check(id, platform) {
  return spawnSync('bash', ['-c', 'source "$1"; validate_api_identity "$2" "$3"',
    'identity-test', script, id, platform], { encoding: 'utf8' }).status;
}
test('accepts classic Docker config ID from the frozen receipt', () => {
  assert.equal(check(receipt.sourceImageId, 'linux/amd64'), 0);
});
test('accepts containerd manifest ID from the same frozen receipt', () => {
  assert.equal(check(receipt.platformManifestDigest, 'linux/amd64'), 0);
});
test('rejects unrelated image identity even with the correct platform', () => {
  assert.notEqual(check('sha256:' + '0'.repeat(64), 'linux/amd64'), 0);
});
test('rejects wrong platform even for either recognized identity', () => {
  for (const id of [receipt.sourceImageId, receipt.platformManifestDigest]) {
    assert.notEqual(check(id, 'linux/arm64'), 0);
  }
});

const tools = require('../phase5-tools-verification.json');
function checkTools(id, platform) {
  return spawnSync('bash', ['-c', 'source "$1"; validate_tools_identity "$2" "$3"',
    'tools-identity-test', script, id, platform], { encoding: 'utf8' }).status;
}
test('accepts tools config and manifest IDs from the reviewed publication', () => {
  for (const id of [tools.configDigest, tools.platformManifestDigest]) {
    assert.equal(checkTools(id, 'linux/amd64'), 0);
  }
});
test('rejects an API image as the tools image', () => {
  assert.notEqual(checkTools(receipt.platformManifestDigest, 'linux/amd64'), 0);
});
test('rejects tools on another platform', () => {
  assert.notEqual(checkTools(tools.platformManifestDigest, 'linux/arm64'), 0);
});

function readReference(mode, input) {
  return spawnSync('bash', ['-c',
    'source "$1"; read_image_reference "$2"; printf "%s" "$image"',
    'stdin-regression', script, mode], { input, encoding: 'utf8' });
}
test('tools stdin is read before derivation for both tagged and digest API input', () => {
  const base = 'asia-south1-docker.pkg.dev/example-demo/showtime/';
  for (const ref of [base + 'api:demo', base + 'api@' + receipt.platformManifestDigest]) {
    const result = readReference('--pull-tools', ref + '\n');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, base + 'api-tools@' + tools.platformManifestDigest);
  }
});
test('missing tools stdin reports a clear error instead of unbound variable', () => {
  const result = readReference('--pull-tools', '');
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Image reference missing/);
  assert.doesNotMatch(result.stderr, /unbound variable/);
});
test('tools derivation rejects another package; API mode preserves its input', () => {
  const ref = 'asia-south1-docker.pkg.dev/example-demo/showtime/web:demo';
  assert.notEqual(readReference('--pull-tools', ref + '\n').status, 0);
  const result = readReference('--pull-api', ref + '\n');
  assert.equal(result.status, 0);
  assert.equal(result.stdout, ref);
});
