import { InstallerError, sha256 } from './installer.js';

const BACKUP_DIR = '.gh3-installer-update';
const JOURNAL = 'pending.json';

async function ifPresent(operation) {
  try {
    return await operation();
  } catch (error) {
    if (error.name !== 'NotFoundError') throw error;
    return null;
  }
}

export async function readFile(directory, name) {
  const handle = await ifPresent(() => directory.getFileHandle(name));
  return handle ? handle.getFile() : null;
}

async function fileHash(file) {
  return sha256(new Uint8Array(await file.arrayBuffer()));
}

async function put(directory, name, contents) {
  const file = await directory.getFileHandle(name, { create: true });
  const writer = await file.createWritable({ keepExistingData: false });
  try {
    await writer.write(contents);
    await writer.close();
  } catch (error) {
    await writer.abort().catch(() => {});
    throw error;
  }
}

function checkCancelled(signal) {
  if (signal?.aborted) throw new InstallerError('cancelled', 'Update cancelled.');
}

function recoveryError(error) {
  return new InstallerError('updateRecovery',
    'The update could not be recovered. Reconnect the same SD card and run the folder update again. ' +
    'The recovery files have been kept. ' + error.message);
}

function backupName(name) {
  return 'before-' + name;
}

async function readJournal(area, allowed) {
  const file = await readFile(area, JOURNAL);
  if (!file?.size) return null;
  const entries = JSON.parse(await file.text());
  if (!Array.isArray(entries) || !entries.length || entries.length > allowed.length ||
      new Set(entries.map((entry) => entry.name)).size !== entries.length ||
      entries.some(({ name, previous }) => !allowed.includes(name) ||
        (previous !== null && (!previous || !Number.isSafeInteger(previous.size) || previous.size < 0 ||
          !/^[a-f0-9]{64}$/.test(previous.sha256))))) {
    throw new Error('The update journal is invalid.');
  }
  return entries;
}

export async function recoverUpdate(directory, allowed) {
  try {
    const area = await ifPresent(() => directory.getDirectoryHandle(BACKUP_DIR));
    if (!area) return false;
    const known = new Set([JOURNAL, ...allowed.map(backupName)]);
    for await (const name of area.keys()) {
      if (!known.has(name)) throw new Error('The update backup folder contains an unexpected file.');
    }

    const entries = await readJournal(area, allowed);
    // Validate all backups before changing any installed file.
    const backups = new Map();
    for (const { name, previous } of entries ?? []) {
      if (!previous) continue;
      const file = await readFile(area, backupName(name));
      if (!file || file.size !== previous.size || await fileHash(file) !== previous.sha256) {
        throw new Error('The backup of ' + name + ' is missing or damaged.');
      }
      backups.set(name, file);
    }
    for (const { name, previous } of entries ?? []) {
      const installed = await readFile(directory, name);
      if (!previous) {
        if (installed) await directory.removeEntry(name);
      } else if (!installed || installed.size !== previous.size || await fileHash(installed) !== previous.sha256) {
        await put(directory, name, backups.get(name));
      }
    }
    // Retire the journal before deleting backups. An interrupted cleanup needs no rollback.
    if (entries) await area.removeEntry(JOURNAL);
    await directory.removeEntry(BACKUP_DIR, { recursive: true });
    return Boolean(entries);
  } catch (error) {
    throw recoveryError(error);
  }
}

// The browser keeps an uncommitted temporary file behind each writable stream.
// Prepare each replacement before closing any stream. The backup survives loss
// of the worker, browser or SD and is restored on the next folder update.
export async function writeUpdate(directory, entries, allowed, { signal, progress = () => {} } = {}) {
  checkCancelled(signal);
  const names = entries.map((entry) => entry.name);
  if (!names.length || names.some((name) => !allowed.includes(name)) || new Set(names).size !== names.length) {
    throw new InstallerError('updateTarget', 'The update contains unexpected files.');
  }
  const pending = await ifPresent(() => directory.getDirectoryHandle(BACKUP_DIR));
  if (pending) throw new InstallerError('updateRecovery', 'An update backup already exists. Retry to recover it.');

  const writers = [];
  const created = [];
  let area;
  let committing = false;
  let total = 0;
  const bytes = entries.reduce((size, entry) => size + entry.bytes.length, 0);
  try {
    area = await directory.getDirectoryHandle(BACKUP_DIR, { create: true });
    const journal = [];
    for (const { name } of entries) {
      checkCancelled(signal);
      const original = await readFile(directory, name);
      let previous = null;
      if (original) {
        previous = { size: original.size, sha256: await fileHash(original) };
        await put(area, backupName(name), original);
        const backup = await readFile(area, backupName(name));
        if (backup.size !== previous.size || await fileHash(backup) !== previous.sha256) {
          throw new Error('Could not verify the backup of ' + name + '.');
        }
      }
      journal.push({ name, previous });
    }
    await put(area, JOURNAL, JSON.stringify(journal));

    for (const [index, { name, bytes: replacement }] of entries.entries()) {
      checkCancelled(signal);
      const handle = await directory.getFileHandle(name, { create: true });
      if (!journal[index].previous) created.push(name);
      const writer = await handle.createWritable({ keepExistingData: false });
      writers.push(writer);
      await writer.write(replacement);
      total += replacement.length;
      progress(total, bytes);
    }
    checkCancelled(signal);
    committing = true;
    for (const writer of writers) {
      checkCancelled(signal);
      await writer.close();
    }
    checkCancelled(signal);
    await area.removeEntry(JOURNAL);
  } catch (error) {
    await Promise.all(writers.map((writer) => writer.abort().catch(() => {})));
    if (committing) {
      await recoverUpdate(directory, allowed);
    } else if (area) {
      try {
        for (const name of created) await directory.removeEntry(name);
        await ifPresent(() => area.removeEntry(JOURNAL));
        await directory.removeEntry(BACKUP_DIR, { recursive: true });
      } catch (cleanupError) {
        throw recoveryError(cleanupError);
      }
    }
    if (error.name === 'QuotaExceededError') {
      throw new InstallerError('updateSpace', 'There is not enough free space on the destination for the update and its backup.');
    }
    throw error;
  }

  // The journal has been removed, so cleanup failure cannot roll back a completed update.
  await directory.removeEntry(BACKUP_DIR, { recursive: true }).catch(() => {});
  return { files: entries.length, bytes };
}
