const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { spawnSync } = require('node:child_process');
const manifest = require('../phase4-images.json');
const { validateBase, selectPlatformDigest, validateRemoteImage, validatePulledImage } = require('./verify-phase4-images.cjs');
const digest = character => 'sha256:' + character.repeat(64);
const type = 'application/vnd.oci.image.manifest.v1+json';
const indexType = 'application/vnd.oci.image.index.v1+json';

test('private base and platform selection reject wrong targets/ambiguous indexes', () => {
  validateBase('asia-south1-docker.pkg.dev/example-project/showtime');
  for (const base of ['', 'docker.io/example/showtime', 'asia-south1-docker.pkg.dev/example-project/another-repo']) {
    assert.throws(() => validateBase(base));
  }
  const descriptor = { digest: digest('1'), mediaType: type };
  assert.equal(selectPlatformDigest(descriptor, { schemaVersion: 2, mediaType: type }), digest('1'));
  const item = { digest: digest('2'), mediaType: type, platform: { os: 'linux', architecture: 'amd64' } };
  const list = { schemaVersion: 2, mediaType: indexType, manifests: [item, { ...item, platform: { os: 'linux', architecture: 'arm64' } }] };
  assert.equal(selectPlatformDigest({ ...descriptor, mediaType: indexType }, list), digest('2'));
  for (const manifests of [[], [item, item]]) {
    assert.throws(() => selectPlatformDigest({ ...descriptor, mediaType: indexType }, { ...list, manifests }));
  }
});

test('registry config identity and pulled platform/revision must match the scanned image', () => {
  const image = manifest.images[0];
  const raw = { schemaVersion: 2, mediaType: type, config: { digest: image.imageId }, layers: [{ digest: digest('a') }] };
  validateRemoteImage(raw, image);
  assert.throws(() => validateRemoteImage({ ...raw, config: { digest: digest('0') } }, image));
  assert.throws(() => validateRemoteImage({ ...raw, layers: [] }, image));
  const actual = { imageId: image.imageId, os: 'linux', arch: 'amd64', revision: manifest.sourceRevision };
  validatePulledImage(actual, image, manifest.sourceRevision);
  for (const patch of [{ imageId: digest('0') }, { arch: 'arm64' }, { revision: '0'.repeat(40) }]) {
    assert.throws(() => validatePulledImage({ ...actual, ...patch }, image, manifest.sourceRevision));
  }
});

test('remote/pull orchestration handles indexes, failures and private output safely', () => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'showtime-phase4-pull-test-'));
  const privateMarker = 'fictional-private-project';
  const privateBase = `asia-south1-docker.pkg.dev/${privateMarker}/showtime`;
  const emailMarker = 'fixture-private@example.invalid';
  const hash = value => createHash('sha256').update(value).digest('hex');
  try {
    fs.mkdirSync(path.join(fixture, 'devops/scripts'), { recursive: true });
    fs.mkdirSync(path.join(fixture, 'devops/scanner'));
    fs.mkdirSync(path.join(fixture, 'bin'));
    for (const file of ['verify-phase4-images.cjs', 'scan-phase4-images.cjs', 'scan-images.cjs']) {
      fs.copyFileSync(path.join(__dirname, file), path.join(fixture, 'devops/scripts', file));
    }
    fs.copyFileSync(path.join(__dirname, '../phase4-images.json'), path.join(fixture, 'devops/phase4-images.json'));
    fs.copyFileSync(path.join(__dirname, '../scanner/Dockerfile'), path.join(fixture, 'devops/scanner/Dockerfile'));
    const scanRun = '2026-12-09T18-22-55-787Z-e3850eea';
    const scanDir = path.join(fixture, 'devops/local/ci/phase4-image-scans', scanRun);
    fs.mkdirSync(scanDir, { recursive: true });
    const summary = { passed: true, interrupted: false, cleanupExitCode: 0,
      sourceRevision: manifest.sourceRevision, platform: manifest.platform,
      manifestSha256: hash(fs.readFileSync(path.join(fixture, 'devops/phase4-images.json'))),
      images: manifest.images.map(i => ({ ...i, passed: true, high: 0, critical: 0 })),
      inputs: Object.fromEntries(['devops/scripts/scan-phase4-images.cjs', 'devops/scripts/scan-images.cjs',
        'devops/scanner/Dockerfile'].map(file => [file, hash(fs.readFileSync(path.join(fixture, file)))])),
    };
    for (const image of manifest.images) {
      const report = { ArtifactType: 'container_image', Metadata: { ImageID: image.imageId,
        ImageConfig: { os: 'linux', architecture: 'amd64' }, OS: { Family: 'alpine' } },
      Results: [{ Class: 'os-pkgs' }, ...(image.app === 'api' ? [{ Class: 'lang-pkgs' }] : [])] };
      fs.writeFileSync(path.join(scanDir, image.app + '.json'), JSON.stringify(report));
    }
    const fake = `#!/usr/bin/env node
const fs=require('node:fs'),path=require('node:path');
if(path.basename(process.argv[1])!=='docker')process.exit(98);
const a=process.argv.slice(2),mode=process.env.SHOWTIME_FIXTURE_MODE,root=process.cwd();
fs.appendFileSync(path.join(root,'trace.jsonl'),JSON.stringify(a)+'\\n');
const m=require(path.join(root,'devops/phase4-images.json'));
const ref=a.find(v=>v.includes('-docker.pkg.dev/'))||'';
const app=(ref.match(/\\/(api|web|admin)(?=[:@])/)||[])[1];
const image=m.images.find(i=>i.app===app);if(!image)process.exit(97);
const n=m.images.indexOf(image),D=c=>'sha256:'+c.repeat(64),top=D(String(n+1)),child=D(String(n+4));
const t='application/vnd.oci.image.manifest.v1+json',it='application/vnd.oci.image.index.v1+json';
if(a[0]==='buildx'&&a[1]==='imagetools'&&a[2]==='inspect'){
 if(!a.includes('--raw')){
  const p=path.join(root,'counts.json'),counts=fs.existsSync(p)?JSON.parse(fs.readFileSync(p)):{};
  counts[app]=(counts[app]||0)+1;fs.writeFileSync(p,JSON.stringify(counts));
  console.log(JSON.stringify({schemaVersion:2,mediaType:mode==='single'?t:it,
  digest:mode==='tag-moved'&&counts[app]>1?D('9'):top}));process.exit(0);
 }
 if(mode==='invalid-json'){console.log('private output: '+ref);process.exit(0);}
 if(mode!=='single'&&ref.endsWith('@'+top)){
  console.log(JSON.stringify({schemaVersion:2,mediaType:it,annotations:{private:ref},manifests:[
  {mediaType:t,digest:child,platform:{os:'linux',architecture:mode==='no-platform'?'arm64':'amd64'}},
  {mediaType:t,digest:D('e'),platform:{os:'unknown',architecture:'unknown'}}]}));process.exit(0);
 }
 console.log(JSON.stringify({schemaVersion:2,mediaType:t,config:{digest:mode==='wrong-config'?D('0'):image.imageId},layers:[{digest:D('a')}]}));process.exit(0);
}
if(a[0]==='pull'){
 if(mode==='pull-error'){console.error('denied: '+ref+' fixture-private@example.invalid');process.exit(1);}
 console.log('private pull URL: '+ref);process.exit(0);
}
if(a[0]==='image'&&a[1]==='inspect'){
 console.log(JSON.stringify({imageId:image.imageId,os:'linux',arch:mode==='wrong-platform'?'arm64':'amd64',
 revision:mode==='wrong-revision'?'0'.repeat(40):m.sourceRevision}));process.exit(0);
}
process.exit(96);
`;
    for (const binary of ['docker', 'gcloud']) fs.writeFileSync(path.join(fixture, 'bin', binary), fake, { mode: 0o700 });
    const modes = ['index', 'single', 'wrong-config', 'no-platform', 'wrong-platform', 'wrong-revision', 'tag-moved', 'invalid-json', 'pull-error', 'scan-failed'];
    for (const mode of modes) {
      fs.rmSync(path.join(fixture, 'devops/local/ci/phase4-pull-checks'), { recursive: true, force: true });
      fs.rmSync(path.join(fixture, 'counts.json'), { force: true });
      fs.writeFileSync(path.join(fixture, 'trace.jsonl'), '');
      fs.writeFileSync(path.join(scanDir, 'summary.json'), JSON.stringify({ ...summary, passed: mode !== 'scan-failed' }));
      const result = spawnSync(process.execPath, [path.join(fixture, 'devops/scripts/verify-phase4-images.cjs'), privateBase], {
        cwd: fixture, encoding: 'utf8', timeout: 30000,
        env: { ...process.env, PATH: path.join(fixture, 'bin') + path.delimiter + process.env.PATH, SHOWTIME_FIXTURE_MODE: mode },
      });
      assert.ifError(result.error);
      const shouldPass = ['index', 'single'].includes(mode);
      assert.equal(result.status, shouldPass ? 0 : 1, mode + ': ' + result.stderr);
      const outputDir = path.join(fixture, 'devops/local/ci/phase4-pull-checks');
      let receiptText = '';
      if (fs.existsSync(outputDir)) {
        receiptText = fs.readFileSync(path.join(outputDir, fs.readdirSync(outputDir)[0], 'summary.json'), 'utf8');
        const receipt = JSON.parse(receiptText);
        assert.equal(receipt.passed, shouldPass, mode);
        if (shouldPass) {
          assert.equal(receipt.images.length, 3);
          for (const image of receipt.images) {
            assert.equal(image.pulledImageId, manifest.images.find(i => i.app === image.app).imageId);
            assert.notEqual(image.registryDigest, image.pulledImageId, 'manifest/config digests are distinct');
          }
        }
      }
      const exposed = result.stdout + result.stderr + receiptText;
      for (const marker of [privateMarker, emailMarker, privateBase]) assert.equal(exposed.includes(marker), false, mode + ': private value leaked');
      const calls = fs.readFileSync(path.join(fixture, 'trace.jsonl'), 'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
      if (mode === 'scan-failed') assert.equal(calls.length, 0, 'failed scan must stop all registry/Docker operations');
      for (const args of calls) {
        assert.ok(['buildx', 'pull', 'image'].includes(args[0]), 'unexpected mutation');
        if (args[0] === 'pull') {
          assert.deepEqual(args.slice(0, 3), ['pull', '--platform', 'linux/amd64']);
          assert.ok(args[3].includes('@sha256:'), 'pull must be digest-pinned');
        }
      }
    }
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true });
  }
});
