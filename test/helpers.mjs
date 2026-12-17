// Synthetic fixtures for the tests. Nothing here comes from the real game: the "executable" is a fake XEX2 header
// built from scratch and the "disc" is a tiny XDVDFS image made by tools/make_xiso.mjs.
import { sha256, planPackage, writePackage } from '../lib/installer.js';
import { ZipWriter } from '../lib/zip.js';
import { crc32Update } from '../lib/zip.js';

export const TITLE_ID = 0x415607f7;

// A minimal XEX2 header: magic, optional-header count, entry point (0x10100) and execution info (0x40006).
export function fakeXex({ titleId = TITLE_ID, mediaId = 0x2c5fad73, entryPoint = 0x82136950, pad = 64 } = {}) {
  const exec = 0x40;
  const bytes = new Uint8Array(0x100 + pad);
  const view = new DataView(bytes.buffer);
  bytes.set([0x58, 0x45, 0x58, 0x32]); // XEX2
  view.setUint32(0x14, 2);
  view.setUint32(0x18, 0x00010100);
  view.setUint32(0x1c, entryPoint);
  view.setUint32(0x20, 0x00040006);
  view.setUint32(0x24, exec);
  view.setUint32(exec, mediaId);
  view.setUint32(exec + 12, titleId);
  return bytes;
}

export function memFile(path, bytes) {
  const data = typeof bytes === 'string' ? new TextEncoder().encode(bytes) : bytes;
  return { path, size: data.length, read: async (offset, length) => data.slice(offset, offset + length) };
}

// Deterministic pseudo-random bytes (no Math.random, so failures reproduce).
export function noise(length, seed = 1) {
  const out = new Uint8Array(length);
  let x = seed >>> 0 || 1;
  for (let i = 0; i < length; i++) {
    x ^= x << 13; x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5; x >>>= 0;
    out[i] = x & 0xff;
  }
  return out;
}

export function crc(bytes) {
  return crc32Update(0, bytes);
}

// A small game: default.xex + a DATA tree that satisfies combineSources' data markers.
export async function makeGame() {
  const xex = fakeXex();
  const data = {
    'DATA/COMPRESSED/PAK/a.pak.xen': noise(5000, 11),
    'DATA/COMPRESSED/IMAGES/b.img.xen': noise(3000, 12),
    'DATA/MUSIC/song.fsb.xen': noise(9000, 13),
  };
  const files = [memFile('default.xex', xex), ...Object.entries(data).map(([p, b]) => memFile(p, b))];
  const inventory = {
    schema: 1,
    revision: 'test',
    files: Object.entries(data).map(([p, b]) => [p, b.length, crc(b)]),
  };
  const manifest = {
    schema: 1,
    title: { name: 'Test Game', title_id: '415607F7' },
    port: {
      name: 'gh3-nx',
      source: 'https://example.invalid/gh3-ns',
      sd_root: 'switch/gh3-nx',
      nro_file: 'gh3-nx.nro',
      config_file: 'gh3.toml',
      game_dir: 'game',
      custom_songs_dir: 'gh3/0000000000000000/415607F7/00000002',
    },
    revisions: [
      {
        id: 'test', name: 'Test revision', title_id: '415607F7', media_id: '2C5FAD73', entry_point: '82136950',
        xex_sha256: await sha256(xex), supported: true, inventory: 'games/test.inventory.json',
      },
      { id: 'other', name: 'Other release', title_id: '415607F7', media_id: '43048167', entry_point: '82136AC8', supported: false },
    ],
    builds: [{
      id: 'b1', port_version: '1.0.0-test', revision: 'test',
      files: {
        nro: { file: 'builds/x.nro', sha256: '', size: 0 },
        config: { file: 'gh3.toml', sha256: '', size: 0 },
        licenses: { file: 'LICENSES.txt', sha256: '', size: 0 },
      },
    }],
    default_build: { test: 'b1' },
  };
  return { xex, data, files, inventory, manifest };
}

export function releaseBytes() {
  return {
    nro: new Uint8Array([0x4e, 0x52, 0x4f, 0x30, 1, 2, 3, 4]),
    config: new TextEncoder().encode('gh3_renderer = "native"\n'),
    licenses: new TextEncoder().encode('licenses\n'),
  };
}

// Collects a package into memory: { path: bytes } (for tests only; the real writers stream).
export class MemoryWriter {
  constructor() { this.files = new Map(); this.finished = false; }
  async addFile(path, size, chunks) {
    const parts = [];
    for await (const c of chunks) parts.push(c.slice());
    const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
    let o = 0;
    for (const p of parts) { out.set(p, o); o += p.length; }
    if (out.length !== size) throw new Error(`${path}: expected ${size}, got ${out.length}`);
    this.files.set(path, out);
  }
  async finish() { this.finished = true; }
}

export async function buildPackage(identification, manifest, opts = {}) {
  const entries = planPackage(identification, manifest, releaseBytes(), opts);
  const writer = new MemoryWriter();
  await writePackage(entries, writer, opts);
  return { entries, writer };
}

// A zip into memory, for checking the archive with an external tool.
export function memoryZip() {
  const chunks = [];
  const sink = { write: async (b) => { chunks.push(b.slice()); }, close: async () => {} };
  return { writer: new ZipWriter(sink), bytes: () => Buffer.concat(chunks) };
}
