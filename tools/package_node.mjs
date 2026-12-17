// Builds the SD package in Node from an extracted game folder or a disc image, with the same lib/ code the page
// runs, and reports time and memory. For verification; the page itself never uploads anything.
// Usage: node tools/package_node.mjs <game folder | disc.iso> <out folder | out.zip> [--with-nro <path>]
//   out ending in .zip -> streamed zip; otherwise -> a folder (like the "write to a folder" option).
// The NRO is read from release/builds/ (git-ignored, local) and checked against the manifest by SHA-256.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { identifyGame, planPackage, writePackage } from '../lib/installer.js';
import { listIsoFiles } from '../lib/iso.js';
import { ZipWriter } from '../lib/zip.js';
import { sha256 } from '../lib/installer.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [input, output] = process.argv.slice(2);
if (!input || !output) {
  console.error('usage: node tools/package_node.mjs <game folder | disc.iso> <out folder | out.zip>');
  process.exit(2);
}

const nodeFile = (full, rel) => ({
  path: rel,
  size: fs.statSync(full).size,
  read: async (offset, length) => {
    const fd = fs.openSync(full, 'r');
    try {
      const buf = Buffer.alloc(Math.min(length, fs.statSync(full).size - offset));
      fs.readSync(fd, buf, 0, buf.length, offset);
      return new Uint8Array(buf.buffer, buf.byteOffset, buf.length);
    } finally {
      fs.closeSync(fd);
    }
  },
});
const walk = (dir, prefix = '') => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const rel = prefix ? `${prefix}/${e.name}` : e.name;
  return e.isDirectory() ? walk(path.join(dir, e.name), rel) : e.isFile() ? [nodeFile(path.join(dir, e.name), rel)] : [];
});

const manifest = JSON.parse(fs.readFileSync(path.join(root, 'release/manifest.json'), 'utf8'));
const inventoryOf = async (file) => JSON.parse(fs.readFileSync(path.join(root, 'release', file), 'utf8'));

let peakRss = 0;
const sample = setInterval(() => { peakRss = Math.max(peakRss, process.memoryUsage().rss); }, 50);

const t0 = Date.now();
let files;
if (fs.statSync(input).isDirectory()) {
  files = walk(input);
} else {
  const blob = await fs.openAsBlob(input);
  files = await listIsoFiles(blob);
}
const id = await identifyGame(files, manifest, inventoryOf);
console.log(`status: ${id.status}  revision: ${id.revision?.id}  build: ${id.build?.id}`);
console.log(`xex sha256: ${id.xex?.sha256}`);
if (id.status !== 'supported') {
  if (id.check) console.log(`missing ${id.check.missing.length}, wrong size ${id.check.wrongSize.length}`);
  process.exit(1);
}
console.log(`inventory: ${id.check.matched.length} files matched, ${id.check.extra.length} extra`);

const read = (spec) => {
  const bytes = new Uint8Array(fs.readFileSync(path.join(root, 'release', spec.file)));
  return bytes;
};
const b = id.build.files;
const release = { nro: read(b.nro), config: read(b.config), licenses: read(b.licenses) };
for (const [k, spec] of Object.entries(b)) {
  const got = await sha256(release[k]);
  if (got !== spec.sha256 || release[k].length !== spec.size) throw new Error(`${k} does not match the manifest (${got})`);
}
console.log('port files match the manifest (SHA-256, size)');

const entries = planPackage(id, manifest, release);
const total = entries.reduce((s, e) => s + e.size, 0);
let last = -1;
const progress = (d, t) => { const p = Math.floor((d / t) * 10); if (p !== last) { last = p; console.log(`  ${p * 10} %`); } };

if (output.endsWith('.zip')) {
  const fd = fs.openSync(output, 'w');
  const sink = { write: async (bytes) => { fs.writeSync(fd, bytes); }, close: async () => fs.closeSync(fd) };
  await writePackage(entries, new ZipWriter(sink), { progress });
} else {
  // Same behaviour as DirectoryWriter: one file at a time, written whole.
  const writer = {
    async addFile(p, size, chunks) {
      const full = path.join(output, p);
      fs.mkdirSync(path.dirname(full), { recursive: true });
      const fd = fs.openSync(full, 'w');
      let n = 0;
      try { for await (const c of chunks) { fs.writeSync(fd, c); n += c.length; } } finally { fs.closeSync(fd); }
      if (n !== size) throw new Error(`${p}: expected ${size}, wrote ${n}`);
    },
    async finish() {},
  };
  await writePackage(entries, writer, { progress });
}
clearInterval(sample);
const seconds = (Date.now() - t0) / 1000;
console.log(JSON.stringify({
  files: entries.length, bytes: total, seconds: Number(seconds.toFixed(1)),
  mb_per_s: Number((total / 1048576 / seconds).toFixed(1)), peak_rss_mb: Math.round(peakRss / 1048576),
}));
