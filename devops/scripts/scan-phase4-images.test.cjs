const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const manifest = require('../phase4-images.json');
const { validateManifest, validateIdentity, evaluatePinnedReport } = require('./scan-phase4-images.cjs');
const clone = value => JSON.parse(JSON.stringify(value));
const image = manifest.images[0];
const validReport = () => ({ ArtifactType: 'container_image', Metadata: {
  ImageID: image.imageId, ImageConfig: { os: 'linux', architecture: 'amd64' },
  OS: { Family: 'alpine', EOSL: false },
}, Results: [{ Class: 'os-pkgs' }, { Class: 'lang-pkgs' }] });

test('manifest guards reject missing images, duplicate IDs, unexpected tag and platform', () => {
  validateManifest(manifest);
  for (const mutate of [m => m.images.pop(), m => { m.images[1].imageId = image.imageId; },
    m => { m.images[0].tag = 'showtime-api:phase2'; }, m => { m.platform = 'linux/arm64'; }]) {
    const m = clone(manifest); mutate(m); assert.throws(() => validateManifest(m));
  }
});

test('local identity must match pinned ID, target platform and code revision', () => {
  const actual = { imageId: image.imageId, os: 'linux', arch: 'amd64', revision: manifest.sourceRevision };
  validateIdentity(actual, image, manifest);
  for (const patch of [{ imageId: 'sha256:' + '0'.repeat(64) }, { arch: 'arm64' }, { revision: '0'.repeat(40) }]) {
    assert.throws(() => validateIdentity({ ...actual, ...patch }, image, manifest));
  }
});

test('scan output must identify the actual pinned platform/image', () => {
  assert.equal(evaluatePinnedReport(validReport(), 0, image, manifest).passed, true);
  for (const mutate of [r => { delete r.Metadata.ImageID; },
    r => { r.Metadata.ImageID = 'sha256:' + '0'.repeat(64); },
    r => { r.Metadata.ImageConfig.architecture = 'arm64'; }]) {
    const r = validReport(); mutate(r); assert.throws(() => evaluatePinnedReport(r, 0, image, manifest));
  }
});

test('security failures, missing coverage and end-of-life remain fail closed', () => {
  for (const severity of ['HIGH', 'CRITICAL']) {
    const r = validReport(); r.Results[0].Vulnerabilities = [{ Severity: severity, VulnerabilityID: 'test', PkgName: 'test' }];
    assert.equal(evaluatePinnedReport(r, 0, image, manifest).passed, false, 'findings block even scanner exit 0');
  }
  assert.equal(evaluatePinnedReport(validReport(), 1, image, manifest).passed, false);
  assert.throws(() => evaluatePinnedReport(validReport(), 2, image, manifest));
  for (const mutate of [r => { r.Metadata.OS.EOSL = true; },
    r => { r.Results = [{ Class: 'os-pkgs' }]; }, r => { r.Results = [{ Class: 'lang-pkgs' }]; }]) {
    const r = validReport(); mutate(r); assert.throws(() => evaluatePinnedReport(r, 0, image, manifest));
  }
});

// Run orchestration only in a disposable fixture with fake Docker/Git binaries.
// Synthetic passing reports never enter the real devops/local report directory.
test('orchestration exports pinned IDs, limits mounts and propagates failures', () => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'showtime-phase4-tools-test-'));
  try {
    fs.mkdirSync(path.join(fixture, 'devops/scripts'), { recursive: true });
    fs.mkdirSync(path.join(fixture, 'devops/scanner'));
    fs.mkdirSync(path.join(fixture, 'bin'));
    for (const file of ['scan-phase4-images.cjs', 'scan-images.cjs']) {
      fs.copyFileSync(path.join(__dirname, file), path.join(fixture, 'devops/scripts', file));
    }
    fs.copyFileSync(path.join(__dirname, '../phase4-images.json'), path.join(fixture, 'devops/phase4-images.json'));
    fs.copyFileSync(path.join(__dirname, '../scanner/Dockerfile'), path.join(fixture, 'devops/scanner/Dockerfile'));
    const fake = `#!/usr/bin/env node
const fs=require('node:fs'),path=require('node:path');
const args=process.argv.slice(2), mode=process.env.SHOWTIME_FIXTURE_MODE;
const root=process.cwd(), manifest=require(path.join(root,'devops/phase4-images.json'));
if(path.basename(process.argv[1])==='git')process.exit(mode==='source-drift'&&args[0]==='diff'?1:0);
fs.appendFileSync(path.join(root,'trace.jsonl'),JSON.stringify(args)+'\\n');
const scanner='sha256:'+'f'.repeat(64);
if(args[0]==='image'&&args[1]==='inspect'){
 if(args[2]==='showtime-trivy:phase4'){console.log(scanner);process.exit(0);}
 const image=manifest.images.find(i=>i.tag===args[2]||i.imageId===args[2]);
 if(!image)process.exit(2);
 console.log(JSON.stringify({imageId:mode==='tag-drift'?'sha256:'+'0'.repeat(64):image.imageId,
 os:'linux',arch:'amd64',revision:manifest.sourceRevision}));process.exit(0);
}
if(args[0]==='buildx'&&args[1]==='build')process.exit(args.includes('devops/scanner/Dockerfile')&&args.includes('--load')?0:99);
if(args[0]==='image'&&args[1]==='save'){
 fs.writeFileSync(args[3],args[4]);process.exit(0);
}
if(args[0]==='run'){
 const mounts=args.filter(a=>a.startsWith('type=bind,'));
 const source=target=>mounts.find(a=>a.includes('target='+target)).match(/source=([^,]+)/)[1];
 const id=fs.readFileSync(path.join(source('/input'),'image.tar'),'utf8');
 const image=manifest.images.find(i=>i.imageId===id);if(!image||!args.includes(scanner))process.exit(99);
 const r={ArtifactType:'container_image',Metadata:{ImageID:mode==='report-mismatch'?'sha256:'+'0'.repeat(64):id,
 ImageConfig:{os:'linux',architecture:'amd64'},OS:{Family:'alpine',EOSL:false}},Results:[{Class:'os-pkgs'}]};
 if(image.app==='api')r.Results.push({Class:'lang-pkgs'});
 if(mode==='high')r.Results[0].Vulnerabilities=[{Severity:'HIGH',VulnerabilityID:'fixture',PkgName:'fixture'}];
 if(mode!=='missing-report')fs.writeFileSync(path.join(source('/reports'),image.app+'.json'),JSON.stringify(r));
 process.exit(mode==='scanner-error'?2:0);
}
if(args[0]==='ps')process.exit(mode==='cleanup-error'?1:0);
process.exit(98);
`;
    for (const binary of ['docker', 'git']) fs.writeFileSync(path.join(fixture, 'bin', binary), fake, { mode: 0o700 });
    for (const mode of ['pass', 'source-drift', 'tag-drift', 'report-mismatch', 'missing-report', 'high', 'scanner-error', 'cleanup-error']) {
      fs.rmSync(path.join(fixture, 'devops/local'), { recursive: true, force: true });
      fs.writeFileSync(path.join(fixture, 'trace.jsonl'), '');
      const result = spawnSync(process.execPath, [path.join(fixture, 'devops/scripts/scan-phase4-images.cjs')], {
        cwd: fixture, encoding: 'utf8', timeout: 30000,
        env: { ...process.env, PATH: path.join(fixture, 'bin') + path.delimiter + process.env.PATH, SHOWTIME_FIXTURE_MODE: mode },
      });
      assert.ifError(result.error);
      const scans = path.join(fixture, 'devops/local/ci/phase4-image-scans');
      const summary = JSON.parse(fs.readFileSync(path.join(scans, fs.readdirSync(scans)[0], 'summary.json')));
      assert.equal(result.status, mode === 'pass' ? 0 : 1, mode + ': ' + result.stderr);
      assert.equal(summary.passed, mode === 'pass', mode);
      const calls = fs.readFileSync(path.join(fixture, 'trace.jsonl'), 'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
      if (mode === 'source-drift') assert.equal(calls.length, 0, 'source drift must stop before Docker');
      if (mode === 'tag-drift') assert.equal(calls.some(a => ['build', 'buildx', 'run'].includes(a[0])), false);
      if (mode === 'pass') {
        assert.deepEqual(calls.filter(a => a[0] === 'image' && a[1] === 'save').map(a => a[4]), manifest.images.map(i => i.imageId));
        assert.equal(calls.filter(a => a[0] === 'buildx').length, 1, 'only scanner is built');
        assert.equal(summary.images.length, 3);
      }
      for (const args of calls) {
        assert.equal(args.includes('push'), false);
        assert.equal(args.some(a => a.includes('docker.sock')), false);
        for (const mount of args.filter(a => a.startsWith('type=bind,'))) {
          assert.ok(['/input,readonly', '/reports', '/cache'].some(t => mount.endsWith('target=' + t)), 'unexpected scanner mount');
        }
      }
    }
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true });
  }
});
