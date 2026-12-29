import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { identifyGame, sha256 } from '../lib/installer.js';
import { fetchChecked, releaseUrl } from '../lib/release.js';
import { mergeUpdateConfig } from '../lib/update-config.js';
import { parse } from '../lib/vendor/smol-toml/parse.js';
import { buildPackage, makeGame } from './helpers.mjs';

const base = 'https://installer.invalid/release/';
const encode = (text) => new TextEncoder().encode(text);

// Run the actual SW fetch handler, doubling only browser Cache Storage and the HTTP origin.
function releaseOrigin(networkFetch) {
  const stores = new Map();
  const cacheStorage = {
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const entries = stores.get(name);
      return {
        match: async (url) => entries.get(url)?.clone(),
        put: async (url, response) => entries.set(url, response.clone()),
        delete: async (url) => entries.delete(url),
        keys: async () => [...entries.keys()].map((url) => new Request(url)),
      };
    },
  };
  const listeners = new Map();
  runInNewContext(readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), {
    self: {
      location: new URL(base),
      addEventListener: (event, callback) => listeners.set(event, callback),
    },
    URL, Request, Response, caches: cacheStorage, fetch: networkFetch,
  });
  const fetchImpl = async (url, options) => {
    let handled;
    const request = new Request(url, options);
    listeners.get('fetch')({
      request,
      respondWith: (pending) => { handled = pending; },
      waitUntil: () => {},
    });
    return handled ?? networkFetch(request);
  };
  return { cacheStorage, fetchImpl };
}

test('applying an update ZIP leaves customized TOML byte-for-byte intact', async () => {
  const game = await makeGame();
  const id = await identifyGame([game.files[0]], game.manifest, async () => game.inventory);
  const { writer } = await buildPackage(id, game.manifest, { mode: 'update' });
  const configPath = 'switch/gh3-nx/gh3.toml';
  const custom = encode('# Important comment\r\nuser_language = 6\r\nanisotropy = 1\r\n[user.mods]\r\nextra = true\r\n');
  const installation = new Map([[configPath, custom]]);
  for (const [path, bytes] of writer.files) installation.set(path, bytes);
  assert.deepEqual(installation.get(configPath), custom);
});

test('a normal retry fetches the restored component after a SHA-256 failure', async () => {
  const good = encode('authorized release bytes');
  const corrupt = good.slice();
  corrupt[0] ^= 1;
  const spec = { file: 'gh3.toml', size: good.length, sha256: await sha256(good) };
  const responses = [];
  let healthy = false;
  const origin = releaseOrigin(async (request) => {
    assert.equal(new URL(typeof request === 'string' ? request : request.url).pathname, '/release/gh3.toml');
    responses.push(healthy);
    return new Response(healthy ? good : corrupt);
  });

  await assert.rejects(fetchChecked(base, spec, origin), { code: 'buildMismatch' });
  healthy = true;
  assert.deepEqual(await fetchChecked(base, spec, origin), good);
  assert.deepEqual(responses, [false, false, true]);
});

test('a corrupt Cache Storage entry is invalidated before a network response is used', async () => {
  const good = encode('correct bytes');
  const corrupt = encode('corrupt bytes');
  const spec = { file: 'gh3.toml', size: good.length, sha256: await sha256(good) };
  const origin = releaseOrigin(async (request) => {
    assert.equal(request.cache, 'no-store');
    return new Response(good);
  });
  const url = releaseUrl(base, spec);
  const cache = await origin.cacheStorage.open('gh3-ns-installer-programs');
  await cache.put(url, new Response(corrupt));

  assert.deepEqual(await fetchChecked(base, spec, origin), good);
  const stored = await cache.match(url);
  assert.deepEqual(new Uint8Array(await stored.arrayBuffer()), good);
});

test('an interrupted network stream retries once against the authorized URL', async () => {
  const good = encode('intact license text');
  const spec = { file: 'LICENSES.txt', size: good.length, sha256: await sha256(good) };
  const attempts = [];
  const origin = releaseOrigin(async (request) => {
    attempts.push(new URL(typeof request === 'string' ? request : request.url).href);
    return new Response(attempts.length === 1 ? good.subarray(0, 2) : good);
  });

  assert.deepEqual(await fetchChecked(base, spec, origin), good);
  assert.deepEqual(attempts, [releaseUrl(base, spec), releaseUrl(base, spec)]);
});

test('upgrading legacy input_guitar_alt preserves mode without injecting input_control_mode', () => {
  const legacy = encode(
    'gh3_renderer = "native"\n' +
    'input_guitar_alt = true\n' +
    'input_guitar_motion_physical = true\n' +
    'user_language = 5\n',
  );
  const template = readFileSync(new URL('../release/gh3.toml', import.meta.url));
  const merged = mergeUpdateConfig(legacy, template);
  assert.ok(merged !== null);
  const text = new TextDecoder().decode(merged);
  const parsed = parse(text);
  assert.equal(parsed.input_guitar_alt, true);
  assert.equal(parsed.input_guitar_motion_physical, true);
  assert.equal(parsed.user_language, 5);
  assert.equal(Object.hasOwn(parsed, 'input_control_mode'), false);
  assert.equal(parsed.gh3_native_async_gameplay_pipelines, true);
  assert.equal(parsed.input_guitar_motion_whammy_sensitivity, 1.0);
  assert.equal(parsed.input_guitar_motion_star_power_sensitivity, 1.0);
});
