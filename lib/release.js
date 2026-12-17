// Loads the manifest and the files of a port build, checking every size and SHA-256 the manifest lists.
// All addresses come from release/manifest.json relative to the release folder, so a new build or host is one
// edit in one file. The SHA-256 is part of each address: a copy kept by the browser (sw.js) is never mistaken
// for another version.

import { sha256, InstallerError } from './installer.js';

export function releaseUrl(base, spec) {
  const url = new URL(spec.url || spec.file, base);
  if (spec.sha256) {
    url.searchParams.set('sha256', spec.sha256);
  }
  return url.href;
}

export async function fetchJson(url, fetchImpl = fetch) {
  const response = await fetchImpl(url, { cache: 'no-cache' });
  if (!response.ok) {
    throw new InstallerError('downloadFailed', `Download failed: ${url} (HTTP ${response.status})`);
  }
  return response.json();
}

// Downloads one file of a build into memory (the NRO is ~65 MB), reporting progress, and checks it.
export async function fetchChecked(base, spec, { onProgress = () => {}, signal = null, fetchImpl = fetch } = {}) {
  const url = releaseUrl(base, spec);
  let response;
  try {
    response = await fetchImpl(url, { signal });
  } catch (error) {
    if (signal?.aborted) {
      throw new InstallerError('cancelled', 'Cancelled.');
    }
    throw new InstallerError('downloadFailed', `Download failed: ${spec.file} (${error.message})`);
  }
  if (!response.ok) {
    throw new InstallerError('downloadFailed', `Download failed: ${spec.file} (HTTP ${response.status})`);
  }
  const total = spec.size;
  const bytes = new Uint8Array(total);
  let done = 0;
  try {
    if (response.body?.getReader) {
      const reader = response.body.getReader();
      for (;;) {
        const { value, done: finished } = await reader.read();
        if (finished) break;
        if (done + value.length > total) {
          throw new InstallerError('buildMismatch', `${spec.file} is larger than the manifest says (${total} bytes).`);
        }
        bytes.set(value, done);
        done += value.length;
        onProgress(done, total);
      }
    } else {
      const all = new Uint8Array(await response.arrayBuffer());
      if (all.length > total) {
        throw new InstallerError('buildMismatch', `${spec.file} is larger than the manifest says (${total} bytes).`);
      }
      bytes.set(all);
      done = all.length;
      onProgress(done, total);
    }
  } catch (error) {
    if (error instanceof InstallerError) throw error;
    if (signal?.aborted) throw new InstallerError('cancelled', 'Cancelled.');
    throw new InstallerError('downloadInterrupted', `Download interrupted: ${spec.file} (${done} of ${total} bytes). Try again.`);
  }
  if (done !== total) {
    throw new InstallerError('downloadInterrupted', `Download interrupted: ${spec.file} (${done} of ${total} bytes). Try again.`);
  }
  const hash = await sha256(bytes);
  if (hash !== spec.sha256) {
    throw new InstallerError('buildMismatch', `${spec.file} is damaged or is not the expected build (SHA-256 ${hash}).`);
  }
  return bytes;
}

export async function fetchBuild(base, build, options = {}) {
  const { onProgress = () => {} } = options;
  const specs = [build.files.nro, build.files.config, build.files.licenses];
  const total = specs.reduce((s, f) => s + f.size, 0);
  const done = specs.map(() => 0);
  const results = [];
  for (let i = 0; i < specs.length; i++) {
    results.push(
      await fetchChecked(base, specs[i], {
        ...options,
        onProgress: (n) => {
          done[i] = n;
          onProgress(done.reduce((a, b) => a + b, 0), total);
        },
      }),
    );
  }
  const [nro, config, licenses] = results;
  return { nro, config, licenses };
}
