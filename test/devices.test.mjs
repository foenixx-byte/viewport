import test from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import * as esbuild from 'esbuild';

async function loadModule(entryPath) {
  const result = await esbuild.build({
    entryPoints: [entryPath],
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node20',
    write: false,
  });
  const code = result.outputFiles[0].text;
  const encoded = Buffer.from(code, 'utf8').toString('base64');
  return import(`data:text/javascript;base64,${encoded}`);
}

test('device presets are valid, unique, and organized by category', async () => {
  const {
    DEVICE_CATEGORIES,
    DEVICE_PRESETS,
    MIN_VIEWPORT_SIZE,
    MAX_VIEWPORT_SIZE,
    getDevicesByCategory,
    resolveViewport,
    clampViewportSize,
    normalizeUrl,
  } = await loadModule('src/devices.ts');

  const ids = new Set(DEVICE_PRESETS.map((p) => p.id));
  assert.equal(ids.size, DEVICE_PRESETS.length, 'Preset IDs must be unique');
  assert.ok(DEVICE_PRESETS.length >= 25, 'Expected rich library of latest device presets');

  for (const cat of DEVICE_CATEGORIES) {
    const items = getDevicesByCategory(cat.id);
    assert.ok(items.length > 0, `Category "${cat.id}" must contain at least one device`);
  }

  for (const preset of DEVICE_PRESETS) {
    assert.ok(preset.width >= MIN_VIEWPORT_SIZE && preset.width <= MAX_VIEWPORT_SIZE);
    assert.ok(preset.height >= MIN_VIEWPORT_SIZE && preset.height <= MAX_VIEWPORT_SIZE);
  }

  const iphone = DEVICE_PRESETS.find((p) => p.id === 'iphone-16-pro');
  assert.deepEqual(resolveViewport(iphone, 'portrait'), { width: 393, height: 852 });
  assert.deepEqual(resolveViewport(iphone, 'landscape'), { width: 852, height: 393 });

  const custom = DEVICE_PRESETS.find((p) => p.id === 'custom');
  assert.deepEqual(resolveViewport(custom, 'portrait', 50, 9999), {
    width: MIN_VIEWPORT_SIZE,
    height: MAX_VIEWPORT_SIZE,
  });
  assert.equal(clampViewportSize(Number.NaN, 400), 400);

  assert.equal(normalizeUrl('localhost:5173'), 'http://localhost:5173');
  assert.equal(normalizeUrl(':3000'), 'http://localhost:3000');
  assert.equal(normalizeUrl('https://example.com'), 'https://example.com');
  assert.equal(normalizeUrl(''), 'http://localhost:3000');
});

test('staticServer serves HTML with live reload, blocks path traversal, and disposes cleanly', async () => {
  const { StaticServer, resolveSafeFilePath, injectLiveReload } =
    await loadModule('src/staticServer.ts');

  const tmpDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'mp-test-'));
  const htmlFile = path.join(tmpDir, 'index.html');
  const cssFile = path.join(tmpDir, 'styles.css');
  await fs.promises.writeFile(htmlFile, '<html><body><h1>Hello</h1></body></html>', 'utf8');
  await fs.promises.writeFile(cssFile, 'body { color: red; }', 'utf8');

  assert.equal(resolveSafeFilePath(tmpDir, '/../secret.txt'), null);
  assert.ok(injectLiveReload('<html><body>Hi</body></html>').includes('/__viewport_reload'));

  const server = new StaticServer();
  try {
    const url = await server.getUrlForFile(htmlFile, tmpDir, true);
    const htmlRes = await fetch(url);
    assert.equal(htmlRes.status, 200);
    assert.match(htmlRes.headers.get('content-type') ?? '', /text\/html/);
    const body = await htmlRes.text();
    assert.ok(body.includes('Hello'));
    assert.ok(body.includes('EventSource'));

    const cssUrl = new URL('/styles.css', url).toString();
    const cssRes = await fetch(cssUrl);
    assert.equal(cssRes.status, 200);
    assert.match(cssRes.headers.get('content-type') ?? '', /text\/css/);

    const traversalUrl = `${new URL('/', url).origin}/..%2F..%2Fwindows%2Fsystem32`;
    const traversalRes = await fetch(traversalUrl);
    assert.equal(traversalRes.status, 403);
  } finally {
    await server.dispose();
    await fs.promises.rm(tmpDir, { recursive: true, force: true });
  }
});
