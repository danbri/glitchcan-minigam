// FoafKeep (src/keep.mjs): a story's achievements kept between visits, by the shell, in the
// person's pod or else in this browser. Three rigs: fakes (the decisions and refusals); the real
// FoafPods + FoafStore over the REAL Factoidal LWS engine (@factoidal/core/lws, in this process,
// no network); and a "second visit" that opens a new FoafKeep on the same storage. Design:
// docs/pod-achievements-20261216.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openLwsStorage } from '@factoidal/core/lws';
import { FoafKeep, KEEP_WHERE } from '../src/keep.mjs';
import { readKeptState, writeKeptState, KEPT_STATE_PATH } from '../src/kept-state.mjs';
import { FoafPods } from '../src/pods.mjs';
import { FoafSecrets } from '../src/secrets.mjs';
import { FoafStore, memoryBackend } from '../src/store.mjs';

const NAMES = ['earth1_righted', 'earth1_clear', 'parkie_gate', 'saw_breach'];
const busSpy = () => { const seen = []; return { seen, publish: (topic, data) => seen.push({ topic, data }) }; };

/** this browser: FoafStore in memory, the shell's own namespace (as the shell wires it). */
function browserStore() {
  const store = new FoafStore({ backend: memoryBackend() });
  const NS = 'shell:game-snapshots';
  store.grant(NS, ['storage']);
  const key = (appId) => `kept:${appId}`;
  return {
    store,
    local: {
      get: (appId) => store.snapshot(NS)?.[key(appId)] ?? null,
      set: (appId, text) => store.set(NS, key(appId), text),
      remove: (appId) => store.remove(NS, key(appId)),
    },
  };
}

/** A fake pod: a map of paths, ETags, and a switch for each failure. */
function fakePod({ route = { use: true, label: 'Home' } } = {}) {
  const files = new Map();
  let n = 0;
  const calls = [];
  return {
    files, calls,
    route: async () => route,
    get: async (appId, holder, path) => {
      calls.push(['get', appId, holder, path]);
      const f = files.get(`${appId}/${path}`);
      return f ? { ok: true, body: f.body, etag: f.etag } : { ok: false, reason: 'http', status: 404 };
    },
    put: async (appId, holder, path, body, etag) => {
      calls.push(['put', appId, holder, path, etag]);
      const cur = files.get(`${appId}/${path}`);
      if (etag && cur && cur.etag !== etag) return { ok: false, reason: 'conflict', status: 412 };
      const f = { body, etag: `"${++n}"` };
      files.set(`${appId}/${path}`, f);
      return { ok: true, etag: f.etag };
    },
    delete: async (appId, holder, path) => {
      calls.push(['delete', appId, holder, path]);
      return files.delete(`${appId}/${path}`) ? { ok: true } : { ok: false, reason: 'http', status: 404 };
    },
  };
}

test('with a pod: open reads nothing, a note is saved to the pod after arm, a second visit reads it', async () => {
  const pod = fakePod();
  const { local } = browserStore();
  const bus = busSpy();
  const keep = new FoafKeep({ bus, pod, local, delayMs: 5 });
  const first = await keep.open('goose', NAMES, { holder: 'n1' });
  assert.equal(first.where, KEEP_WHERE.POD);
  assert.deepEqual(first.values, {});
  // Before arm: the story's starting values are not saved over what was kept.
  assert.equal(keep.note('goose', { earth1_righted: false }), false);
  keep.arm('goose');
  assert.equal(keep.note('goose', { earth1_righted: true, not_kept: 1 }), true);
  await keep.flush('goose');
  const saved = readKeptState(pod.files.get(`goose/${KEPT_STATE_PATH}`).body, { app: 'goose', names: NAMES });
  assert.deepEqual(saved.values, { earth1_righted: true });
  assert.equal(local.get('goose'), null, 'with a working pod nothing is written to this browser');
  assert.ok(pod.calls.every((c) => c[2] === 'n1'), 'every call names the node that holds the grant');
  const again = await new FoafKeep({ pod, local }).open('goose', NAMES, { holder: 'n2' });
  assert.equal(again.loaded, 'pod');
  assert.deepEqual(again.values, { earth1_righted: true });
  assert.ok(bus.seen.some((e) => e.topic === 'keep.saved' && /your pod/.test(e.data.summary)));
});

test('no pod: this browser is used and the reason is named; no pod and no storage: memory, said aloud', async () => {
  const { local } = browserStore();
  for (const reason of ['no-grant', 'no-pod', 'pod-not-kept', 'locked']) {
    const keep = new FoafKeep({ pod: fakePod({ route: { use: false, reason } }), local, delayMs: 1 });
    const r = await keep.open('goose', NAMES);
    assert.equal(r.where, KEEP_WHERE.BROWSER, reason);
    assert.equal(keep.status('goose').reason, reason);
    assert.match(keep.line('goose'), /this browser \(not your pod: /);
  }
  const bus = busSpy();
  const none = new FoafKeep({ bus, pod: null, local: null, delayMs: 1 });
  assert.equal((await none.open('goose', NAMES)).where, KEEP_WHERE.MEMORY);
  none.arm('goose');
  none.note('goose', { parkie_gate: true });
  await none.flush('goose');
  assert.ok(bus.seen.some((e) => e.topic === 'keep.unsaved' && /NOT saved/.test(e.data.summary)), 'no silent loss');
  assert.match(none.line('goose'), /memory only/);
});

test('a pod that fails mid-visit falls back to this browser and says so', async () => {
  const pod = fakePod();
  pod.put = async () => ({ ok: false, reason: 'offline' });
  const { local } = browserStore();
  const bus = busSpy();
  const keep = new FoafKeep({ bus, pod, local, delayMs: 1 });
  await keep.open('goose', NAMES);
  keep.arm('goose');
  keep.note('goose', { earth1_clear: true });
  await keep.flush('goose');
  assert.equal(keep.status('goose').where, KEEP_WHERE.BROWSER);
  assert.deepEqual(readKeptState(local.get('goose')).values, { earth1_clear: true });
  assert.ok(bus.seen.some((e) => e.topic === 'keep.fallback'));
});

test('the newer copy wins between the pod and this browser', async () => {
  const pod = fakePod();
  const { local } = browserStore();
  pod.files.set(`goose/${KEPT_STATE_PATH}`, { etag: '"9"', body: writeKeptState({ app: 'goose', names: NAMES, values: { saw_breach: true }, now: Date.UTC(2026, 0, 1) }) });
  local.set('goose', writeKeptState({ app: 'goose', names: NAMES, values: { earth1_righted: true }, now: Date.UTC(2026, 5, 1) }));
  const r = await new FoafKeep({ pod, local }).open('goose', NAMES);
  assert.equal(r.loaded, 'browser');
  assert.deepEqual(r.values, { earth1_righted: true });
});

test('a copy from a newer format version is never overwritten', async () => {
  const pod = fakePod();
  const doc = JSON.parse(writeKeptState({ app: 'goose', names: NAMES, values: { saw_breach: true } }));
  doc.formatVersion = 2;
  pod.files.set(`goose/${KEPT_STATE_PATH}`, { etag: '"1"', body: JSON.stringify(doc) });
  const keep = new FoafKeep({ pod, local: browserStore().local, delayMs: 1 });
  const r = await keep.open('goose', NAMES);
  assert.equal(r.reason, 'newer-format');
  keep.arm('goose');
  keep.note('goose', { saw_breach: false });
  await keep.flush('goose');
  assert.equal(JSON.parse(pod.files.get(`goose/${KEPT_STATE_PATH}`).body).formatVersion, 2);
});

test('a 412 from another tab is merged: this visit wins for what it changed', async () => {
  const pod = fakePod();
  const keep = new FoafKeep({ pod, local: browserStore().local, delayMs: 1 });
  await keep.open('goose', NAMES);
  keep.arm('goose');
  keep.note('goose', { earth1_righted: true });
  await keep.flush('goose');
  // another tab writes saw_breach
  const other = pod.files.get(`goose/${KEPT_STATE_PATH}`);
  pod.files.set(`goose/${KEPT_STATE_PATH}`, { etag: '"x"', body: writeKeptState({ app: 'goose', names: NAMES, values: { earth1_righted: true, saw_breach: true } }) });
  assert.ok(other);
  keep.note('goose', { parkie_gate: true });
  await keep.flush('goose');
  assert.deepEqual(readKeptState(pod.files.get(`goose/${KEPT_STATE_PATH}`).body).values, { earth1_righted: true, saw_breach: true, parkie_gate: true });
});

test('CLEAR deletes both copies and stops saving for this visit', async () => {
  const pod = fakePod();
  const { local } = browserStore();
  local.set('goose', writeKeptState({ app: 'goose', names: NAMES, values: { saw_breach: true } }));
  const keep = new FoafKeep({ pod, local, delayMs: 1 });
  await keep.open('goose', NAMES);
  keep.arm('goose');
  keep.note('goose', { earth1_righted: true });
  await keep.flush('goose');
  const out = await keep.clear('goose');
  assert.deepEqual(out, { pod: 'deleted', browser: 'deleted' });
  assert.equal(pod.files.size, 0);
  assert.equal(local.get('goose'), null);
  keep.note('goose', { earth1_clear: true });
  await keep.flush('goose');
  assert.equal(pod.files.size, 0, 'nothing is written after CLEAR');
  assert.match(keep.line('goose'), /deleted/);
});

// ── the real thing: FoafPods + the Factoidal LWS engine ──────────────────────

/** fetch() into an LWS storage's step(), as pod.mjs's HTTP carriage does, without a socket. */
const stepFetch = (storage, base) => async (url, init = {}) => {
  const u = new URL(String(url));
  const headers = [...new Headers(init.headers || {}).entries()];
  const body = init.body == null ? new Uint8Array() : typeof init.body === 'string' ? new TextEncoder().encode(init.body) : new Uint8Array(init.body);
  const a = await storage.step({ method: (init.method || 'GET').toUpperCase(), target: u.pathname + u.search, headers, body });
  const noBody = [204, 304].includes(a.status) || (init.method || 'GET').toUpperCase() === 'HEAD';
  return new Response(noBody ? null : a.body, { status: a.status, headers: a.headers });
};

async function realRig(dir) {
  const BASE = 'http://127.0.0.1:8787/';
  const storage = await openLwsStorage({ baseIri: BASE, dir, insecureNoAuth: true });
  const bus = busSpy();
  const secrets = new FoafSecrets({ bus });
  const pods = new FoafPods({ secrets, bus, storage: null, fetchImpl: stepFetch(storage, BASE) });
  pods.add({ id: 'home', label: 'Home pod', base: BASE, carriage: 'https' });
  pods.setAppsPod('home');
  await pods.connect('home');
  pods.grant('goose', { 'pod:read': { pod: 'home' }, 'pod:write': { pod: 'home' } });
  // The shell's adapter, as foafos-shell.js wires it (the node check is the shell's own).
  const holds = new Set(['n1']);
  const pod = {
    route: async (appId, holder) => {
      if (!holds.has(holder)) return { use: false, reason: 'no-grant' };
      const id = pods.appsPod();
      if (!id) return { use: false, reason: 'no-pod' };
      const p = pods.get(id);
      if (p.status !== 'online') return { use: false, reason: p.status === 'locked' ? 'locked' : 'offline' };
      return { use: true, label: p.label };
    },
    get: (appId, holder, path) => pods.invoke(appId, 'pod.get', { path }, { holder }),
    put: (appId, holder, path, body, etag) => pods.invoke(appId, 'pod.put', { path, body, contentType: 'application/ld+json', ...(etag ? { etag } : {}) }, { holder }),
    delete: (appId, holder, path) => pods.invoke(appId, 'pod.delete', { path }, { holder }),
  };
  return { storage, pods, bus, pod, BASE };
}

test('real LWS (Factoidal engine): kept state goes to apps/goose/kept-state.jsonld and comes back on a second visit', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'keep-lws-'));
  try {
    const r = await realRig(dir);
    assert.equal(r.pods.get('home').status, 'online');
    const { local } = browserStore();
    const keep = new FoafKeep({ bus: r.bus, pod: r.pod, local, delayMs: 1 });
    assert.equal((await keep.open('goose', NAMES, { holder: 'n1' })).where, KEEP_WHERE.POD);
    keep.arm('goose');
    keep.note('goose', { earth1_righted: true, parkie_gate: true });
    await keep.flush('goose');
    assert.equal(keep.status('goose').where, KEEP_WHERE.POD, JSON.stringify(keep.status('goose')));
    // Straight from the storage, as a person or another app with a grant would read it.
    const raw = await r.storage.step({ method: 'GET', target: '/apps/goose/kept-state.jsonld', headers: [], body: new Uint8Array() });
    assert.equal(raw.status, 200);
    assert.match(raw.headers.find(([k]) => k.toLowerCase() === 'content-type')[1], /application\/ld\+json/);
    assert.deepEqual(readKeptState(new TextDecoder().decode(raw.body), { app: 'goose' }).values, { earth1_righted: true, parkie_gate: true });
    // A second save uses the ETag the first returned (If-Match), so no 412.
    keep.note('goose', { earth1_clear: true });
    await keep.flush('goose');
    assert.deepEqual(keep.status('goose').errors, []);
    // Second visit: a new shell (new FoafKeep), the same pod.
    const visit2 = await new FoafKeep({ pod: r.pod, local: browserStore().local }).open('goose', NAMES, { holder: 'n1' });
    assert.equal(visit2.loaded, 'pod');
    assert.deepEqual(visit2.values, { earth1_righted: true, parkie_gate: true, earth1_clear: true });
    // A node with no grant: this browser, by name.
    const noGrant = new FoafKeep({ pod: r.pod, local: browserStore().local });
    assert.equal((await noGrant.open('goose', NAMES, { holder: 'stranger' })).reason, 'no-grant');
    // CLEAR removes it from the pod.
    assert.equal((await keep.clear('goose')).pod, 'deleted');
    const gone = await r.storage.step({ method: 'GET', target: '/apps/goose/kept-state.jsonld', headers: [], body: new Uint8Array() });
    assert.equal(gone.status, 404);
    // Every pod call is audited on the bus without a body.
    assert.ok(r.bus.seen.some((e) => e.topic === 'pods.invoke' && e.data.path === 'apps/goose/kept-state.jsonld'));
    assert.ok(!JSON.stringify(r.bus.seen.filter((e) => e.topic === 'pods.invoke')).includes('earth1_righted'));
    await r.storage.close?.();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
