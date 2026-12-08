#!/usr/bin/env node
// Read-only HTTP checks for the learner's two running local frontend containers.
// Uses Node's built-in fetch; reads no private settings and changes no app data.
const assert = require('node:assert/strict');

async function request(url, options = {}) {
  return fetch(url, { ...options, signal: AbortSignal.timeout(8000) });
}

async function check(name, origin) {
  const home = await request(origin);
  assert.equal(home.status, 200, 'Homepage must return HTTP 200');
  assert.match(home.headers.get('content-type') || '', /text\/html/i,
    'Homepage must return HTML');
  assert.match(home.headers.get('cache-control') || '', /\bno-cache\b/i,
    'HTML must be revalidated instead of using stale build references');
  const html = await home.text();

  const login = await request(`${origin}/login`);
  assert.equal(login.status, 200, 'Direct /login request must return HTTP 200');
  assert.equal(await login.text(), html, '/login must serve the React entry HTML');
  console.log(`${name}: HTML cache and /login fallback OK`);

  const match = html.match(/(?:src|href)="(\/assets\/[^"?#]+\.js)"/);
  assert.ok(match, 'Built HTML must reference a JavaScript asset');
  const asset = await request(new URL(match[1], origin), {
    headers: { 'Accept-Encoding': 'gzip' },
  });
  assert.equal(asset.status, 200, 'JavaScript asset must return HTTP 200');
  assert.match(asset.headers.get('content-type') || '', /javascript/i,
    'JavaScript URL must return JavaScript, not fallback HTML');
  const cache = asset.headers.get('cache-control') || '';
  assert.match(cache, /\bmax-age=31536000\b/, 'Built assets need long cache lifetime');
  assert.match(cache, /\bimmutable\b/i, 'Content-named assets must be immutable');
  assert.equal(asset.headers.get('content-encoding'), 'gzip',
    'JavaScript asset must be gzip-compressed when requested');
  assert.match(asset.headers.get('vary') || '', /accept-encoding/i,
    'Caches must distinguish compressed and uncompressed responses');
  // fetch decodes gzip automatically; consuming it also checks response integrity.
  assert.ok((await asset.arrayBuffer()).byteLength > 0, 'Asset must not be empty');
  console.log(`${name}: JavaScript cache and gzip OK`);

  const missing = await request(`${origin}/assets/phase1-missing-asset.js`);
  assert.equal(missing.status, 404, 'Missing assets must return 404, not React HTML');
  await missing.arrayBuffer();
  console.log(`${name}: missing asset returns 404 OK`);
}

(async () => {
  let failed = false;
  for (const [name, origin] of [
    ['Customer', 'http://localhost:5173'],
    ['Admin', 'http://localhost:5174'],
  ]) {
    try {
      await check(name, origin);
    } catch (error) {
      failed = true;
      console.error(`${name}: FAIL - ${error.message}`);
    }
  }
  if (failed) process.exitCode = 1;
  else console.log('All frontend serving checks passed.');
})().catch(() => {
  console.error('Frontend checks could not complete.');
  process.exitCode = 1;
});
