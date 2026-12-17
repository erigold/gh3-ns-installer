// Adapted from nfsmw-nx-installer by StevensND (GPL-3.0), commit 915a9d4, by way of
// the-simpsons-game-nx-installer by R-drg (GPL-3.0), https://github.com/R-drg/the-simpsons-game-nx-installer/blob/main/sw.js
// (cache names and the list of page files changed).
// Serves the ZIP as a regular browser download and caches the site files for offline use.
// The generator sends the zip through a MessagePort, one chunk per "pull", so memory use stays bounded however big
// the zip is.

const PAGE_CACHE = 'gh3-ns-installer-page-v2';

// Site files for offline use. The package worker owns the verified component cache.
const PAGE_FILES = [
  './',
  'index.html',
  'styles.css',
  'app.js',
  'worker.js',
  'lib/directory.js',
  'lib/installer.js',
  'lib/iso.js',
  'lib/release.js',
  'lib/sources.js',
  'lib/update-config.js',
  'lib/update-directory.js',
  'lib/vendor/smol-toml/date.js',
  'lib/vendor/smol-toml/error.js',
  'lib/vendor/smol-toml/extract.js',
  'lib/vendor/smol-toml/parse.js',
  'lib/vendor/smol-toml/primitive.js',
  'lib/vendor/smol-toml/stringify.js',
  'lib/vendor/smol-toml/struct.js',
  'lib/vendor/smol-toml/util.js',
  'lib/xex.js',
  'lib/zip.js',
  'release/manifest.json',
  'release/games/x360-multi5.inventory.json',
];
// How long a page file waits for the network before the kept copy is used (the network still refreshes it).
const NETWORK_WAIT = 4000;

const jobs = new Map();

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith('gh3-ns-installer-page-') && name !== PAGE_CACHE) {
          await caches.delete(name);
        }
      }
      await self.clients.claim();
    })(),
  ),
);

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'download') {
    const [port, ack] = event.ports;
    jobs.set(data.id, { port, size: data.size, filename: data.filename });
    ack.postMessage('registered');
  } else if (data.type === 'claim') {
    event.waitUntil(self.clients.claim());
  } else if (data.type === 'keep-page') {
    event.waitUntil(keepPage());
  }
  // "ping" messages only keep this worker alive while a download is running.
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  const match = /\/download\/([\w-]+)\/[^/]+$/.exec(url.pathname);
  if (match) {
    const job = jobs.get(match[1]);
    if (job) {
      jobs.delete(match[1]);
      event.respondWith(serveDownload(job));
    }
    return;
  }
  if (request.method !== 'GET' || !url.protocol.startsWith('http')) {
    return;
  }
  if (url.searchParams.has('sha256')) return;
  if (url.origin === self.location.origin) {
    const answer = fromPage(request);
    event.respondWith(answer.then((a) => a.response));
    event.waitUntil(answer.then((a) => a.stored));
  }
});

function serveDownload(job) {
  const { port } = job;
  const stream = new ReadableStream(
    {
      start(controller) {
        port.onmessage = ({ data }) => {
          if (data.type === 'chunk') {
            controller.enqueue(new Uint8Array(data.buffer));
          } else if (data.type === 'end') {
            controller.close();
          } else if (data.type === 'error') {
            controller.error(new Error(data.message));
          }
        };
      },
      pull() {
        port.postMessage({ type: 'pull' });
      },
      cancel() {
        port.postMessage({ type: 'cancel' });
      },
    },
    { highWaterMark: 4 },
  );
  const headers = {
    'Content-Type': 'application/zip',
    'Content-Disposition': `attachment; filename="${job.filename}"`,
    'Content-Length': String(job.size),
  };
  return new Response(stream, { headers });
}

function withoutQuery(address) {
  const url = new URL(address);
  url.search = '';
  url.hash = '';
  return url.href;
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Page files: the network when it answers, the kept copy when it fails, has a server error or keeps the page
// waiting. Whatever the network brings replaces the kept copy, unless it is the same version.
async function fromPage(request) {
  const cache = await caches.open(PAGE_CACHE);
  const key = withoutQuery(request.url);
  const kept =
    (await cache.match(key)) ||
    (request.mode === 'navigate' ? await cache.match(new URL('./', self.registration.scope).href) : undefined);
  const network = fetch(request);
  const stored = network.then(
    (fresh) => (fresh.ok && fresh.type === 'basic' ? store(cache, key, fresh.clone(), kept) : undefined),
    () => undefined,
  );
  if (!kept) {
    return { response: network, stored };
  }
  const response = Promise.race([
    network.then((fresh) => (fresh.status >= 500 ? kept : fresh), () => kept),
    wait(NETWORK_WAIT).then(() => kept),
  ]);
  return { response, stored };
}

async function store(cache, key, fresh, kept) {
  if (kept && sameVersion(kept, fresh)) {
    await fresh.body?.cancel();
    return;
  }
  try {
    await cache.put(key, fresh);
  } catch {
    // no room left: the page keeps working from the network
  }
}

function sameVersion(kept, fresh) {
  for (const name of ['etag', 'last-modified']) {
    const value = fresh.headers.get(name);
    if (value) {
      return value === kept.headers.get(name) && fresh.headers.get('content-length') === kept.headers.get('content-length');
    }
  }
  return false;
}

// Fills the cache with the page files it does not have yet (the first visit), so the page also works offline.
async function keepPage() {
  const cache = await caches.open(PAGE_CACHE);
  await Promise.all(
    PAGE_FILES.map(async (file) => {
      const url = new URL(file, self.registration.scope).href;
      if (await cache.match(url)) {
        return;
      }
      try {
        const response = await fetch(url);
        if (response.ok) {
          await cache.put(url, response);
        }
      } catch {
        // offline or no room: it is kept the next time it is used
      }
    }),
  );
}
