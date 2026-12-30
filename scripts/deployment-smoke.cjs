// Build first: npm run build. The test never uses the deployed or local database.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mtj-deployment-'));
process.env.MTJ_DATA_DIR = dataDir;
process.env.NODE_ENV = 'production';
process.env.MTJ_PUBLIC_ORIGIN = 'https://complainportal.relaxora.tech';
const app = require('../backend/src/server');
let server;
let base;
before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
});
after(async () => {
  await new Promise(resolve => server.close(resolve));
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('Root and React Router deep links serve the real frontend', async () => {
  for (const route of ['/', '/board', '/meetings/new', '/login', '/admin']) {
    const response = await fetch(base + route);
    assert.equal(response.status, 200, route);
    assert.match(response.headers.get('content-type'), /text\/html/);
    assert.match(await response.text(), /id="root"/);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  }
});

test('Compiled assets are served, and nonexistent assets never return index HTML', async () => {
  const html = await (await fetch(base)).text();
  const asset = html.match(/src="([^"]+\.js)"/)?.[1];
  assert.ok(asset, 'Built index must reference JavaScript');
  const response = await fetch(base + asset);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /javascript/);
  assert.ok((await response.text()).length > 100);
  const missing = await fetch(base + '/assets/missing.js');
  assert.equal(missing.status, 404);
  assert.match(missing.headers.get('content-type'), /json/);
  assert.equal((await fetch(base + '/.env')).status, 404);
});

test('API health, workspace and unknown endpoints remain JSON', async () => {
  const health = await fetch(base + '/api/health');
  assert.equal(health.status, 200);
  assert.equal((await health.json()).status, 'ok');
  const workspace = await fetch(base + '/api/workspace');
  assert.equal(workspace.status, 200);
  assert.ok(Array.isArray((await workspace.json()).meetings));
  const missing = await fetch(base + '/api/no-such-endpoint');
  assert.equal(missing.status, 404);
  assert.deepEqual(await missing.json(), { message: 'API route not found' });
});

test('CORS allows configured origin, not arbitrary sites', async () => {
  const origin = process.env.MTJ_PUBLIC_ORIGIN;
  const ok = await fetch(base + '/api/health', { headers: { Origin: origin } });
  assert.equal(ok.headers.get('access-control-allow-origin'), origin);
  const bad = await fetch(base + '/api/health', { headers: { Origin: 'https://unrelated.example' } });
  assert.equal(bad.headers.get('access-control-allow-origin'), null);
});
