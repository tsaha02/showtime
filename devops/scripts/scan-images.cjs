#!/usr/bin/env node
// Scan exported runtime images. No app containers, registry push or Docker socket mount.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { spawn } = require('node:child_process');
const root = path.resolve(__dirname, '../..');
const scanner = 'showtime-trivy:phase3';
const images = ['api', 'web', 'admin'];

function evaluateReport(report, code, needsNodePackages = false) {
  assert.ok(code === 0 || code === 1, 'Scanner execution failed.');
  assert.equal(report.ArtifactType, 'container_image', 'Expected an image scan report.');
  assert.ok(report.Metadata?.OS?.Family, 'Image OS was not detected.');
  assert.notEqual(report.Metadata.OS.EOSL, true, 'Image OS has reached end of life.');
  assert.ok(Array.isArray(report.Results), 'Scanner results are missing.');
  assert.ok(report.Results.some(result => result.Class === 'os-pkgs'), 'OS package scan is missing.');
  if (needsNodePackages) assert.ok(report.Results.some(result => result.Class === 'lang-pkgs'), 'API dependency scan is missing.');
  const findings = [];
  for (const result of report.Results) {
    assert.ok(result.Vulnerabilities === undefined || Array.isArray(result.Vulnerabilities), 'Invalid vulnerability results.');
    for (const item of result.Vulnerabilities || []) {
      if (['HIGH', 'CRITICAL'].includes(item.Severity)) findings.push({
        severity: item.Severity, id: item.VulnerabilityID, package: item.PkgName,
        installed: item.InstalledVersion, fixed: item.FixedVersion || 'not available',
      });
    }
  }
  // Findings still fail even if the scanner mistakenly returned zero.
  return { passed: code === 0 && findings.length === 0, findings,
    high: findings.filter(item => item.severity === 'HIGH').length,
    critical: findings.filter(item => item.severity === 'CRITICAL').length };
}

async function main() {
  const runId = new Date().toISOString().replace(/[:.]/g, '-') + '-' + randomUUID().slice(0, 8);
  const reports = path.join(root, 'devops/local/ci/image-scans', runId);
  const cache = path.join(root, 'devops/local/ci/trivy-cache');
  fs.mkdirSync(reports, { recursive: true, mode: 0o700 });
  fs.mkdirSync(cache, { recursive: true, mode: 0o700 });
  const input = fs.mkdtempSync(path.join(os.tmpdir(), 'showtime-image-scan-'));
  const summary = { startedAt: new Date().toISOString(), images: [], passed: false };
  let running;
  let cancelled = false;
  const stop = () => { cancelled = true; running?.kill('SIGTERM'); };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  function docker(args, capture = false) {
    if (cancelled) return Promise.reject(new Error('Image scan interrupted.'));
    return new Promise((resolve, reject) => {
      let output = '';
      running = spawn('docker', args, { cwd: root, stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit' });
      if (capture) running.stdout.on('data', chunk => { output += chunk; });
      running.once('error', reject);
      running.once('exit', code => resolve({ code: code ?? 1, output: output.trim() }));
    });
  }
  async function must(args, capture = false) {
    const result = await docker(args, capture);
    if (result.code !== 0) throw new Error('Docker build/export command failed; see output above.');
    return result.output;
  }
  try {
    console.log('Building the pinned scanner, then all three runtime images.');
    await must(['build', '--pull', '-f', 'devops/scanner/Dockerfile', '-t', scanner, 'devops/scanner']);
    summary.scannerImageId = await must(['image', 'inspect', '--format', '{{.Id}}', scanner], true);
    for (const app of images) {
      if (cancelled) break;
      const tag = `showtime-${app}:ci-scan`;
      try {
        console.log(`Building/scanning ${app}...`);
        await must(['build', '--pull', '--target', 'runtime', '-f', `apps/${app}/Dockerfile`, '-t', tag, '.']);
        const imageId = await must(['image', 'inspect', '--format', '{{.Id}}', tag], true);
        const archive = path.join(input, 'image.tar');
        await must(['image', 'save', '--output', archive, tag]);
        const scan = await docker(['run', '--rm',
          '--mount', `type=bind,source=${input},target=/input,readonly`,
          '--mount', `type=bind,source=${reports},target=/reports`,
          '--mount', `type=bind,source=${cache},target=/cache`,
          scanner, 'image', '--input', '/input/image.tar', '--cache-dir', '/cache',
          '--scanners', 'vuln', '--severity', 'HIGH,CRITICAL', '--ignore-unfixed=false',
          '--ignorefile', '/dev/null', '--disable-telemetry', '--exit-code', '1',
          '--exit-on-eol', '1', '--timeout', '10m', '--format', 'json', '--output', `/reports/${app}.json`]);
        const reportFile = path.join(reports, app + '.json');
        assert.ok(fs.existsSync(reportFile), 'Scan report missing; scan cannot pass.');
        const result = evaluateReport(JSON.parse(fs.readFileSync(reportFile, 'utf8')), scan.code, app === 'api');
        summary.images.push({ app, tag, imageId, ...result });
        console.log(`${result.passed ? 'PASS' : 'FAIL'}: ${app} image scan — HIGH ${result.high}, CRITICAL ${result.critical}`);
        if (result.findings.length) console.table(result.findings.slice(0, 10));
      } catch (error) {
        summary.images.push({ app, tag, passed: false, error: error.message });
        console.error(`FAIL: ${app}: ${error.message}`);
      } finally {
        fs.rmSync(path.join(input, 'image.tar'), { force: true });
      }
    }
    summary.passed = !cancelled && summary.images.length === images.length && summary.images.every(item => item.passed);
  } catch (error) {
    summary.error = error.message;
    console.error('FAIL:', error.message);
  } finally {
    summary.finishedAt = new Date().toISOString();
    fs.writeFileSync(path.join(reports, 'summary.json'), JSON.stringify(summary, null, 2) + '\n', { mode: 0o600 });
    fs.rmSync(input, { recursive: true, force: true });
    process.removeListener('SIGINT', stop);
    process.removeListener('SIGTERM', stop);
    console.log('Image scan reports:', path.relative(root, reports));
    console.log(summary.passed ? 'PASS: all three runtime image scans.' : 'FAIL: image scan gate; inspect the reports above.');
    process.exitCode = summary.passed ? 0 : 1;
  }
}

module.exports = { evaluateReport };
if (require.main === module) main().catch(error => { console.error('Image scan failed:', error.message); process.exitCode = 1; });
