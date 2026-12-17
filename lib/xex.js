// XEX2 header reader: entry point, image base, media ID and title ID.
// JavaScript port of tools/check_xex.py from erigold/gh3-ns (GPL-3.0). Only the header is read;
// the executable is never decrypted or decompressed here.

export function parseXex(bytes) {
  if (!bytes || bytes.length < 0x18 || String.fromCharCode(...bytes.subarray(0, 4)) !== 'XEX2') {
    return null;
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const count = view.getUint32(0x14);
  const info = {};
  for (let i = 0; i < count && 0x18 + 8 * i + 8 <= bytes.length; i++) {
    const key = view.getUint32(0x18 + 8 * i);
    const value = view.getUint32(0x18 + 8 * i + 4);
    if (key === 0x00010100) {
      info.entryPoint = value;
    } else if (key === 0x00010201) {
      info.imageBase = value;
    } else if (key === 0x00040006 && value + 16 <= bytes.length) {
      // execution info: media id, version, base version, title id
      info.mediaId = view.getUint32(value);
      info.titleId = view.getUint32(value + 12);
    }
  }
  return info;
}

export function hex32(value) {
  return value === undefined || value === null ? '' : value.toString(16).toUpperCase().padStart(8, '0');
}

// The revision entry of the manifest whose header fields all match, or null.
export function matchRevision(info, revisions) {
  if (!info) {
    return null;
  }
  return (
    revisions.find(
      (r) =>
        hex32(info.titleId) === r.title_id.toUpperCase() &&
        hex32(info.mediaId) === r.media_id.toUpperCase() &&
        (!r.entry_point || hex32(info.entryPoint) === r.entry_point.toUpperCase()),
    ) || null
  );
}
