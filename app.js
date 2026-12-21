// The page: choosing the game, identifying it and running the worker that makes the package.
// Structure adapted from nfsmw-nx-installer by StevensND and the-simpsons-game-nx-installer by R-drg (GPL-3.0).
import { folderEntries } from './lib/sources.js';
import { sha256 } from './lib/installer.js';

const manifestPromise = fetch('./release/manifest.json', { cache: 'no-cache' }).then((r) => r.json());
let downloadFrame = null;

export function formatSize(bytes) {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${bytes} B`;
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

// ---- download helper (sw.js) -------------------------------------------------------------------------------
async function downloadHelper() {
  if (!('serviceWorker' in navigator)) {
    throw new Error('noStreaming');
  }
  await navigator.serviceWorker.register('./sw.js');
  const registration = await navigator.serviceWorker.ready;
  if (!navigator.serviceWorker.controller) {
    const claimed = new Promise((resolve) =>
      navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }));
    // a forced reload opens the page without its service worker, which then has to take it back
    registration.active.postMessage({ type: 'claim' });
    await claimed;
  }
  navigator.serviceWorker.controller.postMessage({ type: 'keep-page' });
  return navigator.serviceWorker.controller;
}
const helper = downloadHelper();
helper.catch(() => {});

// ---- tabs ----------------------------------------------------------------------------------------------------
function showTab() {
  const tab = location.hash === '#updater' ? 'updater' : 'installer';
  for (const section of document.querySelectorAll('section.tool')) {
    section.hidden = section.id !== tab;
  }
  for (const a of document.querySelectorAll('nav a[data-tab]')) {
    a.classList.toggle('active', a.dataset.tab === tab);
  }
}
window.addEventListener('hashchange', showTab);
showTab();

manifestPromise.then((m) => {
  const channel = document.getElementById('channel');
  if (m.distribution?.status !== 'public') {
    channel.hidden = false;
    const channelNames = {
      stable: `Stable installer ${m.manifest_version}`,
      'release-candidate': 'Release candidate',
    };
    const channelName = channelNames[m.distribution?.status] ?? 'Development version';
    channel.textContent = `${channelName}: you can check your game files here. Packaging requires the port binary, which is available only on a private test server.`;
  }
}, () => {});

// ---- one tool (installer or updater) -------------------------------------------------------------------------
class Tool {
  constructor(section) {
    this.section = section;
    this.mode = section.dataset.mode;
    this.source = {};
    this.installed = null;
    this.summary = null;
    this.check = 0;
    this.job = null;
    this.$ = (sel) => section.querySelector(sel);
    for (const input of section.querySelectorAll('input[type=file]')) {
      input.addEventListener('change', () => this.chosen(input));
    }
    for (const button of section.querySelectorAll('button[data-action]')) {
      button.addEventListener('click', () =>
        button.dataset.action === 'cancel' ? this.cancel() : this.makePackage(button.dataset.action));
    }
    this.setButtons();
  }

  log(text, error = false) {
    const box = this.$('[data-role=log]');
    const line = document.createElement('div');
    line.textContent = text;
    if (error) line.className = 'error';
    box.appendChild(line);
    box.scrollTop = box.scrollHeight;
  }

  chosen(input) {
    const kind = input.dataset.input;
    const files = [...input.files];
    input.value = '';
    if (!files.length) return;
    if (kind === 'installed') {
      this.installed = files[0];
      this.renderChosen();
      this.renderInstalled();
      return;
    }
    if (kind === 'iso') {
      this.source = { iso: files[0] };
    } else if (kind === 'folder') {
      this.source = { folder: folderEntries(files) };
    } else if (kind === 'data') {
      delete this.source.iso;
      this.source.data = folderEntries(files);
    } else if (kind === 'xex') {
      delete this.source.iso;
      this.source.xex = files[0];
    }
    this.renderChosen();
    this.identify();
  }

  renderChosen() {
    const parts = [];
    const s = this.source;
    if (s.iso) parts.push(`Disc image ${s.iso.name} (${formatSize(s.iso.size)})`);
    if (s.folder) parts.push(`Folder: ${s.folder.length} files (${formatSize(s.folder.reduce((a, e) => a + e.file.size, 0))})`);
    if (s.data) parts.push(`DATA folder: ${s.data.length} files (${formatSize(s.data.reduce((a, e) => a + e.file.size, 0))})`);
    if (s.xex) parts.push(`Executable ${s.xex.name} (${formatSize(s.xex.size)})`);
    if (this.installed) parts.push(`Installed program ${this.installed.name}`);
    this.$('[data-role=chosen]').textContent = parts.length ? parts.join(' · ') : 'Nothing chosen yet.';
  }

  ready() {
    const st = this.summary?.status;
    if (!this.summary?.build) return false;
    return this.mode === 'full' ? st === 'supported' : ['supported', 'executableOnly', 'incomplete'].includes(st);
  }

  setButtons() {
    const busy = Boolean(this.job);
    const ok = this.ready() && !busy;
    const set = (action, enabled, visible = true) => {
      const b = this.$(`button[data-action=${action}]`);
      if (b) {
        b.disabled = !enabled;
        b.hidden = !visible;
      }
    };
    set('zip', ok);
    set('directory', ok && 'showDirectoryPicker' in window, 'showDirectoryPicker' in window);
    set('file', ok && 'showSaveFilePicker' in window, 'showSaveFilePicker' in window);
    set('cancel', busy, busy);
    const language = this.$('#install-language');
    if (language) language.disabled = busy;
  }

  async identify() {
    const id = ++this.check;
    this.summary = null;
    this.setButtons();
    this.renderDetected({ status: 'checking' });
    const worker = new Worker('./worker.js', { type: 'module' });
    const result = await new Promise((resolve) => {
      worker.onmessage = ({ data }) => {
        if (data.type === 'identified') resolve(data.summary);
        else if (data.type === 'error') resolve({ status: 'error', message: data.message, code: data.code });
      };
      worker.onerror = (e) => resolve({ status: 'error', message: e.message || 'worker failed' });
      worker.postMessage({ type: 'identify', source: this.source });
    });
    worker.terminate();
    if (id !== this.check) return;
    this.summary = result;
    this.renderDetected(result);
    this.setButtons();
  }

  async renderDetected(s) {
    const box = this.$('[data-role=detected]');
    box.hidden = false;
    const m = await manifestPromise;
    const xexLine = s.xex ? `<div>default.xex SHA-256: <code>${s.xex.sha256}</code></div>` : '';
    let state = '';
    let cls = 'bad';
    let body = '';
    switch (s.status) {
      case 'checking':
        cls = '';
        state = 'Checking your files…';
        break;
      case 'supported':
        cls = 'good';
        state = 'Supported';
        body = `<div>${escapeHtml(m.title.name)} — ${escapeHtml(s.revision.name)}</div>
          <div>Port build: ${escapeHtml(s.build.port_version)}</div>
          ${s.check ? `<div>All ${s.check.matched} game files found with the expected sizes.</div>` : ''}
          ${s.check?.extra.length ? `<div>${s.check.extra.length} extra files will also be copied.</div>` : ''}`;
        break;
      case 'executableOnly':
        cls = this.mode === 'update' ? 'good' : 'bad';
        state = this.mode === 'update' ? 'Supported' : 'Only the executable';
        body = `<div>${escapeHtml(m.title.name)} — ${escapeHtml(s.revision.name)}. Port build: ${escapeHtml(s.build.port_version)}</div>` +
          (this.mode === 'full' ? '<div>The DATA folder of the disc is missing. Choose the whole extracted folder or the disc image.</div>' : '');
        break;
      case 'incomplete': {
        cls = this.mode === 'update' ? 'good' : 'bad';
        state = this.mode === 'update' ? 'Supported (executable)' : 'Game files missing or damaged';
        const missing = s.check.missing.slice(0, 50).map((p) => `<li>${escapeHtml(p)}</li>`).join('');
        const wrong = s.check.wrongSize.slice(0, 50)
          .map((w) => `<li>${escapeHtml(w.path)}: ${w.found} bytes, expected ${w.expected}</li>`).join('');
        body = `<div>${escapeHtml(s.revision.name)}. ${s.check.missing.length} missing, ${s.check.wrongSize.length} with the wrong size.</div>` +
          (missing ? `<div>Missing:</div><ul>${missing}</ul>` : '') +
          (wrong ? `<div>Wrong size (damaged or modified):</div><ul>${wrong}</ul>` : '') +
          (this.mode === 'full' ? '<div>Make a new copy of the disc and try again.</div>' : '');
        break;
      }
      case 'unsupportedRevision':
        state = 'Not supported';
        // The header can name a supported release while the bytes differ: that is a damaged or modified copy, not
        // another release, so the message must not say so.
        body = s.revision?.supported
          ? `<div>The header says Guitar Hero III — ${escapeHtml(s.revision.name)}, but the file is not identical to the executable the port was compiled from (modified or damaged). Make a new copy of the disc.</div>`
          : s.revision
          ? `<div>This is Guitar Hero III — ${escapeHtml(s.revision.name)}, but the port is compiled for another release. ${escapeHtml(s.revision.note || '')}</div>`
          : '<div>This is Guitar Hero III, but not an executable the port has been compiled and tested with (unknown or modified release).</div>';
        body += `<div>Supported: ${m.revisions.filter((r) => r.supported).map((r) => escapeHtml(r.name)).join(', ')}</div>`;
        break;
      case 'notGh3':
        state = 'Not Guitar Hero III';
        body = '<div>This default.xex belongs to another game.</div>';
        break;
      case 'notXex':
        state = 'Not an Xbox 360 executable';
        body = '<div>default.xex is not an XEX2 file. The file may be damaged or come from another system.</div>';
        break;
      case 'noExecutable':
        state = 'default.xex not found';
        body = '<div>Choose the disc image, the extracted game folder, or add default.xex.</div>';
        break;
      default:
        state = s.code === 'notDataFolder' ? 'That is not the DATA folder' : 'Could not read the files';
        body = `<div>${escapeHtml(s.message || '')}</div>`;
    }
    box.className = `detected ${cls}`;
    box.innerHTML = `<div class="state">${state}</div>${body}${xexLine}`;
    this.renderSpace();
  }

  renderSpace() {
    const s = this.summary;
    const el = this.$('[data-role=space]');
    if (!s || !s.build) {
      el.textContent = '';
      return;
    }
    const port = s.build.files.nro.size + s.build.files.config.size + s.build.files.licenses.size;
    if (this.mode === 'update') {
      el.textContent = `Update ZIP: about ${formatSize(port - s.build.files.config.size)}. Writing to the SD card also needs room for the backup and temporary files.`;
      return;
    }
    const bytes = port + s.gameBytes;
    el.textContent = `Package size: about ${formatSize(bytes)}. A zip needs that much free space on this computer, ` +
      `and the same again on the SD card once extracted. Writing to a folder needs it only once.`;
  }

  async renderInstalled() {
    const box = this.$('[data-role=detected]');
    const m = await manifestPromise;
    const hash = await sha256(new Uint8Array(await this.installed.arrayBuffer()));
    const label = m.known_installations?.[hash];
    const latest = m.builds.find((b) => b.files.nro.sha256 === hash);
    const div = document.createElement('div');
    if (latest) {
      div.textContent = `Installed: ${latest.port_version}. It is already this version.`;
    } else if (label) {
      div.textContent = `Installed: ${label}. It can be updated.`;
    } else {
      div.textContent = `Installed program not recognised (SHA-256 ${hash}). It may be a build made elsewhere.`;
    }
    box.hidden = false;
    box.appendChild(div);
  }

  progress(phase, done, total) {
    const bar = this.$(`[data-bar=${phase}]`);
    const text = this.$(`[data-text=${phase}]`);
    bar.value = total ? done / total : 1;
    const t = this.job?.timing?.[phase];
    let rate = '';
    if (t) {
      const seconds = (performance.now() - t) / 1000;
      if (seconds > 1 && done) {
        const speed = done / seconds;
        const left = (total - done) / speed;
        rate = ` · ${formatSize(speed)}/s · ${left > 1 ? `${Math.ceil(left)} s left` : ''}`;
      }
    }
    text.textContent = `${formatSize(done)} / ${formatSize(total)}${rate}`;
  }

  async makePackage(output) {
    if (!this.ready() || this.job) return;
    const full = this.mode === 'full';
    const directUpdate = !full && output === 'directory';
    const filename = full ? 'gh3-switch.zip' : 'gh3-switch-update.zip';
    const message = { type: 'package', source: this.source, mode: this.mode, output };
    const language = this.$('#install-language');
    if (full && language) message.language = Number(language.value);
    let controller = null;
    try {
      if (output === 'directory') {
        const handle = await window.showDirectoryPicker({ id: 'gh3-sd', mode: 'readwrite' });
        if (['switch', 'gh3-nx', 'game'].includes(handle.name.toLowerCase()) &&
            !confirm(`You chose a folder named "${handle.name}". The package creates switch/gh3-nx/ inside the chosen folder, so choose the ROOT of the SD card. Continue anyway?`)) {
          return;
        }
        message.directory = handle;
      } else if (output === 'file') {
        message.file = await window.showSaveFilePicker({
          suggestedName: filename, id: 'gh3-zip', types: [{ description: 'Zip', accept: { 'application/zip': ['.zip'] } }],
        });
      } else {
        try {
          controller = await helper;
        } catch {
          this.log('This browser window cannot stream large downloads. Use a regular desktop window of Chrome, Edge or Firefox.', true);
          return;
        }
      }
    } catch (error) {
      if (error.name !== 'AbortError') this.log(`Error: ${error.message}`, true);
      return;
    }
    const channel = new MessageChannel();
    if (output === 'zip') {
      message.port = channel.port1;
    }
    this.$('[data-role=log]').textContent = '';
    this.$('[data-role=finished]').hidden = true;
    this.$('[data-role=progress]').hidden = false;
    for (const phase of ['download', 'package']) this.progress(phase, 0, 0);
    const worker = new Worker('./worker.js', { type: 'module' });
    const started = performance.now();
    const keepAlive = controller ? setInterval(() => controller.postMessage({ type: 'ping' }), 10000) : null;
    const leave = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', leave);
    this.job = { worker, timing: {}, directUpdate };
    this.setButtons();
    const finish = () => {
      clearInterval(keepAlive);
      window.removeEventListener('beforeunload', leave);
      worker.terminate();
      this.job = null;
      this.setButtons();
    };
    worker.onmessage = async ({ data }) => {
      if (data.type === 'log') {
        this.log(data.text);
      } else if (data.type === 'progress') {
        this.job.timing[data.phase] ??= performance.now();
        this.progress(data.phase, data.done, data.total);
      } else if (data.type === 'size') {
        if (output === 'zip') {
          const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
          const ack = new MessageChannel();
          const registered = new Promise((resolve) => (ack.port1.onmessage = resolve));
          controller.postMessage({ type: 'download', id, filename, size: data.bytes }, [channel.port2, ack.port2]);
          await registered;
          // a hidden frame opens the download: its request is a navigation, which always reaches the service
          // worker (Chrome sends the request of an <a download> link straight to the network)
          downloadFrame?.remove();
          downloadFrame = document.createElement('iframe');
          downloadFrame.hidden = true;
          downloadFrame.src = `./download/${id}/${filename}`;
          document.body.appendChild(downloadFrame);
          this.log(`Download started: ${filename}, ${formatSize(data.bytes)}.`);
        } else {
          this.log(`Writing ${data.files} files, ${formatSize(data.bytes)}.`);
        }
      } else if (data.type === 'done') {
        this.log(`Finished in ${Math.round((performance.now() - started) / 1000)} s.`);
        if (!full) {
          const instructions = this.$('[data-role=finished] p');
          instructions.textContent = directUpdate
            ? 'The SD card update is complete. Eject it safely and start the game as usual.'
            : 'Extract the ZIP to a temporary folder and copy its three files into the existing switch/gh3-nx/ folder on the microSD. Then start the game as usual.';
        }
        this.$('[data-role=finished]').hidden = false;
        finish();
      } else if (data.type === 'error') {
        this.log(`Error: ${data.message}`, true);
        if (!directUpdate && ['corrupt', 'cancelled', 'downloadInterrupted'].includes(data.code)) {
          this.log(output === 'zip' ? 'The download was stopped; delete the incomplete zip.' :
            'Files already written are complete; run it again to finish the package.', true);
        }
        finish();
      }
    };
    worker.onerror = (event) => {
      this.log(`Error: ${event.message}`, true);
      finish();
    };
    worker.postMessage(message, output === 'zip' ? [channel.port1] : []);
  }

  cancel() {
    if (!this.job) return;
    const { worker, directUpdate } = this.job;
    this.log('Cancelling…', true);
    worker.postMessage({ type: 'cancel' });
    // A folder update needs its worker alive until the rollback finishes.
    if (directUpdate) return;
    // The worker fails the download itself. Stop it if it is stuck in a read.
    setTimeout(() => {
      if (this.job?.worker === worker) {
        this.log('Error: Cancelled.', true);
        worker.terminate();
        this.job = null;
        this.setButtons();
      }
    }, 5000);
  }
}

const tools = [...document.querySelectorAll('section.tool')].map((s) => new Tool(s));
window.gh3Installer = { tools, manifest: manifestPromise };
