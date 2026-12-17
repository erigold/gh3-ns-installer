// Turns what the player chose in the page into one list of game files.
// source: { iso?: File, folder?: [{ path, file }], data?: [{ path, file }], xex?: File }
// Folder paths are relative to the chosen folder (its own name removed).

import { listIsoFiles } from './iso.js';
import { combineSources } from './installer.js';

export function blobFile(path, blob) {
  return {
    path,
    size: blob.size,
    read: async (offset, length) => new Uint8Array(await blob.slice(offset, offset + length).arrayBuffer()),
  };
}

// webkitdirectory gives "Chosen/sub/file": the chosen folder's name is removed.
export function folderEntries(fileList) {
  const list = [...fileList];
  return list.map((file) => {
    const relative = file.webkitRelativePath || file.name;
    const cut = relative.indexOf('/');
    return { path: cut >= 0 ? relative.slice(cut + 1) : relative, file };
  });
}

export async function gameFilesFrom(source) {
  let files = [];
  if (source.iso) {
    files = await listIsoFiles(source.iso);
  } else if (source.folder) {
    files = source.folder.map(({ path, file }) => blobFile(path, file));
  }
  return combineSources({
    files,
    dataFiles: source.data ? source.data.map(({ path, file }) => blobFile(path, file)) : null,
    xexFile: source.xex ? blobFile('default.xex', source.xex) : null,
  });
}
