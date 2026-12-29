import { InstallerError } from './installer.js';
import { parse } from './vendor/smol-toml/parse.js';
import { stringify } from './vendor/smol-toml/stringify.js';

const VERSION_PREFIX = '# gh3-installer-config-version:';
const VERSION_HEADER = /^# gh3-installer-config-version: (\d+)(?:\r?\n|$)/;
const CURRENT_SCHEMA = { version: 1, min_compatible: 1 };
const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
const encoder = new TextEncoder();
// Add a text migration keyed by its source version when a port drops compatibility.
const MIGRATIONS = {};

function parseConfig(text) {
  try {
    return parse(text, { integersAsBigInt: true });
  } catch (error) {
    throw new InstallerError('configInvalid', 'The TOML could not be read. Check gh3.toml before retrying.');
  }
}

function readText(bytes) {
  try {
    return decoder.decode(bytes);
  } catch {
    throw new InstallerError('configInvalid', 'gh3.toml is not valid UTF-8.');
  }
}

// Compose defaults around the original text. Root assignments go before the first table.
// New top-level tables go at the end, where they cannot capture any existing root keys.
export function mergeUpdateConfig(installed, template, schema = CURRENT_SCHEMA, migrations = MIGRATIONS) {
  const { version, min_compatible: minimum } = schema;
  if (!Number.isSafeInteger(version) || !Number.isSafeInteger(minimum) || minimum < 1 || minimum > version) {
    throw new InstallerError('configMigration', 'The release has an invalid configuration version.');
  }
  const defaultsText = readText(template);
  const templateText = defaultsText.replace(/^\uFEFF/, '');
  const templateHeader = VERSION_HEADER.exec(templateText);
  if (templateText.startsWith(VERSION_PREFIX) && Number(templateHeader?.[1]) !== version) {
    throw new InstallerError('configMigration', 'The configuration template does not match the release version.');
  }
  const defaults = parseConfig(templateText);
  const original = installed === null ? defaultsText : readText(installed);
  const bom = original.startsWith('\uFEFF') ? '\uFEFF' : '';
  const text = original.slice(bom.length);
  const header = VERSION_HEADER.exec(text);
  const from = installed === null ? version : header ? Number(header[1]) : 1;
  if ((text.startsWith(VERSION_PREFIX) && !header) || !Number.isSafeInteger(from) || from < 1 || from > version) {
    throw new InstallerError('configMigration', 'This gh3.toml version cannot be updated by this release.');
  }

  let body = text.slice(header?.[0].length ?? 0);
  let current = parseConfig(body);
  if (from < minimum) {
    for (let step = from; step < version; step++) {
      if (!Object.hasOwn(migrations, step)) {
        throw new InstallerError('configMigration', 'This gh3.toml needs a migration that this release does not provide.');
      }
      body = migrations[step](body);
      current = parseConfig(body);
    }
  }

  // Omitted language and control mode keep the runtime's backward-compatible defaults
  // (e.g. legacy input_guitar_alt fallback) on existing installations.
  const missing = Object.fromEntries(Object.entries(defaults).filter(([name]) =>
    name !== 'user_language' && name !== 'input_control_mode' && !Object.hasOwn(current, name)));
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const serialized = Object.keys(missing).length ? stringify(missing, { numbersAsFloat: true }) : '';
  const tableStart = serialized.search(/^\[/m);
  const root = (tableStart < 0 ? serialized : serialized.slice(0, tableStart)).replaceAll('\n', eol);
  const tables = tableStart < 0 ? '' : serialized.slice(tableStart).replaceAll('\n', eol);
  const marker = version === from && header
    ? header[0] + (header[0].endsWith('\n') || !(root || body || tables) ? '' : eol)
    : version > 1 ? VERSION_PREFIX + ' ' + version + eol : '';
  const next = marker + root + body + (tables && body && !body.endsWith('\n') ? eol : '') + tables;
  if (installed !== null && bom + next === original) return null;
  parseConfig(next);
  return encoder.encode(bom + next);
}
