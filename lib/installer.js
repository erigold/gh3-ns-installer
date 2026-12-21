// Identification and packaging of a GH3 Switch installation from the player's own files.
//
// The shape follows nfsmw-nx-installer by StevensND (GPL-3.0), by way of the-simpsons-game-nx-installer by R-drg
// (GPL-3.0): identify default.xex by its SHA-256, take the port build made for it from the manifest, check the
// build's files, and stream the package. GH3-specific: the layout of sdmc:/switch/gh3-nx/ comes from gh3-ns
// (tools/build_user_nro.py, README "Install on Switch"), every DATA file is checked against the inventory of the
// validated disc (size before writing, CRC-32 while writing), and the package can be a zip or a folder.
//
// files everywhere: [{ path, size, read(offset, length) -> Promise<Uint8Array> }] with "/" separators.

import { crc32Update } from './zip.js';
import { parseXex, matchRevision, hex32 } from './xex.js';
import { parse } from './vendor/smol-toml/parse.js';
import { stringify } from './vendor/smol-toml/stringify.js';

export const CHUNK = 8 * 1024 * 1024;

export async function sha256(bytes) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return [...digest].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export class InstallerError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.code = code;
    this.details = details;
  }
}

// Files that come with a dump but are not the game: the system update partition ($SYSTEMUPDATE), and notes,
// checksums and file-manager litter (macOS .DS_Store and ._ AppleDouble files, Windows Thumbs.db/desktop.ini).
// Adapted from the-simpsons-game-nx-installer (GPL-3.0).
export function isGameFile(path) {
  const parts = path.split('/');
  if (parts.some((p) => p.startsWith('$'))) {
    return false;
  }
  const name = parts[parts.length - 1].toLowerCase();
  if (name === 'thumbs.db' || name === 'desktop.ini' || name === '.ds_store' || name.startsWith('._')) {
    return false;
  }
  return parts.length > 1 || !/\.(nfo|txt|sfv|md5|sha1|url|jpg|png)$/i.test(name);
}

// A folder can be chosen one level too high: the game starts where its shallowest default.xex is.
// From the-simpsons-game-nx-installer (GPL-3.0).
export function rootAtExecutable(files) {
  const xex = files
    .filter((f) => /(^|\/)default\.xex$/i.test(f.path))
    .sort((a, b) => a.path.split('/').length - b.path.split('/').length)[0];
  if (!xex) {
    return files;
  }
  const prefix = xex.path.slice(0, xex.path.length - 'default.xex'.length);
  return files.filter((f) => f.path.startsWith(prefix)).map((f) => ({ ...f, path: f.path.slice(prefix.length) }));
}

// Puts together the sources the player chose (a disc image, a game folder, a DATA folder, a loose default.xex)
// into one list rooted at the game: default.xex and DATA/... A folder whose own files look like the inside of
// DATA (COMPRESSED/, MUSIC/...) is taken as DATA itself.
export function combineSources({ files = [], dataFiles = null, xexFile = null, dataMarkers = ['COMPRESSED/', 'MUSIC/'] }) {
  let out = rootAtExecutable(files);
  if (dataFiles && dataFiles.length) {
    const lower = (f) => f.path.toLowerCase();
    let data = dataFiles;
    if (data.every((f) => lower(f).startsWith('data/'))) {
      data = data.map((f) => ({ ...f, path: f.path.slice(5) }));
    }
    const looksLikeData = data.some((f) => dataMarkers.some((m) => lower(f).startsWith(m.toLowerCase())));
    if (!looksLikeData) {
      throw new InstallerError('notDataFolder', 'The chosen folder is not the DATA folder of the disc.');
    }
    out = out.filter((f) => !f.path.toLowerCase().startsWith('data/'));
    out.push(...data.map((f) => ({ ...f, path: `DATA/${f.path}` })));
  }
  if (xexFile) {
    out = out.filter((f) => f.path.toLowerCase() !== 'default.xex');
    out.push({ ...xexFile, path: 'default.xex' });
  }
  return out;
}

export function findBuild(manifest, revisionId, buildId = null) {
  const id = buildId || manifest.default_build?.[revisionId];
  return manifest.builds.find((b) => b.id === id && b.revision === revisionId) || null;
}

// Compares the chosen files with the inventory of the validated disc. Inventory entries: [path, size, crc32].
// Paths compare without case (XDVDFS and the SD card's FAT32/exFAT do not distinguish it).
export function checkInventory(files, inventory) {
  const byPath = new Map(files.map((f) => [f.path.toLowerCase(), f]));
  const missing = [];
  const wrongSize = [];
  const matched = [];
  for (const [path, size, crc] of inventory.files) {
    const f = byPath.get(path.toLowerCase());
    if (!f) {
      missing.push(path);
    } else if (f.size !== size) {
      wrongSize.push({ path, expected: size, found: f.size });
    } else {
      matched.push({ file: f, crc });
    }
  }
  const known = new Set(inventory.files.map(([p]) => p.toLowerCase()));
  const extra = files
    .filter((f) => f.path.toLowerCase() !== 'default.xex' && !known.has(f.path.toLowerCase()))
    .map((f) => f.path);
  return { missing, wrongSize, extra, matched };
}

// Identifies the game. Returns {
//   xex: { sha256, size, info } | null, revision (manifest entry by hash, or by header for a known unsupported
//   release), supported, build, inventory check (when an inventory loader is given), status }
// status: 'supported' | 'executableOnly' | 'incomplete' | 'unsupportedRevision' | 'notGh3' | 'notXex' | 'noExecutable'
export async function identifyGame(allFiles, manifest, loadInventory = null) {
  const files = allFiles.filter((f) => isGameFile(f.path));
  const xexFile = files.find((f) => f.path.toLowerCase() === 'default.xex');
  if (!xexFile) {
    return { status: 'noExecutable', files };
  }
  if (xexFile.size > 64 * 1024 * 1024) {
    return { status: 'notXex', files };
  }
  const bytes = await xexFile.read(0, xexFile.size);
  const info = parseXex(bytes);
  const xex = { sha256: await sha256(bytes), size: bytes.length, info };
  if (!info) {
    return { status: 'notXex', xex, files };
  }
  const titleId = hex32(info.titleId);
  if (titleId !== manifest.title.title_id.toUpperCase()) {
    return { status: 'notGh3', xex, files };
  }
  const revision = manifest.revisions.find((r) => r.supported && r.xex_sha256 === xex.sha256) || null;
  if (!revision) {
    // Same game, but not the executable the port was compiled from: name the release when the header is known.
    const known = matchRevision(info, manifest.revisions);
    return { status: 'unsupportedRevision', xex, revision: known, files };
  }
  const build = findBuild(manifest, revision.id);
  const result = { status: 'supported', xex, revision, build, files };
  const hasData = files.some((f) => f.path.toLowerCase().startsWith('data/'));
  if (!hasData) {
    result.status = 'executableOnly';
    return result;
  }
  if (loadInventory && revision.inventory) {
    const inventory = await loadInventory(revision.inventory);
    result.inventory = inventory;
    result.check = checkInventory(files, inventory);
    if (result.check.missing.length || result.check.wrongSize.length) {
      result.status = 'incomplete';
    }
  }
  return result;
}

export function installReadme(manifest, build, revision, xexSha) {
  const root = manifest.port.sd_root;
  return `GH3 Switch (gh3-nx) - SD card package
=====================================

Made by the GH3 Switch web installer from your own Guitar Hero III (Xbox 360) files.
For personal use. The port contains recompiled game code. Keep this package private.

1. For a new installation, extract the zip at the ROOT of your Switch SD card, so that this file ends up at
   sdmc:/${root}/README-INSTALL.txt
   (or copy the ${root.split('/').pop()}/ folder into sdmc:/switch/).
   For an update, close the game, extract the update ZIP to a temporary folder,
   and copy only gh3-nx.nro, LICENSES.txt and README-INSTALL.txt into the existing
   sdmc:/${root}/ folder, replacing those files individually. Keep gh3.toml and
   the rest of the installation in place.
2. Start the Homebrew Menu in Application Mode (hold R while launching an installed game;
   never from the Album, which runs in Applet Mode) and start ${manifest.port.nro_file}.
3. Custom songs (Clone Hero songs converted with the GH3 Switch song converter) go, one folder
   per song, in sdmc:/${root}/${manifest.port.custom_songs_dir}/
   and appear under Quickplay > Setlist > L (DOWNLOADED SONGS).
4. Manually changing user_language in gh3.toml can make the game use a different save.
   The previous save and its progress stay on the SD card.

Game: ${manifest.title.name} - ${revision.name}
default.xex SHA-256: ${xexSha}
Port build: ${build.port_version} (${build.id})
${manifest.port.nro_file} SHA-256: ${build.files.nro.sha256}
Source code of the port: ${manifest.port.source}
`;
}

function configForLanguage(template, language) {
  if (![1, 3, 4, 5, 6].includes(language)) {
    throw new InstallerError('language', 'Choose one of the five languages from the game disc.');
  }
  try {
    const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(template);
    const settings = parse(text, { integersAsBigInt: true });
    const [header] = /^(?:\uFEFF)?(?:[ \t]*(?:#[^\r\n]*)?\r?\n)*/.exec(text);
    const eol = text.includes('\r\n') ? '\r\n' : '\n';
    if (Object.hasOwn(settings, 'user_language')) {
      settings.user_language = BigInt(language);
      return new TextEncoder().encode(header + stringify(settings, { numbersAsFloat: true }).replaceAll('\n', eol));
    }
    return new TextEncoder().encode(header + `user_language = ${language}${eol}` + text.slice(header.length));
  } catch {
    throw new InstallerError('configInvalid', 'The release configuration could not be prepared.');
  }
}

// The list of entries of the package, in order: [{ path, size, bytes? | file?, crc? }].
// release: { nro, config, licenses } as Uint8Arrays already checked against the manifest.
// Update archives omit the configuration so extraction preserves the destination's preferences.
export function planPackage(identification, manifest, release,
  { mode = 'full', updateConfig = null, language = 1, preserveConfig = false } = {}) {
  const { build, revision, xex } = identification;
  if (!build) {
    throw new InstallerError('noBuild', 'There is no port build for this game.');
  }
  if (mode === 'full' && identification.status !== 'supported') {
    throw new InstallerError('incomplete', 'The game files are not complete.');
  }
  const root = manifest.port.sd_root;
  const encoder = new TextEncoder();
  let config = updateConfig;
  if (mode === 'full') config = preserveConfig ? null : configForLanguage(release.config, language);
  const fixed = [
    { path: `${root}/${manifest.port.nro_file}`, bytes: release.nro },
    ...(config ? [{ path: `${root}/${manifest.port.config_file}`, bytes: config }] : []),
    { path: `${root}/LICENSES.txt`, bytes: release.licenses },
    { path: `${root}/README-INSTALL.txt`, bytes: encoder.encode(installReadme(manifest, build, revision, xex.sha256)) },
  ].map((e) => ({ ...e, size: e.bytes.length }));
  if (mode === 'update') {
    return fixed;
  }
  const crcByPath = new Map((identification.check?.matched || []).map((m) => [m.file.path, m.crc]));
  const game = identification.files
    .slice()
    .sort((a, b) => a.path.toLowerCase().localeCompare(b.path.toLowerCase()))
    .map((f) => ({
      path: `${root}/${manifest.port.game_dir}/${f.path}`,
      size: f.size,
      file: f,
      crc: crcByPath.get(f.path),
    }));
  return [...fixed, ...game];
}

async function* chunksOf(file, signal) {
  for (let offset = 0; offset < file.size; offset += CHUNK) {
    if (signal?.aborted) {
      throw new InstallerError('cancelled', 'Cancelled.');
    }
    yield await file.read(offset, Math.min(CHUNK, file.size - offset));
  }
}

// Writes the planned entries. writer: { addFile(path, size, chunks), finish() } (ZipWriter or DirectoryWriter).
// Every game file is checked against the CRC-32 of the validated disc as it is copied; a mismatch stops the
// package (the zip download is failed, so a damaged package is never completed).
export async function writePackage(entries, writer, { progress = () => {}, log = () => {}, signal = null } = {}) {
  const total = entries.reduce((sum, e) => sum + e.size, 0);
  let done = 0;
  let lastReport = 0;
  for (const e of entries) {
    if (signal?.aborted) {
      throw new InstallerError('cancelled', 'Cancelled.');
    }
    let crc = 0;
    const source = e.bytes ? [e.bytes] : chunksOf(e.file, signal);
    const counted = (async function* () {
      for await (const chunk of source) {
        crc = crc32Update(crc, chunk);
        done += chunk.length;
        yield chunk;
        if (done - lastReport >= 32 * 1024 * 1024 || done === total) {
          lastReport = done;
          progress(done, total);
        }
      }
    })();
    await writer.addFile(e.path, e.size, counted);
    if (e.crc !== undefined && e.crc !== crc) {
      throw new InstallerError('corrupt', `Damaged file: ${e.path} does not match the original disc (CRC-32).`, {
        path: e.path,
        expected: e.crc,
        found: crc,
      });
    }
  }
  await writer.finish();
  progress(total, total);
  log(`${entries.length} files, ${total} bytes`);
  return { files: entries.length, bytes: total };
}
