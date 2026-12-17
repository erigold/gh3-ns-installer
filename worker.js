// Identifies the game and builds the package off the main thread.
// Adapted from nfsmw-nx-installer by StevensND and the-simpsons-game-nx-installer by R-drg (GPL-3.0): the zip goes
// to the download service worker one chunk per "pull", so memory stays bounded however big the package is.
// Added for GH3: inventory check, a File System Access file or folder as the output, and cancellation.

import { ZipWriter, zipSize } from './lib/zip.js';
import { identifyGame, planPackage, writePackage, InstallerError } from './lib/installer.js';
import { fetchBuild, fetchJson } from './lib/release.js';
import { gameFilesFrom } from './lib/sources.js';
import { DirectoryWriter } from './lib/directory.js';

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
  log('Getting the port build...');
  const release = await fetchBuild(RELEASE, id.build, {
    signal: controller.signal,
    onProgress: (done, total) => post({ type: 'progress', phase: 'download', done, total }),
  });
  log('Port build checked (SHA-256).');
  const entries = planPackage(id, manifest, release, { mode });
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
    progress: (done, all) => post({ type: 'progress', phase: 'package', done, total: all }),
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
    await run({ ...data, sink });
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
