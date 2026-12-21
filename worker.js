// Identifies the game and builds the package off the main thread.
// Adapted from nfsmw-nx-installer by StevensND and the-simpsons-game-nx-installer by R-drg (GPL-3.0): the zip goes
// to the download service worker one chunk per "pull", so memory stays bounded however big the package is.
// Added for GH3: inventory check, a File System Access file or folder as the output, and cancellation.

import { ZipWriter, zipSize } from './lib/zip.js';
import { identifyGame, planPackage, sha256, writePackage, InstallerError } from './lib/installer.js';
import { fetchBuild, fetchJson } from './lib/release.js';
import { gameFilesFrom } from './lib/sources.js';
import { DirectoryWriter } from './lib/directory.js';
import { mergeUpdateConfig } from './lib/update-config.js';
import { readFile, recoverUpdate, writeUpdate } from './lib/update-directory.js';

const RELEASE = new URL('./release/', self.location.href).href;
const controller = new AbortController();
let activeSink = null;

const post = (message) => postMessage(message);
const log = (text) => post({ type: 'log', text });

// The download stream of sw.js.
function portSink(port) {
  let credits = 0;
  let cancelled = false;
  let waiting = null;
  controller.signal.addEventListener('abort', () => {
    cancelled = true;
    if (waiting) {
      const wake = waiting;
      waiting = null;
      wake();
    }
  });
  port.onmessage = ({ data }) => {
    if (data.type === 'pull') {
      credits++;
    } else if (data.type === 'cancel') {
      cancelled = true;
      controller.abort();
    }
    if (waiting) {
      const wake = waiting;
      waiting = null;
      wake();
    }
  };
  return {
    async write(bytes) {
      while (!credits) {
        if (cancelled) throw new InstallerError('cancelled', 'The download was cancelled.');
        await new Promise((resolve) => (waiting = resolve));
      }
      if (cancelled) throw new InstallerError('cancelled', 'The download was cancelled.');
      credits--;
      const copy = bytes.slice();
      port.postMessage({ type: 'chunk', buffer: copy.buffer }, [copy.buffer]);
    },
    async close() {
      port.postMessage({ type: 'end' });
    },
    async fail(message) {
      port.postMessage({ type: 'error', message });
    },
  };
}

// A file chosen with showSaveFilePicker(): written in place, committed only when complete.
async function fileHandleSink(handle) {
  const writable = await handle.createWritable({ keepExistingData: false });
  return {
    write: (bytes) => writable.write(bytes),
    close: () => writable.close(),
    async fail() {
      try {
        await writable.abort();
      } catch {
        // already closed
      }
    },
  };
}

async function loadManifest() {
  return fetchJson(new URL('manifest.json', RELEASE).href);
}

function summary(id) {
  return {
    status: id.status,
    xex: id.xex ? { sha256: id.xex.sha256, size: id.xex.size, info: id.xex.info } : null,
    revision: id.revision || null,
    build: id.build || null,
    gameBytes: id.files ? id.files.reduce((s, f) => s + f.size, 0) : 0,
    gameFiles: id.files ? id.files.length : 0,
    check: id.check
      ? {
          missing: id.check.missing,
          wrongSize: id.check.wrongSize,
          extra: id.check.extra,
          matched: id.check.matched.length,
        }
      : null,
  };
}

async function identify(source, manifest) {
  const files = await gameFilesFrom(source);
  return identifyGame(files, manifest, (file) => fetchJson(new URL(file, RELEASE).href));
}

async function portDirectory(directory, path) {
  for (const part of path.split('/')) directory = await directory.getDirectoryHandle(part);
  return directory;
}

async function hasInstallation(selected, { sd_root: path, config_file: configFile, game_dir: gameDir }) {
  try {
    const directory = await portDirectory(selected, path);
    const config = await readFile(directory, configFile);
    if (config?.size) return true;
    const game = await directory.getDirectoryHandle(gameDir);
    return Boolean(await readFile(game, 'default.xex'));
  } catch (error) {
    if (error.name !== 'NotFoundError') throw error;
    return false;
  }
}

async function installedDirectory(selected, { sd_root: path, game_dir: gameDir }, xex) {
  try {
    const directory = await portDirectory(selected, path);
    const game = await directory.getDirectoryHandle(gameDir);
    const installed = await readFile(game, 'default.xex');
    if (installed?.size === xex.size && await sha256(new Uint8Array(await installed.arrayBuffer())) === xex.sha256) {
      return directory;
    }
  } catch (error) {
    if (!['NotFoundError', 'TypeMismatchError'].includes(error.name)) throw error;
  }
  throw new InstallerError('updateTarget', 'Select the root of the SD card with the matching installed game.');
}

function writeProgress(done, total) {
  post({ type: 'progress', phase: 'package', done, total });
}

async function run(data) {
  const manifest = await loadManifest();
  log('Reading the game files...');
  const id = await identify(data.source, manifest);
  post({ type: 'identified', summary: summary(id) });
  if (data.type === 'identify') {
    return;
  }
  const mode = data.mode;
  if (!id.build || (mode === 'full' && id.status !== 'supported') ||
      (mode === 'update' && !['supported', 'executableOnly', 'incomplete'].includes(id.status))) {
    throw new InstallerError('notReady', 'These files cannot be used for this package.');
  }
  log(`Game: ${manifest.title.name}, ${id.revision.name}. Port build ${id.build.port_version}.`);
  const directUpdate = mode === 'update' && data.output === 'directory';
  const allowed = [manifest.port.config_file, 'LICENSES.txt', 'README-INSTALL.txt', manifest.port.nro_file];
  let target;
  if (directUpdate) {
    target = await installedDirectory(data.directory, manifest.port, id.xex);
    if (await recoverUpdate(target, allowed)) log('Recovered the previous interrupted update.');
  } else if (mode === 'update' && id.build.config_schema?.min_compatible > 1) {
    throw new InstallerError('configMigration', 'This build requires checking the installed configuration. Use the folder updater.');
  }
  log('Getting the port build...');
  const release = await fetchBuild(RELEASE, id.build, {
    signal: controller.signal,
    onProgress: (done, total) => post({ type: 'progress', phase: 'download', done, total }),
  });
  log('Port build checked (SHA-256).');
  if (directUpdate) {
    const installed = await readFile(target, manifest.port.config_file);
    const existing = installed ? new Uint8Array(await installed.arrayBuffer()) : null;
    const config = mergeUpdateConfig(existing, release.config, id.build.config_schema);
    const root = manifest.port.sd_root + '/';
    const planned = planPackage(id, manifest, release, { mode, updateConfig: config });
    const entries = planned.map(({ path, bytes }) => ({ name: path.slice(root.length), bytes }));
    entries.sort((first, second) => allowed.indexOf(first.name) - allowed.indexOf(second.name));
    log(config ? 'Preparing the configuration and port update.' : 'Preserving your existing gh3.toml.');
    log('Preparing the replacements and backup before writing the update.');
    const started = performance.now();
    const result = await writeUpdate(target, entries, allowed, {
      signal: controller.signal, progress: writeProgress,
    });
    post({ type: 'done', result: { ...result, seconds: (performance.now() - started) / 1000 } });
    return;
  }
  const preserveConfig = mode === 'full' && data.output === 'directory' &&
    await hasInstallation(data.directory, manifest.port);
  if (preserveConfig) log('Preserving the existing installation language.');
  const entries = planPackage(id, manifest, release, { mode, language: data.language, preserveConfig });
  const total = entries.reduce((s, e) => s + e.size, 0);
  let writer;
  if (data.output === 'directory') {
    writer = new DirectoryWriter(data.directory);
    activeSink = { fail: () => writer.abort() };
    post({ type: 'size', bytes: total, files: entries.length });
  } else {
    const size = zipSize(entries.map((e) => ({ path: e.path, size: e.size })));
    post({ type: 'size', bytes: size, files: entries.length });
    const sink = data.output === 'file' ? await fileHandleSink(data.file) : data.sink;
    activeSink = sink;
    writer = new ZipWriter(sink);
  }
  log(`Writing ${entries.length} files...`);
  const started = performance.now();
  const result = await writePackage(entries, writer, {
    signal: controller.signal,
    progress: writeProgress,
  });
  post({ type: 'done', result: { ...result, seconds: (performance.now() - started) / 1000 } });
}

self.onmessage = async ({ data }) => {
  if (data.type === 'cancel') {
    controller.abort();
    return;
  }
  // The download port is listened to before anything else, so a cancelled download reaches this worker.
  const sink = data.output === 'zip' && data.port ? portSink(data.port) : null;
  try {
    if (data.output === 'directory' && navigator.locks) {
      await navigator.locks.request('gh3-installer-directory-write', { ifAvailable: true }, (lock) => {
        if (!lock) throw new InstallerError('updateBusy', 'Another installer tab is writing to a folder. Try again once it finishes.');
        return run({ ...data, sink });
      });
    } else {
      await run({ ...data, sink });
    }
  } catch (error) {
    activeSink = activeSink || sink;
    const message = error.message || String(error);
    if (activeSink) {
      try {
        await activeSink.fail(message);
      } catch {
        // nothing more to tell the download
      }
    }
    post({ type: 'error', code: error.code || 'error', message, details: error.details || null });
  }
};
