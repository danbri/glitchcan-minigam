// Kept state: the small document that keeps a story's achievements and world flags between
// visits (in the person's LWS pod, or in this browser when no pod is used). Format only: no
// storage, no DOM. The shell writes it through FoafKeep (keep.mjs); Lucid Goose opened on its
// own writes the same document to its own localStorage (lucidleangoose/src/engine/kept-vars.js).
//
//   writeKeptState({ app: 'goose', names, values })  -> JSON-LD text (inline @vocab only)
//   readKeptState(text, { app, names })               -> { ok, values, saved, version, dropped }
//                                                        or { ok: false, reason }
//
// Only names on the keep list are written or read back; anything else is dropped and counted.
// A value is a boolean, a finite number or a string of at most 200 characters (ink's types,
// less lists). No personal data: the document holds the app id, a save time and the variables.
// The SHACL shapes are in packages/foafos/vocab/kept-state.ttl; the Node tests validate every
// document this module writes with @factoidal/core. Design: docs/pod-achievements-20261216.md.

export const KEPT_STATE_VOCAB = 'https://danbri.github.io/glitchcan-minigam/packages/foafos/vocab/kept-state#';
export const KEPT_STATE_VERSION = 1;
export const KEPT_STATE_TYPE = 'application/ld+json';
/** The file name, inside the app's own pod container (apps/<appId>/). */
export const KEPT_STATE_PATH = 'kept-state.jsonld';
export const MAX_KEPT_VARS = 200;
export const MAX_KEPT_STRING = 200;
const VAR_NAME = /^[A-Za-z_][A-Za-z0-9_]{0,63}$/;
const APP_ID = /^[a-z0-9][a-z0-9-]{0,31}$/;
const SAVED = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
const DOC_KEYS = new Set(['@context', '@type', 'formatVersion', 'app', 'saved', 'variable']);
const VAR_KEYS = new Set(['@type', 'name', 'value']);

/** A value that may be kept, or undefined. */
export function keptValue(v) {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.length <= MAX_KEPT_STRING) return v;
  return undefined;
}

/** The names a keep list allows: valid variable names, no repeats, at most MAX_KEPT_VARS. */
export function keepList(names) {
  const out = [];
  for (const n of Array.isArray(names) ? names : []) {
    if (typeof n === 'string' && VAR_NAME.test(n) && !out.includes(n)) out.push(n);
  }
  return out.slice(0, MAX_KEPT_VARS);
}

/**
 * The document for `values`, kept to `names`. `now` is a Date or ms; the save time is the only
 * field that is not game state, and it says which of two copies is newer.
 */
export function writeKeptState({ app, names, values, now = Date.now() }) {
  if (!APP_ID.test(String(app))) throw new TypeError(`kept state: not an app id: ${JSON.stringify(app)}`);
  const variable = [];
  for (const name of keepList(names)) {
    if (!Object.prototype.hasOwnProperty.call(values || {}, name)) continue;
    const value = keptValue(values[name]);
    if (value === undefined) continue;
    variable.push({ '@type': 'StoryVariable', name, value });
  }
  const doc = {
    '@context': { '@vocab': KEPT_STATE_VOCAB },
    '@type': 'KeptState',
    formatVersion: KEPT_STATE_VERSION,
    app: String(app),
    saved: new Date(now).toISOString(),
    variable,
  };
  return JSON.stringify(doc, null, 1);
}

/**
 * Read a kept-state document. Refusals are named: not-json, not-kept-state (another document,
 * or a remote @context: only the inline @vocab is read), newer-format (written by a later
 * version: do not overwrite it), wrong-app, bad-document.
 */
export function readKeptState(text, { app = null, names = null } = {}) {
  let doc;
  try { doc = JSON.parse(String(text)); } catch { return { ok: false, reason: 'not-json' }; }
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return { ok: false, reason: 'not-kept-state' };
  const ctx = doc['@context'];
  if (!ctx || typeof ctx !== 'object' || Array.isArray(ctx) || ctx['@vocab'] !== KEPT_STATE_VOCAB
      || Object.keys(ctx).length !== 1 || doc['@type'] !== 'KeptState') {
    return { ok: false, reason: 'not-kept-state' };
  }
  const version = doc.formatVersion;
  if (!Number.isInteger(version) || version < 1) return { ok: false, reason: 'bad-document' };
  if (version > KEPT_STATE_VERSION) return { ok: false, reason: 'newer-format', version };
  if (!APP_ID.test(String(doc.app))) return { ok: false, reason: 'bad-document' };
  // Closed, as the SHACL shape is: a field this version does not know is refused, not ignored.
  if (Object.keys(doc).some((k) => !DOC_KEYS.has(k))) return { ok: false, reason: 'bad-document' };
  if (doc.saved !== undefined && !(typeof doc.saved === 'string' && SAVED.test(doc.saved))) return { ok: false, reason: 'bad-document' };
  if (app !== null && doc.app !== app) return { ok: false, reason: 'wrong-app' };
  const list = Array.isArray(doc.variable) ? doc.variable : doc.variable == null ? [] : [doc.variable];
  if (list.length > MAX_KEPT_VARS) return { ok: false, reason: 'bad-document' };
  const allowed = names === null ? null : new Set(keepList(names));
  const values = {};
  let dropped = 0;
  for (const v of list) {
    if (!v || typeof v !== 'object' || Object.keys(v).some((k) => !VAR_KEYS.has(k))) return { ok: false, reason: 'bad-document' };
    const name = v && typeof v === 'object' ? v.name : undefined;
    const value = v && typeof v === 'object' ? keptValue(v.value) : undefined;
    if (typeof name !== 'string' || !VAR_NAME.test(name) || value === undefined) return { ok: false, reason: 'bad-document' };
    if (allowed && !allowed.has(name)) { dropped += 1; continue; }
    values[name] = value;
  }
  const saved = doc.saved ?? null;
  return { ok: true, values, saved, version, app: doc.app, dropped };
}

/** The newer of two read results (by `saved`); an ok one beats a refusal. */
export function newerKept(a, b) {
  if (!a?.ok) return b?.ok ? b : null;
  if (!b?.ok) return a;
  return Date.parse(b.saved || 0) > Date.parse(a.saved || 0) ? b : a;
}
