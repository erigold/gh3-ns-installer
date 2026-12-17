// Builds an XDVDFS ("xiso") disc image from a list of files, for tests only: the page's disc reader (lib/iso.js)
// must find in it exactly the files that went in. Nothing here is from a real disc.
// Usage: node tools/make_xiso.mjs <folder> <out.iso>   (streams; the folder may be several GB)
import fs from 'node:fs';
import path from 'node:path';

const SECTOR = 2048;
const MAGIC = 'MICROSOFT*XBOX*MEDIA';

function tree(files) {
  const root = { dirs: new Map(), files: [] };
  for (const f of files) {
    const parts = f.path.split('/');
    let node = root;
    for (const part of parts.slice(0, -1)) {
      if (!node.dirs.has(part)) node.dirs.set(part, { dirs: new Map(), files: [] });
      node = node.dirs.get(part);
    }
    node.files.push({ ...f, name: parts[parts.length - 1] });
  }
  return root;
}

const sectorsFor = (bytes) => Math.max(1, Math.ceil(bytes / SECTOR));

// Directory table: entries chained through their right child, each 4-byte aligned.
function tableSize(node) {
  let size = 0;
  for (const name of [...node.dirs.keys(), ...node.files.map((f) => f.name)]) {
    size += Math.ceil((14 + Buffer.byteLength(name, 'latin1')) / 4) * 4;
  }
  return Math.max(size, 4);
}

// Assigns sectors: volume descriptor at 32, then all tables, then file data.
export function layout(files) {
  const root = tree(files);
  let next = 33;
  const tables = [];
  const assignTables = (node) => {
    node.size = tableSize(node);
    node.sector = next;
    next += sectorsFor(node.size);
    tables.push(node);
    for (const child of node.dirs.values()) assignTables(child);
  };
  assignTables(root);
  const data = [];
  const assignFiles = (node) => {
    for (const f of node.files) {
      f.sector = next;
      next += f.size ? sectorsFor(f.size) : 0;
      data.push(f);
    }
    for (const child of node.dirs.values()) assignFiles(child);
  };
  assignFiles(root);
  return { root, tables, data, size: next * SECTOR };
}

function tableBytes(node) {
  const buf = Buffer.alloc(sectorsFor(node.size) * SECTOR, 0xff);
  const items = [
    ...[...node.dirs.entries()].map(([name, d]) => ({ name, sector: d.sector, size: d.size, attr: 0x10 })),
    ...node.files.map((f) => ({ name: f.name, sector: f.sector, size: f.size, attr: 0x80 })),
  ];
  let offset = 0;
  items.forEach((item, i) => {
    const name = Buffer.from(item.name, 'latin1');
    const length = Math.ceil((14 + name.length) / 4) * 4;
    const right = i + 1 < items.length ? (offset + length) / 4 : 0;
    buf.writeUInt16LE(0, offset);
    buf.writeUInt16LE(right, offset + 2);
    buf.writeUInt32LE(item.sector, offset + 4);
    buf.writeUInt32LE(item.size, offset + 8);
    buf[offset + 12] = item.attr;
    buf[offset + 13] = name.length;
    name.copy(buf, offset + 14);
    offset += length;
  });
  return buf;
}

// write(buffer, position) is called in increasing position order.
export async function writeXiso(files, write) {
  const plan = layout(files);
  const descriptor = Buffer.alloc(SECTOR);
  descriptor.write(MAGIC, 0, 'latin1');
  descriptor.writeUInt32LE(plan.root.sector, 0x14);
  descriptor.writeUInt32LE(plan.root.size, 0x18);
  descriptor.write(MAGIC, 0x7ec, 'latin1');
  await write(Buffer.alloc(32 * SECTOR), 0);
  await write(descriptor, 32 * SECTOR);
  for (const t of plan.tables) await write(tableBytes(t), t.sector * SECTOR);
  for (const f of plan.data) {
    let done = 0;
    while (done < f.size) {
      const n = Math.min(8 * 1024 * 1024, f.size - done);
      const chunk = Buffer.from(await f.read(done, n));
      await write(chunk, f.sector * SECTOR + done);
      done += n;
    }
    const pad = f.size % SECTOR;
    if (pad) await write(Buffer.alloc(SECTOR - pad), f.sector * SECTOR + f.size);
  }
  return plan.size;
}

export async function xisoBuffer(files) {
  const plan = layout(files);
  const out = Buffer.alloc(plan.size);
  await writeXiso(files, (b, pos) => b.copy(out, pos));
  return out;
}

function walk(dir, prefix = '') {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...walk(path.join(dir, e.name), rel));
    else if (e.isFile()) out.push(rel);
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [folder, out] = process.argv.slice(2);
  if (!folder || !out) {
    console.error('usage: node tools/make_xiso.mjs <folder> <out.iso>');
    process.exit(2);
  }
  const files = walk(folder).map((rel) => {
    const full = path.join(folder, rel);
    return {
      path: rel,
      size: fs.statSync(full).size,
      read: async (offset, length) => {
        const fd = fs.openSync(full, 'r');
        const buf = Buffer.alloc(length);
        fs.readSync(fd, buf, 0, length, offset);
        fs.closeSync(fd);
        return buf;
      },
    };
  });
  const fd = fs.openSync(out, 'w');
  const size = await writeXiso(files, (b, pos) => {
    fs.writeSync(fd, b, 0, b.length, pos);
  });
  fs.closeSync(fd);
  console.log(`${out}: ${files.length} files, ${size} bytes`);
}
