import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { identifyGame, planPackage, writePackage, InstallerError } from '../lib/installer.js';
import { zipSize } from '../lib/zip.js';
import { parse } from '../lib/vendor/smol-toml/parse.js';
import { listIsoFiles } from '../lib/iso.js';
import { xisoBuffer } from '../tools/make_xiso.mjs';
import { makeGame, releaseBytes, buildPackage, memoryZip, memFile, noise } from './helpers.mjs';

const ROOT = 'switch/gh3-nx';

test('package layout is the one the runtime reads', async () => {
  const g = await makeGame();
  const id = await identifyGame(g.files, g.manifest, async () => g.inventory);
  const { writer } = await buildPackage(id, g.manifest);
  assert.deepEqual([...writer.files.keys()].sort(), [
    `${ROOT}/LICENSES.txt`,
    `${ROOT}/README-INSTALL.txt`,
    `${ROOT}/game/DATA/COMPRESSED/IMAGES/b.img.xen`,
    `${ROOT}/game/DATA/COMPRESSED/PAK/a.pak.xen`,
    `${ROOT}/game/DATA/MUSIC/song.fsb.xen`,
    `${ROOT}/game/default.xex`,
    `${ROOT}/gh3-nx.nro`,
    `${ROOT}/gh3.toml`,
  ]);
  assert.deepEqual(writer.files.get(`${ROOT}/game/default.xex`), g.xex);
  assert.equal(parse(new TextDecoder().decode(writer.files.get(`${ROOT}/gh3.toml`))).user_language, 1);
  for (const [p, bytes] of Object.entries(g.data)) {
    assert.deepEqual(writer.files.get(`${ROOT}/game/${p}`), bytes, p);
  }
  assert.ok(writer.finished);
  const readme = new TextDecoder().decode(writer.files.get(`${ROOT}/README-INSTALL.txt`));
  assert.match(readme, /Application Mode/);
  assert.match(readme, /00000002/);
});

test('a clean package writes one root language for each selection and keeps the verified NRO', async () => {
  const g = await makeGame();
  const id = await identifyGame(g.files, g.manifest, async () => g.inventory);
  const release = releaseBytes();
  const template = fs.readFileSync(new URL('../release/gh3.toml', import.meta.url), 'utf8');
  release.config = new TextEncoder().encode(template);
  const settings = parse(template, { integersAsBigInt: true });
  for (const language of [1, 3, 4, 5, 6]) {
    const entries = planPackage(id, g.manifest, release, { language });
    const text = new TextDecoder().decode(entries.find(({ path }) => path === `${ROOT}/gh3.toml`).bytes);
    const generated = parse(text, { integersAsBigInt: true });
    assert.equal(generated.user_language, BigInt(language));
    assert.equal(text.replace(`user_language = ${language}\n`, ''), template);
    delete generated.user_language;
    assert.deepEqual(generated, settings);
    assert.deepEqual(entries.find(({ path }) => path === `${ROOT}/gh3-nx.nro`).bytes, release.nro);
  }
  assert.equal(new TextDecoder().decode(release.config), template);
});

test('an existing template language is replaced at the root without changing a table key', async () => {
  const g = await makeGame();
  const id = await identifyGame(g.files, g.manifest, async () => g.inventory);
  const release = releaseBytes();
  const header = '\uFEFF# gh3-installer-config-version: 2\r\n';
  const template = header + '"user_language" = 1\r\nscale = 1.0\r\n[custom]\r\nuser_language = 3\r\n';
  release.config = new TextEncoder().encode(template);
  const entries = planPackage(id, g.manifest, release, { language: 6 });
  const text = new TextDecoder('utf-8', { ignoreBOM: true })
    .decode(entries.find(({ path }) => path === `${ROOT}/gh3.toml`).bytes);
  assert.ok(text.startsWith(header));
  const parsed = parse(text, { integersAsBigInt: true });
  assert.equal(parsed.user_language, 6n);
  assert.equal(parsed.scale, 1);
  assert.equal(parsed.custom.user_language, 3n);
});

test('a clean package refuses unsupported languages and can leave an installed configuration in place', async () => {
  const g = await makeGame();
  const id = await identifyGame(g.files, g.manifest, async () => g.inventory);
  for (const language of [0, 2, 7, '5']) {
    assert.throws(() => planPackage(id, g.manifest, releaseBytes(), { language }), { code: 'language' });
  }
  const entries = planPackage(id, g.manifest, releaseBytes(), { language: 5, preserveConfig: true });
  assert.ok(!entries.some(({ path }) => path === `${ROOT}/gh3.toml`));
});

test('update package carries the port only', async () => {
  const g = await makeGame();
  const id = await identifyGame([g.files[0]], g.manifest, async () => g.inventory);
  assert.equal(id.status, 'executableOnly');
  const { writer } = await buildPackage(id, g.manifest, { mode: 'update', language: 5 });
  assert.deepEqual([...writer.files.keys()].sort(), [
    `${ROOT}/LICENSES.txt`, `${ROOT}/README-INSTALL.txt`, `${ROOT}/gh3-nx.nro`,
  ]);
});

test('a full package is refused unless the game is complete', async () => {
  const g = await makeGame();
  const id = await identifyGame(g.files.slice(0, 2), g.manifest, async () => g.inventory);
  assert.equal(id.status, 'incomplete');
  assert.throws(() => planPackage(id, g.manifest, releaseBytes(), { mode: 'full' }), (e) => e.code === 'incomplete');
});

test('a file that changes while it is copied fails the package (CRC-32), never silently', async () => {
  const g = await makeGame();
  const id = await identifyGame(g.files, g.manifest, async () => g.inventory);
  // same size, different bytes: passes the size check, must fail the CRC
  const flipped = g.data['DATA/MUSIC/song.fsb.xen'].slice();
  flipped[4000] ^= 1;
  id.files = id.files.map((f) => (f.path === 'DATA/MUSIC/song.fsb.xen' ? memFile(f.path, flipped) : f));
  await assert.rejects(buildPackage(id, g.manifest), (e) => e instanceof InstallerError && e.code === 'corrupt' && /song\.fsb/.test(e.message));
});

test('cancellation stops the package between chunks and reports it', async () => {
  const g = await makeGame();
  const id = await identifyGame(g.files, g.manifest, async () => g.inventory);
  const controller = new AbortController();
  const entries = planPackage(id, g.manifest, releaseBytes());
  let n = 0;
  const writer = { addFile: async (p, s, chunks) => { for await (const c of chunks) void c; if (++n === 2) controller.abort(); }, finish: async () => assert.fail('must not finish') };
  await assert.rejects(writePackage(entries, writer, { signal: controller.signal }), (e) => e.code === 'cancelled');
  assert.equal(n, 2);
});

test('progress reaches the total', async () => {
  const g = await makeGame();
  const id = await identifyGame(g.files, g.manifest, async () => g.inventory);
  const seen = [];
  await buildPackage(id, g.manifest, { progress: (d, t) => seen.push([d, t]) });
  const [d, t] = seen[seen.length - 1];
  assert.equal(d, t);
});

test('zip: predicted size is exact and `unzip` accepts the archive with matching contents', async () => {
  const g = await makeGame();
  const id = await identifyGame(g.files, g.manifest, async () => g.inventory);
  const entries = planPackage(id, g.manifest, releaseBytes());
  const { writer, bytes } = memoryZip();
  await writePackage(entries, writer);
  const zip = bytes();
  assert.equal(zip.length, zipSize(entries.map((e) => ({ path: e.path, size: e.size }))));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gh3zip-'));
  try {
    fs.writeFileSync(path.join(dir, 'p.zip'), zip);
    const t = spawnSync('unzip', ['-tq', path.join(dir, 'p.zip')], { encoding: 'utf8' });
    assert.equal(t.status, 0, t.stdout + t.stderr);
    assert.equal(spawnSync('unzip', ['-q', path.join(dir, 'p.zip'), '-d', path.join(dir, 'out')]).status, 0);
    assert.deepEqual(new Uint8Array(fs.readFileSync(path.join(dir, 'out', ROOT, 'game/DATA/MUSIC/song.fsb.xen'))), g.data['DATA/MUSIC/song.fsb.xen']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('disc image: the XDVDFS reader finds exactly the files that went in', async () => {
  const g = await makeGame();
  const iso = await xisoBuffer(g.files);
  const found = await listIsoFiles(new Blob([iso]));
  assert.deepEqual(found.map((f) => f.path).sort(), g.files.map((f) => f.path).sort());
  const song = found.find((f) => f.path === 'DATA/MUSIC/song.fsb.xen');
  assert.deepEqual(await song.read(0, song.size), g.data['DATA/MUSIC/song.fsb.xen']);
});

test('disc image: end to end ISO -> identification -> package', async () => {
  const g = await makeGame();
  const found = await listIsoFiles(new Blob([await xisoBuffer(g.files)]));
  const id = await identifyGame(found, g.manifest, async () => g.inventory);
  assert.equal(id.status, 'supported');
  const { writer } = await buildPackage(id, g.manifest);
  assert.deepEqual(writer.files.get(`${ROOT}/game/default.xex`), g.xex);
});

test('invalid disc images are rejected with a clear error', async () => {
  await assert.rejects(listIsoFiles(new Blob([noise(100000, 3)])), /no Xbox 360 file system/);
  await assert.rejects(listIsoFiles(new Blob([])), /no Xbox 360 file system/);
});
