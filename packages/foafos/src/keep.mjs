// FoafKeep — a story's achievements and world flags, kept between visits by the SHELL.
//
// Owner, 2026-12-16, verbatim: "Achievements-yes. We should store state in lws pods via foafos."
//
// The story (in the runner, level 1) and its world (a stage guest, level 3) never touch storage.
// The shell already sees the variables a world reads (the runner sends them, verb story.world
// op 'vars') and the ones it writes (FoafOS.worldWrite). For an app whose registry row names
// `variables.keep`, the shell writes those values as one kept-state document (kept-state.mjs):
//
//   1. to the person's shared pod, at apps/<appId>/kept-state.jsonld, through FoafPods.invoke
//      under the app's own grant (the world's node must hold pod:read and pod:write);
//   2. else to this browser (FoafStore, the shell's own namespace, like game snapshots);
//   3. else nowhere: memory only, and it says so.
//
// When the story opens its world again, the newer copy is read and each value is set in the story
// (the same `world.var` event a world write uses) and sent to the world.
//
// The place used is never a secret from the person: `status(appId)` names it and its reason, and
// the shell shows it beside the story with SHOW and CLEAR. It is never sent to the app: the app
// learns no pod address or label. Storage is injected, so Node tests run this with fakes and with
// the real Factoidal LWS engine. Design: docs/pod-achievements-20261216.md.

import { KEPT_STATE_PATH, KEPT_STATE_TYPE, keepList, keptValue, newerKept, readKeptState, writeKeptState } from './kept-state.mjs';

export const KEEP_WHERE = Object.freeze({ POD: 'pod', BROWSER: 'browser', MEMORY: 'memory' });

/** Plain words for each reason a pod is not used (shown by the shell). */
export const KEEP_REASONS = Object.freeze({
  'no-grant': 'this app holds no pod:read and pod:write',
  'no-pod': 'no pod is chosen for apps (System, Pods)',
  'pod-not-kept': 'the pod in this browser lasts for this visit only (set a passphrase to keep it)',
  locked: 'the pod is locked (unlock your saved logins)',
  'needs-ok': 'the pod waits for your OK (System, Pods)',
  'needs-login': 'the pod needs you to sign in (System, Pods)',
  offline: 'the pod is not connected',
  denied: 'the pod refused this app',
  failed: 'the pod call failed',
  'newer-format': 'the saved copy is from a newer version; it is left as it is',
  'no-storage': 'this installation keeps nothing in this browser',
});

/**
 * pod (optional):  {
 *   route(appId, holder)               -> { use: true, label } | { use: false, reason }
 *   get(appId, holder, path)           -> { ok, body, etag } | { ok: false, reason, status }
 *   put(appId, holder, path, body, etag) -> { ok, etag } | { ok: false, reason, status }
 *   delete(appId, holder, path)        -> { ok } | { ok: false, reason, status }
 * }
 * local (optional): { get(appId) -> text|null, set(appId, text) -> { ok, reason }, remove(appId) }
 */
export class FoafKeep {
  constructor({ bus = null, pod = null, local = null, now = () => Date.now(), delayMs = 600 } = {}) {
    this.bus = bus;
    this.pod = pod;
    this.local = local;
    this.now = now;
    this.delayMs = delayMs;
    this.sessions = new Map();   // appId -> session
  }

  _say(topic, data) { this.bus?.publish?.(topic, data); }

  /**
   * A story opened the world of `appId`. Reads the newer saved copy (pod, then this browser) and
   * returns the values to set. Notes are taken only after `arm` (the caller sets the values
   * first, so the story's starting values do not overwrite what was kept).
   */
  async open(appId, names, { holder = null } = {}) {
    const keep = keepList(names);
    const s = { appId, holder, names: keep, values: {}, where: KEEP_WHERE.MEMORY, reason: null, label: null,
      etag: null, saved: null, armed: false, cleared: false, timer: null, chain: Promise.resolve(), errors: [], loaded: 'none' };
    this.sessions.set(appId, s);
    if (!keep.length) { s.reason = 'nothing to keep'; return this._opened(s, null); }

    let fromPod = null;
    const route = await this._route(s);
    if (route.use) {
      const r = await this._podCall(() => this.pod.get(appId, holder, KEPT_STATE_PATH));
      if (r.ok) {
        fromPod = readKeptState(r.body, { app: appId, names: keep });
        s.etag = r.etag || null;
        if (!fromPod.ok && fromPod.reason === 'newer-format') return this._refuseNewer(s, 'pod');
      } else if (r.status !== 404) {
        this._fallBack(s, r.reason || 'failed');
      }
    }
    let fromLocal = null;
    const text = this._localGet(appId);
    if (text) {
      fromLocal = readKeptState(text, { app: appId, names: keep });
      if (!fromLocal.ok && fromLocal.reason === 'newer-format' && s.where !== KEEP_WHERE.POD) return this._refuseNewer(s, 'browser');
    }
    const best = newerKept(fromPod, fromLocal);
    if (best) {
      s.values = { ...best.values };
      s.saved = best.saved;
      s.loaded = best === fromPod ? 'pod' : 'browser';
    }
    return this._opened(s, best);
  }

  _opened(s, best) {
    this._say('keep.open', {
      summary: `${s.appId}: progress ${best ? `read from ${s.loaded === 'pod' ? 'your pod' : 'this browser'}` : 'none saved'}; kept in ${this._whereWords(s)}`,
      appId: s.appId, where: s.where, reason: s.reason, loaded: s.loaded, count: Object.keys(s.values).length,
    });
    return { values: { ...s.values }, where: s.where, reason: s.reason, loaded: s.loaded, saved: s.saved };
  }

  _refuseNewer(s, place) {
    // Never overwrite a document a later version wrote: keep nothing this visit, and say so.
    s.where = KEEP_WHERE.MEMORY;
    s.reason = 'newer-format';
    s.frozen = true;
    this._say('keep.refused', { summary: `${s.appId}: the saved progress in ${place === 'pod' ? 'your pod' : 'this browser'} is from a newer version; nothing is written`, appId: s.appId, reason: 'newer-format' });
    return { values: {}, where: s.where, reason: s.reason, loaded: 'none', saved: null };
  }

  async _route(s) {
    const local = !!this.local && this.local.available?.() !== false;
    s.where = local ? KEEP_WHERE.BROWSER : KEEP_WHERE.MEMORY;
    s.reason = local ? null : 'no-storage';
    if (!this.pod) { s.reason = s.reason || 'no-pod'; return { use: false }; }
    let r;
    try { r = await this.pod.route(s.appId, s.holder); } catch { r = { use: false, reason: 'failed' }; }
    if (r?.use) { s.where = KEEP_WHERE.POD; s.reason = null; s.label = r.label || null; return r; }
    s.reason = r?.reason || 'no-pod';
    return { use: false };
  }

  async _podCall(fn) {
    try { return (await fn()) || { ok: false, reason: 'failed' }; } catch { return { ok: false, reason: 'failed' }; }
  }

  _fallBack(s, reason) {
    const local = !!this.local && this.local.available?.() !== false;
    s.where = local ? KEEP_WHERE.BROWSER : KEEP_WHERE.MEMORY;
    s.reason = reason;
    s.label = null;
    this._say('keep.fallback', { summary: `${s.appId}: the pod is not used (${KEEP_REASONS[reason] || reason}); progress is kept in ${this._whereWords(s)}`, appId: s.appId, where: s.where, reason });
  }

  _localGet(appId) { try { return this.local?.get(appId) ?? null; } catch { return null; } }

  /** From now on, changes are saved. */
  arm(appId) { const s = this.sessions.get(appId); if (s) s.armed = true; }

  /**
   * Values seen for `appId` (the story's or the world's). Only kept names, only valid values,
   * only once armed, and not after CLEAR until the story opens its world again.
   */
  note(appId, values) {
    const s = this.sessions.get(appId);
    if (!s || !s.armed || s.cleared || s.frozen) return false;
    let changed = false;
    for (const [name, raw] of Object.entries(values || {})) {
      if (!s.names.includes(name)) continue;
      const v = keptValue(raw);
      if (v === undefined || s.values[name] === v) continue;
      s.values[name] = v;
      changed = true;
    }
    if (changed) this._schedule(s);
    return changed;
  }

  _schedule(s) {
    clearTimeout(s.timer);
    s.timer = setTimeout(() => { s.timer = null; s.chain = s.chain.then(() => this._save(s)); }, this.delayMs);
  }

  /** Write now (tests, and before the page goes). Resolves when written. */
  async flush(appId) {
    const s = this.sessions.get(appId);
    if (!s) return null;
    if (s.timer) { clearTimeout(s.timer); s.timer = null; s.chain = s.chain.then(() => this._save(s)); }
    await s.chain;
    return this.status(appId);
  }

  async _save(s) {
    if (s.cleared || s.frozen) return;
    const text = writeKeptState({ app: s.appId, names: s.names, values: s.values, now: this.now() });
    if (s.where === KEEP_WHERE.POD) {
      let r = await this._podCall(() => this.pod.put(s.appId, s.holder, KEPT_STATE_PATH, text, s.etag));
      if (!r.ok && r.reason === 'conflict') {
        // Another tab or device wrote it: this session's values win for the names it has seen.
        const cur = await this._podCall(() => this.pod.get(s.appId, s.holder, KEPT_STATE_PATH));
        const theirs = cur.ok ? readKeptState(cur.body, { app: s.appId, names: s.names }) : null;
        if (theirs && !theirs.ok && theirs.reason === 'newer-format') { this._refuseNewer(s, 'pod'); return; }
        if (theirs?.ok) s.values = { ...theirs.values, ...s.values };
        const again = writeKeptState({ app: s.appId, names: s.names, values: s.values, now: this.now() });
        r = await this._podCall(() => this.pod.put(s.appId, s.holder, KEPT_STATE_PATH, again, cur.ok ? cur.etag : null));
      }
      if (r.ok) {
        s.etag = r.etag || null;
        s.saved = new Date(this.now()).toISOString();
        this._say('keep.saved', { summary: `${s.appId}: progress saved to your pod`, appId: s.appId, where: s.where, count: Object.keys(s.values).length });
        return;
      }
      s.errors.push(r.reason || 'failed');
      this._fallBack(s, r.reason || 'failed');
    }
    if (s.where === KEEP_WHERE.BROWSER) {
      let r;
      try { r = this.local.set(s.appId, writeKeptState({ app: s.appId, names: s.names, values: s.values, now: this.now() })); } catch { r = { ok: false, reason: 'failed' }; }
      if (r?.ok !== false) {
        s.saved = new Date(this.now()).toISOString();
        this._say('keep.saved', { summary: `${s.appId}: progress saved in this browser`, appId: s.appId, where: s.where, count: Object.keys(s.values).length });
        return;
      }
      s.errors.push(r.reason || 'failed');
      s.where = KEEP_WHERE.MEMORY;
      s.reason = r.reason || 'failed';
    }
    this._say('keep.unsaved', { summary: `${s.appId}: progress is NOT saved (${KEEP_REASONS[s.reason] || s.reason}); it lasts for this visit only`, appId: s.appId, reason: s.reason });
  }

  /**
   * Delete the saved copies (pod and this browser) and stop saving until the story opens its
   * world again. The story in progress keeps its values.
   */
  async clear(appId) {
    const s = this.sessions.get(appId);
    if (s) { clearTimeout(s.timer); s.timer = null; s.cleared = true; await s.chain; }
    const out = { pod: null, browser: null };
    const holder = s?.holder ?? null;
    if (this.pod) {
      let route;
      try { route = await this.pod.route(appId, holder); } catch { route = { use: false }; }
      if (route?.use) {
        const r = await this._podCall(() => this.pod.delete(appId, holder, KEPT_STATE_PATH));
        out.pod = r.ok || r.status === 404 ? 'deleted' : (r.reason || 'failed');
      }
    }
    if (this.local) {
      try { this.local.remove(appId); out.browser = 'deleted'; } catch { out.browser = 'failed'; }
    }
    if (s) { s.values = {}; s.saved = null; s.etag = null; s.loaded = 'none'; }
    this._say('keep.cleared', { summary: `${appId}: saved progress deleted (pod: ${out.pod || 'not used'}, this browser: ${out.browser || 'not used'})`, appId, ...out });
    return out;
  }

  /** What is kept for `appId`, where, and why there. For the person (the shell's UI); never for the app. */
  status(appId) {
    const s = this.sessions.get(appId);
    if (!s) return null;
    return { appId, where: s.where, reason: s.reason, reasonText: s.reason ? (KEEP_REASONS[s.reason] || s.reason) : null,
      label: s.label, saved: s.saved, loaded: s.loaded, cleared: s.cleared, frozen: !!s.frozen,
      names: [...s.names], values: { ...s.values }, count: Object.keys(s.values).length, errors: [...s.errors] };
  }

  /** The document as it would be written now (SHOW). */
  document(appId) {
    const s = this.sessions.get(appId);
    return s ? writeKeptState({ app: appId, names: s.names, values: s.values, now: this.now() }) : null;
  }

  _whereWords(s) {
    return s.where === KEEP_WHERE.POD ? `your pod${s.label ? ` "${s.label}"` : ''}`
      : s.where === KEEP_WHERE.BROWSER ? 'this browser' : 'memory only (lost at the end of this visit)';
  }

  /** One line for the person. */
  line(appId) {
    const s = this.sessions.get(appId);
    if (!s) return '';
    if (s.cleared) return 'Saved progress deleted. Nothing more is saved until the story starts again.';
    const why = s.reason && s.where !== KEEP_WHERE.POD ? ` (not your pod: ${KEEP_REASONS[s.reason] || s.reason})` : '';
    return `Progress (${Object.keys(s.values).length} kept) is saved in ${this._whereWords(s)}${why}.`;
  }
}

export { KEPT_STATE_PATH, KEPT_STATE_TYPE };
