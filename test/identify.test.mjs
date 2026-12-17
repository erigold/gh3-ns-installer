import test from 'node:test';
import assert from 'node:assert/strict';
import { identifyGame, isGameFile, rootAtExecutable, combineSources, InstallerError } from '../lib/installer.js';
import { parseXex } from '../lib/xex.js';
import { makeGame, memFile, fakeXex, noise } from './helpers.mjs';

const loadInv = (game) => async () => game.inventory;

test('supported: xex hash and every DATA file match', async () => {
  const g = await makeGame();
  const id = await identifyGame(g.files, g.manifest, loadInv(g));
  assert.equal(id.status, 'supported');
  assert.equal(id.revision.id, 'test');
  assert.equal(id.build.id, 'b1');
  assert.equal(id.check.matched.length, 3);
});

test('xex header fields are read', () => {
  const info = parseXex(fakeXex());
  assert.equal(info.titleId, 0x415607f7);
  assert.equal(info.mediaId, 0x2c5fad73);
  assert.equal(info.entryPoint, 0x82136950);
  assert.equal(parseXex(new Uint8Array(40)), null);
});

test('no default.xex', async () => {
  const g = await makeGame();
  const id = await identifyGame(g.files.filter((f) => f.path !== 'default.xex'), g.manifest, loadInv(g));
  assert.equal(id.status, 'noExecutable');
});

test('default.xex that is not an XEX2 file', async () => {
  const g = await makeGame();
  const files = [memFile('default.xex', noise(300, 5)), ...g.files.slice(1)];
  assert.equal((await identifyGame(files, g.manifest, loadInv(g))).status, 'notXex');
});

test('oversized default.xex is rejected without reading it', async () => {
  const g = await makeGame();
  const huge = { path: 'default.xex', size: 65 * 1024 * 1024, read: async () => { throw new Error('must not read'); } };
  assert.equal((await identifyGame([huge, ...g.files.slice(1)], g.manifest, loadInv(g))).status, 'notXex');
});

test('another game (different title id)', async () => {
  const g = await makeGame();
  const files = [memFile('default.xex', fakeXex({ titleId: 0x4d5307e6 })), ...g.files.slice(1)];
  assert.equal((await identifyGame(files, g.manifest, loadInv(g))).status, 'notGh3');
});

test('known but unsupported release is named, never declared compatible', async () => {
  const g = await makeGame();
  const other = fakeXex({ mediaId: 0x43048167, entryPoint: 0x82136ac8 });
  const id = await identifyGame([memFile('default.xex', other), ...g.files.slice(1)], g.manifest, loadInv(g));
  assert.equal(id.status, 'unsupportedRevision');
  assert.equal(id.revision.id, 'other');
  assert.equal(id.build, undefined);
});

test('right header, modified bytes: hash differs, so unsupported (not trusted by header alone)', async () => {
  const g = await makeGame();
  const tampered = fakeXex({ pad: 65 });
  const id = await identifyGame([memFile('default.xex', tampered), ...g.files.slice(1)], g.manifest, loadInv(g));
  // The header names the release, but the hash decides: it is never declared supported and gets no build.
  assert.equal(id.status, 'unsupportedRevision');
  assert.equal(id.revision?.supported, true);
  assert.equal(id.build, undefined);
});

test('executable only, no DATA', async () => {
  const g = await makeGame();
  const id = await identifyGame([g.files[0]], g.manifest, loadInv(g));
  assert.equal(id.status, 'executableOnly');
  assert.ok(id.build);
});

test('missing file is reported by name', async () => {
  const g = await makeGame();
  const files = g.files.filter((f) => !f.path.endsWith('song.fsb.xen'));
  const id = await identifyGame(files, g.manifest, loadInv(g));
  assert.equal(id.status, 'incomplete');
  assert.deepEqual(id.check.missing, ['DATA/MUSIC/song.fsb.xen']);
});

test('truncated (corrupt) file is reported with expected and found size', async () => {
  const g = await makeGame();
  const files = g.files.map((f) => (f.path.endsWith('a.pak.xen') ? memFile(f.path, noise(4999, 11)) : f));
  const id = await identifyGame(files, g.manifest, loadInv(g));
  assert.equal(id.status, 'incomplete');
  assert.deepEqual(id.check.wrongSize, [{ path: 'DATA/COMPRESSED/PAK/a.pak.xen', expected: 5000, found: 4999 }]);
});

test('paths compare without case (FAT32/exFAT, XDVDFS)', async () => {
  const g = await makeGame();
  const files = g.files.map((f) => ({ ...f, path: f.path.replace('DATA/', 'data/').replace('MUSIC', 'music') }));
  const id = await identifyGame(files, g.manifest, loadInv(g));
  assert.equal(id.status, 'supported');
});

test('extra files are counted, not rejected', async () => {
  const g = await makeGame();
  const id = await identifyGame([...g.files, memFile('DATA/EXTRA/x.bin', 'x')], g.manifest, loadInv(g));
  assert.equal(id.status, 'supported');
  assert.deepEqual(id.check.extra, ['DATA/EXTRA/x.bin']);
});

test('system update partition and file-manager litter are not game files', () => {
  for (const p of ['$SYSTEMUPDATE/su20076000_00000000', 'DATA/.DS_Store', 'DATA/._x', 'DATA/Thumbs.db', 'notes.txt']) {
    assert.equal(isGameFile(p), false, p);
  }
  assert.equal(isGameFile('default.xex'), true);
  assert.equal(isGameFile('DATA/COMPRESSED/a.txt'), true);
});

test('a folder chosen one level too high is rooted at default.xex', () => {
  const rooted = rootAtExecutable([memFile('GH3/default.xex', 'x'), memFile('GH3/DATA/a', 'y'), memFile('other/z', 'z')]);
  assert.deepEqual(rooted.map((f) => f.path), ['default.xex', 'DATA/a']);
});

test('DATA chosen separately is accepted only if it looks like DATA', () => {
  const ok = combineSources({ dataFiles: [memFile('COMPRESSED/a', 'x')], xexFile: memFile('default.xex', 'x') });
  assert.deepEqual(ok.map((f) => f.path).sort(), ['DATA/COMPRESSED/a', 'default.xex']);
  assert.throws(() => combineSources({ dataFiles: [memFile('photos/a.jpg', 'x')] }), (e) => e instanceof InstallerError && e.code === 'notDataFolder');
});
