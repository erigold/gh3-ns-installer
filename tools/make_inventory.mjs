// Writes the inventory of a validated disc: [path, size, crc32] of every game file except default.xex.
// Only names, sizes and checksums go into the repository, never the files.
// Usage: node tools/make_inventory.mjs <extracted game folder> <revision id> [out.json]
import fs from 'node:fs';
import path from 'node:path';
import { crc32Update } from '../lib/zip.js';
import { isGameFile } from '../lib/installer.js';

const [root, revision, outArg] = process.argv.slice(2);
if (!root || !revision) {
  console.error('usage: node tools/make_inventory.mjs <game folder> <revision id> [out.json]');
  process.exit(2);
}
const out = outArg || `release/games/${revision}.inventory.json`;

function walk(dir, prefix = '') {
  const result = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      result.push(...walk(path.join(dir, entry.name), rel));
    } else if (entry.isFile()) {
      result.push(rel);
    }
  }
  return result;
}

const files = walk(root)
  .filter((p) => isGameFile(p) && p.toLowerCase() !== 'default.xex')
  .sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
const buffer = Buffer.alloc(8 * 1024 * 1024);
const entries = [];
let total = 0;
for (const rel of files) {
  const fd = fs.openSync(path.join(root, rel), 'r');
  let crc = 0;
  let size = 0;
  for (;;) {
    const n = fs.readSync(fd, buffer, 0, buffer.length, null);
    if (!n) break;
    crc = crc32Update(crc, buffer.subarray(0, n));
    size += n;
  }
  fs.closeSync(fd);
  entries.push([rel, size, crc]);
  total += size;
}
const inventory = { schema: 1, revision, file_count: entries.length, total_bytes: total, files: entries };
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(inventory, null, 0).replace(/\],\[/g, '],\n[') + '\n');
console.log(`${out}: ${entries.length} files, ${total} bytes`);
