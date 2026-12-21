import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { mergeUpdateConfig } from '../lib/update-config.js';
import { recoverUpdate, writeUpdate } from '../lib/update-directory.js';

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const bytes = (text) => encoder.encode(text);
const data = (input) => decoder.decode(input);

test('compatible legacy TOML gains new defaults while all existing formatting and values survive', () => {
  const original = '# use these preferences\r\nanisotropy = 1 # always\r\n[user."custom"]\r\nvalues = [1, 2]\r\n';
  const defaults = bytes('anisotropy = 2\ninternal_scale = 1.0\n');
  const result = mergeUpdateConfig(bytes(original), defaults);
  assert.ok(data(result).endsWith(original));
  assert.match(data(result), /^internal_scale = 1\.0\r\n/);
  assert.equal(mergeUpdateConfig(result, defaults), null);
});

test('a current configuration, including a BOM and unknown settings, needs no write', () => {
  const original = bytes('\uFEFF# settings\r\nanisotropy = 1\r\n[user]\r\ncolour = "blue"\r\n');
  assert.equal(mergeUpdateConfig(original, bytes('anisotropy = 2\n')), null);
});

test('a folder update keeps the explicit or implicit language while adding defaults', () => {
  const defaults = bytes('user_language = 5\nanisotropy = 2\n');
  for (const original of ['user_language = 3 # keep\r\n[custom]\r\ndark = true\r\n',
    '# Use the runtime language\r\n[custom]\r\ndark = true\r\n']) {
    assert.equal(data(mergeUpdateConfig(bytes(original), defaults)), 'anisotropy = 2\r\n' + original);
  }
});

test('invalid, ambiguous and newer TOML is refused before it can be overwritten', () => {
  const defaults = bytes('setting = 2\n');
  for (const original of ['setting = [', 'setting = 1\nsetting = 3\n']) {
    assert.throws(() => mergeUpdateConfig(bytes(original), defaults), { code: 'configInvalid' });
  }
  assert.throws(() => mergeUpdateConfig(bytes('# gh3-installer-config-version: 3\nsetting = 1\n'),
    defaults, { version: 2, min_compatible: 1 }), { code: 'configMigration' });
});

test('an incompatible configuration requires an explicit versioned migration', () => {
  const original = bytes('# local setting\nold_name = 7\n');
  const defaults = bytes('new_name = 9\n');
  const schema = { version: 2, min_compatible: 2 };
  assert.throws(() => mergeUpdateConfig(original, defaults, schema), { code: 'configMigration' });
  const migrated = mergeUpdateConfig(original, defaults, schema, {
    1: (text) => text.replace(/^old_name = /m, 'new_name = '),
  });
  assert.equal(data(migrated), '# gh3-installer-config-version: 2\n# local setting\nnew_name = 7\n');
  assert.equal(mergeUpdateConfig(migrated, defaults, schema), null);
});

test('a missing configuration gets the checked template in directory mode', () => {
  const defaults = bytes('# defaults\nsetting = 7\n');
  assert.equal(data(mergeUpdateConfig(null, defaults)), data(defaults));
});

const missing = () => new DOMException('missing file', 'NotFoundError');

// A File System Access test double models private writable swap files and atomic close.
function memoryVolume(initial, hooks = {}) {
  const live = new Map();
  const makeDirectory = (files) => ({
    async getDirectoryHandle(name, { create = false } = {}) {
      if (!files.has(name) && create) files.set(name, new Map());
      if (!files.has(name)) throw missing();
      return makeDirectory(files.get(name));
    },
    async getFileHandle(name, { create = false } = {}) {
      if (!files.has(name) && create) files.set(name, bytes(''));
      if (!files.has(name)) throw missing();
      return {
        async getFile() { return new Blob([files.get(name)]); },
        async createWritable() {
          let next;
          return {
            async write(contents) {
              if (files === live) hooks.write?.(name);
              next = contents instanceof Blob ? new Uint8Array(await contents.arrayBuffer()) : contents;
            },
            async close() {
              if (files === live) hooks.close?.(name);
              files.set(name, next);
            },
            async abort() {},
          };
        },
      };
    },
    async removeEntry(name) {
      if (files === live) hooks.remove?.(name, files.get(name));
      if (!files.delete(name)) throw missing();
    },
    async *keys() { yield* files.keys(); },
  });
  for (const [name, value] of Object.entries(initial)) live.set(name, bytes(value));
  return { directory: makeDirectory(live), snapshot: () => Object.fromEntries(
    [...live].filter(([, v]) => !(v instanceof Map)).map(([name, value]) => [name, data(value)])),
  };
}

const names = ['gh3-nx.nro', 'gh3.toml', 'LICENSES.txt'];
const oldFiles = { 'gh3-nx.nro': 'old NRO', 'gh3.toml': 'setting = 1', 'LICENSES.txt': 'old licenses',
  'save.bin': 'keep the score', 'custom-song': 'keep the song' };
const plan = [
  { name: 'gh3.toml', bytes: bytes('setting = 1\nnew_default = true') },
  { name: 'LICENSES.txt', bytes: bytes('new licenses') },
  { name: 'gh3-nx.nro', bytes: bytes('new NRO') },
];

test('cancellation while preparing leaves the installed configuration, port and user files intact', async () => {
  const controller = new AbortController();
  const volume = memoryVolume(oldFiles, {
    write: (name) => { if (name === 'LICENSES.txt') controller.abort(); },
  });
  await assert.rejects(writeUpdate(volume.directory, plan, names, { signal: controller.signal }), { code: 'cancelled' });
  assert.deepEqual(volume.snapshot(), oldFiles);
  assert.deepEqual([...await Array.fromAsync(volume.directory.keys())].sort(), Object.keys(oldFiles).sort());
});

test('insufficient space while preparing refuses the update without replacing old files', async () => {
  const volume = memoryVolume(oldFiles, {
    write: (name) => {
      if (name === 'gh3-nx.nro') throw new DOMException('target full', 'QuotaExceededError');
    },
  });
  await assert.rejects(writeUpdate(volume.directory, plan, names), { code: 'updateSpace' });
  assert.deepEqual(volume.snapshot(), oldFiles);
});

test('an interrupted commit restores already replaced components', async () => {
  let interrupted = false;
  const volume = memoryVolume(oldFiles, {
    close: (name) => {
      if (name === 'gh3-nx.nro' && !interrupted) {
        interrupted = true;
        throw new DOMException('drive write interrupted', 'UnknownError');
      }
    },
  });
  await assert.rejects(writeUpdate(volume.directory, plan, names), /drive write interrupted/);
  assert.deepEqual(volume.snapshot(), oldFiles);
});

test('retry recovers a journal after losing the drive during commit and rollback', async () => {
  let disconnected = false;
  let fail = true;
  const volume = memoryVolume(oldFiles, {
    close: (name) => {
      if ((name === 'gh3-nx.nro' && fail) || disconnected) {
        disconnected = true;
        throw new DOMException('drive disconnected', 'UnknownError');
      }
    },
    write: () => {
      if (disconnected) throw new DOMException('drive disconnected', 'UnknownError');
    },
  });
  await assert.rejects(writeUpdate(volume.directory, plan, names), { code: 'updateRecovery' });
  assert.notDeepEqual(volume.snapshot(), oldFiles);
  disconnected = false;
  fail = false;
  assert.equal(await recoverUpdate(volume.directory, names), true);
  assert.deepEqual(volume.snapshot(), oldFiles);
  await writeUpdate(volume.directory, plan, names);
  assert.deepEqual(volume.snapshot(), { ...oldFiles, 'gh3-nx.nro': 'new NRO',
    'gh3.toml': 'setting = 1\nnew_default = true', 'LICENSES.txt': 'new licenses' });
});

test('retry tolerates an interrupted cleanup after the originals were restored', async () => {
  let interrupted = false;
  let cleanupInterrupted = false;
  const volume = memoryVolume(oldFiles, {
    close: (name) => {
      if (name === 'gh3-nx.nro' && !interrupted) {
        interrupted = true;
        throw new DOMException('write interrupted', 'UnknownError');
      }
    },
    remove: (name, entry) => {
      if (name === '.gh3-installer-update' && !cleanupInterrupted) {
        cleanupInterrupted = true;
        entry.delete('before-gh3.toml');
        throw new DOMException('cleanup interrupted', 'UnknownError');
      }
    },
  });
  await assert.rejects(writeUpdate(volume.directory, plan, names), { code: 'updateRecovery' });
  assert.deepEqual(volume.snapshot(), oldFiles);
  assert.equal(await recoverUpdate(volume.directory, names), false);
  assert.deepEqual(volume.snapshot(), oldFiles);
});

test('a checked release template must agree with its manifest schema version', () => {
  const wrong = bytes('# gh3-installer-config-version: 3\nsetting = 2\n');
  assert.throws(() => mergeUpdateConfig(null, wrong, { version: 2, min_compatible: 1 }), {
    code: 'configMigration',
  });
});

test('upgrading an existing RC gh3.toml appends missing PERF PASS defaults without overwriting custom values', () => {
  const template = fs.readFileSync(new URL('../release/gh3.toml', import.meta.url));
  const existing = bytes(
    '# user custom config\n' +
    'gh3_renderer = "native"\n' +
    'gh3_native_max_anisotropy = 1\n' +
    'gh3_recovery_vblank_step = 1\n' +
    'log_level = "debug"\n'
  );
  const merged = data(mergeUpdateConfig(existing, template));
  assert.ok(merged.endsWith(data(existing)));
  assert.match(merged, /^gpu_specialize_texture_signs = true$/m);
  assert.match(merged, /^gh3_recovery_worker_wait = true$/m);
  assert.match(merged, /^gh3_recovery_wake_one = true$/m);
  assert.match(merged, /^gh3_mixer_pcm_credits = true$/m);
  assert.match(merged, /^gh3_native_pipeline_prewarm_incremental = false$/m);
  assert.doesNotMatch(merged, /^gh3_recovery_vblank_step = 2$/m);
  assert.match(merged, /^gh3_recovery_vblank_step = 1$/m);
  assert.match(merged, /^gh3_native_max_anisotropy = 1$/m);
  assert.equal(mergeUpdateConfig(bytes(merged), template), null);

  // Without custom override, gh3_recovery_vblank_step is added as an integer (2, not 2.0).
  const legacyNoOverride = bytes('gh3_renderer = "native"\n');
  const mergedInt = data(mergeUpdateConfig(legacyNoOverride, template));
  assert.match(mergedInt, /^gh3_recovery_vblank_step = 2$/m);
});
