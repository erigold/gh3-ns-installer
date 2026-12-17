import test from 'node:test';
import assert from 'node:assert/strict';
import { sha256 } from '../lib/installer.js';
import { fetchChecked, fetchBuild, releaseUrl } from '../lib/release.js';
import { noise } from './helpers.mjs';

async function spec(bytes, extra = {}) {
  return { file: 'builds/x.bin', size: bytes.length, sha256: await sha256(bytes), ...extra };
}

// A fetch stub that serves `bytes` in pieces; `cut` ends the stream early, `fail` rejects the connection.
function stubFetch(bytes, { piece = 4096, cut = null, status = 200, fail = false } = {}) {
  return async () => {
    if (fail) throw new Error('network down');
    const end = cut ?? bytes.length;
    let pos = 0;
    return {
      ok: status === 200,
      status,
      body: { getReader: () => ({ read: async () => {
        if (pos >= end) {
          if (cut !== null) throw new Error('connection reset');
          return { done: true };
        }
        const value = bytes.slice(pos, Math.min(pos + piece, end));
        pos += value.length;
        return { value, done: false };
      } }) },
    };
  };
}

test('a good download passes and reports progress up to the total', async () => {
  const bytes = noise(20000, 21);
  const seen = [];
  const out = await fetchChecked('https://x.invalid/release/', await spec(bytes), { fetchImpl: stubFetch(bytes), onProgress: (d, t) => seen.push([d, t]) });
  assert.deepEqual(out, bytes);
  assert.deepEqual(seen[seen.length - 1], [bytes.length, bytes.length]);
});

test('a corrupted download is refused by SHA-256', async () => {
  const bytes = noise(20000, 21);
  const bad = bytes.slice();
  bad[10] ^= 0xff;
  await assert.rejects(fetchChecked('https://x.invalid/', await spec(bytes), { fetchImpl: stubFetch(bad) }), (e) => e.code === 'buildMismatch');
});

test('an interrupted download is reported as interrupted, with how far it got', async () => {
  const bytes = noise(20000, 21);
  await assert.rejects(fetchChecked('https://x.invalid/', await spec(bytes), { fetchImpl: stubFetch(bytes, { cut: 8192 }) }),
    (e) => e.code === 'downloadInterrupted' && /8192 of 20000/.test(e.message));
});

test('a stream that ends early without an error is also interrupted', async () => {
  const bytes = noise(20000, 21);
  const short = bytes.slice(0, 5000);
  await assert.rejects(fetchChecked('https://x.invalid/', await spec(bytes), { fetchImpl: stubFetch(short) }), (e) => e.code === 'downloadInterrupted');
});

test('a longer file than the manifest says is refused', async () => {
  const bytes = noise(20000, 21);
  const s = await spec(bytes, { size: 10000 });
  await assert.rejects(fetchChecked('https://x.invalid/', s, { fetchImpl: stubFetch(bytes) }), (e) => e.code === 'buildMismatch');
});

test('HTTP errors and network failures are reported', async () => {
  const bytes = noise(100, 21);
  await assert.rejects(fetchChecked('https://x.invalid/', await spec(bytes), { fetchImpl: stubFetch(bytes, { status: 404 }) }), (e) => e.code === 'downloadFailed' && /404/.test(e.message));
  await assert.rejects(fetchChecked('https://x.invalid/', await spec(bytes), { fetchImpl: stubFetch(bytes, { fail: true }) }), (e) => e.code === 'downloadFailed');
});

test('cancellation during a download is reported as cancelled', async () => {
  const bytes = noise(20000, 21);
  const controller = new AbortController();
  const fetchImpl = async () => { controller.abort(); throw new Error('aborted'); };
  await assert.rejects(fetchChecked('https://x.invalid/', await spec(bytes), { fetchImpl, signal: controller.signal }), (e) => e.code === 'cancelled');
});

test('the SHA-256 is part of the address, so a cached copy is never another version', async () => {
  const s = { file: 'builds/a.nro', sha256: 'ab'.repeat(32) };
  assert.equal(releaseUrl('https://x.invalid/release/', s), `https://x.invalid/release/builds/a.nro?sha256=${s.sha256}`);
  assert.equal(releaseUrl('https://x.invalid/release/', { url: 'https://cdn.invalid/a.nro', sha256: 'cd'.repeat(32) }), `https://cdn.invalid/a.nro?sha256=${'cd'.repeat(32)}`);
});

test('fetchBuild returns the three port files, each verified', async () => {
  const files = { nro: noise(9000, 1), config: noise(300, 2), licenses: noise(700, 3) };
  const build = { files: {} };
  for (const [k, b] of Object.entries(files)) build.files[k] = await spec(b, { file: `f/${k}` });
  const byUrl = (url) => files[new URL(url).pathname.split('/').pop()];
  const fetchImpl = async (url) => stubFetch(byUrl(url))();
  const out = await fetchBuild('https://x.invalid/release/', build, { fetchImpl });
  for (const k of Object.keys(files)) assert.deepEqual(out[k], files[k], k);
});
