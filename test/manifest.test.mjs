// The real release/manifest.json: consistent, and every listed file that is in the repository matches it.
// The NRO itself (release/builds/) is git-ignored; it is checked only when a local copy exists.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const release = path.join(root, 'release');
const manifest = JSON.parse(fs.readFileSync(path.join(release, 'manifest.json'), 'utf8'));
const hashFile = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const HEX64 = /^[0-9a-f]{64}$/;

test('manifest structure', () => {
  assert.equal(manifest.schema, 1);
  assert.match(manifest.title.title_id, /^[0-9A-F]{8}$/);
  assert.equal(manifest.port.sd_root, 'switch/gh3-nx');
  assert.equal(manifest.port.nro_file, 'gh3-nx.nro');
  assert.equal(manifest.port.config_file, 'gh3.toml');
  assert.equal(manifest.port.game_dir, 'game');
});

test('every supported revision has a hash, size and inventory, and a default build', () => {
  for (const r of manifest.revisions.filter((x) => x.supported)) {
    assert.match(r.xex_sha256, HEX64, r.id);
    assert.ok(r.xex_size > 0, r.id);
    assert.ok(fs.existsSync(path.join(release, r.inventory)), r.inventory);
    const id = manifest.default_build[r.id];
    assert.ok(manifest.builds.some((b) => b.id === id && b.revision === r.id), `default build for ${r.id}`);
  }
  for (const r of manifest.revisions.filter((x) => !x.supported)) {
    assert.equal(r.xex_sha256, undefined, `${r.id}: an unsupported revision must not carry a hash that could match`);
  }
});

test('build files: hash format, sizes and files present in the repository match', () => {
  for (const b of manifest.builds) {
    for (const [kind, f] of Object.entries(b.files)) {
      assert.match(f.sha256, HEX64, `${b.id} ${kind}`);
      assert.ok(Number.isSafeInteger(f.size) && f.size > 0, `${b.id} ${kind}`);
      const p = path.join(release, f.file);
      if (kind === 'nro' && !fs.existsSync(p)) continue; // not in git, by design
      assert.equal(fs.statSync(p).size, f.size, `${b.id} ${kind} size`);
      assert.equal(hashFile(p), f.sha256, `${b.id} ${kind} sha256`);
    }
    assert.ok(b.source?.repo, `${b.id}: source repo`);
  }
});

test('local NRO, when present, is a valid NRO0 and git-ignored', (t) => {
  for (const b of manifest.builds) {
    const p = path.join(release, b.files.nro.file);
    if (!fs.existsSync(p)) {
      t.diagnostic(`${b.id}: no local NRO (expected in CI)`);
      continue;
    }
    const head = Buffer.alloc(0x14);
    const fd = fs.openSync(p, 'r');
    fs.readSync(fd, head, 0, 0x14, 0);
    fs.closeSync(fd);
    assert.equal(head.toString('latin1', 0x10, 0x14), 'NRO0');
    const ignored = spawnSync('git', ['check-ignore', '-q', p], { cwd: root });
    assert.equal(ignored.status, 0, `${p} must be git-ignored`);
  }
});

test('the public installer selects the verified GH3-NS release NRO', () => {
  assert.equal(manifest.distribution.public_binaries_authorized, true);
  assert.equal(manifest.distribution.status, 'public');
  const build = manifest.builds.find((b) => b.id === manifest.default_build['x360-multi5']);
  assert.match(build.id, /^\d+\.\d+\.\d+$/);
  assert.equal(build.files.nro.file, `builds/gh3-nx-${build.id}.nro`);
  assert.equal(build.source.release, `https://github.com/erigold/gh3-ns/releases/tag/v${build.id}`);
  assert.equal(manifest.known_installations[build.files.nro.sha256]?.split(',')[0], build.id);
});

test('inventory files hold names, sizes and checksums only', () => {
  for (const r of manifest.revisions.filter((x) => x.supported)) {
    const inv = JSON.parse(fs.readFileSync(path.join(release, r.inventory), 'utf8'));
    assert.equal(inv.file_count, inv.files.length);
    assert.equal(inv.total_bytes, inv.files.reduce((s, [, size]) => s + size, 0));
    for (const e of inv.files) {
      assert.equal(e.length, 3);
      assert.equal(typeof e[0], 'string');
      assert.ok(Number.isSafeInteger(e[1]) && Number.isSafeInteger(e[2]));
      assert.ok(!/default\.xex$/i.test(e[0]));
    }
  }
});

test('launcher manifest structure, HTTPS artifact URL, and SHA-256 format', () => {
  const lm = JSON.parse(fs.readFileSync(path.join(release, 'launcher-manifest.json'), 'utf8'));
  assert.equal(lm.schema, 1);
  assert.equal(lm.product, 'GH3-NS Launcher');
  assert.match(lm.version, /^\d+\.\d+\.\d+$/);
  assert.match(lm.url, /^https:\/\/github\.com\/erigold\/gh3-ns-launcher\/releases\/download\/v/);
  assert.ok(Number.isSafeInteger(lm.size) && lm.size >= 65536 && lm.size <= 32 * 1024 * 1024);
  assert.match(lm.sha256, HEX64);
});

test('content audit: tools/check_no_game_content.sh passes on the repository', () => {
  const r = spawnSync('bash', ['tools/check_no_game_content.sh'], { cwd: root, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
