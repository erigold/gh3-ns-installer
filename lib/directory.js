// Writes the package straight into a folder chosen with the File System Access API (Chrome and Edge), for example
// the root of the SD card: no zip, no second copy on disk. Each file is written through createWritable(), which
// the browser commits only on close(), so an interrupted file never replaces a complete one.

export class DirectoryWriter {
  // root: FileSystemDirectoryHandle. The writer is told when a file starts and ends.
  constructor(root) {
    this.root = root;
    this.dirs = new Map();
    this.current = null;
  }

  async dir(parts) {
    let handle = this.root;
    let key = '';
    for (const part of parts) {
      key += `/${part}`;
      let next = this.dirs.get(key);
      if (!next) {
        next = await handle.getDirectoryHandle(part, { create: true });
        this.dirs.set(key, next);
      }
      handle = next;
    }
    return handle;
  }

  async addFile(path, size, chunks) {
    const parts = path.split('/');
    if (parts.some((p) => !p || p === '.' || p === '..')) {
      throw new Error(`unsafe path: ${path}`);
    }
    const name = parts.pop();
    const folder = await this.dir(parts);
    const handle = await folder.getFileHandle(name, { create: true });
    const writable = await handle.createWritable({ keepExistingData: false });
    this.current = writable;
    let written = 0;
    try {
      for await (const chunk of chunks) {
        await writable.write(chunk);
        written += chunk.length;
      }
      if (written !== size) {
        throw new Error(`${path}: expected ${size} bytes, read ${written}`);
      }
      await writable.close();
    } catch (error) {
      try {
        await writable.abort();
      } catch {
        // already closed or aborted
      }
      throw error;
    } finally {
      this.current = null;
    }
  }

  async addBytes(path, bytes) {
    await this.addFile(path, bytes.length, [bytes]);
  }

  async finish() {}

  async abort() {
    if (this.current) {
      try {
        await this.current.abort();
      } catch {
        // nothing left to abort
      }
    }
  }
}
