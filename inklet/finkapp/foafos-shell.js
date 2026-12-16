// foafos shell (working name — terminology is the owner's to settle).
//
// This module makes the finkapp page a foafos shell instance: it owns the
// local event bus, the session (ephemeral unless sealed with a passphrase),
// the dock + drawer UI, the window shelf, and the activity feed. Platform
// modules (FinkWM, FinkMinigames, the ink engine) publish onto the bus with
// guarded one-liners; everything rendered in the feed is a web component
// satisfying the foafos widget contract.

import {
  FoafBus,
  createSession, sealSession, openSession,
  saveSealed, loadSealed, clearSealed,
  widgets, defineBaseCards, defineActivityCard, defineFeed,
  SseTransport, WebSocketTransport, FeedPoller,
  FoafCluster, defineGuest, defineTable, defineTree,
  FoafInput, ACTION_KEYS, FoafVars, FoafAudio, FoafStore, FoafSecrets, localBackend, AppTree,
  defaultOps, scopeBus, FoafPods, POD_VERBS, POD_OWNER, BUILTIN_BASE, BUILTIN_PRINCIPAL, BUILTIN_ACL, XmppWs, FoafChat, ToolGrants, PERSON, describeLocation, handlersFor, CHAT_OWNER,
} from '../../packages/foafos/src/index.mjs';
import { FoafTools } from '../../packages/foafos/src/tools.mjs';
import { FoafKeep } from '../../packages/foafos/src/keep.mjs';
import { makeStoredZip } from '../../packages/foafos/src/zip-write.mjs';
import { hostApp } from '../../packages/foafos-host-lite/host-lite.mjs';
import { lwsAgentFetch } from '../../packages/foafos/src/lws-agent.mjs';
import { FoafPlaces, placesTools } from '../../packages/foafos/src/places.mjs';
import { createChatCommands } from '../../packages/foafos/src/chat-commands.mjs';
import { appsByFamily, appById, ambientApps, unenforcedApps, chromeApps, APPS } from './foafos-apps.js';
import { KNOWN_PODS } from './foafos-known-pods.js';
import { mountChat } from './foafos-chat-ui.js';
import { mountBackstage } from './foafos-backstage-ui.js';
import { resolveRoot, rootOffers, ROOTS } from './foafos-root.js';
window.__foafAppRegistry = APPS;   // the service inventory counts holders from this

defineBaseCards();
defineActivityCard();
defineFeed();
defineGuest();
defineTable();
defineTree();

// Launchable guest widgets (sandboxed processes). Paths resolve under
// the deploy root; grants are per-instance.
const WIDGET_CATALOG = [
  { key: 'tally', title: '🔢 Tally', desc: 'A counter you tap; says each change on the bus', src: '../../packages/foafos/demo/tally/index.html',
    w: 240, h: 200, grants: (n) => ({ publish: [`widget.tally.${n}.*`], subscribe: ['widget.tally.*'] }) },
  { key: 'data', title: '▦ Data (SQLite)', desc: 'A small spreadsheet and database (SQLite)', src: '../../magpie/edot/data/guest.html',
    w: 520, h: 400, grants: (n) => ({ publish: [`widget.data.${n}.*`], subscribe: ['widget.data.*'] }) },
  // The full standalone game (menu, episodes, map jukebox, ROBBAMP) as a
  // window — it speaks no guest protocol, which is also the demo: an
  // undeclared guest simply gets no bus access at all.
  { key: 'robbin', title: '🐦 Robbin (full game)', desc: 'The whole Robbin game, with no bus access', src: '../../magpie/robbin/robbin.html',
    w: 390, h: 560, grants: () => ({ publish: [], subscribe: [] }) },
];

const bus = new FoafBus();
bus.bridge('foafos');   // two tabs of the shell share one nervous system

const FoafOS = {
  version: '0.1.0',
  bus,
  widgets,
  transports: { SseTransport, WebSocketTransport, FeedPoller, active: [] },
  session: {
    current: null,
    hasSealed: () => !!localStorage.getItem('foafos.session.v1'),
    async seal(passphrase) {
      const sealed = await sealSession(FoafOS.session.current, passphrase);
      saveSealed(sealed, localStorage);
      bus.publish('session.saved', { id: FoafOS.session.current.id });
      return sealed;
    },
    async unlock(passphrase) {
      const sealed = loadSealed(localStorage);
      if (!sealed) throw new Error('no saved session on this device');
      FoafOS.session.current = await openSession(sealed, passphrase);
      announceSession('unlocked');
      return FoafOS.session.current;
    },
    forget() {
      clearSealed(localStorage);
      FoafOS.session.current = createSession();
      announceSession('cleared');
    },
  },
  connect(transport) {
    FoafOS.transports.active.push(transport.connect(bus));
    return transport;
  },
};

function announceSession(what) {
  const s = FoafOS.session.current;
  bus.publish('session.current', {
    summary: `${s.profile.name || 'anonymous'} · ${what}`,
    id: s.id, name: s.profile.name || null, ephemeral: what !== 'unlocked',
  }, { retain: true });
}

FoafOS.session.current = createSession();
window.FoafOS = FoafOS;

// ── cluster: sibling shell windows, lightly coordinated ─────────────────
// The bus is bridged across tabs; the cluster elects a coordinator that
// arbitrates shared resources. First concrete resource: AUDIO — start a
// game in a second window and the first window's game is told to yield
// (audio-blur), so one machine never plays two soundtracks at once.

const cluster = new FoafCluster(bus);
cluster.start();
FoafOS.cluster = cluster;

// ── variable governance ────────────────────────────────────────────────
// Guests are untrusted code. Without this their manifests were
// decorative: set-variable and complete.variables wrote ANY name into
// the running story. The broker enforces the manifest, keeps the shared
// economy bounded, and makes dreams read-only for it.
const vars = new FoafVars({ bus });
FoafOS.vars = vars;

// The shared economy, shell-side (#779 variable governance).
//
// A boxed story's ink variables live INSIDE its own frame — the shell
// cannot reach them, and that is the containment working, not a defect.
// So the SHARED economy (diamonds / mega_diamonds / keys / score /
// minigame_played) needs a canonical copy the shell owns: the runner
// mirrors it in at compile and asks the shell to write it, and a guest
// that earns treasure writes here too. Private story variables never
// leave the box.
//
// This is a mirror, not a second authority: every write still goes
// through FoafVars.write, so the manifest check, the dream read-only
// rule and the platform limits all still apply, and denials are still
// events.
const storyVars = new Map();
let storyVarsOwner = null;   // appId of the boxed story whose game is playing
FoafOS.storyVars = {
  // WHOSE economy a guest's write belongs to is a question of PROVENANCE:
  // the story that launched the game. Set while that story's game plays.
  get owner() { return storyVarsOwner; },
  _own: (appId) => { storyVarsOwner = appId; },
  _disown: () => { storyVarsOwner = null; },
  get: (name) => storyVars.get(name),
  all: () => Object.fromEntries(storyVars),
  // Only the broker may call this — it is the `apply` half of a governed
  // write, never a way around one.
  _apply: (name, value) => { storyVars.set(name, value); },
  clear: () => storyVars.clear(),
};
bus.subscribe('story.state', (e) => vars.setDepth(e.data?.depth || 0));

// ── audio: volume and mute as an OS service ────────────────────────────
// Every sound source used to have its own idea of loudness and none of
// them could be turned down. Same-document sources obey directly; guests
// obey only if they answered the `audio` probe, and the control reports
// the ones it cannot reach rather than pretending.
let audioStore = null;
try { audioStore = window.localStorage; } catch (e) { /* sealed/blocked */ }
const audio = new FoafAudio({ bus, storage: audioStore });
FoafOS.audio = audio;

// FinkAudio and FinkFoley live in THIS document, so they always obey.
audio.register('story.music', (level) => {
  const a = window.FinkAudio;
  if (a?.currentGain) { try { a.currentGain.gain.value = level * (a.baseVolume ?? 1); } catch (e) { /* not started */ } }
  if (a) a.masterLevel = level;
}, { label: 'story music' });
audio.register('story.foley', (level) => {
  const f = window.FinkFoley;
  if (f?.setMasterLevel) f.setMasterLevel(level);
  else if (f?.masterGain) { try { f.masterGain.gain.value = level; } catch (e) { /* idem */ } }
  if (f) f.masterLevel = level;
}, { label: 'story foley' });

bus.subscribe('minigame.start', (e) => {
  if (e.source === 'local') cluster.claim('audio', { label: e.data.type });
});
bus.subscribe('audio.focus', (e) => {
  if (e.source !== 'local') return;
  if (e.data.focused) cluster.claim('audio', { label: 'game window' });
  else if (!e.data.yielded) cluster.release('audio');
});
cluster.onYield('audio', () => {
  window.FinkMinigames?._sendToIframe?.({ type: 'audio-blur' });
  bus.publish('audio.focus',
    { focused: false, yielded: true, summary: 'audio yielded to another window' }, { retain: true });
});

// ── state: storage as a brokered service ───────────────────────────────
// An app in a sandboxed frame has an opaque origin, where localStorage
// throws. Rather than hand the origin back (which is what
// `allow-same-origin` did, and it dissolved every other boundary too),
// the shell holds the bytes and the app holds a capability. Local
// backend today; a synced one drops in behind the same interface without
// any app knowing.
const store = new FoafStore({
  bus,
  backend: localBackend(audioStore || { getItem: () => null, setItem: () => {} }),
  // Named exceptions, not a raised default. Data keeps a whole SQLite
  // file, and an almost-empty one is already ~43KB once base64'd, so the
  // 256KB everyone else gets would run out on a modest spreadsheet.
  // Raising it for everybody would dissolve the limit for exactly the
  // apps it exists to bound; naming the app keeps the generosity as
  // auditable as the grant.
  quotas: { sheets: 4 * 1024 * 1024 },
});
FoafOS.store = store;

// ── secrets: the one thing the storage broker must NOT be asked to hold ──
// Measured (July 2026): edot's "stay signed in" moves its tokens from
// sessionStorage to localStorage, which under foafos is app-sdk's shim over
// FoafStore — so a bearer token landed in `foafos.store.edot`, in plaintext,
// on disk, in the SHELL's origin. Nothing was broken to cause that; reading
// back what you wrote is what a storage broker is FOR, which is precisely
// why a credential does not belong in one.
//
// FoafSecrets is the same shape with a deliberately worse interface: put,
// name, use — and no get at all. Sealed at rest only when the session has a
// passphrase; otherwise it holds them for the run and SAYS so, rather than
// quietly writing them out in the clear.
const secrets = new FoafSecrets({
  bus,
  storage: audioStore || null,
});
FoafOS.secrets = secrets;

// ── ops: what "use a secret" actually MEANS ─────────────────────────────
// Taking `get` away leaves an obvious hole. If "use it" means "run this
// function I'm handing you", the whole thing was theatre — a guest-supplied
// function receiving the value is reading the secret with extra steps. So
// the transport carries a VERB NAME and some data, and the shell decides
// what that verb does:
//
//   app:   foafos.invoke('git.commit', { path, content, message })
//   shell: ops.invoke('edot', 'git.commit', params)
//            → secrets.use('edot', 'git.token', (t) => fetch(…))
//
// The rule that makes it safe is THE SCOPE SUPPLIES THE DESTINATION, THE
// APP SUPPLIES THE DATA. An op taking its repo or host from the caller
// would be a signed-request-to-anywhere primitive with a credential
// attached. Where each verb points is configuration held HERE, and a verb
// with no scope configured is refused — a verb aimed nowhere must not act.
const ops = defaultOps({ secrets, bus });
FoafOS.ops = ops;

// ── pods: the user's LWS storages, over HTTPS or XMPP (XEP-0332) ────────
// The same rule as ops, for storage: the shell holds the pod list, the
// connections and the relay password (in FoafSecrets, never in an app); an
// app holding `pod:read` / `pod:write` gets four verbs aimed by its grant at
// `apps/<appId>/` in the shared pod, and in any extra pod the person gave that app
// (docs/foafos-pods-per-app-20261107.md). Design and log:
// docs/foafos-pods-20261103.md. The person's side is the Pods tab of System (mountPods() below).
//
// The Factoidal Lean engine (@factoidal/core) runs the built-in pod and the built-in chat
// server in this page. It is a 31 MB WebAssembly download, loaded once, on first use.
const FACTOIDAL_BASE = (() => {
  // `?factoidal=/path/` names a SAME-ORIGIN copy (a local build, for tests). Never another
  // origin: this code runs in the shell itself, so a link must not choose where it comes from.
  try {
    const v = new URLSearchParams(location.search).get('factoidal');
    if (v && v.startsWith('/') && !v.startsWith('//') && new URL(v, location.href).origin === location.origin) return v.endsWith('/') ? v : v + '/';
  } catch { /* no location */ }
  return 'https://cdn.jsdelivr.net/npm/@factoidal/core@0.33.0/';
})();
let factoidalEngine = null;
const loadFactoidal = () => (factoidalEngine ??= import(FACTOIDAL_BASE + 'browser.js').then((core) => core.loadEngine())
  .catch((e) => { factoidalEngine = null; throw e; }));
// Where a built-in pod is kept: its SEALED snapshot, one IndexedDB record per pod. FoafPods
// writes here only while secrets are sealed with the session passphrase.
const podSnapshots = (() => {
  const db = () => new Promise((resolve, reject) => {
    const req = indexedDB.open('foafos-pods', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('snapshots');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  const run = async (mode, fn) => {
    const d = await db();
    try {
      return await new Promise((resolve, reject) => {
        const req = fn(d.transaction('snapshots', mode).objectStore('snapshots'));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    } finally { d.close(); }
  };
  return {
    get: (id) => run('readonly', (st) => st.get(id)),
    put: (id, snapshot) => run('readwrite', (st) => st.put(snapshot, id)),
  };
})();
// Device storage: a real folder the person chose, or the browser's private
// storage. A folder's handle lives in IndexedDB, and the browser asks again for
// permission on each visit. Design: docs/foafos-where-files-live-20261105.md.
const deviceFolders = (() => {
  const run = (mode, fn) => new Promise((resolve, reject) => {
    const req = indexedDB.open('foafos-device', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('folders');
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result;
      try {
        const r = fn(db.transaction('folders', mode).objectStore('folders'));
        r.onsuccess = () => { db.close(); resolve(r.result); };
        r.onerror = () => { db.close(); reject(r.error); };
      } catch (e) { db.close(); reject(e); }
    };
  });
  return {
    get: (id) => run('readonly', (s) => s.get(id)),
    put: (id, handle) => run('readwrite', (s) => s.put(handle, id)),
    ids: () => run('readonly', (s) => s.getAllKeys()),
  };
})();

async function openDevice(rec, { ask = false } = {}) {
  if (rec.device === 'opfs') {
    if (!navigator.storage?.getDirectory) return { ok: false, detail: 'this browser has no private storage' };
    navigator.storage.persist?.().catch(() => {});   // asks the browser not to evict it; the browser may say no
    const top = await navigator.storage.getDirectory();
    return { ok: true, root: await top.getDirectoryHandle('foafos', { create: true }) };
  }
  const root = await deviceFolders.get(rec.id).catch(() => null);
  if (!root) return { ok: false, detail: 'this browser no longer has that folder: add it again' };
  const mode = { mode: 'readwrite' };
  let state = await root.queryPermission(mode);
  if (state !== 'granted' && ask) state = await root.requestPermission(mode).catch(() => 'prompt');
  return state === 'granted' ? { ok: true, root } : { ok: false, status: 'needs-ok', detail: 'allow access to this folder' };
}

const pods = new FoafPods({
  secrets, bus, storage: audioStore || null, openDevice,
  // Build handlers (agi-bin/) run each in its own Worker, made from the runner's source.
  makeWorker: (source) => new Worker(URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))),
  connectXmpp: (opts) => XmppWs.connect(opts),
  snapshots: podSnapshots,
  openBuiltin: async ({ storageKey, snapshot, onSnapshot }) => {
    const engine = await loadFactoidal();
    const { openInPageLwsStorage } = await import(FACTOIDAL_BASE + 'lws/inpage.mjs');
    return openInPageLwsStorage({ engine, baseIri: BUILTIN_BASE, principal: BUILTIN_PRINCIPAL,
      rootAcl: BUILTIN_ACL, storageKey, snapshot, onSnapshot });
  },
  // A pod with auth 'did-key' (the local storage of foafos-stack): this browser is a did:key agent
  // of its own. The engine makes the key; FoafPods keeps it in the secrets. The Factoidal LWS client
  // signs in with it. Design: docs/foafos-local-lws-auth-20261107.md.
  newAgent: async () => {
    const engine = await loadFactoidal();
    const { createDidKey } = await import(FACTOIDAL_BASE + 'lws/client.mjs');
    return (await createDidKey({ engine })).selfIssued;
  },
  openAgent: async ({ base, selfIssued }) => {
    const engine = await loadFactoidal();
    const { createLwsClient } = await import(FACTOIDAL_BASE + 'lws/client.mjs');
    const wire = (...a) => fetch(...a);
    return lwsAgentFetch({ client: await createLwsClient({ engine, fetch: wire, selfIssued }), base, fetch: wire });
  },
});
// The local storage asks for a did:key agent since 2026-11-07, so a pod saved for it with no
// sign-in gets one.
const LOCAL_LWS = /^http:\/\/(127\.0\.0\.1|localhost):3000\/$/;
for (const p of pods.list()) {
  if (p.carriage === 'https' && !p.auth && LOCAL_LWS.test(p.base)) { try { pods.update(p.id, { auth: 'did-key' }); } catch { /* left as it was */ } }
}

// A location is any pod. Only an app that manages the whole pod, such as Files,
// may list them, because this names addresses. The choice is per app, and kept.
// Added once, so someone who removes it in System does not get it back.
if (typeof navigator.storage?.getDirectory === 'function' && !audioStore?.getItem('foafos.deviceAdded')) {
  try {
    if (!pods.get('device')) pods.add({ id: 'device', label: 'This device', base: 'https://device.foafos.local/opfs/', carriage: 'device', device: 'opfs' });
    audioStore?.setItem('foafos.deviceAdded', '1');
  } catch (e) { bus.publish('pods.refused', { summary: `no device location: ${e.message}`, reason: 'bad-record' }); }
}
const LOCATION_VERBS = new Set(['pod.locations', 'pod.use', 'pod.addFolder', 'pod.handlers', 'pod.openWith']);
const locationKey = (appId) => `foafos.location.${appId}`;
function chosenLocation(appId, fallback) {
  try { const id = audioStore?.getItem(locationKey(appId)); if (id && pods.get(id)) return id; } catch { /* blocked */ }
  return fallback;
}
const locationsFor = (appId) => ({
  ok: true, current: pods.scopeFor(appId, 'pod:read')?.pod ?? null,
  locations: pods.list().map(describeLocation), canAddFolder: typeof window.showDirectoryPicker === 'function',
});
async function useLocation(appId, id) {
  if (!pods.get(id)) return { ok: false, reason: 'no-such-pod' };
  const caps = [...(pods.grants.get(appId)?.keys() || [])];
  if (!caps.length) return { ok: false, reason: 'no-pod' };
  pods.grant(appId, Object.fromEntries(caps.map((c) => [c, { pod: id, prefix: '' }])));
  try { audioStore?.setItem(locationKey(appId), id); } catch { /* blocked */ }
  bus.publish('pods.updated', { summary: `${appId} now uses ${pods.get(id).label}`, id });
  if (pods.status(id) !== 'online') await pods.connect(id, { ask: true });   // the person just asked, so the browser may prompt
  const status = pods.status(id);
  return { ...locationsFor(appId), ok: status === 'online', reason: status === 'online' ? undefined : status };
}
// Open with (exploring): docs/foafos-open-with-20261105.md. Only an app that may
// use the pod, in this installation, is offered; the person chooses.
const fileHandlers = (file) => handlersFor(APPS.filter((a) => rootOffers(ROOT, a.id) && (a.capabilities || []).includes('pod:read')), file);
function openWith(fromApp, { app, path, contentType }) {
  const handler = fileHandlers({ path, contentType }).find((h) => h.appId === app);
  const scope = pods.scopeFor(fromApp, 'pod:read');
  if (!handler || !scope) return { ok: false, reason: 'denied' };
  const write = handler.actions.includes('edit') && !!pods.scopeFor(fromApp, 'pod:write');
  const token = pods.offerShare(app, { pod: scope.pod, path, write });
  const win = FoafOS.launchApp(app);
  if (win) {
    if (win.dataset?.instance) pods.bindOffer(token, win.dataset.instance);
    return { ok: true };
  }
  pods.cancelOffer(token);
  return { ok: false, reason: 'not-opened' };
}
async function locationVerb(appId, verb, { id, app, path, contentType }) {
  if (verb === 'pod.locations') return locationsFor(appId);
  if (verb === 'pod.handlers') return { ok: true, handlers: fileHandlers({ path, contentType }) };
  if (verb === 'pod.openWith') return openWith(appId, { app: String(app), path: String(path ?? ''), contentType });
  if (verb === 'pod.use') return useLocation(appId, String(id));
  let handle;
  try { handle = await window.showDirectoryPicker({ id: 'foafos-files', mode: 'readwrite' }); }
  catch (e) { return { ok: false, reason: e?.name === 'AbortError' ? 'cancelled' : 'no-folder' }; }
  // The same folder chosen twice is one location.
  for (const known of await deviceFolders.ids().catch(() => [])) {
    const other = pods.get(known) && await deviceFolders.get(known).catch(() => null);
    if (other && await handle.isSameEntry(other).catch(() => false)) return useLocation(appId, known);
  }
  const slug = handle.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 20) || 'folder';
  let folderId = `folder-${slug}`;
  for (let n = 2; pods.get(folderId); n++) folderId = `folder-${slug}-${n}`;
  await deviceFolders.put(folderId, handle);
  pods.add({ id: folderId, label: handle.name, base: `https://device.foafos.local/folder/${folderId}/`, carriage: 'device', device: 'folder' });
  return useLocation(appId, folderId);
}
FoafOS.pods = pods;

// ── chat: the shell's XMPP connection and the bus room (MUC) ────────────
// By default the Factoidal Lean XMPP server runs IN THIS PAGE (no install, no
// network; @factoidal/core xmpp/inpage.mjs) and the shell joins its room
// bus@rooms.foafos.local, where bus events on the mirror list are posted. The
// Chat window can point it at any XMPP WebSocket server instead, such as
// `factoidal xmpp-serve --muc` on localhost, so an ordinary XMPP client can
// watch. It starts once the shell is idle: the engine is a 31 MB download.
// Design: docs/foafos-chat-20261103.md.
const chat = new FoafChat({
  bus, secrets, storage: audioStore || null,
  connect: (opts) => XmppWs.connect(opts),
  startBuiltin: async ({ domain, roomDomain, accounts }) => {
    const engine = await loadFactoidal();
    const inpage = await import(FACTOIDAL_BASE + 'xmpp/inpage.mjs');
    const server = await inpage.openInPageXmppServer({ engine, domain, mucDomain: roomDomain, accounts,
      onError: (e) => bus.publish('chat.error', { summary: e.message }) });
    return { WebSocket: inpage.inPageWebSocket(server), close: () => server.close(), server };
  },
});
FoafOS.chat = chat;

// ── tools: what framed apps offer, brokered here (FoafTools) ─────────────
// An app whose manifest says `tools: true` may offer tools over its frame
// (the webmcp.* messages in tools.mjs). The frame is found by the window that
// sent the message, never by anything the message says.
// Who may use them: docs/foafos-caller-grants-20261105.md. A browser agent may
// look until the person says otherwise; every other caller starts with nothing.
const toolGrants = new ToolGrants({ storage: audioStore || null, bus,
  defaults: [{ caller: 'browser-agent', app: '*', level: 'look' }] });
const appTools = new FoafTools({ bus, document, grants: toolGrants });
FoafOS.tools = appTools;
FoafOS.grants = toolGrants;
chat.mayCommand = (jid) => toolGrants.holds(jid);
// On a real server, the shell's own account and `me`, the senior human owner, need no grants.
toolGrants.isOwner = (jid) => {
  const c = chat.config();
  return c.mode === 'server' && !!c.domain && (jid === `me@${c.domain}` || jid === `${c.username}@${c.domain}`);
};
// The old list of accounts could call anything. Each keeps what is safe, looking,
// and the rest is asked for again with /grant.
if (chat.config().commandJids.length) {
  for (const jid of chat.config().commandJids) if (!toolGrants.holds(jid)) toolGrants.grant(jid, '*');
  chat.configure({ commandJids: [] });
}
window.addEventListener('message', (e) => {
  const d = e.data;
  if (!d || typeof d.type !== 'string' || !d.type.startsWith('webmcp.') || !e.source) return;
  let p = appTools.bySource(e.source);
  if (!p) {
    const frame = [...document.querySelectorAll('iframe')].find((f) => f.contentWindow === e.source);
    const app = frame && APPS.find((a) => a.tools === true && a.url && frame.src.startsWith(new URL(a.url, location.href).href));
    if (!app) return;
    p = appTools.attach({ id: app.id, label: app.name, source: e.source,
      post: (m) => e.source.postMessage(m, '*'), alive: () => frame.isConnected });
    if (!p) return;   // an id the shell's own tools hold
  }
  appTools.receive(p, d);
});
for (const t of ['app.close', 'minigame.instance']) bus.subscribe(t, () => setTimeout(() => appTools.prune(), 0));

// ── places: named waypoints in the person's pod (FoafPlaces, places.mjs) ─────
// Each is a schema.org Place in `places/` of the shared pod, reached through pods.invoke like
// an app's files, so it is audited and refused the same way. The shell offers the tools, as
// `places.list`, `places.save`, `places.delete` and `places.fly_to`: Moglob's frame cannot
// reach the pod. A caller other than the person needs a grant, as for any app's tools, and
// fly_to calls Moglob as that same caller. The Places tab of System shows them.
const places = new FoafPlaces({ bus, pod: (verb, params) => pods.invoke(PLACES_OWNER, verb, params) });
FoafOS.places = places;
appTools.offer({ id: 'places', label: 'Places', api: 'places/1', tools: placesTools({
  places, tools: appTools,
  openApp: (id) => { if (!rootOffers(ROOT, id) || !FoafOS.launchApp) return false; FoafOS.launchApp(id); return true; },
}) });
bus.subscribe('app.close', (e) => pods.endShares(e.data?.closed || []));

const runChatCommand = createChatCommands({
  chat, tools: appTools, bus,
  // A stage app opens and returns nothing, so what counts is whether this installation offers it.
  openApp: (id) => { if (!rootOffers(ROOT, id)) return false; FoafOS.launchApp?.(id); return true; },
  findApp: (name) => { const n = String(name).trim().toLowerCase(); return APPS.find((a) => a.id === n || a.name.toLowerCase() === n) || null; },
  deliver: (id, action, args, from) => FoafOS.deliverAction?.(id, action, args, from) === true,
});
FoafOS.chatCommand = runChatCommand;
chat.onCommand = async (text, { from }) => {
  const r = await runChatCommand(text, { remote: { from } });
  if (!r) return null;
  return r.value === undefined ? r.text : `${r.text}\n${JSON.stringify(r.value, null, 2)}`;
};
{
  const begin = () => { if (chat.config().mode !== 'off') chat.start(); };
  if ('requestIdleCallback' in window) requestIdleCallback(begin, { timeout: 5000 }); else setTimeout(begin, 2000);
  // Unlocking brings Chat's password back, so try again without being asked.
  bus.subscribe('secrets.unsealed', () => { if (chat.state !== 'online') begin(); });
}

// Scopes are configuration, not code: which repo, which bucket, which pod.
// Persisted in the shell's own storage (never an app's), so a user sets it
// once. Nothing prompts for these yet — see `FoafOS.aimOp` below, which is
// the seam a settings UI would use.
//
// SCOPED PER ROOT (July 2026), and this one is worth explaining because the
// reasoning cuts against itself.
//
// A root is NOT a security boundary and cannot be made into one here. `?root=`
// is a query parameter on a single origin; anyone can type a different one.
// So scoping storage per root buys **no** security against a hostile user, and
// presenting it as though it did would be exactly the false-separation the
// rest of this shell exists to avoid.
//
// It is still right, for a narrower reason. MEASURED: a destination aimed
// under `?root=office` — an installation holding four capabilities and
// offering six apps — was live under `?root=` (glitchcanary), which holds
// `launch`, `navigate` and `same-origin`, offers EVERY app, and is where
// STORIES run with their capability list unenforced. So "commit to
// danbri/private-notes", configured in a locked-down office, came back armed
// in the installation where a document from the Finkiverse can call
// `launchApp`. The aim survives a root switch unconditionally; the credential
// does not (secrets are memory-only unless sealed), so the destination was
// the loose half.
//
// That is defence in depth against the shell's own carelessness, not a
// boundary — a decision made in one installation should not silently apply in
// another with a different capability set. Legacy unscoped blobs are DROPPED
// rather than migrated: re-aiming is one tap in Publishing, and inheriting an
// authority-adjacent decision into an installation that never made it is the
// thing being fixed.
const OP_SCOPE_KEY = 'foafos.op-scopes';
/** Does this blob already have the root layer, or is it the legacy shape? */
const ROOTS_SEEN = (all) => Object.keys(all).some(k => k in ROOTS);
function loadOpScopes() {
  try {
    const all = JSON.parse(audioStore?.getItem(OP_SCOPE_KEY) || '{}') || {};
    const mine = all[ROOT.id];
    // A legacy blob is `{appId: {cap: scope}}` with no root layer. Detect it
    // by the absence of our root key AND the presence of app-shaped keys, and
    // discard rather than guess which installation meant it.
    if (!mine && Object.keys(all).length && !ROOTS_SEEN(all)) return {};
    return mine || {};
  } catch (e) { return {}; }
}
function saveOpScopes(forRoot) {
  try {
    const all = JSON.parse(audioStore?.getItem(OP_SCOPE_KEY) || '{}') || {};
    const clean = ROOTS_SEEN(all) ? all : {};        // drop a legacy blob once
    clean[ROOT.id] = forRoot;
    audioStore?.setItem(OP_SCOPE_KEY, JSON.stringify(clean));
  } catch (e) { /* full */ }
}
/**
 * Point one of an app's verb capabilities at a destination.
 * Refuses a scope the op itself rejects, so a typo fails here and now
 * rather than at the first Save.
 */
FoafOS.aimOp = function aimOp(appId, capability, scope) {
  const all = loadOpScopes();
  const forApp = { ...(all[appId] || {}), [capability]: scope };
  try {
    ops.grant(appId, forApp);                 // validates every scope it is given
  } catch (e) {
    bus.publish('ops.refused', {
      summary: `${appId}'s ${capability} destination was refused: ${e.message}`,
      appId, capability, reason: 'bad-scope',
    });
    return { ok: false, reason: 'bad-scope', detail: e.message };
  }
  all[appId] = forApp;
  saveOpScopes(all);
  bus.publish('ops.aimed', {
    summary: `${appId}'s ${capability} now points at ` +
             `${scope.repo || scope.bucket || scope.base || '(somewhere)'}`,
    appId, capability,
  });
  return { ok: true };
};
/**
 * Install an app's saved verb scopes, intersected with what the app tree
 * actually granted it. Called on every launch, because a grant that
 * outlives the reason for it is how a boundary rots.
 */
function aimVerbsFor(appId, granted = []) {
  const saved = loadOpScopes()[appId] || {};
  const allowed = {};
  for (const [cap, scope] of Object.entries(saved)) {
    if (granted.includes(cap)) allowed[cap] = scope;
    else bus.publish('ops.refused', {
      summary: `${appId} has a saved ${cap} destination but was not granted ${cap}`,
      appId, capability: cap, reason: 'not-granted',
    });
  }
  ops.revoke(appId);
  if (Object.keys(allowed).length) {
    try { ops.grant(appId, allowed); }
    catch (e) {
      bus.publish('ops.refused', {
        summary: `${appId}'s saved verb destinations are invalid: ${e.message}`,
        appId, reason: 'bad-scope',
      });
    }
  }
}
FoafOS.aimVerbsFor = aimVerbsFor;

FoafOS.unaimOp = function unaimOp(appId) {
  const all = loadOpScopes();
  delete all[appId];
  saveOpScopes(all);
  ops.revoke(appId);
  bus.publish('ops.aimed', { summary: `${appId}'s verb destinations were cleared`, appId });
};

// ── the root, and the tree of apps beneath it ──────────────────────────
// An installation is a root manifest plus whatever it opens. The root
// holds a capability set and every app is bounded by it, because the
// tree attenuates — an app can never be granted what its parent lacks,
// and root is everyone's ancestor. Trimming the root's list is therefore
// the one blunt instrument for locking an installation down.
const { root: ROOT, requested: rootRequested, fellBack: rootFellBack } = resolveRoot();
const apps = new AppTree({ bus });
FoafOS.apps = apps;
FoafOS.root = ROOT;
const rootNode = apps.spawn({
  appId: `root:${ROOT.id}`, parentId: null,
  capabilities: ROOT.capabilities, label: ROOT.label, surface: 'root',
});
FoafOS.rootNode = rootNode;

// WMBling — the furniture rack. Chrome widgets (status bars, meters,
// menus: window-manager bling) hang under this one node instead of
// directly off the root. The Running tree then shows the furniture as
// one rack (Breadcrumb ⊂ WMBling ⊂ root), one wall guards it because
// it IS one subtree — no display-time clustering — and one tristate
// pause can idle all the bling at once.
//
// Its grant is REAL, not plumbing: the union of what the registered
// chrome widgets themselves declare (today: shell, vars:read), clipped
// to what the root holds. A first draft gave the rack the root's whole
// grant for attenuation convenience — which made ⓘ show git:write and
// secrets chips on a furniture rack that uses neither. Display only
// real structure. A widget declaring something outside this union is
// refused at its own spawn and parked, which is the right failure and
// the signal to widen the rack deliberately.
const wmblingNode = apps.spawn({
  appId: 'wmbling', parentId: rootNode.id,
  capabilities: [...new Set(chromeApps().flatMap(a => a.capabilities || []))]
    .filter(c => rootNode.capabilities.includes(c)),
  label: 'WMBling', surface: 'chrome',
});
FoafOS.wmblingNode = wmblingNode;
// Game snapshots are the shell holding bytes on a guest's behalf, so
// they live in the store like everything else the shell holds — under a
// namespace of their own, not the guest's, because the guest may not
// read them back except through the restore it is handed.
//
// Bounded by the root, deliberately: an installation with no `storage`
// (tellyclub) does not quietly persist game state anyway. The store
// answers `null` to a namespace it never granted, and the minigame host
// treats that as "nothing saved" — which is exactly true.
FoafOS.snapshotNs = 'shell:game-snapshots';
if (ROOT.capabilities.includes('storage')) store.grant(FoafOS.snapshotNs, ['storage']);

// KEPT STATE (2026-12-16; owner: "Achievements-yes. We should store state in lws pods via
// foafos."). A world whose registry row names `variables.keep` has those story variables kept
// between visits: in the person's shared pod (apps/<appId>/kept-state.jsonld, under the world
// node's own pod:read + pod:write), else in this browser (the snapshot namespace above), else in
// memory, and the runner's window says which. The story and the world never touch storage.
// packages/foafos/src/keep.mjs; docs/pod-achievements-20261216.md.
const keepKey = (appId) => `kept:${appId}`;
const keeper = new FoafKeep({
  bus,
  pod: {
    async route(appId, holder) {
      if (!holder || !apps.get(holder) || !apps.can(holder, 'pod:read') || !apps.can(holder, 'pod:write')) return { use: false, reason: 'no-grant' };
      const id = pods.appsPod();
      if (!id) return { use: false, reason: 'no-pod' };
      let p = pods.get(id);
      // The pod in this page lasts between visits only while secrets are sealed (a passphrase).
      if (p.carriage === 'builtin' && p.kept !== 'sealed') return { use: false, reason: 'pod-not-kept' };
      if (['locked', 'needs-ok', 'needs-login'].includes(p.status)) return { use: false, reason: p.status };
      if (p.status !== 'online' && !['builtin', 'device'].includes(p.carriage)) {
        try { await pods.connect(id); } catch { /* reported by the pod itself */ }
        p = pods.get(id);
        if (p.status !== 'online') return { use: false, reason: ['locked', 'needs-ok', 'needs-login'].includes(p.status) ? p.status : 'offline' };
      }
      return { use: true, label: p.label || id };
    },
    get: (appId, holder, path) => pods.invoke(appId, 'pod.get', { path }, { holder }),
    put: (appId, holder, path, body, etag) => pods.invoke(appId, 'pod.put',
      { path, body, contentType: 'application/ld+json', ...(etag ? { etag } : {}) }, { holder }),
    delete: (appId, holder, path) => pods.invoke(appId, 'pod.delete', { path }, { holder }),
  },
  local: {
    available: () => store.can(FoafOS.snapshotNs, 'storage'),
    get: (appId) => store.snapshot(FoafOS.snapshotNs)?.[keepKey(appId)] ?? null,
    set: (appId, text) => store.set(FoafOS.snapshotNs, keepKey(appId), text),
    remove: (appId) => store.remove(FoafOS.snapshotNs, keepKey(appId)),
  },
});
FoafOS.keep = keeper;
/** The names a world's row keeps: on its keep list AND its read and write lists. */
const keepNamesOf = (entry) => {
  const v = entry?.variables || {};
  return (v.keep || []).filter((n) => (v.read || []).includes(n) && (v.write || []).includes(n));
};
// The line in the runner's window: where the progress is kept, and why there; SHOW and CLEAR.
function drawKeep(w) {
  const win = w?.win;
  if (!win || !win.isConnected) return;
  const st = keeper.status(w.game);
  let bar = win.querySelector('.foafos-keep');
  if (!st) { bar?.remove(); return; }
  if (!bar) {
    bar = document.createElement('div');
    bar.className = 'foafos-keep';
    bar.setAttribute('role', 'status');
    bar.innerHTML = '<span class="foafos-keep-line"></span> '
      + '<button type="button" class="foafos-keep-show" aria-expanded="false">Show</button> '
      + '<button type="button" class="foafos-keep-clear">Clear</button><pre class="foafos-keep-doc" hidden></pre>';
    bar.querySelector('.foafos-keep-show').addEventListener('click', (e) => {
      const pre = bar.querySelector('.foafos-keep-doc');
      pre.hidden = !pre.hidden;
      e.currentTarget.setAttribute('aria-expanded', String(!pre.hidden));
      pre.textContent = pre.hidden ? '' : (keeper.document(w.game) || '');
    });
    bar.querySelector('.foafos-keep-clear').addEventListener('click', () => {
      keeper.clear(w.game).then(() => drawKeep(w));
    });
    win.appendChild(bar);
  }
  bar.dataset.where = st.where;
  bar.querySelector('.foafos-keep-line').textContent = keeper.line(w.game);
  const pre = bar.querySelector('.foafos-keep-doc');
  if (!pre.hidden) pre.textContent = keeper.document(w.game) || '';
}
// The world's node exists (stage registration): read the kept copy, set it in the story and the
// world, then take changes. The story's own starting values arrive first and are not saved.
async function keepWorldOpened(w, entry) {
  const names = keepNamesOf(entry);
  if (!names.length || !w.nodeId) return;
  const got = await keeper.open(w.game, names, { holder: w.nodeId });
  for (const [name, value] of Object.entries(got.values)) {
    try { w.frame.contentWindow?.postMessage({ type: 'story.event', event: 'world.var', detail: { name, value } }, '*'); } catch { /* closed */ }
    if (w.instId) window.FinkMinigames?.sendToInstance?.(w.instId, { type: 'variable-changed', name, value });
  }
  bus.publish('keep.restored', { summary: `${w.game}: ${Object.keys(got.values).length} kept values set in the story`,
    appId: w.game, names: Object.keys(got.values), where: got.where, loaded: got.loaded });
  // The runner sends the story's values when the world opens; let the restored ones land first.
  setTimeout(() => { keeper.arm(w.game); drawKeep(w); }, 1500);
  drawKeep(w);
}
bus.subscribe('keep.*', (e) => { for (const w of storyWorlds.values()) if (w.game === e.data?.appId) drawKeep(w); });
// A change seen in the last moment before the page goes is written now, not after the debounce.
addEventListener('pagehide', () => { for (const appId of keeper.sessions.keys()) keeper.flush(appId).catch(() => {}); });

// Broker grant tables FOLLOW the tree. An app holds `storage` or `secrets`
// in a broker exactly while a live node of it holds that capability; the
// last close revokes it. Every request is also checked against the asking
// node itself (see governAppFrame), so a closing window holds nothing.
// The shell's own snapshot namespace is not an app and is left alone.
const BROKER_CAPS = [[store, 'storage'], [secrets, 'secrets']];
function syncBrokerGrants() {
  for (const [broker, cap] of BROKER_CAPS) {
    const live = new Map();
    for (const n of apps.holders(cap)) {
      if (n.surface === 'root') continue;
      const held = live.get(n.appId) || new Set();
      for (const c of n.capabilities) held.add(c);
      live.set(n.appId, held);
    }
    for (const appId of [...broker.grants.keys()]) {
      // The shell's own holders are not apps: its snapshot namespace, and
      // FoafPods' relay passwords (POD_OWNER) and FoafChat's server password
      // (CHAT_OWNER), which no app node holds.
      if (!live.has(appId) && appId !== FoafOS.snapshotNs && appId !== POD_OWNER && appId !== CHAT_OWNER) broker.revoke(appId);
    }
    for (const [appId, caps] of live) broker.grant(appId, [...caps]);
  }
}
FoafOS.syncBrokerGrants = syncBrokerGrants;
bus.subscribe('app.spawn', syncBrokerGrants);
bus.subscribe('app.close', syncBrokerGrants);

// Pod grants follow the tree the same way: an app reaches the pod chosen for
// apps exactly while a live node of it holds `pod:read` or `pod:write`, and
// only its own container. No pod chosen means no grant (the verb answers
// `no-pod`, so the app can say what the person must do).
const POD_CAPS = ['pod:read', 'pod:write'];
// The shell's own places (FoafPlaces): the `places/` container of the shared pod, not an app's.
const PLACES_OWNER = 'foafos.places';
function syncPodGrants() {
  for (const appId of [...pods.grants.keys()]) pods.revoke(appId);
  const target = pods.appsPod();
  if (!target) return;
  const live = new Map();
  for (const cap of POD_CAPS) {
    for (const n of apps.holders(cap)) {
      if (n.surface === 'root') continue;
      if (!live.has(n.appId)) live.set(n.appId, new Set());
      live.get(n.appId).add(cap);
    }
  }
  for (const [appId, caps] of live) {
    // An app reaches its own container unless its manifest says it manages the whole pod.
    const whole = APPS.find((a) => a.id === appId)?.wholePod === true;
    const pod = whole ? chosenLocation(appId, target) : target;
    try { pods.grant(appId, Object.fromEntries([...caps].map((c) => [c, whole ? { pod, prefix: '' } : { pod }]))); }
    catch (e) { bus.publish('pods.refused', { summary: `${appId}'s pod grant failed: ${e.message}`, appId, reason: 'bad-scope' }); }
  }
  pods.grant(PLACES_OWNER, Object.fromEntries(POD_CAPS.map((c) => [c, { pod: target, prefix: 'places/' }])));
}
FoafOS.syncPodGrants = syncPodGrants;
for (const t of ['app.spawn', 'app.close', 'pods.added', 'pods.updated', 'pods.removed']) bus.subscribe(t, syncPodGrants);
syncPodGrants();   // places need no app open
// An installation with no stories should not wear story chrome. The flag
// stays because it is a true statement about the installation and skins
// may want it — but it is no longer what REMOVES the narrative
// furniture. See the chrome apps below: that is now a manifest decision,
// not a stylesheet one.
if (ROOT.boot && ROOT.boot.story === false) {
  document.documentElement.setAttribute('data-root-storyless', 'true');
}

// ── chrome: the shell's own furniture, as apps ─────────────────────────
// The breadcrumb, the story status line and the FINK load meter were
// markup in index.html that a storyless root dealt with by CSS:
// `display: none !important`. They still existed, still held ids the
// story engine wrote into, and still sat in the document — merely
// painted over. "Which parts of the UI exist" is a manifest question.
//
// So they are apps with `surface: 'chrome'`. Offered by the root → they
// spawn into the tree, bounded by it like everything else, and the
// element stays in the page. Not offered → the element is PARKED: taken
// out of the DOM, and therefore out of layout, tab order and the
// accessibility tree, which is what the CSS was pretending to do.
//
// Parked rather than destroyed because the elements are also the state:
// the breadcrumb caches its DOM and binds its own listeners at init, so
// re-appending the same node brings it back intact, while rebuilding it
// would need a teardown protocol nothing here has.
const chromeMounted = new Map();   // appId → { node }
const chromeParked = new Map();    // appId → { el, parent, next }

function parkChrome(app) {
  const el = document.getElementById(app.mount);
  if (!el || chromeParked.has(app.id)) return;
  // Remember where it came from at PARK time, not mount time — the
  // neighbours can have changed while it was on screen.
  chromeParked.set(app.id, { el, parent: el.parentNode, next: el.nextSibling });
  el.remove();
}

function mountChrome(app) {
  if (chromeMounted.has(app.id)) return chromeMounted.get(app.id).node;
  const parked = chromeParked.get(app.id);
  if (parked) {
    parked.parent.insertBefore(parked.el, parked.next);
    chromeParked.delete(app.id);
  }
  if (!document.getElementById(app.mount)) return null;   // no such furniture
  const node = apps.spawn({
    appId: app.id, parentId: wmblingNode.id,
    capabilities: app.capabilities || [], label: app.name, surface: 'chrome',
  });
  if (node.refused) { parkChrome(app); return null; }
  apps.setOnClose(node.id, () => { chromeMounted.delete(app.id); parkChrome(app); });
  chromeMounted.set(app.id, { node });
  // The breadcrumb caches its elements at init and skips entirely if the
  // container is missing. If it initialised while we had it parked, give
  // it the one more chance it needs — guarded on the cache being empty so
  // this cannot double-bind its listeners.
  if (app.id === 'breadcrumb' && window.FinkBreadcrumb
      && !window.FinkBreadcrumb.elements?.container) {
    try { window.FinkBreadcrumb.init(); } catch (e) { /* older build */ }
  }
  bus.publish('chrome.mount', { summary: `${app.name} chrome mounted`, id: app.id });
  return node;
}

function unmountChrome(id) {
  const st = chromeMounted.get(id);
  if (!st) return false;
  apps.close(st.node.id);          // onClose parks the element
  bus.publish('chrome.unmount', { summary: `${appById(id)?.name || id} chrome removed`, id });
  return true;
}

/** Boot the furniture this installation asked for; park the rest. */
function initChrome() {
  const off = new Set(ROOT.chromeOff || []);
  for (const app of chromeApps()) {
    if (rootOffers(ROOT, app.id) && !off.has(app.id)) mountChrome(app);
    else parkChrome(app);
  }
}
FoafOS.chrome = {
  mount: (id) => { const a = appById(id); return a ? mountChrome(a) : null; },
  unmount: unmountChrome,
  isMounted: (id) => chromeMounted.has(id),
  offered: () => chromeApps().filter(a => rootOffers(ROOT, a.id)).map(a => a.id),
};
bus.publish('root.ready', {
  summary: rootFellBack
    ? `unknown root "${rootRequested}" — booted ${ROOT.label} instead`
    : `${ROOT.label} root: ${ROOT.capabilities.length} capabilities`,
  id: ROOT.id, capabilities: ROOT.capabilities, fellBack: rootFellBack,
}, { retain: true });

// ── the tree gets its branches ─────────────────────────────────────────
// A story is a session under the runner that plays it (story.session);
// the games and worlds it opens are children of that session.

// Games open UNDER the story that opened them. The shell mirrors the
// minigame host's own instance events; onClose routes back through the
// host so closing a subtree really tears the guest down rather than
// just forgetting it.
//
// Stage guests are apps, full stop — managed by their superior app (the
// story) but first-class in the tree AND on the bus. Each instance gets
// a SCOPED bus view: publish limited to its own namespace, inbound
// limited to the shell surfaces that shape it. Policy (the grants) is
// decided here, next to the registry; FinkMinigames only routes frames.
const busGrantsFor = (type, app) => app?.bus || {
  publish: [`guest.${type}.*`],
  subscribe: ['wm.mode', 'audio.volume', 'story.state'],
};
const gameNodes = new Map();       // minigame instance id -> tree node id
// "Which stage app is this game name?" — answered by the one registry.
const stageApp = (name) => APPS.find((a) => a.surface === 'stage'
  && ((a.game || a.id) === name || (a.aliases || []).includes(name))) || null;
FoafOS.stageApp = stageApp;
// A story's `# MINIGAME: <name> key=value ...` arguments. `mode` and
// `controls` are the stage host's own; any other key must be one that the
// app's registry row declares (`args: [...]`), with a plain-token value.
// Everything else is dropped and reported, never passed on: a story can
// choose what an app shows, not hand it anything the app did not ask for.
const ARG_VALUE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,79}$/;
const HOST_CONTROLS = ['dpad', 'lite', 'none'];
function launchArgs(entry, raw) {
  const host = {}, app = {}, dropped = [];
  const declared = new Set(entry?.args || []);
  const pairs = raw && typeof raw === 'object' ? Object.entries(raw) : [];
  pairs.forEach(([k, v], i) => {
    const key = String(k), val = String(v);
    if (i >= 12 || !ARG_VALUE.test(val)) dropped.push(key);
    else if (key === 'mode') host.mode = val;
    else if (key === 'controls' && HOST_CONTROLS.includes(val)) host.controls = val;
    else if (declared.has(key)) app[key] = val;
    else dropped.push(key);
  });
  return { host, app, dropped };
}
FoafOS.launchArgs = launchArgs;
// A guest's vars power is its NODE's. FoafVars asks here before it looks
// at the manifest list, so a closed or unregistered guest holds nothing.
vars.authority = (actor, cap) => {
  const nodeId = actor?.node || gameNodes.get(actor?.instance);
  return !!nodeId && apps.can(nodeId, cap);
};
// The stage host keeps no list of games of its own: it reads this one.
window.FinkMinigames?.useRegistry?.(APPS.filter((a) => a.surface === 'stage'));
// One-shot hint set by a boxed runner's story.launch: "the next minigame
// of this type was instantiated by this app node." Read+cleared by the
// minigame.instance handler so the game parents under its real launcher.
let _pendingGameParent = null;

// STORY SESSIONS — level 2 of docs/foafos-story-layering-20260730.md.
//
// A runner is one app node, but a reader's playthrough is not the runner: it
// starts, it links to another fink, it dreams, it ends, and the runner
// outlives all of that. Without a node for the playthrough there is nowhere
// to hang what a playthrough opens — every game hung off the runner, so
// "close this story" could only mean "close the engine", and two stories in
// one runner would have shared one parent.
//
// The stack is per runner node, outermost first: a dream pushes, surfacing
// pops. The DREAM DEPTH COUNT stays separate and stays the shell's (see the
// story.link handler) — a session must not be able to report its own depth,
// and this map must not quietly become the place where it does.
const storySessions = new Map();   // runner node id -> [session node id]

// The label comes from the URL, in the shell, on purpose: a guest-supplied
// title would put guest text in the switcher, the Running panel and the
// carousel with no length or content rule behind it.
const sessionLabel = (url) => {
  try {
    const base = decodeURIComponent(String(url).split('?')[0].split('#')[0])
      .split('/').pop() || '';
    const name = base.replace(/\.fink\.js$/i, '').replace(/[_-]+/g, ' ').trim();
    return name.slice(0, 32) || 'story';
  } catch { return 'story'; }
};

// Innermost LIVE session for a runner. Skips ids whose node has gone (a
// cascade close can take a session out from under the stack).
const currentSession = (runnerNodeId) => {
  const stack = storySessions.get(runnerNodeId) || [];
  for (let i = stack.length - 1; i >= 0; i--) {
    const node = apps.get(stack[i]);
    if (node) return node;
  }
  return null;
};
FoafOS.storySession = (runnerNodeId) => currentSession(runnerNodeId);

// Sessions this shell suspended because a dream started inside them. Only
// these are resumed when the dream ends: a session the reader paused by hand
// stays paused. Resumed when it is the innermost live session again and no
// live session is still its dream.
const dreamSuspended = new Set();
const wakeDreamer = (runnerNodeId) => {
  const back = currentSession(runnerNodeId);
  if (!back || !dreamSuspended.has(back.id)) return;
  const stack = storySessions.get(runnerNodeId) || [];
  if (stack.some((id) => apps.get(id)?.dreamOf === back.id)) return;
  dreamSuspended.delete(back.id);
  FoafOS.setSubtreeSuspended?.(back.id, false);
};

// WHICH PLAYTHROUGH IS THIS? Dream depth is a property of a session, so it is
// keyed by one. A runner may NAME which of its sessions is asking — needed
// once a peer forwards on another session's behalf — and the name is honoured
// only when it is already one of that runner's own. Falling back to the
// runner's app id keeps a runner that never announced a session working
// exactly as it did before sessions existed.
const depthKeyFor = (app, win, named) => {
  const runnerNodeId = win?.dataset?.instance || null;
  const own = storySessions.get(runnerNodeId) || [];
  if (named && own.includes(String(named))) return String(named);
  return currentSession(runnerNodeId)?.id || app.id;
};
// Tell the broker the depth of the session about to be checked. Set at the
// point of the check, never inferred from whoever moved last.
const applyDepthFor = (key) => vars.setDepth(storyDepth.get(key) || 0);
// A closed runner leaves a stack of dead ids behind. currentSession already
// steps over them, but the map entry itself would live for the page's life.
bus.subscribe('app.close', (e) => {
  for (const id of (e.data?.closed || [])) storySessions.delete(id);
});

// OBSERVABILITY AT LEVEL 1 (the layer model's Observability section).
//
// The StoryRunner is the observability point for the story subtree: it knows a
// beat from a choice and a dream depth from an economy change, where the shell
// only sees traffic. But a boxed runner cannot watch its own children — it has
// no reach into them, which is the containment working. So the shell forwards,
// and the forwarding is where the rules live:
//
//   · SUBTREE ONLY. A watcher is told about its own descendants and nothing
//     else. The Office root and the TV root are not its children and do not
//     ask through it, so it never hears them. The filter is computed HERE
//     because a guest cannot be trusted to discard what it should not see —
//     by then it has already seen it.
//   · EFFECTS, NOT SECRETS. What was DONE: nodes opened and closed, sessions
//     started, games finished, depth changed. Never another app's private
//     state.
//   · IN THE OPEN. Starting to watch tallies the capability and says so on the
//     bus. Observation is a power; the person can see it in the ledger.
//   · EPHEMERAL. The shell keeps no log for a watcher. It forwards live events
//     and nothing else, so what the runner learns dies with its frame.
const storyWatch = new Map();      // runner node id -> { frame, appId, members:Set }

const tellWatcher = (w, kind, detail) => {
  try {
    w.frame.contentWindow?.postMessage({
      type: 'story.event', event: 'observe', detail: { kind, ...detail },
    }, '*');
  } catch (err) { /* frame gone; the next close event clears it */ }
};

// Membership is tracked as it happens rather than derived on demand: by the
// time `app.close` fires the nodes are already deleted, so ancestry cannot be
// walked backwards.
bus.subscribe('app.spawn', (e) => {
  const { id, parentId, appId } = e.data || {};
  if (!id) return;
  for (const w of storyWatch.values()) {
    if (!parentId || !w.members.has(parentId)) continue;
    w.members.add(id);
    tellWatcher(w, 'spawn', { id, appId, label: apps.get(id)?.label || appId,
                              depth: apps.depth(id) });
  }
});
bus.subscribe('app.close', (e) => {
  const closed = e.data?.closed || [];
  for (const [runnerId, w] of storyWatch) {
    const mine = closed.filter((id) => w.members.has(id));
    if (!mine.length) continue;
    for (const id of mine) w.members.delete(id);
    // The watcher itself going down ends the watch: no frame to tell.
    if (closed.includes(runnerId)) { storyWatch.delete(runnerId); continue; }
    tellWatcher(w, 'close', { ids: mine, count: mine.length });
  }
});
// WHERE THE STAGE GOES is the reader's choice, made in the window manager's
// toolbar (FinkWM: full, split, pip; owner's decision, September 2026).
// The shell only follows it for the story window that owns what is on the
// stage: the runner whose world it is, or whose game. body[data-stage-mode]
// names the mode, that window carries .foafos-beside-stage, and in split it
// takes the larger band the stage leaves, measured here in pixels (FinkWM
// measures split the same way, for the same reason). Other open windows are
// not moved.
function stageOwner() {
  for (const w of storyWorlds.values()) {
    const win = w.frame?.closest?.('.foafos-window');
    if (win) return { win, kind: 'world' };
  }
  return _yieldedWin ? { win: _yieldedWin, kind: 'game' } : null;
}
function layoutStage() {
  const wm = window.FinkWM, body = document.body, root = document.documentElement.style;
  const own = wm?.active ? stageOwner() : null;
  // A GAME on the stage has the glass in full, whoever opened it; a game from
  // the launcher has no story to yield, so the stage itself goes over the
  // windows. A world does not: on a desktop its story floats above it.
  body.classList.toggle('foafos-stage-game', !!wm?.active && own?.kind !== 'world');
  if (wm?.active && !own) body.dataset.stageMode = wm.mode || 'full';
  for (const w of document.querySelectorAll('.foafos-beside-stage')) {
    if (w !== own?.win) w.classList.remove('foafos-beside-stage');
  }
  if (!own) {
    if (!wm?.active) delete body.dataset.stageMode;
    body.classList.remove('foafos-stage-top');
    return;
  }
  const mode = wm.mode || 'full';
  own.win.classList.add('foafos-beside-stage');
  body.dataset.stageMode = mode;
  // A game has the glass in full; in split or pip its story shows again.
  if (own.kind === 'game') own.win.classList.toggle('foafos-yielded', mode === 'full');
  const view = document.getElementById('minigame-view');
  if (mode !== 'split' || !view) { body.classList.remove('foafos-stage-top'); return; }
  const r = view.getBoundingClientRect(), H = window.innerHeight;
  const top = r.top >= H - r.bottom;            // more room above the stage than below
  body.classList.toggle('foafos-stage-top', !top);
  root.setProperty('--foaf-story-top', `${top ? 0 : Math.round(r.bottom)}px`);
  root.setProperty('--foaf-story-bottom', `${top ? Math.round(H - r.top) : 0}px`);
  root.setProperty('--foaf-stage-gap', `${Math.max(0, Math.round(H - r.bottom))}px`);
}
for (const t of ['wm.mode', 'wm.settled', 'wm.close', 'story.world']) bus.subscribe(t, () => layoutStage());
window.addEventListener('resize', () => layoutStage());
window.addEventListener('fink-wm-layout', () => layoutStage());
bus.subscribe('app.close', (e) => {
  const closed = e.data?.closed || [];
  for (const [runnerId, w] of storyWorlds) {
    if (closed.includes(runnerId)) {
      storyWorlds.delete(runnerId);
      document.body.classList.toggle('foafos-world-on', storyWorlds.size > 0);
      layoutStage();
      continue;
    }
    if (!w.nodeId || !closed.includes(w.nodeId)) continue;
    storyWorlds.delete(runnerId);
    w.frame.closest?.('.foafos-window')?.classList.remove('foafos-with-world');
    document.body.classList.toggle('foafos-world-on', storyWorlds.size > 0);
    layoutStage();
    try {
      w.frame.contentWindow?.postMessage({ type: 'story.event', event: 'world.closed', detail: { world: w.game } }, '*');
    } catch (err) { /* the runner is gone too */ }
  }
});
bus.subscribe('story.session', (e) => {
  for (const w of storyWatch.values()) {
    if (e.data?.appId !== w.appId) continue;
    tellWatcher(w, 'session', { id: e.data?.id, rel: e.data?.rel,
                                dreamOf: e.data?.dreamOf || null });
  }
});
bus.subscribe('story.state', (e) => {
  if (typeof e.data?.depth !== 'number') return;
  for (const w of storyWatch.values()) {
    if (e.data?.appId && e.data.appId !== w.appId) continue;
    tellWatcher(w, 'depth', { depth: e.data.depth });
  }
});
// COMPOSITION IS AN EFFECT, so a watcher sees it. A merge changes what a
// session is running over without opening a node or moving the reader, so
// nothing else on this stream would report it — and "what is this playthrough
// made of" is exactly the level-1 question observability exists to answer.
// It carries a file name taken from the URL THE SHELL RESOLVED and authorized,
// never from guest text — the same rule as a session label.
bus.subscribe('story.compose', (e) => {
  const file = (() => { try { return new URL(e.data?.url).pathname.split('/').pop(); } catch { return null; } })();
  for (const w of storyWatch.values()) {
    if (e.data?.appId && e.data.appId !== w.appId) continue;
    tellWatcher(w, 'compose', { file });
  }
});
bus.subscribe('minigame.complete', (e) => {
  if (e.source !== 'local') return;
  const nodeId = gameNodes.get(e.data?.id);
  for (const w of storyWatch.values()) {
    if (!nodeId || !w.members.has(nodeId)) continue;
    tellWatcher(w, 'game', { game: e.data?.type || null,
                             success: e.data?.success ?? null,
                             score: e.data?.score ?? null });
  }
});

// The boxed story that is PAUSED waiting for a game to finish (#779).
// The host engine pauses its Continue loop on a `# MINIGAME:` beat and
// resumes on completion; a boxed runner must do the same, but it cannot
// see the guest and the shell cannot see its ink — so the shell carries
// the result across. Frame-scoped so one runner's game cannot resume a
// different runner's story.
let _storyLauncher = null;

// The checks every stage launch a story asks for passes, a game or a world:
// a REGISTERED stage app, parented under the session that asked, holding
// nothing its parent does not. Refusals are published here; the caller
// replies with the reason.
function stageLaunchCheck(app, win, gameName, sessionName) {
  const game = String(gameName || '').toLowerCase();
  if (!game) return { ok: false, reason: 'bad-params' };
  // Only a REGISTERED stage app may be launched. An unknown name used
  // to reach the stage host and play Gem Hunt in its place.
  const entry = stageApp(game);
  if (!entry) {
    bus.publish('app.launch.refused', {
      summary: `${app.name} asked for "${game}", which is not a registered stage app`,
      reason: 'unregistered', appId: app.id, game,
    });
    return { ok: false, reason: 'unregistered' };
  }
  // ATTENUATION IS CHECKED BEFORE THE GUEST STARTS.
  //
  // It used to be checked after: startMinigame() ran, the game
  // announced itself, and only THEN did the tree try to spawn a
  // node — which it refused, out loud, while the game carried on
  // playing. The refusal was book-keeping, not enforcement, and
  // the result was worse than a peer: a guest running with no
  // node at all, so the Running panel could not show it, pause
  // it, or close it (verified 2026-07-29, and the reason this
  // check moved). A border you announce but do not hold is
  // decoration.
  // The game parents under the SESSION that launched it, not under
  // the engine that happens to be running it (level 3 under level
  // 2). The runner node is the fallback for a runner that never
  // announced a session — a standalone frame, or an older build.
  //
  // With PEERS there is more than one live session, and only the
  // runner knows which of them asked. So it may NAME one — and the
  // shell checks the name is one of that runner's own sessions. That
  // check is the whole of the trust here: a runner naming its own
  // sessions is choosing among nodes that all hold its own grant, so
  // it can gain nothing; naming anything else is refused.
  const runnerNodeId = win.dataset.instance || null;
  const ownSessions = storySessions.get(runnerNodeId) || [];
  const named = sessionName ? String(sessionName) : null;
  const parentNodeId = (named && ownSessions.includes(named) ? named : null)
    || currentSession(runnerNodeId)?.id || runnerNodeId;
  const parentNode = parentNodeId ? apps.get(parentNodeId) : null;
  const wantCaps = entry.capabilities || [];
  const excess = parentNode
    ? wantCaps.filter(c => !parentNode.capabilities.includes(c))
    : [];
  if (excess.length) {
    bus.publish('app.spawn.refused', {
      summary: `${app.name} may not grant ${excess.join(', ')} to ${game} — it does not hold ${excess.length > 1 ? 'them' : 'it'}`,
      reason: 'attenuation', excess, appId: app.id, game,
    });
    return { ok: false, reason: 'attenuation', excess };
  }
  return { ok: true, game, entry, parentNodeId, runnerNodeId };
}

// THE WORLD BESIDE A STORY (`# WORLD: <app>`, verb story.world). A stage app
// that shows what the story's tags say while the story goes on. Unlike a
// game it does not pause the story, does not take the screen from it, and is
// never "complete". One per runner. The runner sends each step's lines with
// the tags it does not handle itself; the world's accepted variable writes go
// back to the runner, live.
const storyWorlds = new Map();   // runner node id -> { frame, win, appId, game, nodeId, instId, reads, entry }
let _pendingWorld = null;        // { type, runnerNodeId } until the stage registers it
const worldOfInstance = (instId) => [...storyWorlds.values()].find((w) => w.instId === instId) || null;
// Called by the stage host after the broker accepted a world's write.
FoafOS.worldWrite = (instId, name, value) => {
  const w = worldOfInstance(instId);
  if (!w) return false;
  try {
    w.frame.contentWindow?.postMessage({ type: 'story.event', event: 'world.var', detail: { name, value } }, '*');
  } catch (err) { return false; }
  keeper.note(w.game, { [name]: value });   // kept between visits if its row keeps it
  return true;
};
// Called by the stage host when a world asks the story to enter the reader's
// scene again (SDK reenterScene). The power is the node's: `story:steer`,
// which the world holds only if the session that opened it does. WHICH scene
// is the runner's check: only the one the story's last `# scene:` named.
FoafOS.worldReenter = (instId, scene) => {
  const w = worldOfInstance(instId);
  if (!w || !w.nodeId) return false;
  if (!apps.can(w.nodeId, 'story:steer')) {
    bus.publish('story.world.denied', {
      summary: `${w.game} may not move the story: it holds no story:steer`, world: w.game, scene,
    });
    return false;
  }
  try {
    w.frame.contentWindow?.postMessage({ type: 'story.event', event: 'world.reenter', detail: { scene } }, '*');
  } catch (err) { return false; }
  return true;
};
// SPOKEN LINES AS A SHELL SERVICE (guest SDK speak / message `speech`).
// iOS starts sound only in a document that has had a tap, and a new sandboxed
// frame has had none: beside a story, the taps go to the runner (choices) and
// to this page (the pad, the dock), never to the world. So a stage guest does
// not play its recorded lines; it asks, and this page plays them under the
// master volume. The guest gets the play time back (`speech-state`) to move a
// face's lips. One line at a time, for one guest: a new line cuts the last.
// Where this page has had no tap either, the line waits behind a "Tap for
// sound" button. The power is the node's: `audio`.
const SILENT_WAV = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
const speech = { el: null, owner: null, id: null, send: null, timer: 0, waiting: false, primed: false, level: 1, chip: null };
audio.register('shell.speech', (level) => { speech.level = level; if (speech.el) speech.el.volume = level; },
  { label: 'spoken lines' });
function speechTell(extra) {
  const el = speech.el;
  try { speech.send?.({ type: 'speech-state', id: speech.id, t: el ? el.currentTime : 0, ...extra }); } catch (err) { /* guest gone */ }
}
function speechChip(show) {
  if (!show) { if (speech.chip) speech.chip.hidden = true; return; }
  if (!speech.chip) {
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'foafos-sound-chip'; b.textContent = '🔈 Tap for sound';
    b.addEventListener('click', () => { speechChip(false); if (speech.waiting) speechStart(); });
    document.body.appendChild(b);
    speech.chip = b;
  }
  speech.chip.hidden = false;
}
function speechEl() {
  if (speech.el) return speech.el;
  const el = new Audio();
  el.preload = 'auto';
  el.addEventListener('ended', () => {
    if (el.src === SILENT_WAV || !speech.owner) return;
    clearInterval(speech.timer); speechTell({ playing: false, ended: true }); speech.owner = null;
  });
  el.addEventListener('error', () => {
    if (el.src === SILENT_WAV || !speech.owner) return;
    clearInterval(speech.timer); speechTell({ playing: false, ended: true, error: 'failed' }); speech.owner = null;
  });
  speech.el = el;
  return el;
}
function speechStart() {
  const el = speechEl(), id = speech.id;
  el.volume = speech.level;
  speech.waiting = false;
  const p = el.play();
  Promise.resolve(p).then(() => {
    if (speech.id !== id || !speech.owner) return;
    speech.primed = true;
    speechChip(false);
    speechTell({ playing: true });
    clearInterval(speech.timer);
    speech.timer = setInterval(() => { if (!el.paused) speechTell({ playing: true }); }, 50);
  }).catch((err) => {
    if (speech.id !== id || !speech.owner) return;
    if (err && err.name === 'NotAllowedError') {
      speech.waiting = true; speechChip(true); speechTell({ playing: false, waiting: true });
    } else {
      speechTell({ playing: false, ended: true, error: 'failed' }); speech.owner = null;
    }
  });
}
function speechStop(instId = null) {
  if (instId && speech.owner !== instId) return;
  clearInterval(speech.timer);
  if (speech.el) speech.el.pause();
  speech.owner = null; speech.waiting = false;
  speechChip(false);
}
// Any tap on this page may start sound: a waiting line starts; else a silent
// sound is played once, so later lines play without a tap of their own.
for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) {
  document.addEventListener(ev, (e) => {
    if (e.target && e.target.id === 'foafos-sound-chip') return;
    if (speech.waiting) { speechChip(false); speechStart(); return; }
    if (speech.primed || speech.owner) return;
    const el = speechEl();
    el.src = SILENT_WAV;
    Promise.resolve(el.play()).then(() => { speech.primed = true; }).catch(() => {});
  }, { passive: true, capture: true });
}
// Called by the stage host for a guest's `speech` message. `base` is the
// guest page's address: a line must come from the same origin.
FoafOS.guestSpeech = (instId, base, msg, send) => {
  const action = msg && msg.action;
  if (action === 'stop') { speechStop(instId); return true; }
  if (action !== 'play') return false;
  const id = msg.id ?? null;
  const refuse = (reason) => { try { send({ type: 'speech-state', id, playing: false, ended: true, error: reason }); } catch (err) { /* gone */ } };
  const nodeId = gameNodes.get(instId);
  if (!nodeId || !apps.can(nodeId, 'audio')) {
    bus.publish('audio.denied', { summary: `a spoken line from ${instId} refused: it holds no audio`, instance: instId });
    refuse('no-audio-power');
    return false;
  }
  let target;
  try { const b = new URL(base); target = new URL(String(msg.url || ''), b); if (target.origin !== b.origin) throw new Error('origin'); }
  catch (err) { refuse('bad-url'); return false; }
  if (speech.owner && (speech.owner !== instId || speech.id !== id)) {
    const was = speech.send, wasId = speech.id;
    clearInterval(speech.timer);
    try { was?.({ type: 'speech-state', id: wasId, playing: false, ended: true, cut: true }); } catch (err) { /* gone */ }
  }
  const el = speechEl();
  el.pause();
  speech.owner = instId; speech.id = id; speech.send = send;
  el.src = target.href;
  speechStart();
  return true;
};
bus.subscribe('minigame.instance', (e) => { if (e.source === 'local' && e.data?.closed) speechStop(e.data.id); });
const worldSend = (w, msg) => (w.instId ? !!window.FinkMinigames?.sendToInstance?.(w.instId, msg)
  : ((w.held || (w.held = [])).push(msg), true));
// A BOXED STORY MUST YIELD THE SCREEN TO THE GAME IT LAUNCHED.
//
// Field report, twice: "Clock on" and then a blank white page, then the
// story text with the game apparently missing. MEASURED (390x740):
// #minigame-view was `active state-full` at z-index 2000, running — and
// the runner's own window sat over it at 2620, full height. On a phone an
// app window auto-MAXIMIZES, so this predates the full-bleed reading
// layout: the game has been playing underneath the story all along, and
// what the reader saw was the runner's background.
//
// `visibility` rather than `display`: the runner is PAUSED mid-beat
// waiting for its result, and a display:none frame is a frame that may be
// reflowed to nothing and lose its scroll position. Hidden, not stopped.
let _yieldedWin = null;
function yieldScreenTo(win) {
  if (!win || _yieldedWin === win) return;
  restoreYieldedScreen();
  win.classList.add('foafos-yielded');
  _yieldedWin = win;
  layoutStage();
}
function restoreYieldedScreen() {
  if (!_yieldedWin) return;
  _yieldedWin.classList.remove('foafos-yielded');
  _yieldedWin = null;
  layoutStage();
}

// Window-app snapshots (spec §5.5.4). The bytes live in the SHELL's own
// namespace, keyed by app id — a guest can neither read another app's save
// nor name its way out of its own. Without `storage` on the root the
// namespace was never granted, so nothing persists: attenuation applies to
// the shell's conveniences too.
const _snapWaiters = new Map();
const appSnapKey = (appId) => `app:${appId}`;
function loadAppSnapshot(appId) {
  try {
    const all = store.snapshot(FoafOS.snapshotNs);
    const raw = all && all[appSnapKey(appId)];
    return raw ? JSON.parse(raw) : undefined;
  } catch { return undefined; }
}
// Returns { ok } or { ok: false, reason }: 'declined' for a null state, or
// the store's own refusal ('quota', 'denied'). A refused write is not a kept
// place, and the close must not say it is.
function saveAppSnapshot(appId, state) {
  try {
    if (state === null || state === undefined) {
      store.remove(FoafOS.snapshotNs, appSnapKey(appId));
      return { ok: false, reason: 'declined' };
    }
    const res = store.set(FoafOS.snapshotNs, appSnapKey(appId), JSON.stringify(state));
    return res?.ok ? { ok: true } : { ok: false, reason: res?.reason || 'refused' };
  } catch (err) { return { ok: false, reason: 'error' }; }
}
FoafOS.forgetAppSnapshot = (appId) => saveAppSnapshot(appId, null);

// Dream depth PER BOXED STORY APP, counted by the shell (see the
// story.link handler for why it cannot be the guest's to report).
// Cap from spec §3.4 — a dream that can always go deeper is a hang.
const storyDepth = new Map();
// Which story URL the breadcrumb has already been told about, per app —
// setFinkUrl PUSHES a level, so calling it on every beat would build a
// stack of one story repeated.
const _navSeen = new Map();

// The story the BOOT path wants the runner to open, consumed once.
// foafos-boot.js sets it just before launching the runner.
let _bootStory = null;
FoafOS.setBootStory = (url) => { _bootStory = url || null; };
const takeBootStory = () => { const u = _bootStory; _bootStory = null; return u; };
const DREAM_CAP = 8;
// Reads either key: a session id (what the map holds now) or an APP id, which
// is what the dev panel and the dream tests ask with. An app id resolves to
// that app's live session, because "how deep is the runner" now means "how
// deep is the playthrough it is showing".
FoafOS.storyDepth = (key) => {
  if (storyDepth.has(key)) return storyDepth.get(key) || 0;
  for (const node of apps.nodes.values()) {
    if (node.appId !== key) continue;
    const s = currentSession(node.id);
    if (s && storyDepth.has(s.id)) return storyDepth.get(s.id) || 0;
  }
  return 0;
};

// The one list of names that cross the story boundary. Taken from the
// kernel's own export (`SHARED_DEFAULT`) rather than retyped: a second
// copy of this list is a second policy, and they would drift. Read from
// the live instance so a shell that narrows the set stays consistent.
const SHARED_ECONOMY = [...vars.shared];

const changedSince = (before, after) => Object.fromEntries(
  Object.entries(after).filter(([k, v]) => before[k] !== v));

// BACK / FORWARD for a boxed story. The host page owns history, so the
// shell hears the event and tells the runner where the URL now points. The
// runner decides whether it can go there — a knot it does not have is its
// own business, and it says so rather than the shell guessing.
//
// Registered once, and it addresses whichever boxed story frames exist:
// history is global, so a hash change is not scoped to one runner.
// Send the story runners a place to go (a link's parsed hashes). The
// breadcrumb uses it to go to a knot; history uses it below.
const navigateStory = (parsed, hash = null, story = null) => {
  for (const f of document.querySelectorAll('.foafos-window iframe')) {
    if (!/apps\/storyrunner/.test(f.src || '')) continue;
    try {
      f.contentWindow?.postMessage({ type: 'story.event', event: 'navigate',
        detail: { hash, parsed, story } }, '*');
    } catch (err) { /* closed */ }
  }
};
FoafOS.navigateStory = (parsed) => navigateStory(parsed);
let _navSuppress = false;
// The Back button (a phone's, or the browser's) closes what is open over the windows, such as
// All apps or All windows, rather than leaving the shell. Opening one adds a history entry;
// closing it any other way takes that entry back off, so Back never lands on a stale one.
// Heard in the capture phase, before the story's own Back below, which then never sees it.
const backStack = [];
let ignorePops = 0;
// history.back() lands later, so an entry opened while one is still going back waits to be pushed
// until it has landed: pushed at once, it would be the one taken off.
const waitingPush = [];
const pushEntry = (entry) => { history.pushState({ ...(history.state || {}), foafosOverlay: true }, ''); entry.pushed = true; };
function closeOnBack(el, close) {
  const entry = { el, close, pushed: false };
  backStack.push(entry);
  if (ignorePops) waitingPush.push(entry); else pushEntry(entry);
  const drop = () => {
    watch.disconnect();
    const i = backStack.indexOf(entry);
    if (i < 0) return;                       // it was Back that closed it
    // Only the newest entry can be taken off the history: one under another is marked spent, and
    // goes when those above it have gone. One never pushed just goes.
    entry.spent = true;
    while (backStack.length && backStack[backStack.length - 1].spent) {
      const top = backStack.pop();
      const w = waitingPush.indexOf(top);
      if (w >= 0) { waitingPush.splice(w, 1); continue; }
      if (!top.pushed) continue;
      ignorePops++;
      history.back();
    }
  };
  const watch = new MutationObserver(() => { if (!el.isConnected) drop(); });
  entry.watch = watch;
  // The whole page is watched, so a sheet inside All apps is let go when All apps closes too.
  watch.observe(document.body, { childList: true, subtree: true });
  return drop;                               // for an entry no longer wanted (an app with no step back)
}
FoafOS.closeOnBack = closeOnBack;
window.addEventListener('popstate', (e) => {
  if (ignorePops) {
    ignorePops--; e.stopImmediatePropagation();
    if (!ignorePops) for (const entry of waitingPush.splice(0)) pushEntry(entry);
    return;
  }
  const top = backStack.pop();
  if (!top) return;
  e.stopImmediatePropagation();
  top.watch?.disconnect();
  top.close();
}, { capture: true });
window.addEventListener('popstate', () => {
  if (_navSuppress) return;
  const frag = (location.hash || '').slice(1);
  const parsed = window.FinkLinks?.parseFinkLinkId?.(frag) || null;
  // The entry may be in another story: the runner opens it, at the knot.
  let story = null;
  try {
    const named = new URLSearchParams(location.search).get('story');
    if (named) {
      const u = new URL(named, location.href);
      if (u.origin === location.origin) story = u.pathname;   // the form the link hash was made from
    }
  } catch (e) { /* no story named */ }
  navigateStory(parsed, frag || null, story);
  bus.publish('nav.link', {
    summary: frag ? `back/forward → ${frag}` : 'back/forward → start',
    icon: '⏪', title: 'Back/Forward', detail: frag || '(start)',
  }, { retain: true });
});

// A game window closing for ANY reason gives the screen back. Completion
// is the happy path; ✕, quit and terminate are the ones that would
// otherwise strand a hidden story with no way to reveal it.
bus.subscribe('wm.close', () => restoreYieldedScreen());
bus.subscribe('minigame.end', () => restoreYieldedScreen());

// Completion travels back to whoever launched. The variables have ALREADY
// been governed (the guest's manifest was checked when it wrote them),
// so what the runner receives is the accepted economy, not a request.
bus.subscribe('minigame.complete', (e) => {
  if (e.source !== 'local') return;
  restoreYieldedScreen();
  const waiting = _storyLauncher;
  _storyLauncher = null;
  if (!waiting) return;
  FoafOS.storyVars._disown();
  try {
    waiting.frame.contentWindow?.postMessage({
      type: 'story.event', event: 'minigame.complete',
      detail: {
        game: waiting.game,
        success: e.data?.success ?? null,
        score: e.data?.score ?? null,
        // Only what this game actually changed.
        variables: changedSince(waiting.before || {}, FoafOS.storyVars.all()),
      },
    }, '*');
  } catch (err) { /* the runner closed while its game played */ }
  bus.publish('story.resume', {
    summary: `${waiting.game} finished — ${waiting.appId} resumes`,
    appId: waiting.appId, game: waiting.game,
  });
});
bus.subscribe('minigame.instance', (e) => {
  if (e.source !== 'local') return;
  const { id, type, closed, args } = e.data || {};
  if (!id) return;
  if (closed) {
    const nodeId = gameNodes.get(id);
    gameNodes.delete(id);
    // The guest is already gone; drop the node without re-closing it.
    if (nodeId && apps.get(nodeId)) { apps.setOnClose(nodeId, null); apps.close(nodeId); }
    return;
  }
  const app = stageApp(type) || appById(type);
  // The instantiation border, made real: if a boxed runner launched this
  // game (story.launch recorded which node asked), parent it under THAT
  // runner — not the global story/root node. Then the tree reflects the
  // truth the menubar renders: who instantiated whom, whose close cascades
  // to it, and whose capability grant bounds it (attenuation). The hint is
  // one-shot and only trusted if the recorded parent is still alive.
  let parentId = FoafOS.rootNode?.id || null;
  const hint = _pendingGameParent;
  _pendingGameParent = null;
  if (hint && hint.type === type && apps.get(hint.parentNodeId)) parentId = hint.parentNodeId;
  const node = apps.spawn({
    appId: type, parentId,
    capabilities: app?.capabilities || [],
    label: app?.name || type, surface: 'stage',
    // endMinigame() is the real teardown — `closeMinigame` does not
    // exist, and an onClose calling it would have been a silent no-op
    // that left the guest running while the tree said it was gone.
    onClose: () => { try { window.FinkMinigames?.endMinigame?.(); } catch (err) { /* already gone */ } },
  });
  const wantWorld = _pendingWorld;
  _pendingWorld = null;
  if (!node.refused && wantWorld && wantWorld.type === type) {
    const w = storyWorlds.get(wantWorld.runnerNodeId);
    const inst = window.FinkMinigames?.instances?.get(id);
    if (w && inst) {
      w.nodeId = node.id;
      w.instId = id;
      inst.world = true;          // its variable writes go to the story, live
      const held = w.held || [];
      w.held = null;
      held.forEach((m) => window.FinkMinigames.sendToInstance(id, m));
      // its kept achievements, from the pod or this browser, back into the story and the world
      keepWorldOpened(w, w.entry).catch((err) => bus.publish('keep.refused', { summary: `${w.game}: kept state not read (${err?.message || err})`, appId: w.game, reason: 'failed' }));
    }
  }
  if (!node.refused) {
    gameNodes.set(id, node.id);
    // Recorded on the node first, and the scoped bus is built from that
    // record: what the switcher shows is exactly what is enforced.
    const grants = apps.setScope(node.id, 'bus', busGrantsFor(type, app));
    // what the story asked it to show (# MINIGAME: arguments), on the record
    if (args && Object.keys(args).length) apps.setScope(node.id, 'args', args);
    // name feeds scopeBus's source stamp: `guest:<type>#<instance>` —
    // two copies of one game are two distinct voices
    window.FinkMinigames?.attachBus?.(
      id, scopeBus(bus, { name: `${type}#${id}`, ...grants }), grants);
  } else {
    // BACKSTOP. The story.launch verb checks attenuation before starting
    // a guest, but this handler is reached by every launch path — and a
    // guest the tree refused must not keep running unlisted. Without
    // this, "refused" meant a missing row while the game played on:
    // invisible to the Running panel, unpausable, uncloseable. Refusing
    // authority has to mean the thing stops.
    bus.publish('app.spawn.refused', {
      summary: node.summary || `${type} refused (${node.reason}) — tearing the guest down`,
      reason: node.reason, excess: node.excess, appId: type,
    });
    try { window.FinkMinigames?.endMinigame?.(); } catch (err) { /* already gone */ }
  }
});

// ── input: one d-pad for the whole shell (OS service) ───────────────────
// The pad lives in the HOST page, not inside a guest iframe: only the
// host sees the real visible viewport and the device's safe-area insets,
// which is why an in-iframe pad ends up under the browser chrome.
// Sources (touch pad, keyboard, gamepad) normalize to actions; the sink
// routes them to the focused window as legacy SDK key messages, so
// guests need no changes.

const input = new FoafInput({ bus });
FoafOS.input = input;

input.addSink((e) => {
  const mg = window.FinkMinigames;
  // A guest that takes sticks gets a gamepad's directions as values (stick
  // sink, below), not as keys too: that would move it twice. Keyboard
  // directions still go as keys.
  const sticksGuest = !!mg?.windowInstance?.contracts?.has('sticks');
  const direction = e.action === 'up' || e.action === 'down' || e.action === 'left' || e.action === 'right';
  if (mg?.active && mg.iframeMinigame && !(sticksGuest && direction && e.source === 'gamepad')) {
    const map = ACTION_KEYS[e.action];
    if (map) {
      mg.iframeMinigame.contentWindow?.postMessage({
        type: 'key', event: e.phase === 'press' ? 'keydown' : 'keyup',
        // A held button autorepeats here, in the input service. Guests
        // use e.repeat to tell a fresh tap from a hold (robbin's jumpTap,
        // its Konami reader), so the flag has to survive the trip or
        // every repeat reads as a new press.
        key: map.key, code: map.code, repeat: !!e.repeat,
      }, '*');
    }
  }
  // widgets and any other listener can use the normalized form
  if (!e.repeat) bus.publish('input.action', { action: e.action, phase: e.phase, source: e.source });
});

// Both sticks as values, to the stage guest that asked for them (SDK
// onSticks). Posted directly, like keys: a stick moves many times a second,
// and the SDK tap on the bus would drown in it.
input.addStickSink((s) => {
  const mg = window.FinkMinigames;
  const inst = mg?.windowInstance;
  if (!mg?.active || !inst?.contracts?.has('sticks')) return;
  try { inst.iframe?.contentWindow?.postMessage({ type: 'sticks', l: s.l, r: s.r }, '*'); } catch (err) { /* gone */ }
});

function buildPad() {
  const pad = document.createElement('div');
  pad.id = 'foaf-pad';
  pad.hidden = true;
  pad.setAttribute('role', 'group');
  pad.setAttribute('aria-label', 'Game controls');
  // The directional area is ONE joystick surface (diagonals, drag-steer);
  // the arrows are painted affordances, not four separate buttons.
  pad.innerHTML = `
    <div class="foaf-pad-dir" role="application" aria-label="Direction pad — drag to steer">
      <span class="pd u">▲</span><span class="pd l">◀</span>
      <span class="pd r">▶</span><span class="pd d">▼</span>
      <span class="pd c">●</span>
    </div>
    <div class="foaf-pad-act">
      <button type="button" data-action="a" aria-label="Action">A</button>
      <button type="button" data-action="b" aria-label="Back">B</button>
    </div>
    <div class="foaf-stick foaf-stick-l" role="application" aria-label="Left stick: drag"><span class="knob"></span></div>
    <div class="foaf-stick foaf-stick-r" role="application" aria-label="Right stick: drag"><span class="knob"></span></div>`;
  document.body.appendChild(pad);
  input.bindSurface(pad)
    .bindJoystick(pad.querySelector('.foaf-pad-dir'))
    .bindStick(pad.querySelector('.foaf-stick-l'), 'l')
    .bindStick(pad.querySelector('.foaf-stick-r'), 'r')
    .attachKeyboard().attachGamepads();

  // Faint or hidden until touched: a touch brings the pad up at once, and
  // it goes back 2.5 s after the last finger lifts.
  let idleTimer = null;
  pad.addEventListener('pointerdown', () => {
    clearTimeout(idleTimer);
    pad.classList.add('touched');
  });
  const lift = () => {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => pad.classList.remove('touched'), 2500);
  };
  window.addEventListener('pointerup', lift);
  window.addEventListener('pointercancel', lift);

  // A real gamepad retires the on-screen pad (and brings it back).
  bus.subscribe('input.gamepad', () => refreshPad());
  bus.subscribe('minigame.start', () => refreshPad());
  bus.subscribe('minigame.complete', () => refreshPad());
  bus.subscribe('wm.mode', () => refreshPad());
  bus.subscribe('wm.close', () => refreshPad());
  return pad;
}

// The reader's choice for the on-screen pad, per device (owner, September
// 2026: "gamepads … more translucent when unused and … disable-able or
// made hidden unless used"). Chosen in the window menu (fink-wm.js).
//   show    always at full strength
//   faint   faint until touched (the default)
//   hidden  invisible until touched; it still takes touches where it sits
//   off     not there at all: keyboard, gamepad or the game's own touch
const PAD_KEY = 'foafos.pad.mode';
const PAD_MODES = ['show', 'faint', 'hidden', 'off'];
function padMode() {
  try { const m = localStorage.getItem(PAD_KEY); if (PAD_MODES.includes(m)) return m; } catch (e) { /* private mode */ }
  return 'faint';
}
// Does the on-screen pad apply to what is playing now, whatever its mode?
function padApplies() {
  const mg = window.FinkMinigames;
  // A guest that never answered the conformance probe (spec §5.1.2) has
  // had the input service retracted: it is doing its own thing, and a
  // second pad on top of its own is the bug we are avoiding.
  const retracted = !!mg?.windowInstance?.inputRetracted;
  const wantsPad = mg?.active && mg.currentControls && mg.currentControls !== 'none' && !retracted;
  const hasGamepad = bus.retained('input.gamepad')[0]?.data?.connected === true;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches;
  return !!(wantsPad && !hasGamepad && coarse);
}
FoafOS.pad = {
  mode: () => FoafOS.pad._session || padMode(),
  applies: padApplies,
  setMode(m) {
    if (!PAD_MODES.includes(m)) return;
    try { localStorage.setItem(PAD_KEY, m); } catch (e) { /* private mode: this page only */ }
    FoafOS.pad._session = m;
    refreshPad();
    bus.publish('input.pad', { mode: m, summary: `on-screen controls: ${m}` }, { retain: true });
  },
};

function refreshPad() {
  const pad = document.getElementById('foaf-pad');
  if (!pad) return;
  const mg = window.FinkMinigames;
  const fullOrSplit = !window.FinkWM?.mode || window.FinkWM.mode !== 'pip';
  const mode = FoafOS.pad._session || padMode();
  const show = !!(padApplies() && fullOrSplit && mode !== 'off');
  if (!show) input.releaseAll();
  pad.hidden = !show;
  pad.dataset.mode = mode;
  pad.classList.toggle('act-hidden', mg?.currentControls === 'lite');
  // `controls: 'sticks'` (a guest that steers in 3D): two analog sticks
  // in place of the d-pad and the buttons
  pad.classList.toggle('sticks', mg?.currentControls === 'sticks');
  // the dock lives in the same corner as the action buttons — get out
  // of the player's way while the pad is up
  document.body.classList.toggle('foaf-pad-on', show);
}
FoafOS.refreshPad = refreshPad;

// ── the activity stream (spec §5.10) ─────────────────────────────────────
// Owner, September 2026: talking heads were "icons within world view.
// Promote them into foafos, maybe a generic Activity Stream like
// Facebook / FriendFeed had". An app posts who said or did what; the shell
// publishes it as `activity.<app>` (the drawer's feed keeps the history,
// as foaf-activity cards) and shows the newest two over the app's pane for
// a few seconds. A tap on one opens the history.
const ACTIVITY_IMAGE_MAX = 120000;            // a data: URL, a small face
const activityStrip = document.createElement('div');
activityStrip.id = 'foafos-activity';
activityStrip.setAttribute('role', 'log');
activityStrip.setAttribute('aria-live', 'polite');
activityStrip.setAttribute('aria-label', 'Activity');
document.body.appendChild(activityStrip);
function placeActivity() {
  const view = document.getElementById('minigame-view');
  const r = window.FinkWM?.active && view ? view.getBoundingClientRect() : null;
  activityStrip.style.top = `${Math.round((r ? r.top : 0) + 8)}px`;
  activityStrip.style.left = `${Math.round((r ? r.left : 0) + 8)}px`;
}
for (const t of ['wm.mode', 'wm.settled', 'wm.close']) bus.subscribe(t, placeActivity);
FoafOS.postActivity = (appId, item, appName = null) => {
  if (!item || typeof item !== 'object') return null;
  const who = String(item.who || appName || appId).slice(0, 60);
  const text = String(item.text || '').slice(0, 400);
  if (!text && !item.image) return null;
  const img = typeof item.image === 'string' && /^data:image\/(png|jpeg|webp);base64,/.test(item.image)
    && item.image.length <= ACTIVITY_IMAGE_MAX ? item.image : null;
  const live = !!item.live && !img;
  const data = { summary: `${who}: ${text}`, who, text, app: appName || appId, image: img, live,
                 verb: item.verb ? String(item.verb).slice(0, 30) : null };
  // A live item (a face that speaks) reaches the feed when it ENDS, with its
  // last frame as the still; until then only the card on screen shows it.
  if (live) endLive(appId);
  else bus.publish(`activity.${appId}`, data);
  const card = widgets.materialize({ topic: `activity.${appId}`, data, ts: Date.now() });
  if (live) card.setAttribute('live', '');
  const box = document.createElement('button');
  box.type = 'button';
  box.className = 'foafos-activity-item';
  box.setAttribute('aria-label', `${who}: ${text}. Open the activity history`);
  box.appendChild(card);
  if (live) box.dataset.live = '1';
  box.addEventListener('click', () => FoafOS.openActivity());
  // Nothing is drawn over an app's pane (owner, September 2026: the talking heads were "an activity bar shown in
  // main world view not separately in foafos"). Items go into the Activity window, a window the shell manages;
  // a face that starts to speak opens it, unless the reader has closed it; otherwise the ☰ counts what is unread.
  if (!activityLive() && live && !FoafOS._activityClosed) FoafOS.openActivity({ compact: true });
  const live0 = activityLive();
  if (live0) {
    live0.prepend(box);
    // three at most; a face still speaking stays, the oldest other item goes first
    while (live0.children.length > 3) ([...live0.children].reverse().find((b) => !b.dataset.live) || live0.lastChild).remove();
  } else {
    FoafOS._activityUnread = (FoafOS._activityUnread || 0) + 1;
    window.FinkWM?.setUnread?.(FoafOS._activityUnread);
  }
  if (live) {
    liveItems.set(appId, { data, box, canvas: card.liveCanvas, frames: 0,
      timer: setTimeout(() => endLive(appId), 30000) });          // a line that never says it ended
  } else fadeActivity(box, 7000);
  return data;
};
const liveItems = new Map();                   // appId → the live item on screen
// the activity history: the Activity window shows it when it opens, not only what arrives after that
const activityHist = [];
bus.subscribe('activity.*', (ev) => { activityHist.push(ev); if (activityHist.length > 100) activityHist.shift(); });
// Session and capabilities: what the side drawer showed at its top, in a window of its own (☰ › Session and
// capabilities). The drawer's own nodes move in, so their code is unchanged.
// System: one window for the shell's own settings, instead of an app for each. The parts
// are the drawer's own sections, moved here and kept, so they outlive the window.
const SYSTEM_TABS = [['session', 'Session', 'foafos-session'], ['pods', 'Pods', 'foafos-pods'], ['sound', 'Sound', 'foafos-audio-wrap'],
  ['places', 'Places', 'foafos-places'], ['look', 'Look', 'foafos-skin-wrap'], ['capabilities', 'Capabilities', 'foafos-caps-wrap']];
const systemParts = new Map();
FoafOS.openSystem = (tab = 'session') => {
  let win = document.getElementById('foafos-session-win');
  if (!win) {
    win = FoafOS._makeWindow('⚙️ System', 460, 560);
    win.id = 'foafos-session-win';
    win.classList.add('foafos-panel');
    const bar = document.createElement('div');
    bar.className = 'fs-tabs'; bar.setAttribute('role', 'tablist');
    const body = document.createElement('div');
    body.className = 'act-body fs-body';
    for (const [id, label, part] of SYSTEM_TABS) {
      if (!systemParts.has(part)) systemParts.set(part, document.getElementById(part) ?? (id === 'pods' ? FoafOS._mountPods?.() : id === 'places' ? FoafOS._mountPlaces?.() : null));
      const node = systemParts.get(part);
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = label; b.dataset.tab = id; b.setAttribute('role', 'tab');
      b.addEventListener('click', () => FoafOS.openSystem(id));
      bar.appendChild(b);
      if (node) { node.dataset.systemTab = id; body.appendChild(node); }
    }
    win.append(bar, body);
    document.body.appendChild(win);
    const det = body.querySelector('#foafos-session-details');
    if (det) det.open = true;
  }
  for (const b of win.querySelectorAll('.fs-tabs [data-tab]')) b.setAttribute('aria-selected', String(b.dataset.tab === tab));
  for (const n of win.querySelectorAll('[data-system-tab]')) n.hidden = n.dataset.systemTab !== tab;
  if (tab === 'pods') FoafOS._drawPods?.();
  if (tab === 'places') FoafOS._drawPlaces?.();
  FoafOS.raiseWindow?.(win);
  return win;
};
FoafOS.openSession = () => FoafOS.openSystem('session');
FoafOS.openPods = () => FoafOS.openSystem('pods');
FoafOS.openPlaces = () => FoafOS.openSystem('places');
// the Activity window (a shell panel, foafos-apps.js row 'activity'): the live cards on top, the history below
function activityLive() { return document.querySelector('#foafos-activity-win .act-live'); }
FoafOS.openActivity = (opts = {}) => {
  FoafOS._activityUnread = 0;
  window.FinkWM?.setUnread?.(0);
  if (!opts.compact) FoafOS._activityClosed = false;     // opened by the reader: it may open itself again
  const open = document.getElementById('foafos-activity-win');
  if (open) { document.querySelectorAll('.foafos-window').forEach((w) => { w.style.zIndex = 2620; }); open.style.zIndex = 2640; return open; }
  const win = FoafOS._makeWindow('💬 Activity', 360, opts.compact ? 190 : 520, { float: !!opts.compact });
  // opened by a face that speaks: a short strip across the top, over the older story text, not the choices
  if (opts.compact) { win.style.left = '8px'; win.style.top = '8px'; win.style.width = `${Math.min(420, window.innerWidth - 16)}px`; }
  win.id = 'foafos-activity-win';
  win.classList.add('foafos-panel');
  // closed by the reader: it stays closed until they open it again (new items are counted on the ☰)
  win.querySelector('.foafos-window-close')?.addEventListener('click', () => { FoafOS._activityClosed = true; });
  const body = document.createElement('div');
  body.className = 'act-body';
  body.innerHTML = '<div class="act-live" role="log" aria-live="polite" aria-label="Now"></div><h4 class="act-h">History</h4>';
  const hist = document.createElement('foafos-feed');
  hist.bus = bus;
  hist.setAttribute('topics', 'activity.*');
  body.appendChild(hist);
  win.appendChild(body);
  const past = activityHist.slice().reverse();
  document.body.appendChild(win);
  hist.appendOlder?.(past);
  // what is on screen now moves in with it
  const live = body.querySelector('.act-live');
  for (const b of [...activityStrip.children]) { b.classList.remove('fading'); live.appendChild(b); }
  bus.publish('ui.activity', { summary: 'Activity opened' });
  return win;
};
function fadeActivity(box, ms) {
  setTimeout(() => box.classList.add('fading'), ms);
  setTimeout(() => box.remove(), ms + 600);
}
function endLive(appId) {
  const L = liveItems.get(appId);
  if (!L) return;
  liveItems.delete(appId);
  clearTimeout(L.timer);
  delete L.box.dataset.live;
  let still = null;
  try { if (L.frames && L.canvas) still = L.canvas.toDataURL('image/jpeg', 0.82); } catch (e) { /* tainted or gone */ }
  bus.publish(`activity.${appId}`, { ...L.data, live: false, image: still && still.length <= ACTIVITY_IMAGE_MAX ? still : null });
  fadeActivity(L.box, 4000);
}
// A frame for the app's live item: drawn into its card, cover-cropped.
FoafOS.activityFrame = (appId, bitmap, end) => {
  if (end) { endLive(appId); return; }
  const L = liveItems.get(appId);
  if (!L || !L.canvas || !bitmap || typeof bitmap.width !== 'number') { try { bitmap?.close?.(); } catch (e) { /* not a bitmap */ } return; }
  const c = L.canvas, ctx = c.getContext('2d');
  const s = Math.max(c.width / bitmap.width, c.height / bitmap.height);
  const w = bitmap.width * s, h = bitmap.height * s;
  ctx.drawImage(bitmap, (c.width - w) / 2, (c.height - h) / 2, w, h);
  bitmap.close?.();
  L.frames++;
};

// A COMPANION: a stage guest asks the shell to open ANOTHER app beside it
// (SDK openApp / message `open-app`). Drift City's world shows the speaker's
// face (the `talkinghead` app) while a recorded line plays; before this a
// world could not open an app at all. Four checks, all the shell's:
//   · the asker's node holds `app:companion` (conferred by the session that
//     opened it: the root, the story runner and the asker's row must all have it);
//   · the app is one the ASKER'S ROW names in `companions` and the root offers;
//   · attenuation: the companion holds nothing its asker does not;
//   · arguments: only the keys the companion's row declares (launchArgs).
// The shell, not the asker, chooses where it goes: in the asker's live item
// in the Activity window (owner, September 2026: faces belong in the
// Activity window, not drawn over the world). One per asker; it closes when
// it completes, when the asker's live item ends, or with the asker's node.
const companions = new Map();    // asker instance id -> { nodeId, frame, appId }
function closeCompanion(instId) {
  const c = companions.get(instId);
  if (!c) return;
  companions.delete(instId);
  if (apps.get(c.nodeId)) apps.close(c.nodeId);
  else c.frame.closest('.act-face')?.remove();
}
window.addEventListener('message', (e) => {
  if (!e.source || e.data?.type !== 'complete') return;
  for (const [instId, c] of companions) if (e.source === c.frame.contentWindow) closeCompanion(instId);
});
FoafOS.guestOpenApp = (instId, appName, args) => {
  const nodeId = gameNodes.get(instId);
  const asker = nodeId ? apps.get(nodeId) : null;
  const refuse = (reason, summary, extra = {}) => {
    bus.publish('app.companion.refused', { summary, reason, instance: instId, app: appName, ...extra });
    return { ok: false, reason, ...extra };
  };
  if (!asker) return refuse('no-node', `a companion asked for by ${instId} refused: it has no node`);
  const name = String(appName || '');
  if (!apps.can(nodeId, 'app:companion')) {
    return refuse('no-companion-power', `${asker.label} may not open ${name}: it holds no app:companion`);
  }
  const target = appById(name);
  const row = appById(asker.appId);
  if (!target || !rootOffers(ROOT, target.id) || !(row?.companions || []).includes(target.id) || !target.url) {
    return refuse('not-a-companion', `${asker.label} may not open ${name}: its row does not name it as a companion`);
  }
  const caps = target.capabilities || [];
  const excess = caps.filter((c) => !asker.capabilities.includes(c));
  if (excess.length) return refuse('attenuation', `${asker.label} may not grant ${excess.join(', ')} to ${target.name}`, { excess });
  const { app: appArgs, dropped } = launchArgs(target, args);
  if (dropped.length) {
    bus.publish('app.launch.args.dropped', {
      summary: `${asker.label} gave ${target.id} ${dropped.join(', ')}, which ${target.id} does not take: dropped`,
      appId: asker.appId, game: target.id, dropped,
    });
  }
  closeCompanion(instId);
  const node = apps.spawn({ appId: target.id, parentId: nodeId, capabilities: caps, label: target.name, surface: 'window' });
  if (node.refused) return refuse('refused', node.summary || `${target.name} refused: ${node.reason}`);
  const wrap = document.createElement('div');
  wrap.className = 'act-face';
  wrap.dataset.app = target.id;
  wrap.dataset.instance = node.id;
  const frame = document.createElement('iframe');
  frame.title = `${target.name}: ${asker.label}`;
  frame.setAttribute('sandbox', FoafOS.sandboxFor(target));
  if (caps.includes('audio')) frame.allow = 'autoplay';
  const url = new URL(target.url, location.href);
  for (const [k, v] of Object.entries(appArgs)) url.searchParams.set(k, v);
  frame.src = url.href;
  wrap.appendChild(frame);
  // the asker's live item is where it shows: the Activity window, opened as a face opens it
  if (!activityLive() && !FoafOS._activityClosed) FoafOS.openActivity({ compact: true });
  const live = activityLive();
  if (live) live.prepend(wrap);
  else { wrap.hidden = true; document.body.appendChild(wrap); }   // closed by the reader: it runs unseen (its line still plays)
  apps.setOnClose(node.id, () => {
    wrap.remove();
    if (companions.get(instId)?.nodeId === node.id) companions.delete(instId);
    bus.publish('app.companion.closed', { summary: `${target.name} closed`, instance: node.id, app: target.id, parentId: nodeId });
  });
  companions.set(instId, { nodeId: node.id, frame, appId: asker.appId });
  bus.publish('app.companion', {
    summary: `${asker.label} opened ${target.name} (${Object.entries(appArgs).map(([k, v]) => `${k}=${v}`).join(' ')})`,
    instance: node.id, app: target.id, parentId: nodeId, args: appArgs,
  });
  return { ok: true, instance: node.id };
};
// The asker's live item ended (SDK endLive), or the asker closed: its companion goes too.
bus.subscribe('minigame.instance', (e) => { if (e.source === 'local' && e.data?.closed) closeCompanion(e.data.id); });

// An app's own readout (spec §5.10): what the city printed along the bottom
// of its view ("Autopilot · Neon strip · 115 m"). Published where the
// menubar already reads app readouts, `app.<id>.status` {items}, and shown
// under the title of the window menu.
FoafOS.appStatus = (appId, items) => {
  const list = (Array.isArray(items) ? items : [{ id: 'status', value: String(items ?? '') }])
    .slice(0, 6).map((it, i) => ({ id: String(it?.id ?? i), label: it?.label ? String(it.label).slice(0, 30) : '',
      value: String(it?.value ?? '').slice(0, 60), icon: it?.icon ? String(it.icon).slice(0, 4) : '' }))
    .filter((it) => it.value);
  bus.publish(`app.${appId}.status`, { summary: list.map((it) => it.value).join(' · '), items: list }, { retain: true });
  return list;
};

// ── the selection (spec §5.11) ───────────────────────────────────────────
// Owner, September 2026: "an object picker so clicking in the world gives
// us a building, person or entity to feed into other lookups/actions or
// visually highlight … something for fly to vs walk to". The app decides
// what was picked and draws its own highlight; the shell shows the pick
// with the app's actions for it, and publishes it (`app.<id>.selection`,
// retained) so any other app with the topic can look it up.
const KIND_ICON = { building: '🏢', person: '🧍', place: '📍', vehicle: '🚡', thing: '✦', room: '🚪' };
const selectionCard = document.createElement('div');
selectionCard.id = 'foafos-selection';
selectionCard.setAttribute('role', 'region');
selectionCard.setAttribute('aria-label', 'Selected');
selectionCard.hidden = true;
document.body.appendChild(selectionCard);
function placeSelection() {
  const view = document.getElementById('minigame-view');
  const r = window.FinkWM?.active && view ? view.getBoundingClientRect() : null;
  const padUp = document.body.classList.contains('foaf-pad-on');
  const bottom = r ? Math.max(0, window.innerHeight - r.bottom) : 0;
  selectionCard.style.bottom = `${Math.round(bottom + (padUp ? 150 : 12))}px`;
}
for (const t of ['wm.mode', 'wm.settled', 'wm.close']) bus.subscribe(t, placeSelection);
bus.subscribe('wm.close', () => { selectionCard.hidden = true; });   // the app that picked it is gone
FoafOS.showSelection = (appId, entity, run) => {
  selectionCard.textContent = '';
  if (!entity) {
    selectionCard.hidden = true;
    bus.publish(`app.${appId}.selection`, { summary: 'nothing selected', entity: null }, { retain: true });
    return null;
  }
  const e = {
    id: String(entity.id || '').slice(0, 120), kind: String(entity.kind || 'thing').slice(0, 20),
    name: String(entity.name || '').slice(0, 80), detail: entity.detail ? String(entity.detail).slice(0, 80) : '',
    where: entity.where && typeof entity.where === 'object' ? JSON.parse(JSON.stringify(entity.where)) : null,
    // facts: a few labelled lines about the thing (spec §5.11), e.g. a person's home and workplace
    facts: (Array.isArray(entity.facts) ? entity.facts : []).slice(0, 4)
      .map((f) => ({ label: String(f?.label || '').slice(0, 20), value: String(f?.value || '').slice(0, 100) })).filter((f) => f.value),
    actions: (Array.isArray(entity.actions) ? entity.actions : []).slice(0, 6)
      .map((a) => ({ id: String(a?.id || ''), label: String(a?.label || '').slice(0, 30) })).filter((a) => a.id && a.label),
  };
  if (!e.id || !e.name) return null;
  const head = document.createElement('div');
  head.className = 'sel-head';
  const icon = document.createElement('span');
  icon.className = 'sel-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = KIND_ICON[e.kind] || KIND_ICON.thing;
  const txt = document.createElement('div');
  txt.className = 'sel-text';
  const nm = document.createElement('div');
  nm.className = 'sel-name';
  nm.textContent = e.name;
  const dt = document.createElement('div');
  dt.className = 'sel-detail';
  dt.textContent = [e.kind, e.detail].filter(Boolean).join(' · ');
  txt.append(nm, dt);
  for (const f of e.facts) {
    const fl = document.createElement('div');
    fl.className = 'sel-fact';
    fl.textContent = f.label ? `${f.label}: ${f.value}` : f.value;
    txt.appendChild(fl);
  }
  const x = document.createElement('button');
  x.type = 'button';
  x.className = 'sel-close';
  x.textContent = '✕';
  x.setAttribute('aria-label', `Clear the selection: ${e.name}`);
  x.addEventListener('click', () => run('deselect'));
  head.append(icon, txt, x);
  const acts = document.createElement('div');
  acts.className = 'sel-actions';
  for (const a of e.actions) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = a.label;
    b.dataset.action = a.id;
    b.addEventListener('click', () => run('action', a.id));
    acts.appendChild(b);
  }
  selectionCard.append(head, acts);
  selectionCard.setAttribute('aria-label', `Selected ${e.kind}: ${e.name}`);
  placeSelection();
  selectionCard.hidden = false;
  bus.publish(`app.${appId}.selection`, { summary: `selected ${e.kind} ${e.name}`, entity: e }, { retain: true });
  return e;
};

// ── shell UI: dock + drawer ──────────────────────────────────────────────

// ── the announcer: platform EVENTS reach assistive tech ─────────────
// Windows changing mode, games starting and finishing, audio moving to
// another tab, the dream deepening, a guest being denied — all of it is
// visible on screen and, without this, silent to a screen reader. The
// bus already carries every one of those facts, so one polite live
// region subscribed to the right topics covers the platform.
function buildAnnouncer() {
  const el = document.createElement('div');
  el.id = 'foafos-announcer';
  el.className = 'sr-only';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.setAttribute('aria-atomic', 'true');
  document.body.appendChild(el);

  let last = '';
  const say = (text) => {
    if (!text || text === last) return;
    last = text;
    // clear first so identical-but-repeated messages still fire
    el.textContent = '';
    setTimeout(() => { el.textContent = text; }, 30);
  };

  const SPOKEN = {
    'minigame.start': (d) => `${d.summary || 'game started'}`,
    'minigame.complete': (d) => `${d.summary || 'game finished'}`,
    'wm.mode': (d) => `Game window ${d.mode}`,
    'wm.open': () => 'Game window opened',
    'wm.close': () => 'Game window closed',
    'audio.focus': (d) => d.focused ? 'Game audio resumed' : 'Game audio paused',
    'session.current': (d) => d.summary,
    'session.saved': () => 'Session saved, encrypted on this device',
    'ui.skin': (d) => `Skin ${d.skin}`,
    'sys.guest.denied': (d) => `Blocked: ${d.guest} tried to publish ${d.topic}`,
    'sys.guest.unrouted': (d) => d.summary,
    // A widget that never answered the probe keeps its own controls and
    // the shell steps back (spec §5.1.2). The player's controls just
    // changed, so say so.
    'sys.guest.nonconforming': (d) => d.summary,
    // Pooled from the guests themselves (guest-a11y.js). A canvas game
    // has nothing for a screen reader to read; this is how it speaks.
    'guest.announce': (d) => d.summary,
    'minigame.instance': (d) => d.summary,
    // A pod coming online, going offline or failing to connect (FoafPods).
    'pods.status': (d) => d.summary,
    'story.state': (d) => d.phase === 'fault' ? 'Story error'
      : d.phase === 'loading' ? 'Loading' : d.depth ? `Dream depth ${d.depth}` : null,
  };
  for (const [topic, fmt] of Object.entries(SPOKEN)) {
    bus.subscribe(topic, (e) => { try { say(fmt(e.data || {})); } catch { /* never break on a message */ } });
  }
  FoafOS.announce = say;
  return el;
}

// Game, story and options side by side: the game big, what is happening with
// its history beside it, and what you can do under that. It is the split mode
// laid out across the screen, on screens wide enough for it. The story runner
// hears wm.panes and shapes itself to match.
const PANES_KEY = 'foafos.panes';
function setStagePanes(on) {
  document.body.classList.toggle('foafos-panes', on);
  try { localStorage.setItem(PANES_KEY, on ? '1' : ''); } catch { /* blocked */ }
  document.getElementById('wm-panes')?.setAttribute('aria-pressed', String(on));
  if (on) window.FinkWM?.setMode?.('split');
  bus.publish('wm.panes', { summary: on ? 'Game beside the story' : 'Game above the story', on });
}
FoafOS.setStagePanes = setStagePanes;
for (const t of ['wm.settled', 'story.world']) {
  bus.subscribe(t, () => { if (document.body.classList.contains('foafos-panes')) bus.publish('wm.panes', { on: true }); });
}

function buildUI() {
  buildAnnouncer();
  buildPad();
  // Furniture before anything else asks whether it is there.
  initChrome();
  const dock = document.createElement('button');
  dock.id = 'foafos-dock';
  dock.type = 'button';
  dock.setAttribute('aria-label', 'Menu');
  dock.setAttribute('aria-expanded', 'false');
  dock.setAttribute('aria-controls', 'foafos-drawer');
  dock.textContent = '☰';

  const drawer = document.createElement('aside');
  drawer.id = 'foafos-drawer';
  drawer.setAttribute('aria-label', 'Foafos menu');
  drawer.innerHTML = `
    <header>
      <b>Foafos</b>
      <button type="button" id="foafos-close" aria-label="Close menu">✕</button>
    </header>
    <section id="foafos-session">
      <!-- Rarely used, so it folds to one quiet line (owner's call). The
           status stays visible; the passphrase machinery waits inside. -->
      <details id="foafos-session-details">
        <summary><span aria-hidden="true">👤</span> <span id="foafos-session-status" role="status"></span></summary>
        <input id="foafos-name" type="text" placeholder="name (optional)" aria-label="Session name" autocomplete="off">
        <input id="foafos-pass" type="password" placeholder="passphrase" aria-label="Session passphrase" autocomplete="off">
        <div class="foafos-row">
          <button type="button" id="foafos-save" title="Encrypt this session to this browser">Save</button>
          <button type="button" id="foafos-unlock" title="Decrypt the saved session">Unlock</button>
          <button type="button" id="foafos-forget" title="Delete the saved session">Forget</button>
        </div>
      </details>
    </section>
    <section id="foafos-audio-wrap">
      <h4>SOUND</h4>
      <div class="foafos-row">
        <button type="button" id="foafos-mute" aria-pressed="false"
                aria-label="Mute all sound"
                title="Mute everything the shell can reach (Alt+M)">🔊</button>
        <input type="range" id="foafos-vol" min="0" max="100" step="1" value="100"
               aria-label="Volume">
        <output id="foafos-vol-out" for="foafos-vol">100%</output>
      </div>
      <p id="foafos-audio-note" class="foafos-sub" role="status"></p>
    </section>
    <section id="foafos-skin-wrap">
      <h4>Appearance</h4>
      <div id="skin-picker" role="group" aria-label="Visual skin"></div>
    </section>
    <section id="foafos-apps-wrap">
      <h4>Apps</h4>
      <div class="foafos-row">
        <button type="button" id="foafos-home-btn" title="All apps (Alt+H)">⊞ All apps</button>
        <button type="button" id="foafos-switch-btn" title="Task Manager: what is running (Ctrl ; p)">⧉ Task Manager</button>
        <button type="button" id="foafos-windows-btn">▭ All windows</button>
      </div>
    </section>
    <section id="foafos-caps-wrap">
      <h4>What apps can do</h4>
      <p id="foafos-caps-note" class="foafos-sub" role="status"></p>
    </section>
    <section id="foafos-shelf-wrap">
      <h4>Open windows</h4>
      <div id="foafos-shelf"></div>
      <h4>Widgets</h4>
      <div id="foafos-launcher"></div>
    </section>
    <section id="foafos-feed-wrap">
      <h4>Recent activity</h4>
    </section>`;

  // Most used first: what you came for, then settings, then the fine print.
  for (const id of ['foafos-apps-wrap', 'foafos-shelf-wrap', 'foafos-audio-wrap', 'foafos-skin-wrap', 'foafos-session', 'foafos-caps-wrap', 'foafos-feed-wrap']) {
    const s = drawer.querySelector(`#${id}`);
    if (s) drawer.append(s);
  }
  document.body.append(dock, drawer);
  document.getElementById('wm-panes')?.addEventListener('click', () => {
    setStagePanes(!document.body.classList.contains('foafos-panes'));
    window.FinkWM?._setCollapsed?.(true);
  });
  try { if (localStorage.getItem(PANES_KEY)) document.body.classList.add('foafos-panes'); } catch { /* blocked */ }

  const feed = document.createElement('foafos-feed');
  feed.bus = bus;
  // Named topics, not '*': the cluster heartbeats every second on
  // sys.cluster.* and would flood the feed with plumbing. sys.guest.*
  // stays visible (denials are security-relevant).
  feed.setAttribute('topics',
    'activity.*,story.*,minigame.*,wm.*,session.*,audio.*,widget.*,net.*,sys.guest.*,nav.*');
  drawer.querySelector('#foafos-feed-wrap').appendChild(feed);

  const setDrawer = (open) => {
    drawer.classList.toggle('open', open);
    dock.setAttribute('aria-expanded', String(open));
    // A closed drawer is hidden by `transform` alone, which moves it out
    // of SIGHT and nothing else: all 20 of its controls stayed in the tab
    // order, so tabbing through the story dropped focus into an invisible
    // panel off the right edge. `inert` withdraws it from focus, hit
    // testing and the accessibility tree in one go; aria-hidden covers
    // assistive tech that predates inert.
    drawer.inert = !open;
    drawer.setAttribute('aria-hidden', String(!open));
  };
  setDrawer(false);        // start withdrawn, not merely translated away
  FoafOS.openDrawer = (open = true) => { setDrawer(open); if (open) drawer.querySelector('#foafos-close')?.focus(); };
  dock.addEventListener('click', () => setDrawer(!drawer.classList.contains('open')));
  drawer.querySelector('#foafos-close').addEventListener('click', () => setDrawer(false));
  drawer.addEventListener('keydown', (e) => { if (e.key === 'Escape') { setDrawer(false); dock.focus(); } });

  // session controls
  // Not drawer.querySelector: these controls move into the Session window.
  const $ = (id) => document.querySelector(id);
  const status = (msg, isError = false) => {
    const el = $('#foafos-session-status');
    if (!el) return;                       // the System window is closed
    el.textContent = msg;
    el.classList.toggle('error', isError);
  };
  const refreshStatus = () => {
    const s = FoafOS.session.current;
    const who = s.profile.name ? `“${s.profile.name}”` : 'anonymous';
    status(`${who} · ${FoafOS.session.hasSealed()
      ? 'sealed session saved on this device'
      : 'ephemeral (dies with the tab unless saved)'}${secretsNote()}`);
  };
  // The passphrase field was already here, and until now it sealed only the
  // session. Secrets could be sealed the same way and nothing called it, so
  // in practice they were memory-only — the honest default, but a gap.
  //
  // Reporting the SEALED-BUT-LOCKED state is the load-bearing half. "You
  // have no key stored" and "your key is right there, sealed, and nobody
  // has unlocked it" are completely different situations, and a shell that
  // reports the first for the second sends someone off to mint a token they
  // already have.
  const secretsNote = () => {
    if (secrets.count()) return ` · ${secrets.count()} secret(s) ${secrets.sealed ? 'sealed' : 'held for this run'}`;
    if (secrets.hasSealed()) return ' · secrets sealed on this device — UNLOCK to use them';
    return '';
  };

  $('#foafos-name').addEventListener('change', () => {
    FoafOS.session.current.profile.name = $('#foafos-name').value.trim() || undefined;
    announceSession('renamed');
    refreshStatus();
  });
  const saveSession = async (pass) => {
    try {
      FoafOS.session.current.profile.name = $('#foafos-name').value.trim() || undefined;
      await FoafOS.session.seal(pass);
      // …and the secrets with it, under the same passphrase. One prompt, not
      // two: a user asked to remember a second password for their tokens
      // will reuse the first one anyway.
      const sec = await secrets.seal(pass).catch(() => ({ ok: false }));
      $('#foafos-pass').value = '';
      refreshStatus();
      status(sec.ok
        ? `saved — session and ${secrets.count()} secret(s) encrypted at rest`
        : 'saved — session encrypted at rest with your passphrase');
      return sec.ok;
    } catch (e) { status(String(e.message || e), true); return false; }
  };
  $('#foafos-save').addEventListener('click', () => saveSession($('#foafos-pass').value));
  FoafOS._saveLogins = saveSession;              // the Pods tab keeps a login with the same passphrase
  $('#foafos-unlock').addEventListener('click', async () => {
    try {
      const pass = $('#foafos-pass').value;
      const s = await FoafOS.session.unlock(pass);
      // Only after the session opened, so a wrong passphrase has already
      // failed once and this is not a second guess at the same secret.
      const sec = await secrets.unseal(pass);
      $('#foafos-pass').value = '';
      $('#foafos-name').value = s.profile.name || '';
      // A verb an app was granted may now have its key back, so re-apply
      // every saved destination — otherwise unlocking restores the
      // credential and leaves the thing that uses it still refused.
      // `apps.nodes` is a Map, so iterate its values — `?.find?.()` on it is
      // `undefined` and would have made this whole loop a silent no-op that
      // looked like working code.
      for (const node of apps.nodes.values()) {
        if (node.surface === 'root') continue;
        aimVerbsFor(node.appId, node.capabilities || []);
      }
      refreshStatus();
      if (sec.ok) status(`unlocked — ${secrets.count()} secret(s) available again`);
    } catch (e) { status(String(e.message || e), true); }
  });
  // Saved logins are of no use locked, and the apps only say a password is missing. So ask
  // first, once, when the shell starts. "Not now" leaves the 👤 panel as the way back.
  const askToUnlock = () => {
    if (!secrets.hasSealed() || secrets.sealed || document.getElementById('foafos-unlock-ask')) return;
    const box = document.createElement('form');
    box.id = 'foafos-unlock-ask';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Unlock your saved logins');
    box.innerHTML = `<h2>Unlock your saved logins</h2>
      <p>Chat and your pods need them. Enter the passphrase you saved them with.</p>
      <input type="password" aria-label="Passphrase" autocomplete="off">
      <p class="foafos-unlock-note" role="status"></p>
      <div><button type="submit">Unlock</button> <button type="button">Not now</button></div>`;
    const pass = box.querySelector('input'), note = box.querySelector('.foafos-unlock-note');
    box.querySelector('button[type=button]').addEventListener('click', () => { box.remove(); FoafOS.showNudge?.(); });
    box.addEventListener('submit', async (e) => {
      e.preventDefault();
      note.textContent = 'Unlocking';
      $('#foafos-pass').value = pass.value;
      $('#foafos-unlock').click();
      for (let i = 0; i < 40 && !secrets.sealed; i++) await new Promise((r) => setTimeout(r, 100));
      if (secrets.sealed) { box.remove(); return; }
      pass.value = '';
      $('#foafos-pass').value = '';
      note.textContent = 'That passphrase did not unlock them. Try again.';
      pass.focus();
    });
    document.body.appendChild(box);
    pass.focus();
  };
  setTimeout(askToUnlock, 500);
  FoafOS._askToUnlock = askToUnlock;

  // One quiet notice for what needs the person, so nobody has to discover it from a failure.
  // It also marks the menu handle, which stays visible when the notice is dismissed.
  const seen = (key) => { try { return !!sessionStorage.getItem(`foafos.nudge.${key}`); } catch { return false; } };
  const nudges = () => {
    if (secrets.hasSealed() && !secrets.sealed) return [{ key: 'unlock', text: 'Your saved logins are locked.', action: 'Unlock', run: askToUnlock }];
    const out = [];
    const pod = pods.list().find((p) => p.forApps && !p.hasPassword && (p.carriage === 'xmpp' || p.auth === 'bearer'));
    if (pod) out.push({ key: `pod-${pod.id}`, text: `Your apps save to ${pod.label}. Sign in to use it.`, action: 'Open Pods', run: () => FoafOS.openPods?.() });
    if (secrets.count() > 0 && !secrets.sealed) out.push({ key: 'save', text: 'Keep your logins? They last until you reload.', action: 'Save them', run: () => FoafOS.openSession?.() });
    return out;
  };
  const showNudge = () => {
    const all = nudges();
    document.getElementById('wm-chrome')?.classList.toggle('wm-attention', all.length > 0);
    // The menu always has a row for what needs the person, so a notice put away is not lost.
    const row = document.getElementById('wm-sys-nudge');
    if (row) {
      row.hidden = !all.length;
      const label = row.querySelector('.wm-label');
      if (label) label.textContent = all.length ? `${all[0].text} ${all[0].action}` : '';
    }
    const next = document.getElementById('foafos-unlock-ask') ? null : all.find((n) => !seen(n.key));
    let box = document.getElementById('foafos-nudge');
    if (!next) { box?.remove(); return; }
    if (box?.dataset.key === next.key) return;
    box?.remove();
    box = document.createElement('div');
    box.id = 'foafos-nudge';
    box.dataset.key = next.key;
    box.setAttribute('role', 'status');
    const text = document.createElement('span');
    text.textContent = next.text;
    const go = document.createElement('button');
    go.type = 'button'; go.className = 'fp-btn fp-primary'; go.textContent = next.action;
    const later = document.createElement('button');
    later.type = 'button'; later.className = 'fp-btn'; later.textContent = 'Not now';
    const dismiss = () => { try { sessionStorage.setItem(`foafos.nudge.${next.key}`, '1'); } catch { /* until reload */ } box.remove(); showNudge(); };
    go.addEventListener('click', () => { dismiss(); next.run(); });
    later.addEventListener('click', dismiss);
    box.append(text, go, later);
    document.body.appendChild(box);
    // On a phone it sits over the top of the window. It folds into the menu handle after a few
    // seconds, or at a tap anywhere else, and stays in the menu until it is dealt with.
    if (window.innerWidth <= 520) {
      // A tap inside an app's frame never reaches this page; the page losing focus to it does.
      const fold = () => { box.classList.add('folded'); document.removeEventListener('pointerdown', away, true); window.removeEventListener('blur', fold); };
      const away = (e) => { if (!box.contains(e.target)) fold(); };
      setTimeout(() => { document.addEventListener('pointerdown', away, true); window.addEventListener('blur', fold); }, 0);
      setTimeout(fold, 8000);
    }
  };
  FoafOS.showNudge = showNudge;
  FoafOS.runNudge = () => {
    const n = nudges()[0];
    if (!n) return;
    try { sessionStorage.setItem(`foafos.nudge.${n.key}`, '1'); } catch { /* until reload */ }
    showNudge();
    n.run();
  };
  for (const t of ['secrets.*', 'pods.*', 'chat.status']) bus.subscribe(t, () => setTimeout(showNudge, 50));
  setTimeout(showNudge, 1500);
  $('#foafos-forget').addEventListener('click', () => {
    FoafOS.session.forget();
    // Forgetting the session MUST take the credentials with it. Leaving a
    // sealed token behind after someone pressed FORGET would be the worst
    // possible reading of the word.
    const gone = secrets.clearSealed();
    $('#foafos-name').value = '';
    refreshStatus();
    if (gone.forgotten) status(`forgotten — including ${gone.forgotten} secret(s)`);
  });

  refreshStatus();
  announceSession('started');

  // ── skins: a system service, not a story decision ──
  // One DOM, several identities (fink-skins.css). Every skin is held to
  // the same AA contrast / focus / hit-target bar by test/skins-a11y.mjs.
  // Broadsheet leads and is labelled as the default — it IS the default
  // (index.html boot script), and the picker should say so rather than
  // presenting six equal strangers with Spectrum in the seat of honour.
  const SKINS = [
    ['broadsheet', 'Broadsheet · default'], ['spectrum', 'Spectrum'],
    ['paper', 'Paper'], ['terminal', 'Terminal'],
    ['aurora', 'Aurora'], ['calm', 'Calm'],
  ];
  // The token contract, read from the live document AFTER the skin is set.
  // getComputedStyle is the only honest source: a skin may define a token
  // in any of several rules, and only the cascade knows which won.
  const SKIN_TOKENS = ['--sk-bg', '--sk-bg-figure', '--sk-ink', '--sk-ink-dim',
    '--sk-accent', '--sk-accent-ink', '--sk-line', '--sk-font-ui',
    '--sk-font-body', '--sk-size', '--sk-radius', '--sk-choice-bg',
    '--sk-choice-ink', '--sk-choice-line', '--sk-shadow', '--sk-depth'];
  const skinTokens = FoafOS.skinTokens = () => {
    const cs = getComputedStyle(document.documentElement);
    const out = {};
    for (const t of SKIN_TOKENS) {
      const v = cs.getPropertyValue(t).trim();
      if (v) out[t] = v;
    }
    return out;
  };

  const picker = $('#skin-picker');
  const applySkin = (id) => {
    document.documentElement.dataset.skin = id;
    try { localStorage.setItem('foafos.skin', id); } catch { /* private mode */ }
    for (const b of picker.children) b.setAttribute('aria-pressed', String(b.dataset.skin === id));
    // Carry the TOKEN VALUES, not just the name. A boxed story is a
    // separate document with an opaque origin: it cannot read the shell's
    // stylesheet or its computed custom properties, so a bare skin id left
    // the box looking like nothing else on screen (#779 skins parity). The
    // shell reads its own resolved tokens and hands them over; the guest
    // applies them to its own root and styles itself through the same
    // contract every other surface uses. One vocabulary, no second copy of
    // fink-skins.css.
    bus.publish('ui.skin', { skin: id, summary: `skin → ${id}`, tokens: skinTokens() },
      { retain: true });
  };
  for (const [id, label] of SKINS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.skin = id;
    b.textContent = label;
    b.setAttribute('aria-pressed', String(document.documentElement.dataset.skin === id));
    b.addEventListener('click', () => applySkin(id));
    picker.appendChild(b);
  }
  FoafOS.skins = SKINS.map(s => s[0]);
  FoafOS.setSkin = applySkin;

  // ── the shelf: EVERY window, as a standard tree (not chip soup) ──
  // The story is a window too (it predates the WM — listed, not magic);
  // widget windows are grouped per instance under one collapsible node.
  const shelf = $('#foafos-shelf');
  const shelfTree = document.createElement('foaf-tree');
  shelfTree.setAttribute('label', 'Open windows');
  shelf.appendChild(shelfTree);

  const renderShelf = () => {
    const nodes = [];

    const mg = window.FinkMinigames;
    if (mg?.active && mg.currentType) {
      const info = mg.minigameInfo?.[mg.currentType] || {};
      nodes.push({
        id: 'game', icon: info.icon || '🎮', label: info.title || mg.currentType,
        badge: (window.FinkWM?.mode || '—').toUpperCase() + (mg.windowState?.paused ? ' ⏸' : ''),
      });
    }

    // Guests embedded in the story flow are windows too. They were
    // invisible here, which is what "multiply instantiated yet only show
    // up as one in the window list" actually meant: the list only ever
    // showed the ONE full-window game. Every running instance now has an
    // id, so every one of them can be named — two copies of the same
    // widget are two rows, not one.
    const embedded = [...(mg?.instances?.values?.() || [])].filter(i => i.kind === 'inline');
    if (embedded.length) {
      nodes.push({
        id: 'embedded', icon: '🪟', label: 'In the story', badge: String(embedded.length),
        children: embedded.map((inst) => {
          const info = mg.minigameInfo?.[inst.type] || {};
          return {
            id: `inst:${inst.id}`,
            icon: info.icon || '🎮',
            label: `${info.title || inst.type} · ${inst.id}`,
            actions: [{ id: 'close', icon: '✕', label: 'Close' }],
          };
        }),
      });
    }

    const wins = [...document.querySelectorAll('.foafos-window')];
    if (wins.length) {
      nodes.push({
        id: 'widgets', icon: '🧩', label: 'Widgets', badge: String(wins.length),
        children: wins.map((win) => ({
          id: `win:${win.dataset.wid}`,
          label: win.querySelector('.foafos-window-bar span')?.textContent || 'widget',
          actions: [{ id: 'close', icon: '✕', label: 'Close' }],
        })),
      });
    }
    shelfTree.data = nodes;
  };

  const winById = (id) => document.querySelector(`.foafos-window[data-wid="${id.slice(4)}"]`);
  shelfTree.addEventListener('tree-select', (e) => {
    const id = e.detail.id;
    if (id === 'game') {
      const wm = window.FinkWM;
      if (wm) wm.setMode(wm.mode === 'pip' ? wm.lastNonPipMode : 'full');
      setDrawer(false);
    } else if (id.startsWith('win:')) {
      const win = winById(id);
      if (win) {
        document.querySelectorAll('.foafos-window').forEach(w => { w.style.zIndex = 2620; });
        win.style.zIndex = 2640;
        setDrawer(false);
      }
    } else if (id.startsWith('inst:')) {
      // scroll the embedded guest into view and mark it — with two
      // copies of one widget on screen, "which one did I just pick" is
      // the whole question the list has to answer
      const inst = window.FinkMinigames?.instances?.get(id.slice(5));
      const el = inst && document.getElementById(inst.containerId);
      if (el) {
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        el.classList.add('inline-minigame-located');
        setTimeout(() => el.classList.remove('inline-minigame-located'), 1600);
        setDrawer(false);
      }
    }
  });
  shelfTree.addEventListener('tree-action', (e) => {
    const { action, id } = e.detail;
    if (action !== 'close') return;
    if (id.startsWith('win:')) winById(id)?.remove();
    else if (id.startsWith('inst:')) {
      const inst = window.FinkMinigames?.instances?.get(id.slice(5));
      if (inst) window.FinkMinigames._closeInlineMinigame(inst.containerId);
    }
  });
  // ── sound + apps controls ────────────────────────────────────────
  const volEl = $('#foafos-vol');
  const volOut = $('#foafos-vol-out');
  const muteEl = $('#foafos-mute');
  const noteEl = $('#foafos-audio-note');
  const paintAudio = () => {
    const c = audio.coverage();
    volEl.value = String(Math.round(audio.volume * 100));
    volOut.textContent = audio.muted ? 'muted' : `${Math.round(audio.volume * 100)}%`;
    muteEl.textContent = audio.muted ? '🔇' : '🔊';
    // THE GLYPH IS NOT THE NAME. A speaker emoji tells a screen reader — and
    // an agent — nothing, and `title` does not help because an element's own
    // text outranks it in the accessible-name calculation. So the name is
    // carried by aria-label and tracks the state the glyph is showing.
    muteEl.setAttribute('aria-label', audio.muted ? 'Unmute all sound' : 'Mute all sound');
    muteEl.setAttribute('aria-pressed', String(audio.muted));
    // Say what we CANNOT reach. A mute button that silences three of four
    // sources and pretends otherwise is worse than one that admits it.
    noteEl.textContent = c.uncovered.length
      ? `${c.uncovered.join(', ')} ${c.uncovered.length === 1 ? 'has' : 'have'} its own sound — the shell cannot turn it down`
      : `${c.governed} source${c.governed === 1 ? '' : 's'} under control`;
  };
  volEl.addEventListener('input', () => audio.setVolume(volEl.value / 100));
  muteEl.addEventListener('click', () => audio.toggleMute());
  bus.subscribe('audio.volume', paintAudio);
  paintAudio();

  $('#foafos-home-btn').addEventListener('click', () => { openHome(); setDrawer(false); });
  $('#foafos-switch-btn').addEventListener('click', () => { openSwitcher(); setDrawer(false); });
  $('#foafos-windows-btn').addEventListener('click', () => { setDrawer(false); FoafOS.enterOverview?.(); });

  bus.subscribe('wm.*', renderShelf);
  bus.subscribe('minigame.*', renderShelf);
  bus.subscribe('story.state', renderShelf);
  // widget windows announce open/close on wm.widget.*; removals by any
  // path (bar ✕, script) are caught by observing the DOM
  new MutationObserver(renderShelf).observe(document.body, { childList: true });
  renderShelf();

  // ── standard widgets: data shares open in the shell's table explorer ──
  // The guest computed it; the trusted, uniformly-skinned, a11y-pooled
  // <foaf-table> presents it.
  bus.subscribe('widget.data.*', (e) => {
    if (!e.topic.endsWith('.share') || !e.data?.columns) return;
    const win = makeWindow(`▤ ${e.data.title || 'shared table'} · from ${e.source}`, 460, 320);
    const table = document.createElement('foaf-table');
    table.data = { title: e.data.title, columns: e.data.columns, rows: e.data.rows || [] };
    win.appendChild(table);
    document.body.appendChild(win);
  });

  // ── widget launcher: sandboxed guests as floating windows ──
  let widgetSeq = 0;
  const launcher = $('#foafos-launcher');
  for (const spec of WIDGET_CATALOG) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'foafos-chip';
    btn.textContent = spec.title;
    btn.addEventListener('click', () => {
      openWidgetWindow(spec);
      setDrawer(false);
    });
    launcher.appendChild(btn);
  }

  // One standard window frame for everything the shell floats: titlebar
  // (drag handle), close button, raise-on-interact. Content varies;
  // chrome does not — that uniformity IS the skin.
  // ── CAROUSEL ────────────────────────────────────────────────────────
  // A mobile shell, not a desktop one. Free-floating draggable boxes are
  // a desktop artifact: on a phone one thing owns the screen, you swipe
  // between things, and a second thing appears only when it earns half.
  //
  // The unit you swipe between is a DECK, and a deck is a TOP-LEVEL
  // SUBTREE — not a window. A story and the game it launched are ONE
  // card, because they are one thing to a person: the hierarchy the
  // capability tree already knows is the hierarchy the carousel shows.
  // Furniture (the WMBling rack) is never a deck.
  //
  // WITHIN a deck, panes compose: one owns the deck, or two split it, or
  // more tile. That is the "story in text mode beside a 3D map, trading
  // state in real time" case — they are panes of one deck, and they talk
  // over the scoped bus they already have. Composition is inside a card;
  // switching is between cards.
  //
  // Opt-in for now (`?shell=carousel`, or FoafOS.setCarousel(true)) so
  // the desktop model keeps working while this proves itself.
  let carouselOn = false;
  let deckIndex = 0;
  const preCarouselGeom = new WeakMap();

  function carouselDecks() {
    const decks = [];
    const claimed = new Set();
    for (const child of apps.children(rootNode.id)) {
      if (child.id === wmblingNode.id) continue;
      const members = [child, ...apps.descendants(child.id)];
      const panes = [];
      for (const n of members) {
        const w = document.querySelector(`.foafos-window[data-instance="${n.id}"]`);
        if (w) { panes.push(w); claimed.add(w); }
      }
      const stage = members.find(n => n.surface === 'stage') || null;
      if (!panes.length && !stage) continue;
      decks.push({ node: child, members, panes, stage,
                   title: members.map(m => m.label).join(' ▸ ') });
    }
    // Windows with no node behind them (shared tables, shell tools) are
    // still real things on screen; each gets its own deck rather than
    // being silently dropped.
    for (const w of document.querySelectorAll('.foafos-window')) {
      if (claimed.has(w)) continue;
      decks.push({ node: null, members: [], panes: [w], stage: null,
                   title: w.querySelector('.foafos-window-bar span')?.textContent || 'window' });
    }
    return decks;
  }

  function layoutCarousel() {
    if (!carouselOn) return;
    const decks = carouselDecks();
    const strip = document.getElementById('foafos-deck-strip');
    if (!decks.length) {
      if (strip) strip.querySelector('.dk-title').textContent = 'nothing running';
      return;
    }
    deckIndex = Math.max(0, Math.min(deckIndex, decks.length - 1));
    const head = 46;
    const top = head + (parseInt(getComputedStyle(document.documentElement)
      .getPropertyValue('--foaf-safe-top'), 10) || 0);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const foot = 64;                                  // the dock's lane

    decks.forEach((deck, di) => {
      const active = di === deckIndex;
      // A deck holding a running stage game yields half the screen to it
      // (FinkWM owns that surface) and tiles its windows in the other
      // half — composition, not a fight over the same pixels.
      const withStage = active && !!deck.stage;
      if (withStage) window.FinkWM?.setMode?.('split');
      const areaY = top;
      const areaH = (vh - top - foot) * (withStage ? 0.5 : 1);
      const n = deck.panes.length;
      const cols = n <= 1 ? 1 : (vw > vh || n > 2 ? Math.ceil(Math.sqrt(n)) : 1);
      const rows = Math.ceil(n / cols) || 1;
      const gap = 6;
      const cw = (vw - gap * (cols + 1)) / cols;
      const ch = (areaH - gap * (rows + 1)) / rows;

      deck.panes.forEach((win, i) => {
        if (!preCarouselGeom.has(win)) {
          preCarouselGeom.set(win, { left: win.style.left, top: win.style.top,
                                     width: win.style.width, height: win.style.height });
        }
        win.classList.add('foafos-pane');
        win.classList.toggle('foafos-pane-off', !active);
        win.style.left = `${gap + (i % cols) * (cw + gap)}px`;
        win.style.top = `${areaY + gap + Math.floor(i / cols) * (ch + gap)}px`;
        win.style.width = `${cw}px`;
        win.style.height = `${ch}px`;
        win.classList.remove('minimized', 'maximized');
      });
    });

    if (strip) {
      strip.querySelector('.dk-title').textContent = decks[deckIndex].title;
      const dots = strip.querySelector('.dk-dots');
      dots.textContent = '';
      decks.forEach((d, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'dk-dot' + (i === deckIndex ? ' on' : '');
        b.setAttribute('aria-label', `Show ${d.title}`);
        b.setAttribute('aria-current', i === deckIndex ? 'true' : 'false');
        b.addEventListener('click', () => goDeck(i));
        dots.appendChild(b);
      });
      strip.querySelector('.dk-count').textContent = `${deckIndex + 1}/${decks.length}`;
    }
    bus.publish('wm.deck', {
      summary: `deck ${deckIndex + 1}/${decks.length}: ${decks[deckIndex].title}`,
      index: deckIndex, count: decks.length, title: decks[deckIndex].title,
      panes: decks[deckIndex].panes.length,
    });
  }

  function goDeck(i) {
    const decks = carouselDecks();
    if (!decks.length) return;
    deckIndex = (i + decks.length) % decks.length;
    layoutCarousel();
  }
  const nextDeck = () => goDeck(deckIndex + 1);
  const prevDeck = () => goDeck(deckIndex - 1);

  function setCarousel(on) {
    if (on === carouselOn) return;
    carouselOn = on;
    document.body.classList.toggle('foafos-carousel-on', on);
    if (on) {
      const strip = document.createElement('div');
      strip.id = 'foafos-deck-strip';
      strip.innerHTML = `<button type="button" class="dk-arrow dk-prev" aria-label="Previous app">‹</button>
        <span class="dk-title"></span>
        <span class="dk-dots" role="group" aria-label="Running apps"></span>
        <span class="dk-count"></span>
        <button type="button" class="dk-arrow dk-next" aria-label="Next app">›</button>`;
      document.body.appendChild(strip);
      strip.querySelector('.dk-prev').addEventListener('click', prevDeck);
      strip.querySelector('.dk-next').addEventListener('click', nextDeck);
      // Swipe: a deck change is a horizontal gesture, and must not steal
      // a vertical scroll inside a pane.
      let x0 = null, y0 = null;
      document.addEventListener('touchstart', (e) => {
        if (!carouselOn || e.touches.length !== 1) return;
        x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
      }, { passive: true });
      document.addEventListener('touchend', (e) => {
        if (!carouselOn || x0 === null) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - x0, dy = t.clientY - y0;
        x0 = null;
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) (dx < 0 ? nextDeck() : prevDeck());
      }, { passive: true });
      window.addEventListener('resize', layoutCarousel);
      // Any change to what is running re-derives the decks: the tree is
      // the source of truth, so the carousel never drifts from it.
      bus.subscribe('app.spawn', () => setTimeout(layoutCarousel, 60));
      bus.subscribe('app.close', () => setTimeout(layoutCarousel, 60));
      layoutCarousel();
    } else {
      document.getElementById('foafos-deck-strip')?.remove();
      for (const win of document.querySelectorAll('.foafos-window.foafos-pane')) {
        win.classList.remove('foafos-pane', 'foafos-pane-off');
        const g = preCarouselGeom.get(win);
        if (g) Object.assign(win.style, g);
      }
    }
    bus.publish('wm.shell', { summary: `shell model: ${on ? 'carousel' : 'desktop'}`, carousel: on });
  }
  FoafOS.setCarousel = setCarousel;
  FoafOS.goDeck = goDeck;
  FoafOS.decks = () => carouselDecks().map(d => ({ title: d.title,
    panes: d.panes.length, stage: !!d.stage, members: d.members.map(m => m.label) }));
  FoafOS.isCarousel = () => carouselOn;
  document.addEventListener('keydown', (e) => {
    if (!carouselOn || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest('input, textarea')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); nextDeck(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); prevDeck(); }
  });
  if (new URLSearchParams(location.search).get('shell') === 'carousel') {
    setTimeout(() => setCarousel(true), 400);
  }

  // ── OVERVIEW ────────────────────────────────────────────────────────
  // "Show all windows": every open window interpolates from where it is
  // to a card in a grid, so a stack of overlapping boxes becomes a hand
  // of playing cards you can pick from. Pick one and it flies back.
  //
  // FLIP, and compositor-only: geometry stays exactly where it was
  // (left/top/width/height untouched) and only `transform` moves — so
  // there is no layout thrash, no iframe reload, and a guest mid-frame
  // does not notice it was ever moved. Follows the motion language:
  // --ease-out-soft, --dur-base. See docs/finkapp-motion-language.
  //
  // Each card needs its own hit layer: a window's content is an IFRAME,
  // which swallows pointer events, so a click on the card body would
  // otherwise reach the guest instead of picking the card.
  let overviewOn = false;
  function overviewWindows() {
    // Minimised windows are cards too: in a dimmed overview their title bars would
    // otherwise be stranded behind the backdrop, and picking one restores it.
    const wins = [...document.querySelectorAll('.foafos-window:not(.ws-away)')];   // this workspace's
    // A full-screen or floating app is a window too.
    const stage = document.getElementById('minigame-view');
    if (window.FinkWM?.active && stage) wins.push(stage);
    return wins;
  }
  const stageName = () => {
    const type = window.FinkMinigames?.currentType || window.FinkMinigames?.activeMinigame?.type;
    return (type && (APPS.find((a) => (a.game || a.id) === type)?.name)) || 'Open app';
  };
  function enterOverview() {
    if (overviewOn) return;
    const wins = overviewWindows();
    if (!wins.length) return;
    overviewOn = true;
    document.body.classList.add('foafos-overview-on');

    const pad = 14, top = 54;                  // room for the hint strip
    const vw = window.innerWidth, vh = window.innerHeight;
    // A phone gets one column of cards big enough to recognise, as in a task switcher.
    const cols = vw < 520 ? (wins.length > 3 ? 2 : 1) : Math.ceil(Math.sqrt(wins.length));
    const rows = Math.ceil(wins.length / cols);
    const cellW = (vw - pad * (cols + 1)) / cols;
    const cellH = (vh - top - pad * (rows + 1)) / rows;

    wins.forEach((win, i) => {
      const r = win.getBoundingClientRect();
      const cx = i % cols, cy = Math.floor(i / cols);
      const slotX = pad + cx * (cellW + pad);
      const slotY = top + pad + cy * (cellH + pad);
      // Never magnify: a small window in overview should stay small, so
      // relative size still reads as it does on the desktop.
      const s = Math.min(cellW / r.width, cellH / r.height, 1);
      // Centre the scaled card in its cell.
      const dx = slotX + (cellW - r.width * s) / 2 - r.left;
      const dy = slotY + (cellH - r.height * s) / 2 - r.top;
      win.classList.add('foafos-ov');
      win.style.transformOrigin = '0 0';
      win.style.transform = `translate(${dx}px, ${dy}px) scale(${s})`;

      const hit = document.createElement('button');
      hit.type = 'button';
      hit.className = 'foafos-ov-hit';
      const title = win.id === 'minigame-view' ? stageName() : win.querySelector('.foafos-window-bar span')?.textContent;
      hit.setAttribute('aria-label', `Show ${title || 'window'}`);
      if (win.id === 'minigame-view') { hit.textContent = title; hit.classList.add('foafos-ov-named'); }
      hit.dataset.find = String(title || '').replace(/^[^\p{L}\p{N}]+/u, '').toLowerCase();
      if (win.classList.contains('minimized')) hit.setAttribute('aria-label', `Restore ${title || 'window'} (minimised)`);
      hit.addEventListener('click', (e) => { e.stopPropagation(); if (hit._swiped) { hit._swiped = false; return; } exitOverview(win); });
      // Swipe a card up to close its window, as a phone's task switcher does.
      const base = win.style.transform;
      let swipe = null;
      hit.addEventListener('pointerdown', (e) => { swipe = { y: e.clientY, id: e.pointerId }; });
      hit.addEventListener('pointermove', (e) => {
        if (!swipe || e.pointerId !== swipe.id) return;
        const dy = Math.min(0, e.clientY - swipe.y);
        if (dy < -6) { hit.setPointerCapture?.(e.pointerId); win.classList.add('foafos-ov-dragging'); }
        win.style.transform = `translateY(${dy}px) ${base}`;
        win.style.opacity = String(Math.max(0.3, 1 + dy / 300));
      });
      const endSwipe = (e) => {
        if (!swipe) return;
        // A cancelled pointer (the browser took the gesture over) is never a swipe.
        const dy = e.type === 'pointercancel' ? 0 : e.clientY - swipe.y;
        swipe = null;
        win.classList.remove('foafos-ov-dragging');
        win.style.opacity = '';
        if (dy < -90) { hit._swiped = true; x.click(); return; }
        if (dy < -6) hit._swiped = true;            // a short drag is not a pick
        win.style.transform = base;
      };
      hit.addEventListener('pointerup', endSwipe);
      hit.addEventListener('pointercancel', endSwipe);
      // A card dragged onto a workspace button moves its window there (with a mouse; the window
      // menu's "Move to workspace" does it by keys or touch).
      // Only where there is a mouse: on a touch screen the card is swiped up to close instead.
      hit.draggable = !!window.matchMedia?.('(any-pointer: fine)').matches;
      hit.addEventListener('dragstart', (e) => { e.dataTransfer.setData('application/x-foafos-wid', win.dataset.wid || ''); e.dataTransfer.effectAllowed = 'move'; });
      win.appendChild(hit);
      // Close from here, as a task switcher does. Sized against the card's own scale.
      const x = document.createElement('button');
      x.type = 'button';
      x.className = 'foafos-ov-close';
      x.textContent = '✕';
      x.setAttribute('aria-label', `Close ${title || 'window'}`);
      x.style.transform = `scale(${1 / s})`;
      x.addEventListener('click', (e) => {
        e.stopPropagation();
        exitOverview(null);
        if (win.id === 'minigame-view') document.getElementById('returnToStory')?.click();
        else win.querySelector('.foafos-window-close')?.click();
        setTimeout(enterOverview, 450);
      });
      win.appendChild(x);
      // A middle click closes a card's window, as it closes a browser tab or a GNOME overview window.
      hit.addEventListener('mousedown', (e) => { if (e.button === 1) e.preventDefault(); });   // not the scroll cursor
      hit.addEventListener('auxclick', (e) => { if (e.button !== 1) return; e.preventDefault(); e.stopPropagation(); x.click(); });
      // A right-click on a card offers what can be done to its window from here, as Windows' Task
      // View does: show it, snap it, send it to another workspace, close it.
      hit.addEventListener('contextmenu', (e) => {
        e.preventDefault(); e.stopPropagation();
        if (win.id === 'minigame-view') return;
        const ws = FoafOS.workspaces?.() || { at: 1, count: 1 };
        const other = ws.at < 4 ? ws.at + 1 : ws.at - 1;
        const wide = window.innerWidth >= 700;
        popMenu([
          ['Show', '', () => exitOverview(win)],
          ...(wide && win._snap ? [['Snap left', '', () => { exitOverview(win); win._snap('left'); }], ['Snap right', '', () => { exitOverview(win); win._snap('right'); }]] : []),
          [`Move to workspace ${other}`, '', () => { exitOverview(null); FoafOS.moveToWorkspace(win, other); setTimeout(() => { if (document.querySelector('.foafos-window:not(.ws-away)')) enterOverview(); }, 350); }],
          ['Close', '', () => x.click()],
        ], e.clientX, e.clientY, `Window: ${title || ''}`, () => hit.focus());
      });
      // Each card carries its window's name at a readable size (the title bar shrinks
      // with the card), and the first nine their number: press it to pick that window.
      const n = document.createElement('span');
      n.className = 'foafos-ov-num';
      if (i < 9) {
        const k = document.createElement('b');
        k.textContent = String(i + 1);
        n.appendChild(k);
        hit.setAttribute('aria-keyshortcuts', String(i + 1));
      }
      const cardW = r.width * s;
      if (title && win.id !== 'minigame-view') {
        const t = document.createElement('span');
        // A narrow card (a phone's) keeps the words and drops the icon.
        t.textContent = cardW < 220 ? title.replace(/^[^\p{L}\p{N}]+/u, '') : title;
        n.appendChild(t);
      }
      n.setAttribute('aria-hidden', 'true');
      n.style.transform = `scale(${1 / s})`;
      // Room for the close button on a wide card; a narrow one lets the button sit over the label.
      n.style.maxWidth = `${Math.max(60, cardW < 220 ? cardW - 12 : cardW - 56)}px`;
      if (n.childNodes.length) win.appendChild(n);
    });

    const strip = document.createElement('div');
    strip.id = 'foafos-ov-strip';
    // What to do, in the terms of the hand in use: keys on a keyboard, taps and swipes on a touch screen.
    const touch = window.matchMedia?.('(pointer: coarse)').matches && !window.matchMedia?.('(any-pointer: fine)').matches;
    const how = touch ? `tap one to open it, or swipe one up to close it`
      : `pick one${wins.length > 1 ? `, press 1–${Math.min(wins.length, 9)}, or type a name` : ''}`;
    strip.innerHTML = `<span>${wins.length} window${wins.length > 1 ? 's' : ''} — ${how}</span>
      <span class="foafos-ov-find" role="status"></span>
      <span class="foafos-ov-ws" role="group" aria-label="Workspaces"></span>
      ${wins.length > 1 ? '<button type="button" id="foafos-ov-closeall">Close all</button>' : ''}
      <button type="button" id="foafos-ov-done" aria-label="Leave overview">✕</button>`;
    // Close all, as a phone's recent apps screen offers: this workspace's windows, each by its own
    // close button (so one that asks first still asks). Two taps: the first asks, so a stray tap
    // closes nothing.
    const closeAll = strip.querySelector('#foafos-ov-closeall');
    closeAll?.addEventListener('click', () => {
      if (!closeAll.dataset.sure) { closeAll.dataset.sure = '1'; closeAll.textContent = `Close all ${wins.length}?`; closeAll.classList.add('sure'); return; }
      exitOverview(null);
      const n = FoafOS.closedCount();
      for (const w of wins) {
        if (w.id === 'minigame-view') continue;          // the story is left; it has its own way out
        w.querySelector('.foafos-window-close')?.click();
      }
      FoafOS.closedSince(n);                             // one Reopen brings them all back
      bus.publish('wm.closeall', { summary: `closed all windows on workspace ${FoafOS.workspace}` });
    });
    // With more than one workspace, a button for each, as Mission Control's row of Spaces: the one
    // shown is pressed; another shows that workspace's windows.
    const wsInfo = FoafOS.workspaces?.() || { at: 1, count: 1 };
    if (wsInfo.count > 1) strip.querySelector('.foafos-ov-ws').append(...Array.from({ length: wsInfo.count }, (_, k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'foafos-ov-wsbtn';
      b.textContent = String(k + 1);
      b.setAttribute('aria-label', `Workspace ${k + 1}`);
      b.setAttribute('aria-pressed', String(k + 1 === wsInfo.at));
      b.addEventListener('click', () => { if (k + 1 === wsInfo.at) return; exitOverview(null); FoafOS.goWorkspace(k + 1); setTimeout(enterOverview, 350); });
      b.addEventListener('dragover', (e) => { if ([...(e.dataTransfer?.types || [])].includes('application/x-foafos-wid') && k + 1 !== wsInfo.at) { e.preventDefault(); b.classList.add('drop'); } });
      b.addEventListener('dragleave', () => b.classList.remove('drop'));
      b.addEventListener('drop', (e) => {
        const wid = e.dataTransfer?.getData('application/x-foafos-wid');
        const w = wid && document.querySelector(`.foafos-window[data-wid="${CSS.escape(wid)}"]`);
        if (!w) return;
        e.preventDefault();
        exitOverview(null);
        FoafOS.moveToWorkspace(w, k + 1);
        setTimeout(() => { if (document.querySelector('.foafos-window:not(.ws-away)')) enterOverview(); }, 350);
      });
      return b;
    }));
    document.body.appendChild(strip);
    closeOnBack(strip, () => exitOverview(null));
    strip.querySelector('#foafos-ov-done').addEventListener('click', () => exitOverview(null));
    document.querySelector('.foafos-ov-hit')?.focus();
    // Typing a name narrows the cards to the windows whose names contain it, as a desktop's
    // overview does: the others fade, the first match takes the focus, and Enter picks it.
    // Backspace takes a letter back; Escape clears the name first, then leaves.
    strip._query = '';
    strip._find = (q) => {
      strip._query = q;
      let first = null;
      for (const h of document.querySelectorAll('.foafos-ov-hit')) {
        const match = !q || h.dataset.find.includes(q);
        h.parentElement.classList.toggle('foafos-ov-dim', !match);
        h.tabIndex = match ? 0 : -1;
        if (match && !first) first = h;
      }
      first?.focus();
      // No window by that name: offer the app whose name best matches, as GNOME's overview finds apps
      // too; Enter opens it.
      strip._offer = null;
      if (q && !first) {
        const offered = APPS.filter((a) => a.surface !== 'chrome' && rootOffers(ROOT, a.id) && a.name);
        strip._offer = offered.find((a) => a.name.toLowerCase().startsWith(q)) || offered.find((a) => a.name.toLowerCase().includes(q)) || null;
      }
      strip.querySelector('.foafos-ov-find').textContent = !q ? '' : first ? `“${q}”`
        : strip._offer ? `No window is called “${q}”. Enter opens ${strip._offer.name}` : `No window is called “${q}”`;
    };
    // Arrow keys move between the cards that are showing, Enter picks one, Escape leaves.
    strip._keys = (e) => {
      const all = [...document.querySelectorAll('.foafos-ov-hit')];
      const hits = all.filter((h) => !h.parentElement.classList.contains('foafos-ov-dim'));
      const at = hits.indexOf(document.activeElement);
      const plain = !e.altKey && !e.ctrlKey && !e.metaKey;
      if (/^[1-9]$/.test(e.key) && plain && all[Number(e.key) - 1]) {
        e.preventDefault(); all[Number(e.key) - 1].click(); return;
      }
      if (plain && /^\p{L}$/u.test(e.key)) { e.preventDefault(); strip._find(strip._query + e.key.toLowerCase()); return; }
      // Delete closes the window whose card has the focus, as a task switcher's close does.
      if (e.key === 'Delete' && at >= 0) { e.preventDefault(); hits[at].parentElement.querySelector('.foafos-ov-close')?.click(); return; }
      if (e.key === 'Backspace' && strip._query) { e.preventDefault(); strip._find(strip._query.slice(0, -1)); return; }
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (step && hits.length) { e.preventDefault(); hits[(at + step + hits.length) % hits.length]?.focus(); }
      if (e.key === 'Enter' && strip._offer && !hits.length) { e.preventDefault(); const id = strip._offer.id; exitOverview(null); launchApp(id); }
    };
    document.addEventListener('keydown', strip._keys);
    // A tap on the empty space around the cards leaves, as a phone's task switcher does.
    strip._away = (e) => {
      if (e.target.closest?.('.foafos-ov, #foafos-ov-strip, #wm-chrome, #foafos-win-menu')) return;
      e.preventDefault(); e.stopPropagation();
      exitOverview(null);
    };
    setTimeout(() => document.addEventListener('pointerdown', strip._away, true), 0);

    bus.publish('wm.overview', { summary: `overview: ${wins.length} windows`, count: wins.length, on: true });
  }
  function exitOverview(focusWin) {
    if (!overviewOn) return;
    overviewOn = false;
    document.body.classList.remove('foafos-overview-on');
    const ovStrip = document.getElementById('foafos-ov-strip');
    if (ovStrip?._keys) document.removeEventListener('keydown', ovStrip._keys);
    if (ovStrip?._away) document.removeEventListener('pointerdown', ovStrip._away, true);
    ovStrip?.remove();
    // Every card's parts go, whichever window holds them: a window re-entered within the return trip
    // below could have lost its class while still holding them.
    for (const el of document.querySelectorAll('.foafos-ov-hit, .foafos-ov-close, .foafos-ov-num')) el.remove();
    for (const win of document.querySelectorAll('.foafos-ov')) {
      win.classList.remove('foafos-ov-dim');
      win.style.transform = '';                 // interpolates back home
      // Drop the class only after the return trip, or the transition it
      // rides is removed mid-flight and the card teleports; not if the
      // overview has opened again meanwhile (a workspace button does so).
      setTimeout(() => { if (!overviewOn) win.classList.remove('foafos-ov'); }, 420);
    }
    if (focusWin?.id === 'minigame-view') {
      if (window.FinkWM?.mode !== 'full') window.FinkWM?.setMode('full');
    } else if (focusWin) {
      if (focusWin.classList.contains('minimized')) focusWin.querySelector('.foafos-window-min')?.click();
      FoafOS.raiseWindow(focusWin);
      // A full-screen game sits above every window, so the one just picked would vanish
      // behind it. Float the game instead: tapping it brings it back.
      if (document.body.classList.contains('foafos-stage-game') && window.FinkWM?.mode === 'full') window.FinkWM.setMode('pip');
    }
    bus.publish('wm.overview', { summary: 'overview closed', on: false });
  }
  FoafOS.enterOverview = enterOverview;
  FoafOS.exitOverview = exitOverview;
  FoafOS.toggleOverview = () => (overviewOn ? exitOverview(null) : enterOverview());
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !overviewOn) return;
    e.preventDefault();
    const strip = document.getElementById('foafos-ov-strip');
    if (strip?._query) strip._find(''); else exitOverview(null);
  });

  // Bring the next open window to the front, in the order they were opened, for the keyboard
  // (Ctrl ; j). Minimised windows are skipped; All windows reaches those.
  // `step` -1 goes the other way (Ctrl ; k).
  FoafOS.nextWindow = (step = 1) => {
    const wins = [...document.querySelectorAll('.foafos-window:not(.minimized):not(.ws-away)')];
    if (!wins.length) return null;
    const front = wins.findIndex((w) => w.style.zIndex === '2640');
    const next = wins[((front < 0 ? 0 : front) + (step < 0 ? -1 : 1) + wins.length) % wins.length];
    FoafOS.raiseWindow(next);
    next.querySelector('.foafos-window-bar button, .foafos-window-bar')?.focus?.();
    bus.publish('wm.next', { summary: `front: ${next.querySelector('.foafos-window-bar span')?.textContent || 'window'}` });
    return next;
  };

  // The next window of the same app as the front one, as a Mac's Cmd+` and GNOME's Super+` do
  // (Ctrl ; `). Only this workspace's windows that are not minimised.
  FoafOS.nextOfApp = (step = 1) => {
    const wins = [...document.querySelectorAll('.foafos-window:not(.minimized):not(.ws-away)')];
    const front = wins.find((w) => w.style.zIndex === '2640') || wins.at(-1);
    const id = front?.dataset.openedAs;
    if (!id) return null;
    const same = wins.filter((w) => w.dataset.openedAs === id).sort((a, b) => (a.dataset.wid || '').localeCompare(b.dataset.wid || '', undefined, { numeric: true }));
    if (same.length < 2) { wsNote('This app has no other window here'); return front; }
    const next = same[(same.indexOf(front) + (step < 0 ? -1 : 1) + same.length) % same.length];
    FoafOS.raiseWindow(next);
    next.querySelector('.foafos-window-bar button, .foafos-window-bar')?.focus?.();
    return next;
  };

  // Close the front window, for the keyboard (Ctrl ; q), with its own close button, so an app that
  // asks before losing work still asks; the next window comes forward.
  FoafOS.closeFront = () => {
    const wins = [...document.querySelectorAll('.foafos-window:not(.minimized):not(.ws-away)')];
    const front = wins.find((w) => w.style.zIndex === '2640') || wins.at(-1);
    if (!front) return null;
    front.querySelector('.foafos-window-close')?.click();
    const next = [...document.querySelectorAll('.foafos-window:not(.minimized):not(.ws-away)')].filter((w) => w !== front && w.isConnected).at(-1);
    if (next) FoafOS.raiseWindow(next);
    return front;
  };

  // Reopen what was closed last, as a browser reopens a closed tab (Ctrl ; u). Kept for this visit
  // only, newest last; the app opens where it was, as every app does. The menu row names the app.
  const closedApps = [];
  // A widget is named widget-<key>, as in All apps.
  const widgetSpec = (id) => (String(id).startsWith('widget-') ? WIDGET_CATALOG.find((w) => `widget-${w.key}` === id) : null);
  const closedName = (id) => appById(id)?.name || widgetSpec(id)?.title.replace(/^\S+\s+/, '') || 'closed app';
  function noteClosed(appId) {
    const app = appId && (appById(appId) || widgetSpec(appId));
    if (!app || app.surface === 'chrome') return;
    closedApps.push(appId);
    if (closedApps.length > 10 && !batching) closedApps.shift();
    showReopen();
  }
  function showReopen() {
    const row = document.getElementById('wm-sys-reopen');
    if (!row) return;
    const last = closedApps.at(-1);
    row.hidden = !last;
    const label = row.querySelector('.wm-label');
    if (label) label.textContent = !last ? 'Reopen closed app' : Array.isArray(last) ? `Reopen the ${last.length} windows` : `Reopen ${closedName(last)}`;
  }
  // What Close all closed is one entry, so one Reopen brings them all back, as a browser reopens a
  // closed window with all its tabs.
  let batching = false;
  FoafOS.closedSince = (n) => {
    batching = false;
    const batch = closedApps.splice(n);
    if (batch.length > 1) closedApps.push(batch); else closedApps.push(...batch);
    while (closedApps.length > 10) closedApps.shift();
    showReopen();
  };
  FoafOS.closedCount = () => { batching = true; return closedApps.length; };
  FoafOS.reopenClosed = () => {
    const appId = closedApps.pop();
    showReopen();
    if (!appId) return null;
    if (Array.isArray(appId)) {
      bus.publish('wm.reopen', { summary: `reopened ${appId.length} windows`, ids: appId });
      return appId.map((id) => { const w = widgetSpec(id); return w ? openWidgetWindow(w) : launchApp(id); }).at(-1);
    }
    bus.publish('wm.reopen', { summary: `reopened ${closedName(appId)}`, id: appId });
    const widget = widgetSpec(appId);
    return widget ? openWidgetWindow(widget) : launchApp(appId);
  };

  // Minimise the front window, for the keyboard (Ctrl ; h, as a Mac's hide), and bring the next
  // one forward so the keys keep acting on something you can see.
  FoafOS.minimizeFront = () => {
    const wins = [...document.querySelectorAll('.foafos-window:not(.minimized):not(.ws-away)')];
    const front = wins.find((w) => w.style.zIndex === '2640') || wins.at(-1);
    if (!front) return null;
    front.querySelector('.foafos-window-min')?.click();
    const next = wins.filter((w) => w !== front).at(-1);
    if (next) FoafOS.raiseWindow(next);
    return front;
  };

  // Move or resize the front window with the keyboard, as a desktop's window menu offers
  // (Ctrl ; v): arrows move it, Shift and arrows resize it, Enter keeps it, Escape puts it back.
  // For anyone who cannot drag. A click anywhere keeps it too.
  FoafOS.moveFrontByKeys = () => {
    const wins = [...document.querySelectorAll('.foafos-window:not(.minimized):not(.ws-away)')];
    let win = wins.sort((a, b) => Number(b.style.zIndex || 0) - Number(a.style.zIndex || 0))[0];
    if (!win || document.getElementById('foafos-keymove')) return null;
    if (win.classList.contains('maximized')) win.querySelector('.foafos-window-max')?.click();
    if (win._unsnap) { win._unsnap = null; win._zone = null; }
    const was = { left: win.style.left, top: win.style.top, width: win.style.width, height: win.style.height };
    const name = win.querySelector('.foafos-window-bar span')?.textContent || 'window';
    const hint = document.createElement('div');
    hint.id = 'foafos-keymove';
    hint.setAttribute('role', 'status');
    hint.textContent = `Moving ${name}: arrows move it, Shift and arrows resize it, Enter keeps it, Escape puts it back.`;
    document.body.appendChild(hint);
    win.classList.add('foafos-keymoving');
    FoafOS.raiseWindow(win);
    const STEP = 24;
    const finish = (keep) => {
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onPointer, true);
      hint.remove();
      win.classList.remove('foafos-keymoving');
      if (keep) win._keepGeom?.(); else Object.assign(win.style, was);
      bus.publish('wm.move', { summary: `${name} ${keep ? 'moved' : 'put back'}` });
    };
    const onPointer = () => finish(true);
    const onKey = (e) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(e.key === 'Enter'); return; }
      if (!d) return;
      e.preventDefault(); e.stopPropagation();
      const r = win.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight;
      if (e.shiftKey) {
        win.style.width = `${Math.max(200, Math.min(W - r.left, r.width + d[0] * STEP))}px`;
        win.style.height = `${Math.max(120, Math.min(H - r.top, r.height + d[1] * STEP))}px`;
        win.dataset.userSized = '1';
      } else {
        win.style.left = `${Math.max(0, Math.min(W - Math.min(r.width, W), r.left + d[0] * STEP))}px`;
        win.style.top = `${Math.max(0, Math.min(H - Math.min(r.height, H), r.top + d[1] * STEP))}px`;
      }
    };
    document.addEventListener('keydown', onKey, true);
    setTimeout(() => document.addEventListener('pointerdown', onPointer, true), 0);
    return win;
  };

  // Refit every window once per frame while the page is resized.
  let refitQueued = false;
  window.addEventListener('resize', () => {
    if (refitQueued) return;
    refitQueued = true;
    requestAnimationFrame(() => { refitQueued = false; for (const w of document.querySelectorAll('.foafos-window')) w._refit?.(); });
  });

  // Show the desktop, as Win+D, a Mac's F11 or GNOME's Super+D do: every window is put away, and
  // the same keys again bring back just those, in the order they were stacked (Ctrl ; d).
  let putAway = [];
  FoafOS.showDesktop = () => {
    const open = [...document.querySelectorAll('.foafos-window:not(.minimized):not(.ws-away)')].filter((w) => !w.classList.contains('foafos-ov'));
    if (open.length) {
      putAway = open.sort((a, b) => Number(a.style.zIndex || 0) - Number(b.style.zIndex || 0));
      for (const w of putAway) w.querySelector('.foafos-window-min')?.click();
      bus.publish('wm.desktop', { summary: `desktop shown: ${putAway.length} windows put away` });
      return 'shown';
    }
    const back = putAway.filter((w) => w.isConnected && w.classList.contains('minimized'));
    putAway = [];
    for (const w of back) { w.querySelector('.foafos-window-min')?.click(); FoafOS.raiseWindow(w); }
    if (back.length) bus.publish('wm.desktop', { summary: `${back.length} windows back` });
    return back.length ? 'back' : null;
  };
  FoafOS.desktopShown = () => putAway.some((w) => w.isConnected && w.classList.contains('minimized'));

  // Workspaces, as macOS Spaces, Windows' virtual desktops and GNOME's workspaces: more than one
  // desktop of windows, one shown at a time. Ctrl ; . goes to the next and Ctrl ; , to the one
  // before; a new one is made, as GNOME does, when the one in use has windows (up to four). The
  // window menu moves a window to another. Windows elsewhere are hidden, and every list of open
  // windows (All windows, the switchers, the keys) is of this workspace's.
  FoafOS.workspace = 1;
  let wsCount = 1;
  const wsWins = (n) => [...document.querySelectorAll('.foafos-window')].filter((w) => Number(w.dataset.ws || 1) === n);
  function wsNote(text) {
    let n = document.getElementById('foafos-ws-note');
    if (!n) { n = document.createElement('div'); n.id = 'foafos-ws-note'; n.setAttribute('role', 'status'); document.body.appendChild(n); }
    n.textContent = text;
    n.classList.add('on');
    clearTimeout(n._t); n._t = setTimeout(() => n.classList.remove('on'), 1600);
  }
  // The menu's workspace rows, so a phone, with no keys, can move between them too: "Next workspace"
  // (or "Workspace 2 of 3: next"), and "Workspace before" when there is one.
  function wsRows() {
    const next = document.getElementById('wm-sys-wsnext'), prev = document.getElementById('wm-sys-wsprev');
    if (!next || !prev) return;
    const at = FoafOS.workspace;
    next.querySelector('.wm-label').textContent = wsCount > 1 ? `Workspace ${at} of ${wsCount}: next` : 'Next workspace';
    next.hidden = at >= 4 || (at === wsCount && !wsWins(at).length);
    prev.hidden = at <= 1;
  }
  FoafOS.wsRows = wsRows;
  FoafOS.goWorkspace = (n) => {
    n = Math.max(1, Math.min(4, n | 0));
    if (n > wsCount) wsCount = n;
    FoafOS.workspace = n;
    for (const w of document.querySelectorAll('.foafos-window')) w.classList.toggle('ws-away', Number(w.dataset.ws || 1) !== n);
    // The empty workspaces at the end go, as GNOME's do.
    while (wsCount > n && !wsWins(wsCount).length) wsCount--;
    const front = wsWins(n).filter((w) => !w.classList.contains('minimized')).sort((a, b) => Number(b.style.zIndex || 0) - Number(a.style.zIndex || 0))[0];
    if (front) FoafOS.raiseWindow(front);
    wsNote(`Workspace ${n} of ${wsCount}`);
    wsRows();
    bus.publish('wm.workspace', { summary: `workspace ${n} of ${wsCount}`, n, count: wsCount });
    return n;
  };
  FoafOS.nextWorkspace = (step = 1) => {
    const here = FoafOS.workspace;
    if (step > 0 && here === wsCount && wsWins(here).length && wsCount < 4) wsCount++;
    const to = step > 0 ? Math.min(wsCount, here + 1) : Math.max(1, here - 1);
    return FoafOS.goWorkspace(to);
  };
  FoafOS.moveToWorkspace = (win, n, { quiet = false } = {}) => {
    if (n > wsCount) wsCount = Math.min(4, n);
    win.dataset.ws = String(n);
    win.classList.toggle('ws-away', n !== FoafOS.workspace);
    if (!quiet) wsNote(`${win.querySelector('.foafos-window-bar span')?.textContent || 'Window'} moved to workspace ${n}`);
    wsRows();
  };
  FoafOS.workspaces = () => ({ at: FoafOS.workspace, count: wsCount });
  // Arrange windows: every window on this workspace in a grid that fills the screen, the front one
  // first, as Windows' "Show windows side by side" and tiling desktops do (Ctrl ; g). Each stays
  // snapped to its cell, so it refits when the page changes size, and a drag frees it as a snap's
  // does. Only where snapping works (700 px and wider); a phone shows one window at a time.
  FoafOS.arrangeWindows = () => {
    if (window.innerWidth < 700) { wsNote('Arrange needs a wider screen; here each window has the screen to itself.'); return 0; }
    const wins = [...document.querySelectorAll('.foafos-window:not(.minimized):not(.ws-away):not(.foafos-ov)')]
      .filter((w) => w._snap).sort((a, b) => Number(b.style.zIndex || 0) - Number(a.style.zIndex || 0));
    const n = wins.length;
    if (!n) return 0;
    const cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols);
    wins.forEach((w, i) => {
      const r = Math.floor(i / cols);
      // The last row's windows share its width when it is not full.
      const inRow = r === rows - 1 ? n - r * cols : cols;
      w._snap({ c: i - r * cols, r, cols: inRow, rows }, { assist: false });
    });
    wsNote(`${n} window${n === 1 ? '' : 's'} arranged`);
    return n;
  };
  // Take the front window to the next (or previous) workspace and go there with it, as GNOME's
  // Shift+Super+Page Down and a Mac's drag to the next Space do (Ctrl ; > and Ctrl ; <).
  FoafOS.carryToWorkspace = (step = 1) => {
    const wins = [...document.querySelectorAll('.foafos-window:not(.minimized):not(.ws-away)')];
    const win = wins.sort((a, b) => Number(b.style.zIndex || 0) - Number(a.style.zIndex || 0))[0];
    if (!win) return null;
    const here = FoafOS.workspace;
    const to = step > 0 ? Math.min(4, here + 1) : Math.max(1, here - 1);
    if (to === here) return here;
    FoafOS.moveToWorkspace(win, to, { quiet: true });
    FoafOS.goWorkspace(to);
    FoafOS.raiseWindow(win);
    return to;
  };

  // Snap the front window, for the keyboard.
  FoafOS.snapFront = (zone) => {
    const wins = [...document.querySelectorAll('.foafos-window:not(.minimized):not(.ws-away)')];
    const front = wins.sort((a, b) => Number(b.style.zIndex || 0) - Number(a.style.zIndex || 0))[0];
    front?._snap?.(zone, { keys: true });
  };
  // The quarters by key (Ctrl ; i): each press moves the front window to the next quarter,
  // top-left, top-right, bottom-right, bottom-left, as a desktop's quarter keys do. Only where
  // snapping works (700 px and wider).
  const QUARTERS = ['tl', 'tr', 'br', 'bl'];
  FoafOS.quarterFront = () => {
    if (window.innerWidth < 700) return null;
    const wins = [...document.querySelectorAll('.foafos-window:not(.minimized):not(.ws-away)')];
    const front = wins.sort((a, b) => Number(b.style.zIndex || 0) - Number(a.style.zIndex || 0))[0];
    if (!front?._snap) return null;
    const at = QUARTERS.indexOf(front._zone);
    const next = QUARTERS[(at + 1) % QUARTERS.length];
    front._snap(next);
    return next;
  };
  // Windows in the order they were last at the front, newest first, for "the window before".
  const recentWins = [];
  FoafOS.raiseWindow = (win) => {
    if (FoafOS.noRaise) return;
    // A window on another workspace: go there first, as a desktop does when you pick a window on
    // another desktop (from Task Manager, All apps, or an app that is opened again).
    if (win?.classList?.contains('ws-away') && FoafOS.goWorkspace) FoafOS.goWorkspace(Number(win.dataset.ws || 1));
    // A window kept on top (window menu) stays over the others, even when another is raised; the
    // one raised is still the one in use (z-index 2640 marks it, for the keys that act on it).
    document.querySelectorAll('.foafos-window').forEach((w) => { w.style.zIndex = w.classList.contains('on-top') ? 2645 : 2620; });
    win.style.zIndex = 2640;   // over every ordinary window; another kept on top stays over it
    const i = recentWins.indexOf(win);
    if (i) { if (i > 0) recentWins.splice(i, 1); recentWins.unshift(win); }
    if (recentWins.length > 40) recentWins.length = 40;
  };
  // Back to the window used last, as a single Alt+Tab or Cmd+Tab does (Ctrl ; ;). Pressed again,
  // it comes back: the two most recent windows trade places. A minimised one is restored.
  // Held, it is a switcher, as Alt+Tab held is: with Ctrl still down after Ctrl ; ;, a strip of the
  // windows most recently used, newest first, with the one before marked. Each ; again moves the
  // mark on (Shift + ; back); letting go of Ctrl goes to the marked window; Escape stays put.
  // Pressed and let go at once, it is just the window before (FoafOS.lastWindow).
  let ctrlHeld = false, sw = null;
  window.addEventListener('keydown', (e) => { if (e.key === 'Control') ctrlHeld = true; }, true);
  window.addEventListener('keyup', (e) => {
    if (e.key !== 'Control') return;
    ctrlHeld = false;
    if (sw) commitSwitch();
  }, true);
  window.addEventListener('blur', () => { ctrlHeld = false; if (sw) closeSwitch(); });
  const titleOf = (w) => w.querySelector('.foafos-window-bar span')?.textContent || 'Window';
  function drawSwitch() {
    sw.el.replaceChildren(...sw.wins.map((w, i) => {
      const c = document.createElement('div');
      c.className = `foafos-sw-card${i === sw.at ? ' on' : ''}${w.classList.contains('minimized') ? ' min' : ''}`;
      c.setAttribute('role', 'option');
      c.setAttribute('aria-selected', String(i === sw.at));
      c.textContent = titleOf(w);
      return c;
    }));
    // The focus stays where it was while Ctrl is held, so a screen reader is told which is marked,
    // by one live region that stays on the page (one made afresh is often not read).
    let say = document.getElementById('foafos-sw-say');
    if (!say) { say = Object.assign(document.createElement('span'), { id: 'foafos-sw-say', className: 'sr-only' }); say.setAttribute('aria-live', 'polite'); document.body.appendChild(say); }
    say.textContent = `${titleOf(sw.wins[sw.at])}, ${sw.at + 1} of ${sw.wins.length}`;
  }
  function closeSwitch() { sw?.el.remove(); sw = null; }
  function commitSwitch() {
    const w = sw.wins[sw.at];
    closeSwitch();
    if (!w || !w.isConnected) return;
    if (w.classList.contains('minimized')) w.querySelector('.foafos-window-min')?.click();
    FoafOS.raiseWindow(w);
    w.querySelector('.foafos-window-bar button, .foafos-window-bar')?.focus?.();
    bus.publish('wm.switch', { summary: `front: ${titleOf(w)}` });
  }
  FoafOS.switchRecent = () => {
    if (!ctrlHeld) return FoafOS.lastWindow();
    const wins = recentWins.filter((w) => w.isConnected && w.classList.contains('foafos-window') && !w.classList.contains('ws-away'));
    if (wins.length < 2) return FoafOS.lastWindow();
    const el = document.createElement('div');
    el.id = 'foafos-switch';
    el.setAttribute('role', 'listbox');
    el.setAttribute('aria-label', 'Windows, most recent first. Let go of Ctrl to switch.');
    document.body.appendChild(el);
    sw = { el, wins, at: 1 };
    drawSwitch();
    return wins[1];
  };
  FoafOS.switcherKey = (e) => {
    if (!sw) return false;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeSwitch(); return true; }
    if (e.code === 'Semicolon' || e.key === ';') {
      e.preventDefault(); e.stopPropagation();
      sw.at = (sw.at + (e.shiftKey ? -1 : 1) + sw.wins.length) % sw.wins.length;
      drawSwitch();
      return true;
    }
    return e.key === 'Control' || e.key === 'Shift';
  };
  FoafOS.lastWindow = () => {
    const before = recentWins.find((w, k) => k > 0 && w.isConnected && w.classList.contains('foafos-window') && !w.classList.contains('ws-away'));
    if (!before) return null;
    if (before.classList.contains('minimized')) before.querySelector('.foafos-window-min')?.click();
    FoafOS.raiseWindow(before);
    before.querySelector('.foafos-window-bar button, .foafos-window-bar')?.focus?.();
    bus.publish('wm.last', { summary: `front: ${before.querySelector('.foafos-window-bar span')?.textContent || 'window'}` });
    return before;
  };
  const GEOM_KEY = 'foafos.windows.geom';
  function loadGeom() { try { return JSON.parse(localStorage.getItem(GEOM_KEY)) || {}; } catch { return {}; } }
  function saveGeom(key, box) {
    try { localStorage.setItem(GEOM_KEY, JSON.stringify({ ...loadGeom(), [key]: box })); } catch { /* for this visit */ }
  }
  function makeWindow(title, w, h, opts = {}) {
    widgetSeq++;
    const win = document.createElement('div');
    win.className = 'foafos-window';
    win.dataset.wid = `w${widgetSeq}`;
    win.dataset.ws = String(FoafOS.workspace || 1);
    // What you open comes to the front, over panels and a full-screen app alike,
    // and so does a window you click in. A click inside an app's frame stays in the frame.
    FoafOS.raiseWindow?.(win);
    win.addEventListener('pointerdown', () => { if (win.style.zIndex !== '2640') FoafOS.raiseWindow(win); }, true);
    // A labelled region is a landmark: a screen reader can jump from window to window (VoiceOver's
    // rotor, NVDA's D), each named by its title, which foafos.setTitle keeps up to date.
    win.setAttribute('role', 'region');
    win.setAttribute('aria-label', title);
    // Fit the screen, then cascade inside it. A fixed 380px window with a
    // cascade offset put its right edge 26-98px past a 390px phone, and
    // what lives on that edge is the close ✕ and, in Maker, the SET
    // button — unreachable, with no scroll to bring them back because the
    // window is position:fixed. Desktop is unchanged; the clamp only
    // bites when the window would not fit.
    const winW = Math.min(w, window.innerWidth - 16);
    const winH = Math.min(h, window.innerHeight - 80);
    const clamp = (v, max) => Math.max(8, Math.min(v, max));
    win.style.width = `${winW}px`;
    win.style.height = `${winH}px`;
    win.style.left = `${clamp(12 + (widgetSeq % 5) * 24, window.innerWidth - winW - 8)}px`;
    win.style.top = `${clamp(60 + (widgetSeq % 5) * 24, window.innerHeight - winH - 8)}px`;
    // An app's window comes back where it was left, at the size it was left, as on a desktop.
    // Keyed by the title before any document or instance name; only where windows float.
    const geomKey = String(title).split(/ · |: /)[0];
    const kept = window.innerWidth >= 520 ? loadGeom()[geomKey] : null;
    if (kept && !opts.float && Number.isFinite(kept.w)) {
      const kw = Math.min(kept.w, window.innerWidth - 16), kh = Math.min(kept.h, window.innerHeight - 16);
      Object.assign(win.style, { width: `${kw}px`, height: `${kh}px`,
        left: `${clamp(kept.x, window.innerWidth - kw - 8)}px`, top: `${clamp(kept.y, window.innerHeight - kh - 8)}px` });
    }
    win._keepGeom = () => {
      if (window.innerWidth < 520 || opts.float || win.classList.contains('maximized') || win.classList.contains('minimized') || win.classList.contains('foafos-ov')) return;
      const r = win.getBoundingClientRect();
      if (r.width < 80 || r.height < 60) return;
      saveGeom(geomKey, { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) });
    };
    // Real window controls, uniform across every floated app — minimize
    // (collapse to the bar), maximize (fill the viewport, toggling back to
    // the saved geometry), close. Before this, an app window offered only
    // ✕: no way to get it out of the way without killing it, and no way to
    // give it the whole screen — the gap the field report named.
    win.innerHTML = `
      <div class="foafos-window-bar"><span>${title}</span>
        <span class="foafos-window-controls">
          <button type="button" class="foafos-window-btn foafos-window-ov" aria-label="Show all windows" title="Show all windows">⧉</button>
          <button type="button" class="foafos-window-btn foafos-window-min" aria-label="Minimize ${title}" aria-pressed="false" title="Minimize">–</button>
          <button type="button" class="foafos-window-btn foafos-window-max" aria-label="Maximize ${title}" aria-pressed="false" title="Maximize">▢</button>
          <button type="button" class="foafos-window-btn foafos-window-close" aria-label="Close ${title}" title="Close">✕</button>
        </span></div>`;

    win.querySelector('.foafos-window-ov').addEventListener('click', () => enterOverview());

    // The window ✕ closes the NODE, not just the box it is drawn in.
    // It used to call win.remove() alone: the DOM window vanished while
    // the tree node and every child it had spawned stayed alive — so
    // closing a boxed Story Runner left the game it launched running,
    // with a ghost parent nobody could see (field report, 2026-07-29).
    // Closing the node cascades depth-first to descendants, and each
    // node's own onClose removes its window, so this both takes the
    // subtree down and still removes this window.
    win.querySelector('.foafos-window-close').addEventListener('click', () => {
      const nodeId = win.dataset.instance;
      noteClosed(win.dataset.openedAs || FoafOS.apps.get(nodeId || '')?.appId);
      if (nodeId && FoafOS.apps.get(nodeId)) FoafOS.apps.close(nodeId);
      else win.remove();   // a window with no node behind it (shared table, tools)
    });

    const minBtn = win.querySelector('.foafos-window-min');
    minBtn.addEventListener('click', () => {
      const min = win.classList.toggle('minimized');
      if (min) win.classList.remove('maximized');
      minBtn.setAttribute('aria-pressed', String(min));
    });

    const maxBtn = win.querySelector('.foafos-window-max');
    let restore = null;
    const setMax = (on) => {
      win.classList.toggle('maximized', on);
      if (on) {
        win.classList.remove('minimized');
        minBtn.setAttribute('aria-pressed', 'false');
      } else if (restore) {
        Object.assign(win.style, restore);
      }
      maxBtn.setAttribute('aria-pressed', String(on));
      maxBtn.textContent = on ? '❐' : '▢';
      // Whether it was maximised is kept with its place, so it opens that way next time, as on a desktop.
      if (window.innerWidth >= 520 && !opts.float) saveGeom(geomKey, { ...(loadGeom()[geomKey] || {}), max: on });
    };
    maxBtn.addEventListener('click', () => {
      if (!win.classList.contains('maximized')) {
        restore = { left: win.style.left, top: win.style.top, width: win.style.width, height: win.style.height };
        win._keepGeom();   // the place it goes back to
        setMax(true);
      } else {
        setMax(false);
      }
    });

    // A phone is not a desktop. Floating a 380px window over a 390px
    // screen leaves a dead frame of pixels around a cramped box — the
    // desktop metaphor at exactly the size where it stops paying rent.
    // Small viewports open maximized; the ❐ button restores the floating
    // geometry (kept in `restore`) for anyone who wants the cascade.
    // (opts.float: a small window that should stay small, such as the Activity strip)
    if ((window.innerWidth < 520 || kept?.max) && !opts.float) {
      restore = { left: win.style.left, top: win.style.top, width: win.style.width, height: win.style.height };
      setMax(true);
    }

    const bar = win.querySelector('.foafos-window-bar');
    let drag = null;
    // A full-screen window's title bar, swiped sideways with a finger, goes to the next or the
    // previous window, as a phone's bottom bar does. Its buttons and a short or slanted swipe do not.
    let swipe = null;
    bar.addEventListener('pointerdown', (e) => {
      if (!win.classList.contains('maximized') || e.pointerType === 'mouse' || e.target.closest('button')) return;
      swipe = { x: e.clientX, y: e.clientY, id: e.pointerId };
      bar.setPointerCapture?.(e.pointerId);
    });
    bar.style.touchAction = 'none';
    const endSwipe = (e) => {
      if (!swipe || e.pointerId !== swipe.id) return;
      const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
      swipe = null;
      if (e.type === 'pointerup' && Math.abs(dx) > 60 && Math.abs(dy) < 40) FoafOS.nextWindow?.(dx < 0 ? 1 : -1);
    };
    bar.addEventListener('pointerup', endSwipe);
    bar.addEventListener('pointercancel', endSwipe);
    bar.addEventListener('pointerdown', (e) => {
      if (e.target.tagName === 'BUTTON') return;
      if (win.classList.contains('maximized')) return;   // restore first to move
      e.preventDefault();
      bar.setPointerCapture(e.pointerId);
      const r = win.getBoundingClientRect();
      drag = { x: e.clientX, y: e.clientY, left: r.left, top: r.top };
      FoafOS.raiseWindow(win);
    });
    // Drag to a side to fill half the screen, or to the top to fill it, as on a desktop.
    // Dragging a snapped window away gives it back its size.
    const snapZone = (e) => {
      if (window.innerWidth < 700) return null;
      // A corner fills that quarter.
      const left = e.clientX < 16, right = e.clientX > window.innerWidth - 16;
      const up = e.clientY < 16, down = e.clientY > window.innerHeight - 16;
      if ((left || right) && (up || down)) return `${up ? 't' : 'b'}${left ? 'l' : 'r'}`;
      if (e.clientY < 6) return 'top';
      if (e.clientX < 16) return 'left';
      if (e.clientX > window.innerWidth - 16) return 'right';
      return null;
    };
    const snapBox = (zone) => {
      const W = window.innerWidth, H = window.innerHeight;
      // A cell of a grid, from Arrange windows: { c, r, cols, rows }.
      if (typeof zone === 'object') return [W * zone.c / zone.cols, H * zone.r / zone.rows, W / zone.cols, H / zone.rows];
      if (zone.length === 2) return [zone[1] === 'l' ? 0 : W / 2, zone[0] === 't' ? 0 : H / 2, W / 2, H / 2];
      return zone === 'left' ? [0, 0, W / 2, H] : zone === 'right' ? [W / 2, 0, W / 2, H] : [0, 0, W, H];
    };
    const preview = (zone) => {
      let p = document.getElementById('foafos-snap-preview');
      if (!zone) { p?.remove(); return; }
      if (!p) { p = document.createElement('div'); p.id = 'foafos-snap-preview'; document.body.appendChild(p); }
      const [l, t, w, h] = snapBox(zone);
      Object.assign(p.style, { left: `${l}px`, top: `${t}px`, width: `${w}px`, height: `${h}px` });
    };
    bar.addEventListener('pointermove', (e) => {
      if (!drag) return;
      if (win._unsnap && Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 8) {
        win.style.width = win._unsnap.w; win.style.height = win._unsnap.h;
        win.style.maxWidth = win.style.maxHeight = '';
        win._unsnap = null; win._zone = null;
        drag.left = e.clientX - Math.min(win.getBoundingClientRect().width / 2, 120);
        drag.x = e.clientX;
      }
      win.style.left = `${Math.max(0, Math.min(window.innerWidth - 80, drag.left + e.clientX - drag.x))}px`;
      win.style.top = `${Math.max(0, Math.min(window.innerHeight - 40, drag.top + e.clientY - drag.y))}px`;
      drag.zone = snapZone(e);
      preview(drag.zone);
    });
    win._snap = (zone, { assist = true, keys = false } = {}) => {
      document.getElementById('foafos-snap-assist')?.remove();
      if (zone === 'top') { maxBtn.click(); return; }   // the real Maximize, so its button stays true
      if (win.classList.contains('maximized')) maxBtn.click();
      if (!win._unsnap) win._unsnap = { w: win.style.width, h: win.style.height };
      win._zone = zone;
      const [l, t, w, h] = snapBox(zone);
      Object.assign(win.style, { left: `${l}px`, top: `${t}px`, width: `${w}px`, height: `${h}px`, maxWidth: 'none', maxHeight: 'none' });
      if (assist && (zone === 'left' || zone === 'right')) snapAssist(win, zone === 'left' ? 'right' : 'left', snapBox(zone === 'left' ? 'right' : 'left'), { keys });
    };
    // When the page changes size, as a desktop does when its screen does: a snapped window fills
    // its half or quarter of the new size, and a floating one comes back on screen. Its kept
    // place is not changed, so it goes back there on a bigger screen next time.
    // Snap layouts, as Windows 11 shows them: the mouse resting on Maximise offers where the window
    // can go (left or right half, a quarter), drawn as the screen would look. Mouse only, and only
    // where snapping works (700 px and wider); the window menu and keys do the same.
    {
      let timer = 0, hideTimer = 0, pop = null;
      const hide = () => { clearTimeout(timer); pop?.remove(); pop = null; };
      const later = () => { clearTimeout(hideTimer); hideTimer = setTimeout(hide, 300); };
      const show = () => {
        if (window.innerWidth < 700 || pop) return;
        pop = document.createElement('div');
        pop.id = 'foafos-snap-layouts';
        pop.setAttribute('role', 'menu');
        pop.setAttribute('aria-label', 'Snap layouts');
        for (const [zone, label] of [['left', 'Left half'], ['right', 'Right half'], ['tl', 'Top-left quarter'], ['tr', 'Top-right quarter'], ['bl', 'Bottom-left quarter'], ['br', 'Bottom-right quarter']]) {
          const b = document.createElement('button');
          b.type = 'button';
          b.setAttribute('role', 'menuitem');
          b.setAttribute('aria-label', label);
          b.title = label;
          b.className = `snap-${zone}`;
          b.innerHTML = '<span></span>';
          b.addEventListener('click', () => { hide(); FoafOS.raiseWindow(win); win._snap(zone); });
          pop.appendChild(b);
        }
        pop.addEventListener('pointerenter', () => clearTimeout(hideTimer));
        pop.addEventListener('pointerleave', later);
        document.body.appendChild(pop);
        const r = maxBtn.getBoundingClientRect(), pr = pop.getBoundingClientRect();
        pop.style.left = `${Math.max(4, Math.min(r.left + r.width / 2 - pr.width / 2, window.innerWidth - pr.width - 4))}px`;
        pop.style.top = `${Math.min(r.bottom + 6, window.innerHeight - pr.height - 4)}px`;
      };
      maxBtn?.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse') return; clearTimeout(hideTimer); clearTimeout(timer); timer = setTimeout(show, 450); });
      maxBtn?.addEventListener('pointerleave', () => { clearTimeout(timer); later(); });
      maxBtn?.addEventListener('click', hide);
    }
    win._refit = () => {
      if (!win.isConnected || ['maximized', 'minimized', 'foafos-ov'].some((c) => win.classList.contains(c))) return;
      if (win._zone && win._unsnap) {
        const [l, t, w, h] = snapBox(win._zone);
        Object.assign(win.style, { left: `${l}px`, top: `${t}px`, width: `${w}px`, height: `${h}px` });
        return;
      }
      const r = win.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight;
      const left = Math.max(0, Math.min(r.left, W - Math.min(r.width, W)));
      const top = Math.max(0, Math.min(r.top, H - Math.min(r.height, H)));
      if (left !== r.left) win.style.left = `${Math.round(left)}px`;
      if (top !== r.top) win.style.top = `${Math.round(top)}px`;
    };
    const endDrag = () => {
      const was = drag;
      const zone = drag?.zone;
      drag = null;
      preview(null);
      if (zone) win._snap(zone);
      if (was) win._keepGeom();
    };
    // Resize from any edge or corner, as on every desktop, not only the bottom-right corner:
    // thin handles along the inside of each edge, for a mouse or a finger. A snapped window
    // that is resized becomes a plain one. Hidden while maximised, minimised or in All windows.
    for (const dir of ['n', 's', 'e', 'w', 'ne', 'nw', 'sw']) {
      const hd = document.createElement('div');
      hd.className = `foafos-wedge foafos-wedge-${dir}`;
      hd.setAttribute('aria-hidden', 'true');
      hd.addEventListener('pointerdown', (e) => {
        if (win.classList.contains('maximized')) return;
        e.preventDefault(); e.stopPropagation();
        // Moves are heard on the document, so the drag goes on even where capture is refused.
        try { hd.setPointerCapture(e.pointerId); } catch { /* the document hears it anyway */ }
        FoafOS.raiseWindow(win);
        const r = win.getBoundingClientRect();
        const start = { x: e.clientX, y: e.clientY, l: r.left, t: r.top, w: r.width, h: r.height };
        const move = (m) => {
          if (m.pointerType === 'mouse' && m.buttons === 0) { up(); return; }   // a release that never came: stop, do not follow the pointer
          const dx = m.clientX - start.x, dy = m.clientY - start.y;
          let { l, t, w, h } = start;
          if (dir.includes('e')) w = Math.max(200, Math.min(window.innerWidth - l, start.w + dx));
          if (dir.includes('s')) h = Math.max(120, Math.min(window.innerHeight - t, start.h + dy));
          if (dir.includes('w')) { w = Math.max(200, start.w - dx); l = Math.max(0, start.l + start.w - w); w = start.l + start.w - l; }
          if (dir.includes('n')) { h = Math.max(120, start.h - dy); t = Math.max(0, start.t + start.h - h); h = start.t + start.h - t; }
          Object.assign(win.style, { left: `${l}px`, top: `${t}px`, width: `${w}px`, height: `${h}px`, maxWidth: 'none', maxHeight: 'none' });
        };
        const up = () => {
          document.removeEventListener('pointermove', move, true);
          document.removeEventListener('pointerup', up, true);
          document.removeEventListener('pointercancel', up, true);
          win._unsnap = null; win._zone = null;
          win.dataset.userSized = '1';
          win._keepGeom();
        };
        document.addEventListener('pointermove', move, true);
        document.addEventListener('pointerup', up, true);
        document.addEventListener('pointercancel', up, true);
      });
      // Double-click the top or bottom edge: the window takes the full height, keeping its width and
      // place across, as Windows does.
      if (dir === 'n' || dir === 's') hd.addEventListener('dblclick', (e) => {
        if (win.classList.contains('maximized')) return;
        e.preventDefault(); e.stopPropagation();
        win._unsnap = null; win._zone = null;
        Object.assign(win.style, { top: '0px', height: `${window.innerHeight}px`, maxHeight: 'none' });
        win.dataset.userSized = '1';
        win._keepGeom();
      });
      win.appendChild(hd);
    }
    // A resize by the corner is kept once it settles.
    let resizeTimer = 0;
    new ResizeObserver(() => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { if (win.isConnected && win.dataset.userSized) win._keepGeom(); }, 300); }).observe(win);
    win.addEventListener('pointerdown', (e) => { if (e.target === win) win.dataset.userSized = '1'; });
    bar.addEventListener('pointerup', endDrag);
    bar.addEventListener('pointercancel', endDrag);
    // Double-click the title bar to maximise or restore, as on a desktop.
    // A minimised window comes back instead.
    bar.addEventListener('dblclick', (e) => {
      if (e.target.closest('button')) return;
      if (win.classList.contains('minimized')) minBtn.click();
      else maxBtn.click();
    });
    // The window menu, as on a desktop: right-click the title bar (or Shift+F10, the menu key, or a
    // long press). It lists what can be done to the window, with the keys that do it, so they can be found.
    bar.addEventListener('contextmenu', (e) => {
      if (e.target.closest('button')) return;
      e.preventDefault();
      const r = bar.getBoundingClientRect();
      windowMenu(win, e.clientX || r.left + 12, e.clientY || r.bottom);
    });
    // A finger held still on the bar opens it too: iOS sends no contextmenu for a long press.
    // Any drag or swipe begun by that touch is dropped.
    let hold = 0, holdAt = null;
    bar.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch' || e.target.closest('button')) return;
      holdAt = { x: e.clientX, y: e.clientY };
      clearTimeout(hold);
      hold = setTimeout(() => {
        drag = null; swipe = null; preview(null);
        if (!document.getElementById('foafos-win-menu')) windowMenu(win, holdAt.x, holdAt.y + 12);
      }, 550);
    });
    bar.addEventListener('pointermove', (e) => { if (holdAt && Math.hypot(e.clientX - holdAt.x, e.clientY - holdAt.y) > 10) clearTimeout(hold); });
    for (const t of ['pointerup', 'pointercancel']) bar.addEventListener(t, () => { clearTimeout(hold); holdAt = null; });
    return win;
  }

  // Snap assist, as on a desktop: once a window fills one half, the other half offers the other
  // open windows to fill it. Pick one, or press any other key or click anywhere to carry on.
  function snapAssist(win, side, [l, t, w, h], { keys = false } = {}) {
    const others = [...document.querySelectorAll('.foafos-window:not(.minimized):not(.ws-away)')].filter((x) => x !== win && x._snap && !x.classList.contains('foafos-ov'));
    if (!others.length || window.innerWidth < 700) return;
    const box = document.createElement('div');
    box.id = 'foafos-snap-assist';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', `Fill the ${side} half`);
    Object.assign(box.style, { left: `${l + 16}px`, top: `${t + 16}px`, width: `${Math.max(200, w - 32)}px`, maxHeight: `${h - 32}px` });
    const head = document.createElement('p');
    head.textContent = `Fill the ${side} half with:`;
    box.appendChild(head);
    for (const o of others) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = o.querySelector('.foafos-window-bar span')?.textContent || 'Window';
      b.addEventListener('click', () => { done(); o._snap(side, { assist: false }); FoafOS.raiseWindow(o); });
      box.appendChild(b);
    }
    // Snapped by the keys, the offer takes the focus, so arrows and Enter can pick; put away, the
    // focus goes back to the snapped window.
    const done = () => {
      const had = box.contains(document.activeElement);
      box.remove(); document.removeEventListener('pointerdown', away, true); document.removeEventListener('keydown', key, true);
      if (had) win.querySelector('.foafos-window-bar button')?.focus();
    };
    const away = (e) => { if (!box.contains(e.target)) done(); };
    const key = (e) => {
      if (box.contains(e.target) && ['Tab', 'Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          const bs = [...box.querySelectorAll('button')], i = bs.indexOf(document.activeElement);
          bs[(i + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length]?.focus();
        }
        return;
      }
      done();
    };
    document.body.appendChild(box);
    if (keys) box.querySelector('button')?.focus();
    setTimeout(() => { document.addEventListener('pointerdown', away, true); document.addEventListener('keydown', key, true); }, 0);
  }

  function windowMenu(win, x, y) {
    document.getElementById('foafos-win-menu')?.remove();
    FoafOS.raiseWindow(win);
    const max = win.classList.contains('maximized');
    const wide = window.innerWidth >= 700;
    // The keys as they are set here, which a person may have changed (localStorage 'foafos.keys').
    let mine = {};
    try { mine = JSON.parse(localStorage.getItem('foafos.keys')) || {}; } catch { /* the defaults */ }
    const keyOf = (name) => { const t = String(mine[name] || window.FinkWM?.KEYS?.[name] || ''); return t.replace(/^ctrl\b/, 'Ctrl'); };
    const siblings = win.dataset.openedAs ? document.querySelectorAll(`.foafos-window[data-opened-as="${CSS.escape(win.dataset.openedAs)}"]:not(.minimized):not(.ws-away)`).length : 0;
    const rows = [
      ...(siblings > 1 ? [['Next window of this app', keyOf('sameApp'), () => FoafOS.nextOfApp(), true]] : []),
      ['Snap left', keyOf('snapLeft'), () => win._snap?.('left'), wide],
      ['Snap right', keyOf('snapRight'), () => win._snap?.('right'), wide],
      ['Next quarter', keyOf('quarter'), () => { FoafOS.raiseWindow(win); FoafOS.quarterFront(); }, wide],
      [max ? 'Restore' : 'Maximise', keyOf('snapFull'), () => win.querySelector('.foafos-window-max')?.click(), true],
      [win.classList.contains('on-top') ? 'Stop keeping on top' : 'Keep on top', '', () => {
        const on = win.classList.toggle('on-top');
        FoafOS.raiseWindow(win);
        bus.publish('wm.ontop', { summary: `${win.querySelector('.foafos-window-bar span')?.textContent || 'window'} ${on ? 'kept on top' : 'no longer on top'}` });
      }, true],
      // Pin the app from its window, as a taskbar's "Pin to taskbar" does: into Pinned, the menu's row
      // and Ctrl ; 1 to 9.
      ...(win.dataset.openedAs ? [[pinnedIds().includes(win.dataset.openedAs) ? 'Unpin this app' : 'Pin this app', '', () => {
        const on = togglePin(win.dataset.openedAs);
        wsNote(on ? `Pinned: Ctrl ; ${pinnedIds().indexOf(win.dataset.openedAs) + 1} opens it` : 'No longer pinned');
      }, true]] : []),
      [`Move to workspace ${FoafOS.workspace < 4 ? FoafOS.workspace + 1 : FoafOS.workspace - 1}`, '', () => FoafOS.moveToWorkspace(win, FoafOS.workspace < 4 ? FoafOS.workspace + 1 : FoafOS.workspace - 1), true],
      ['Minimise', keyOf('hide'), () => win.querySelector('.foafos-window-min')?.click(), true],
      // As a Mac's Hide Others: every other open window on this workspace is minimised.
      ['Minimise the others', '', () => {
        const others = [...document.querySelectorAll('.foafos-window:not(.minimized):not(.ws-away)')].filter((w) => w !== win);
        for (const w of others) w.querySelector('.foafos-window-min')?.click();
        FoafOS.raiseWindow(win);
        bus.publish('wm.others', { summary: `${others.length} other windows minimised` });
      }, document.querySelectorAll('.foafos-window:not(.minimized):not(.ws-away)').length > 1],
      ['Move or resize', keyOf('move'), () => FoafOS.moveFrontByKeys?.(), !max],
      ['Close', keyOf('close'), () => win.querySelector('.foafos-window-close')?.click(), true],
    ].filter((row) => row[3]);
    popMenu(rows, x, y, `Window: ${win.querySelector('.foafos-window-bar span')?.textContent || ''}`, () => win.querySelector('.foafos-window-bar button')?.focus());
  }
  // A small menu at x, y: rows of [label, keys, run]; arrows, Escape, a click away closes it.
  function popMenu(rows, x, y, label, onEscape) {
    document.getElementById('foafos-win-menu')?.remove();
    const menu = document.createElement('div');
    menu.id = 'foafos-win-menu';
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', label);
    for (const [label, keys, run] of rows) {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'menuitem');
      b.innerHTML = '<span></span><kbd></kbd>';
      b.firstChild.textContent = label;
      b.lastChild.textContent = keys;
      b.addEventListener('click', () => { close(); run(); });
      menu.appendChild(b);
    }
    const close = () => { menu.remove(); document.removeEventListener('pointerdown', away, true); };
    const away = (e) => { if (!menu.contains(e.target)) close(); };
    menu.addEventListener('keydown', (e) => {
      const items = [...menu.querySelectorAll('button')], at = items.indexOf(document.activeElement);
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); onEscape?.(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items[(at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus(); }
    });
    document.body.appendChild(menu);
    closeOnBack(menu, close);
    const mr = menu.getBoundingClientRect();
    menu.style.left = `${Math.max(4, Math.min(x, window.innerWidth - mr.width - 4))}px`;
    menu.style.top = `${Math.max(4, Math.min(y, window.innerHeight - mr.height - 4))}px`;
    menu.querySelector('button')?.focus();
    setTimeout(() => document.addEventListener('pointerdown', away, true), 0);
  }

  // The desktop's own menu, from a right-click or a long press on the empty desktop, as Windows,
  // a Mac and a phone's home screen have: what can be opened and arranged from there. Story text on
  // the desktop keeps the browser's menu (to copy it), so only the empty desktop itself counts.
  const emptyDesktop = (t) => t === document.body || t === document.documentElement || t?.id === 'narrative-view';
  function desktopMenu(x, y) {
    let mine = {};
    try { mine = JSON.parse(localStorage.getItem('foafos.keys')) || {}; } catch { /* the defaults */ }
    const keyOf = (name) => String(mine[name] || window.FinkWM?.KEYS?.[name] || '').replace(/^ctrl\b/, 'Ctrl');
    const shown = document.querySelectorAll('.foafos-window:not(.minimized):not(.ws-away)').length;
    const rows = [
      ['All apps', keyOf('apps'), () => FoafOS.openHome(), true],
      ['Widgets', '', () => FoafOS.openWidgets(), true],
      ['All windows', keyOf('windows'), () => FoafOS.enterOverview(), document.querySelectorAll('.foafos-window:not(.ws-away)').length > 0],
      ['Arrange windows', keyOf('arrange'), () => FoafOS.arrangeWindows(), shown > 1 && window.innerWidth >= 700],
      [shown ? 'Show the desktop' : 'Bring the windows back', keyOf('desktop'), () => FoafOS.showDesktop(), shown > 0 || FoafOS.desktopShown()],
      ['Keys', keyOf('keys'), () => document.getElementById('wm-sys-keys')?.click(), !!window.matchMedia?.('(any-pointer: fine)').matches],
    ].filter((r) => r[3]);
    popMenu(rows, x, y, 'Desktop', null);
  }
  document.addEventListener('contextmenu', (e) => {
    if (!emptyDesktop(e.target) || String(window.getSelection?.() || '')) return;
    e.preventDefault();
    desktopMenu(e.clientX, e.clientY);
  });
  // iOS sends no contextmenu for a long press: a finger held still on the empty desktop opens it too.
  {
    let held = null;
    document.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch' || !emptyDesktop(e.target)) return;
      const at = { x: e.clientX, y: e.clientY };
      held = { at, timer: setTimeout(() => { held = null; desktopMenu(at.x, at.y); }, 550) };
    });
    const drop = (e) => { if (held && (e.type !== 'pointermove' || Math.hypot(e.clientX - held.at.x, e.clientY - held.at.y) > 10)) { clearTimeout(held.timer); held = null; } };
    for (const t of ['pointermove', 'pointerup', 'pointercancel']) document.addEventListener(t, drop);
  }
  // All apps, opened at its Widgets folder: what a phone's "add widget" shows.
  FoafOS.openWidgets = () => {
    if (!document.getElementById('foafos-home')) FoafOS.openHome();
    const folder = document.querySelector('#foafos-home details[data-folder="widgets"]');
    if (!folder) return;
    folder.open = true;
    folder.scrollIntoView({ block: 'start' });
    folder.querySelector('.foafos-app')?.focus();
  };

  function openWidgetWindow(spec) {
    const name = `${spec.key}${widgetSeq + 1}`;
    const win = makeWindow(`${spec.title} · ${name}`, spec.w, spec.h);
    win.dataset.openedAs = `widget-${spec.key}`;   // as an app's window is: shown as open, and reopened after a close

    const guest = document.createElement('foafos-guest');
    guest.setAttribute('src', spec.src);
    guest.setAttribute('name', name);
    guest.setAttribute('label', `${spec.title} ${name}`);
    guest.bus = bus;
    guest.grants = spec.grants(name);
    guest.config = { label: name };
    win.appendChild(guest);
    document.body.appendChild(win);
    return win;
  }
  FoafOS.openWidget = (key) => {
    const spec = WIDGET_CATALOG.find(s => s.key === key);
    return spec ? openWidgetWindow(spec) : null;
  };

  // ── HOME: the app grid ────────────────────────────────────────────
  // The affordance every device has had for twenty years: a page of
  // labelled icons, grouped, that opens things. Office, games and media
  // in ONE grid, opened the same way, because the shell does not know
  // which is which — that is the whole claim being tested.
  const RECENT_KEY = 'foafos.apps.recent';
  // Apps the person pinned: a folder of their own at the top of All apps, kept on this device.
  const PINNED_KEY = 'foafos.apps.pinned';
  const pinnedIds = () => { try { return JSON.parse(localStorage.getItem(PINNED_KEY)) || []; } catch { return []; } };
  const togglePin = (id) => {
    const now = pinnedIds();
    const next = now.includes(id) ? now.filter((x) => x !== id) : [...now, id].slice(-24);
    try { localStorage.setItem(PINNED_KEY, JSON.stringify(next)); } catch { /* for this visit only */ }
    return next.includes(id);
  };
  // Pinned apps in the person's own order, as on a dock or a home screen: one step earlier or later.
  const movePin = (id, step) => {
    const now = pinnedIds(), i = now.indexOf(id), j = i + step;
    if (i < 0 || j < 0 || j >= now.length) return false;
    [now[i], now[j]] = [now[j], now[i]];
    try { localStorage.setItem(PINNED_KEY, JSON.stringify(now)); } catch { /* for this visit only */ }
    return true;
  };
  FoafOS.pinnedApps = () => pinnedIds();
  // The pinned apps as a row at the top of the ☰ menu, as a dock or taskbar keeps them in reach:
  // each opens its app, or brings its window forward (as Ctrl ; 1 to 9 do), with a dot when open.
  FoafOS.pinnedRow = () => {
    const sect = document.getElementById('wm-pinned-sect');
    if (!sect) return;
    const ids = pinnedIds().slice(0, 9);
    const entries = ids.map((id) => {
      if (id.startsWith('widget-')) { const w = WIDGET_CATALOG.find((x) => `widget-${x.key}` === id); if (!w) return null; const [icon, ...name] = w.title.split(' '); return { id, icon, name: name.join(' ') }; }
      const a = appById(id);
      return a && rootOffers(ROOT, a.id) ? { id, icon: a.icon, name: a.name } : null;
    });
    const open = new Set([...document.querySelectorAll('.foafos-window[data-opened-as]')].map((w) => w.dataset.openedAs));
    sect.replaceChildren(...entries.map((e, i) => {
      if (!e) return null;
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = e.icon || '•';
      b.dataset.app = e.id;
      b.classList.toggle('running', open.has(e.id));
      b.setAttribute('aria-label', `${e.name}${open.has(e.id) ? ', open' : ''} (Ctrl ; ${i + 1})`);
      b.title = `${e.name} — Ctrl ; ${i + 1}`;
      b.addEventListener('click', () => { window.FinkWM?._setCollapsed?.(true); FoafOS.openPinned(i + 1); });
      return b;
    }).filter(Boolean));
    sect.hidden = !sect.children.length;
  };
  // The nth pinned app by key (Ctrl ; 1 to 9), as Windows' Win+1 to 9 does for its taskbar: its
  // window on this workspace comes forward (the next one, pressed again), or it opens.
  FoafOS.openPinned = (n) => {
    const id = pinnedIds()[n - 1];
    if (!id) { wsNote(`Nothing is pinned at ${n}; pin apps in All apps`); return null; }
    const wins = [...document.querySelectorAll('.foafos-window[data-opened-as]:not(.ws-away)')].filter((w) => w.dataset.openedAs === id);
    if (wins.length) {
      const front = wins.find((w) => w.style.zIndex === '2640' && !w.classList.contains('minimized'));
      const next = front ? wins[(wins.indexOf(front) + 1) % wins.length] : wins.at(-1);
      if (next.classList.contains('minimized')) next.querySelector('.foafos-window-min')?.click();
      FoafOS.raiseWindow(next);
      return next;
    }
    if (id.startsWith('widget-')) { const w = WIDGET_CATALOG.find((x) => `widget-${x.key}` === id); return w ? openWidgetWindow(w) : null; }
    noteRecent(id);
    return launchApp(id);
  };
  function noteRecent(id) {
    try {
      const was = JSON.parse(localStorage.getItem(RECENT_KEY)) || [];
      localStorage.setItem(RECENT_KEY, JSON.stringify([id, ...was.filter((x) => x !== id)].slice(0, 6)));
    } catch { /* not kept */ }
  }
  // Hand Files an action ("show" a path, "search" for words): the Files window there is, or a new one.
  function toFiles(action, args) {
    const app = appById('files');
    if (!app) return;
    const node = [...apps.nodes.values()].reverse().find((n) => n.appId === 'files');
    if (node) { deliverAction(node.id, app, { action, args, from: { label: 'All apps' } }); focusNode(node); return; }
    launchApp('files', { action, args, from: { label: 'All apps' } });
  }
  const searchInFiles = (query) => toFiles('search', { query });
  FoafOS.showInFiles = (path) => toFiles('show', { path });
  FoafOS.searchInFiles = searchInFiles;
  function openHome() {
    const existing = document.getElementById('foafos-home');
    if (existing) { existing.remove(); return null; }
    const home = document.createElement('div');
    home.id = 'foafos-home';
    home.className = 'foafos-overlay';
    home.setAttribute('role', 'dialog');
    home.setAttribute('aria-modal', 'true');
    home.setAttribute('aria-label', 'All apps');
    home.innerHTML = `<div class="foafos-overlay-head">
        <h2>Apps</h2>
        <button type="button" class="foafos-overlay-close" aria-label="Close apps">✕</button>
      </div><div class="foafos-home-search"><input type="search" aria-label="Find an app" placeholder="Find an app" autocomplete="off"></div>
      <p class="foafos-home-none" role="status" hidden>No apps match.</p>
      <div class="foafos-home-body"></div>`;
    const body = home.querySelector('.foafos-home-body');
    const find = home.querySelector('.foafos-home-search input');
    // What an app does, with Open and Pin: a long press on a touch screen (where hover never comes),
    // a right-click, or the menu key. Escape or Close puts it away and goes back to the app.
    const CAP_WORDS = {
      'pod:read': (a) => a.wholePod ? 'see every file in your pod' : 'read its own folder in your pod',
      'pod:write': (a) => a.wholePod ? 'change and delete any file in your pod' : 'save to its own folder in your pod',
      storage: () => 'keep its settings on this device',
      secrets: () => 'use keys you give it, without reading them back',
      audio: () => 'play sound',
      input: () => 'read the on-screen pad and game controllers',
      shell: () => 'act on the shell: windows and apps',
      'git:write': () => 'commit to a git repository you choose',
      'story:launch': () => 'start stories', 'story:link': () => 'link into stories', 'story:navigate': () => 'move through a story',
      'story:observe': () => 'follow what happens in a story', 'story:steer': () => 'change where a story goes',
      'vars:read': () => 'read story values', 'vars:write': () => 'change story values',
      'app:companion': () => 'open the apps it names beside itself (a face for a line)',
    };
    // A widget (app.run) is a sandboxed toy with nothing granted; an app's list comes from its manifest.
    const capWords = (app) => {
      if (app.run) return [];
      if (!Array.isArray(app.capabilities)) return null;
      return [...new Set(app.capabilities.map((c) => CAP_WORDS[c]?.(app) || `hold "${c}"`))];
    };
    const showSheet = (app, b) => {
      home.querySelector('.foafos-app-sheet')?.remove();
      const sheet = document.createElement('div');
      sheet.className = 'foafos-app-sheet';
      sheet.setAttribute('role', 'dialog');
      sheet.setAttribute('aria-label', `About ${app.name}`);
      sheet.innerHTML = `<div class="sheet-head"><span class="ico" aria-hidden="true"></span><h3></h3></div><p></p>
        <div class="sheet-acts"><button type="button" class="fp-btn fp-primary" data-act="open">Open</button><button type="button" class="fp-btn" data-act="pin" hidden></button><button type="button" class="fp-btn" data-act="earlier" hidden>Move earlier</button><button type="button" class="fp-btn" data-act="later" hidden>Move later</button><button type="button" class="fp-btn" data-act="quit" hidden></button><button type="button" class="fp-btn" data-act="close">Close</button></div>`;
      sheet.querySelector('.ico').textContent = app.icon || '';
      sheet.querySelector('h3').textContent = app.name;
      sheet.querySelector('p').textContent = app.desc || 'No description yet.';
      // What it may do, in plain words, as a phone's App info lists permissions: from its manifest.
      const may = capWords(app);
      if (may) {
        const box = document.createElement('div');
        box.className = 'sheet-caps';
        const h4 = document.createElement('h4'); h4.textContent = may.length ? 'It may' : 'It may do nothing outside its window';
        box.appendChild(h4);
        if (may.length) { const ul = document.createElement('ul'); for (const w of may) { const li = document.createElement('li'); li.textContent = w; ul.appendChild(li); } box.appendChild(ul); }
        sheet.querySelector('p').after(box);
      }
      const pin = b.parentElement?.querySelector('.foafos-app-pin');
      const pinB = sheet.querySelector('[data-act="pin"]');
      if (pin) { pinB.hidden = false; pinB.textContent = pin.classList.contains('on') ? 'Unpin' : 'Pin'; }
      const order = pinnedIds(), at = order.indexOf(app.id);
      if (at >= 0) { sheet.querySelector('[data-act="earlier"]').hidden = at === 0; sheet.querySelector('[data-act="later"]').hidden = at === order.length - 1; }
      // An app that is open can have all its windows closed from here, as a dock's Quit does.
      const its = () => [...document.querySelectorAll('.foafos-window[data-opened-as]')].filter((w) => w.dataset.openedAs === app.id);
      const quitB = sheet.querySelector('[data-act="quit"]');
      const n = its().length;
      if (n) { quitB.hidden = false; quitB.textContent = n === 1 ? 'Close its window' : `Close its ${n} windows`; }
      const close = () => { sheet.remove(); b.focus(); };
      sheet.addEventListener('click', (e) => {
        const act = e.target.closest('button')?.dataset.act;
        if (act === 'open') { sheet.remove(); b._sheet = false; b.click(); }
        else if (act === 'pin') { sheet.remove(); pin?.click(); }
        else if (act === 'earlier' || act === 'later') { sheet.remove(); reorderPin(app.id, act === 'earlier' ? -1 : 1); }
        else if (act === 'quit') {
          for (const w of its()) w.querySelector('.foafos-window-close')?.click();
          close();
          // The dot goes once the windows have gone (a window may ask first, and stay).
          setTimeout(() => {
            if (its().length) return;
            for (const x of home.querySelectorAll(`.foafos-app[data-app="${CSS.escape(app.id)}"]`)) {
              x.classList.remove('running');
              x.setAttribute('aria-label', x.getAttribute('aria-label').replace(`${app.name}, open`, app.name));
            }
          }, 300);
        }
        else if (act === 'close') close();
      });
      sheet.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
      home.appendChild(sheet);
      closeOnBack(sheet, close);
      sheet.querySelector('button').focus();
    };
    const offerSheet = (app, b) => {
      let timer = 0, at = null;
      b.addEventListener('contextmenu', (e) => { e.preventDefault(); clearTimeout(timer); if (!home.querySelector('.foafos-app-sheet')) showSheet(app, b); });
      b.addEventListener('pointerdown', (e) => {
        b._sheet = false;
        if (e.pointerType === 'mouse') return;
        at = { x: e.clientX, y: e.clientY };
        timer = setTimeout(() => { b._sheet = true; showSheet(app, b); }, 500);
      });
      b.addEventListener('pointermove', (e) => { if (at && Math.hypot(e.clientX - at.x, e.clientY - at.y) > 10) clearTimeout(timer); });
      for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => clearTimeout(timer));
      // The click that ends a long press is not a launch.
      b.addEventListener('click', (e) => { if (b._sheet) { b._sheet = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    };
    const reorderPin = (id, step) => {
      if (!movePin(id, step)) return;
      home.remove();
      const again = openHome();
      again?.querySelector(`details[data-folder="pinned"] .foafos-app[data-app="${CSS.escape(id)}"]`)?.focus();
    };
    home.addEventListener('keydown', (e) => {
      const b = e.target.closest?.('details[data-folder="pinned"] .foafos-app');
      if (!b || !e.altKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      e.preventDefault(); e.stopPropagation();
      reorderPin(b.dataset.app, e.key === 'ArrowLeft' ? -1 : 1);
    }, true);
    // Which apps are open now: a dot under each, as on a dock, so you can tell a launch from a switch.
    const running = new Set([
      ...[...document.querySelectorAll('.foafos-window[data-opened-as]')].map((w) => w.dataset.openedAs),
      ...[...apps.nodes.values()].map((n) => n.appId),
    ]);
    // Folders, as in a Start menu: which are open is kept, so it scales past one screen.
    const OPEN_KEY = 'foafos.apps.open';
    let restoredAt = -1e9;
    let openFolders = ['pinned', 'recent', 'essentials'];
    // Kept as { open, known }: a folder that did not exist when the choice was kept (Recent, at
    // first) takes the default rather than counting as closed. An older plain list still reads.
    const DEFAULT_OPEN = openFolders;
    let knownFolders = null;
    try {
      const kept = JSON.parse(localStorage.getItem(OPEN_KEY));
      if (Array.isArray(kept)) openFolders = kept;
      else if (kept?.open) { openFolders = kept.open; knownFolders = kept.known || null; }
    } catch { /* the default */ }
    const startsOpen = (id) => (knownFolders && !knownFolders.includes(id) ? DEFAULT_OPEN.includes(id) : openFolders.includes(id));

    // Only what this INSTALLATION offers. The picker used to list every
    // app in the registry regardless of root, so an office installation
    // showed games it would then refuse to launch — an icon you can
    // press that does nothing is worse than no icon.
    // What Foafos itself runs on comes first, in one place, and is not repeated below.
    const ESSENTIALS = ['system', 'chat', 'files', 'backstage', 'activity'];
    const essentials = ESSENTIALS.map(appById).filter((a) => a && rootOffers(ROOT, a.id));
    // A widget is pinned by its id ("widget-tally") and opened as from the Widgets folder.
    const widgetEntry = (w) => { const [icon, ...name] = w.title.split(' '); return { id: `widget-${w.key}`, icon, name: name.join(' '), desc: w.desc || 'A small sandboxed widget', run: () => openWidgetWindow(w) }; };
    const pinnedEntry = (id) => {
      if (id.startsWith('widget-')) { const w = WIDGET_CATALOG.find((x) => `widget-${x.key}` === id); return w ? widgetEntry(w) : null; }
      const a = appById(id);
      return a && rootOffers(ROOT, a.id) ? a : null;
    };
    const pinned = pinnedIds().map(pinnedEntry).filter(Boolean);
    // Recent holds widgets too ("widget-tally"), opened as from the Widgets folder.
    let recent = [];
    try { recent = (JSON.parse(localStorage.getItem(RECENT_KEY)) || []).map(pinnedEntry).filter((a) => a && a.surface !== 'chrome'); } catch { /* none yet */ }
    const groups = [...(pinned.length ? [{ id: 'pinned', label: 'Pinned', icon: '📌', apps: pinned }] : []),
      ...(recent.length ? [{ id: 'recent', label: 'Recent', icon: '🕘', apps: recent }] : []),
      { id: 'essentials', label: 'Essentials', icon: '⭐', apps: essentials },
      ...appsByFamily().map((f) => ({ ...f, apps: f.apps.filter((a) => !ESSENTIALS.includes(a.id)) })),
      { id: 'widgets', label: 'Widgets', icon: '🧩', apps: WIDGET_CATALOG.map(widgetEntry) }];
    for (const fam of groups) {
      // An app whose manifest says `"listed": false` (a test fixture) opens by id, not from here.
      const offered = fam.apps.filter(a => a.listed !== false && (a.run || rootOffers(ROOT, a.id)));
      if (!offered.length) continue;
      const sec = document.createElement('section');
      const folder = document.createElement('details');
      folder.dataset.folder = fam.id;
      folder.open = startsOpen(fam.id);
      if (folder.open && !openFolders.includes(fam.id)) openFolders.push(fam.id);
      folder.innerHTML = `<summary><h3>${fam.icon} ${fam.label}</h3><span class="foafos-folder-count">${offered.length}</span></summary>`;
      folder.addEventListener('toggle', () => {
        // A search opens folders, and clearing it puts them back; neither is a choice to keep.
        if (find.value || performance.now() - restoredAt < 100) return;
        openFolders = [...body.querySelectorAll('details[open]')].map((d) => d.dataset.folder);
        const known = [...body.querySelectorAll('details')].map((d) => d.dataset.folder);
        try { localStorage.setItem(OPEN_KEY, JSON.stringify({ open: openFolders, known })); } catch { /* for this visit */ }
      });
      sec.appendChild(folder);
      const grid = document.createElement('div');
      grid.className = 'foafos-app-grid';
      grid.setAttribute('role', 'list');
      for (const app of offered) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'foafos-app';
        b.setAttribute('role', 'listitem');
        b.dataset.app = app.id;
        b.innerHTML = `<span class="ico" aria-hidden="true">${app.icon}</span><span class="nm"></span><span class="ds" aria-hidden="true"></span>`;
        b.querySelector('.nm').textContent = app.name;
        b.querySelector('.ds').textContent = app.desc || '';
        if (app.desc) b.title = app.desc;
        // Chrome is furniture, not a launch: there is one of it and the
        // press turns it off and on. A toggle that looks like a launcher
        // is a small lie, so it says which it is, and to a screen reader
        // as well as on screen.
        const isChrome = app.surface === 'chrome';
        const chromeOn = isChrome && FoafOS.chrome.isMounted(app.id);
        if (isChrome) {
          b.classList.add('chrome-toggle');
          b.setAttribute('aria-pressed', String(chromeOn));
          b.classList.toggle('on', chromeOn);
        }
        const isOpen = !isChrome && running.has(app.id);
        b.classList.toggle('running', isOpen);
        b.setAttribute('aria-label',
          `${app.name}${isOpen ? ', open' : ''}${app.desc ? ` — ${app.desc}` : ''}${isChrome ? (chromeOn ? ', on' : ', off') : ''}`);
        b.addEventListener('click', () => {
          if (app.run) { noteRecent(app.id); app.run(); home.remove(); return; }
          noteRecent(app.id);
          launchApp(app.id);
          // A toggle that closes the panel it lives in cannot be pressed
          // twice; a launcher that leaves it open buries the thing it
          // just opened.
          if (isChrome) { home.remove(); openHome(); } else { home.remove(); }
        });
        // The pin sits beside the app's button (a button cannot hold another): ☆ to pin, ★ to unpin.
        const cell = document.createElement('div');
        cell.className = 'foafos-app-cell';
        cell.setAttribute('role', 'listitem');
        b.removeAttribute('role');
        cell.appendChild(b);
        if (!isChrome) {
          const isPinned = pinnedIds().includes(app.id);
          const pin = document.createElement('button');
          pin.type = 'button';
          pin.className = `foafos-app-pin${isPinned ? ' on' : ''}`;
          pin.textContent = isPinned ? '★' : '☆';
          pin.setAttribute('aria-pressed', String(isPinned));
          pin.setAttribute('aria-label', `${isPinned ? 'Unpin' : 'Pin'} ${app.name}`);
          pin.addEventListener('click', (e) => {
            e.stopPropagation();
            togglePin(app.id);
            home.remove();
            const again = openHome();
            again?.querySelector(`.foafos-app-cell .foafos-app[data-app="${CSS.escape(app.id)}"] + .foafos-app-pin`)?.focus();
          });
          cell.appendChild(pin);
        }
        offerSheet(app, b);
        grid.appendChild(cell);
      }
      folder.appendChild(grid);
      body.appendChild(sec);
    }
    const matches = () => [...body.querySelectorAll('.foafos-app')].filter((b) => !b.hidden);
    find.addEventListener('input', () => {
      const q = find.value.trim().toLowerCase();
      restoredAt = performance.now();
      // Every word must appear, in any order. An app that is also in Recent is listed once.
      const words = q.split(/\s+/).filter(Boolean);
      const seen = new Set();
      for (const sec of body.querySelectorAll('section')) {
        const folder = sec.querySelector('details');
        // A folder's name finds what is in it: "widget" lists the widgets, "games" the games.
        const folderName = (folder.querySelector('summary h3')?.textContent || '').toLowerCase();
        let any = false;
        for (const b of sec.querySelectorAll('.foafos-app')) {
          const label = `${b.getAttribute('aria-label') || ''} ${folderName}`.toLowerCase();
          b.hidden = !!q && (!words.every((w) => label.includes(w)) || seen.has(b.dataset.app));
          if (q && !b.hidden) seen.add(b.dataset.app);
          any ||= !b.hidden;
        }
        sec.hidden = !any;
        folder.open = q ? any : openFolders.includes(folder.dataset.folder);
        // The count says how many match while searching, and how many there are otherwise.
        const count = sec.querySelector('.foafos-folder-count');
        if (count) count.textContent = String([...sec.querySelectorAll('.foafos-app')].filter((b) => !b.hidden).length);
      }
      home.querySelector('.foafos-home-none').hidden = matches().length > 0;
      // The best match is marked, and Enter opens it, as a desktop's search does: a name that starts
      // with what was typed, then a name with every word in it, then the rest in the order shown.
      const rank = (b) => {
        const name = (b.querySelector('.nm')?.textContent || '').toLowerCase();
        return name.startsWith(q) ? 3 : name.split(/\s+/).some((w) => w.startsWith(words[0] || '')) && words.every((w) => name.includes(w)) ? 2 : 1;
      };
      let top = null;
      for (const b of matches()) if (q && (!top || rank(b) > rank(top))) top = b;
      for (const b of body.querySelectorAll('.foafos-top-hit')) b.classList.remove('foafos-top-hit');
      top?.classList.add('foafos-top-hit');
      // While searching, results are a list that says what each one does (hover never comes on a phone).
      home.classList.toggle('searching', !!q);
    });
    // Search the files too, as a Start menu offers: a row that hands what was typed to Files, which
    // searches with its own access. The shell reads nothing from the pod itself.
    const fileRow = document.createElement('div');
    fileRow.className = 'foafos-home-files';
    fileRow.hidden = true;
    fileRow.innerHTML = '<button type="button" class="foafos-file-search"><span class="ico" aria-hidden="true">🔎</span><span class="nm"></span><span class="ds">Search all folders in Files</span></button>';
    const fileBtn = fileRow.querySelector('button');
    fileBtn.addEventListener('click', () => { const q = find.value.trim(); home.remove(); searchInFiles(q); });
    body.appendChild(fileRow);
    find.addEventListener('input', () => {
      const q = find.value.trim();
      fileRow.hidden = q.length < 2 || !appById('files') || !rootOffers(ROOT, 'files');
      fileBtn.querySelector('.nm').textContent = `Search files for “${q}”`;
      fileBtn.setAttribute('aria-label', `Search files for ${q}`);
    });
    find.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); (body.querySelector('.foafos-top-hit:not([hidden])') || matches()[0])?.click(); }
      if (e.key === 'ArrowDown') { e.preventDefault(); (body.querySelector('.foafos-top-hit:not([hidden])') || matches().find((b) => b.closest('details')?.open !== false))?.focus(); }
    });
    // Arrow keys move between apps by where they sit on screen; Up from the top row goes back to search.
    body.addEventListener('keydown', (e) => {
      const at = e.target.closest?.('.foafos-app');
      if (!at || !/^Arrow/.test(e.key)) return;
      const shown = matches().filter((b) => b.closest('details')?.open !== false);   // a closed folder's apps are out of reach
      const i = shown.indexOf(at);
      if (i < 0) return;
      e.preventDefault();
      if (e.key === 'ArrowRight') { (shown[i + 1] || at).focus(); return; }
      if (e.key === 'ArrowLeft') { (shown[i - 1] || at).focus(); return; }
      const r0 = at.getBoundingClientRect(), dir = e.key === 'ArrowDown' ? 1 : -1;
      const rows = shown.map((b) => [b, b.getBoundingClientRect()]).filter(([, r]) => (dir > 0 ? r.top > r0.top + 2 : r.top < r0.top - 2));
      if (!rows.length) { if (dir < 0) find.focus(); return; }
      const rowTop = dir > 0 ? Math.min(...rows.map(([, r]) => r.top)) : Math.max(...rows.map(([, r]) => r.top));
      rows.filter(([, r]) => Math.abs(r.top - rowTop) < 2)
        .sort(([, a], [, b]) => Math.abs(a.left - r0.left) - Math.abs(b.left - r0.left))[0][0].focus();
    });
    home.querySelector('.foafos-overlay-close').addEventListener('click', () => home.remove());
    home.addEventListener('keydown', (e) => { if (e.key === 'Escape') home.remove(); });
    document.body.appendChild(home);
    closeOnBack(home, () => home.remove());
    // On a touch-only screen, focusing search raises the on-screen keyboard over the apps the
    // person came to see; there the panel takes focus (a screen reader still lands inside it)
    // and the keyboard comes when search is tapped. With a keyboard or mouse, search is ready.
    if (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) {
      home.tabIndex = -1;
      home.focus({ preventScroll: true });
    } else {
      find.focus();
    }
    bus.publish('ui.home', { summary: 'Apps opened' });
    return home;
  }
  FoafOS.openHome = openHome;

  // ── the service inventory ─────────────────────────────────────────
  // Some capabilities are not a flag on an app but a SERVICE the shell
  // provides and mediates — the window manager, audio, input. Others are
  // device powers the browser guards (camera, microphone, location, GPU,
  // cast) that nothing here brokers yet.
  //
  // Listing both, with honest status, is the point. A capability
  // vocabulary that quietly contains names nothing implements is how you
  // end up believing a boundary exists. `state` is one of:
  //   brokered      a real broker mediates it, per app
  //   shell         the shell owns it; apps ask via verbs, never directly
  //   unimplemented named in the vocabulary, nothing behind it yet
  const SERVICES = [
    { id: 'storage', label: 'Storage', state: 'brokered',
      provider: 'FoafStore', note: 'per-app namespace, quota, audit; local backend today' },
    { id: 'secrets', label: 'Secrets', state: 'brokered',
      provider: 'FoafSecrets', note: 'put and use, never get; sealed only with a session passphrase' },
    { id: 'ops', label: 'Brokered actions', state: 'brokered',
      provider: 'FoafOps', note: 'git.commit, s3.put, solid.put — the app names the outcome, the grant names the destination' },
    { id: 'vars', label: 'Story variables', state: 'brokered',
      provider: 'FoafVars', note: 'shared economy vs private, dreams read-only' },
    { id: 'audio', label: 'Audio', state: 'brokered',
      provider: 'FoafAudio', note: 'master level; reports what it cannot reach' },
    { id: 'input', label: 'Input', state: 'brokered',
      provider: 'FoafInput', note: 'pad + keyboard + gamepad, normalized' },
    { id: 'wm', label: 'Window manager', state: 'shell',
      provider: 'FinkWM', note: 'geometry is the shell\'s alone; apps get resized' },
    { id: 'announce', label: 'Announcements', state: 'shell',
      provider: 'foafos-announcer', note: 'pooled live region' },
    { id: 'geolocation', label: 'Location', state: 'unimplemented',
      provider: null, note: 'iframe allow= only; no broker, no prompt of ours' },
    { id: 'capture', label: 'Camera / microphone', state: 'unimplemented',
      provider: null, note: 'nothing requests or mediates getUserMedia' },
    { id: 'gpu', label: 'GPU', state: 'unimplemented',
      provider: null, note: 'WebGL/WebGPU go straight to the browser, unmediated' },
    { id: 'cast', label: 'Cast / external display', state: 'unimplemented',
      provider: null, note: 'no Presentation or Remote Playback wiring' },
  ];
  FoafOS.services = () => SERVICES.map(s => ({
    ...s,
    holders: (window.__foafAppRegistry || []).filter(
      a => (a.capabilities || []).includes(s.id)).map(a => a.id),
  }));

  // Say out loud which apps still run with ambient authority. The whole
  // point of naming `same-origin` as a capability instead of hard-coding
  // it into the launcher is that it can be COUNTED — a boundary nobody
  // can see is a boundary nobody maintains. Same reasoning as the volume
  // control's "X cannot be turned down".
  function refreshCaps() {
    const el = document.getElementById('foafos-caps-note');
    if (!el) return;
    const ambient = ambientApps();
    const unimplemented = SERVICES.filter(s => s.state === 'unimplemented').map(s => s.label);
    el.textContent = ambient.length
      ? `${ambient.length} app(s) run with ambient authority: ${ambient.map(a => a.name).join(', ')} — ` +
        `they reach the shell's own origin, so the brokers are advisory for them.`
      : 'Every app is sandboxed to an opaque origin; nothing has ambient authority.';
    // and be straight about the vocabulary that is only a vocabulary
    if (unimplemented.length) {
      el.textContent += ` No Foafos service yet for: ${unimplemented.join(', ')}. Apps get no camera, microphone or location: the sandbox blocks them unless a manifest declares location. GPU is open to every app.`;
    }
    // The narrative runtime is the host page, so a story's capability
    // list describes what it can do and constrains nothing. Saying so is
    // the difference between a known gap and a false sense of one.
    const unenforced = unenforcedApps();
    if (unenforced.length) {
      el.textContent += ` Stories run in the shell itself, so for ` +
        `${unenforced.map(a => a.name).join(', ')} the list below is a description, not a limit.`;
    }
    el.classList.toggle('error', ambient.length > 0);
  }
  FoafOS.refreshCaps = refreshCaps;
  refreshCaps();

  // ONE launch path, ONE class of thing. `surface` decides where an app is
  // drawn; `capabilities` decide what it may do. Those are independent —
  // being drawn in a window never granted authority, though it used to.
  // Every window an app opens is marked with the app, so closing it can be undone (Ctrl ; u)
  // whatever kind of window it is.
  function launchApp(id, opts = {}) {
    const r = openApp(id, opts);
    if (r instanceof Element && r.classList.contains('foafos-window') && !r.dataset.openedAs) r.dataset.openedAs = id;
    // What you open comes to the front, an app already open too (and on another workspace, it goes
    // there), unless the caller asked to stay put (opts.quiet).
    if (r instanceof Element && r.classList.contains('foafos-window') && !opts.quiet) FoafOS.raiseWindow(r);
    return r;
  }
  function openApp(id, opts = {}) {
    const app = appById(id);
    if (!app) return null;
    const caps = app.capabilities || [];
    // Chrome is furniture: there is only ever one of it, so launching it
    // TOGGLES rather than opening a second. (Everything below — the
    // attenuation check, the store grant — already happened for it at
    // boot, in mountChrome.)
    if (app.surface === 'chrome') {
      if (!rootOffers(ROOT, app.id)) {
        bus.publish('app.launch.refused', {
          summary: `${app.name} is not part of the ${ROOT.label} installation`,
          id, root: ROOT.id,
        });
        return null;
      }
      if (FoafOS.chrome.isMounted(id)) { unmountChrome(id); return null; }
      return mountChrome(app);
    }
    // Does this installation even offer it? A webtv root has no business
    // launching a spreadsheet, and the manifest is where that is said.
    if (!rootOffers(ROOT, app.id)) {
      bus.publish('app.launch.refused', {
        summary: `${app.name} is not part of the ${ROOT.label} installation`,
        id, root: ROOT.id,
      });
      return null;
    }
    // A launcher row that OPENS another app on given content (the Stories
    // row is the story runner on the table of contents).
    if (app.opens) return launchApp(app.opens, { ...opts, story: app.story });
    // ATTENUATION. The node is created under its parent (root unless a
    // spawning app said otherwise), and the tree refuses any capability
    // the parent does not itself hold. This is what makes handing out
    // `launch` safe: an app cannot mint a more powerful app than itself.
    // A SINGLE-INSTANCE app belongs to the installation, not to whoever
    // asked first: it hangs from the root, so closing the story that opened
    // the playlist does not close it for the other story.
    const parentId = (app.instances === 'single' ? null : opts.parentId) || FoafOS.rootNode?.id || null;
    // ONE OF IT for the whole installation (manifest `instances: "single"`,
    // docs/foafos-apps-20261022.md section 5). A second launch shows the
    // window that exists, as a web app's `launch_handler` `focus-existing`
    // does, and hands it the launch's action. A launch from a story
    // (`quiet`) does not raise it: the reader stays in the story.
    if (app.instances === 'single') {
      const existing = [...apps.nodes.values()].find((n) => n.appId === app.id);
      if (existing) {
        if (opts.action) deliverAction(existing.id, app, opts);
        if (!opts.quiet) focusNode(existing);
        return document.querySelector(`.foafos-window[data-instance="${existing.id}"]`);
      }
    }
    // A STAGE app's node is made once, by the game handler, when its guest
    // registers (minigame.instance). Spawning here as well gave every
    // picker launch two rows, and the second one outlived the game as a
    // ghost. So: check attenuation here, name the parent, start the guest.
    // A host-rendered game (gems) registers no guest, so its node is made
    // here and closed when the game reports completion.
    if (app.surface === 'stage') {
      const parentNode = apps.get(parentId);
      const excess = parentNode ? caps.filter((c) => !parentNode.capabilities.includes(c)) : [];
      if (excess.length) {
        bus.publish('app.launch.refused', {
          summary: `${app.name} refused: ${parentNode.label} does not hold ${excess.join(', ')}`,
          id, reason: 'attenuation', excess,
        });
        return null;
      }
      const game = app.game || app.id;
      bus.publish('app.launch', {
        summary: `Opening ${app.name}`, id, surface: app.surface, capabilities: caps, parentId,
      });
      if (app.inline) {
        // Closing from the switcher ends the game, and the game then reports
        // completion: stop listening first, so that report cannot close this
        // node a second time while its first close is still running.
        let off = null;
        const hostNode = apps.spawn({
          appId: app.id, parentId, capabilities: caps, label: app.name, surface: 'stage',
          onClose: () => {
            off?.();
            try { window.FinkMinigames?.endMinigame?.(); } catch (err) { /* gone */ }
          },
        });
        if (hostNode.refused) return null;
        off = bus.subscribe('minigame.complete', (e) => {
          if (e.data?.type !== game) return;
          off();
          if (apps.get(hostNode.id)) { apps.setOnClose(hostNode.id, null); apps.close(hostNode.id); }
        });
      } else {
        _pendingGameParent = { type: game, parentNodeId: parentId };
      }
      window.FinkMinigames?.startMinigame(game, 'normal');
      return null;
    }
    const node = apps.spawn({
      appId: app.id, parentId, capabilities: caps,
      label: app.name, surface: app.surface,
    });
    if (node.refused) {
      bus.publish('app.launch.refused', {
        summary: node.summary || `${app.name} refused: ${node.reason}`,
        id, reason: node.reason, excess: node.excess,
      });
      return null;
    }
    bus.publish('app.launch', {
      summary: `Opening ${app.name}`, id, surface: app.surface,
      capabilities: node.capabilities, instance: node.id, parentId,
    });
    // Storage and secrets grants follow the tree (syncBrokerGrants): this
    // node's spawn granted them and the close of the app's last node
    // revokes them. They stay SEPARATE capabilities, so an app that may
    // keep preferences does not thereby get to keep credentials.
    // Verb grants are TWO conditions, both required. The app tree must have
    // granted the capability (so attenuation still bounds it — a child
    // cannot be aimed at a repo its parent may not write), AND a scope must
    // have been configured saying where it points. Either alone is refused:
    // an unaimed verb must not act, and a configured scope for a capability
    // the tree denied must not resurrect it.
    aimVerbsFor(app.id, node.capabilities || caps);

    switch (app.surface) {
      case 'panel':
        // Shell-native: drawn by the shell, so there is no frame and no
        // boundary. Kept in one registry for discovery, not for security.
        if (app.panel === 'maker') return openMaker();
        if (app.panel === 'logger') return openLogger();
        if (app.panel === 'activity') return FoafOS.openActivity();
        if (app.panel === 'publishing') return openPublishing();
        if (app.panel === 'system') return FoafOS.openSystem();
        if (app.panel === 'chat') return openChat();
        if (app.panel === 'backstage') return openBackstage();
        return null;
      case 'window':
      default: {
        // Size to the screen, not to a constant. 380×460 was tuned for a
        // phone; on a 1280×800 desktop it floated a keyhole in a sea of
        // black — edot at postcard size in an installation whose point is
        // writing documents. Apps get ~55vw × ~72vh, bounded so a phone
        // still gets the compact float (which auto-maximizes anyway) and a
        // huge monitor is not wallpapered edge to edge.
        const appW = Math.min(720, Math.max(380, Math.round(window.innerWidth * 0.55)));
        const appH = Math.min(680, Math.max(460, Math.round(window.innerHeight * 0.72)));
        // A DOCUMENT names this instance's store (`opts.doc`, a root's boot
        // entry `{ id, doc }`): three Data windows on three documents keep
        // three stores, where three plain launches would share one.
        const doc = /^[a-z0-9][a-z0-9-]{0,31}$/.test(String(opts.doc || '')) ? String(opts.doc) : null;
        const win = makeWindow(`${app.icon} ${app.name}${doc ? `: ${doc}` : ''}`, appW, appH);
        win.dataset.appId = app.id;   // lets CSS treat the story window as a place, not a window
        if (doc) win.dataset.doc = doc;
        // Opened by a story's request (`then=go`): behind the other windows,
        // so the reader stays in the story (input focus rule, design §10).
        if (opts.quiet) win.style.zIndex = 2610;
        if (opts.story) win.dataset.story = opts.story;   // app.hello hands it to the runner
        const frame = document.createElement('iframe');
        frame.title = app.name;
        frame.setAttribute('sandbox', sandboxFor(app));
        // Permissions-Policy delegation. A sandboxed frame has an opaque
        // origin, which is NOT `self`, so any feature default-scoped to self
        // — autoplay, geolocation — is DENIED inside it unless the parent
        // grants it here. A media app whose iframe lacks `autoplay` can
        // register a MediaSession and look like it is playing while the OS
        // (iOS especially) keeps it silent, so every `audio` app gets it.
        const allow = [];
        if (caps.includes('geolocation')) allow.push('geolocation');
        if (caps.includes('audio')) allow.push('autoplay');
        if (allow.length) frame.allow = allow.join('; ');
        frame.style.cssText = 'flex:1;width:100%;border:0;min-height:0;';
        // src AFTER sandbox/allow — a frame that starts loading before its
        // sandbox is set would run its first script under the wrong rules.
        frame.src = app.url;
        win.appendChild(frame);
        document.body.appendChild(win);
        governAppFrame(frame, app, win, node);
        // Closing the node takes the window with it — and because close
        // cascades, closing whatever spawned this closes it too.
        // Ask for the playthrough before the frame goes. The window closes
        // immediately from the player's point of view — only the frame's
        // removal waits, and only for the bounded ask. Doing it the other
        // way round posts into a destroyed browsing context and every
        // round-trip comes back empty, which is exactly how the minigame
        // snapshot shipped broken the first time (spec §5.5.4).
        apps.setOnClose(node.id, () => {
          const ask = frame.__foafSnapshot;
          win.style.pointerEvents = 'none';
          if (!ask) { win.remove(); return; }
          ask().then(({ state, late }) => {
            if (state !== undefined) {
              const res = saveAppSnapshot(app.id, state);
              bus.publish('app.snapshot', {
                summary: res.ok
                  ? `${app.name} kept its place${late ? ' (its last step: it did not answer in time)' : ''}`
                  : res.reason === 'declined' ? `${app.name} declined to save`
                  : `${app.name} could not keep its place (${res.reason})`,
                id: app.id, kept: res.ok, ...(late ? { late: true } : {}),
                ...(res.ok || res.reason === 'declined' ? {} : { reason: res.reason }),
              });
            }
            win.remove();
          }).catch(() => win.remove());
        });
        win.dataset.instance = node.id;
        if (opts.action) deliverAction(node.id, app, opts);
        return win;
      }
    }
  }
  FoafOS.launchApp = launchApp;

  // TILE the open windows in a grid, in the order they opened, on a screen
  // wide enough for it (a root's `boot.layout: 'tile'`). A narrow screen
  // keeps one maximized window at a time, and so does a maximized or
  // minimized window here.
  FoafOS.tileWindows = () => {
    if (window.innerWidth < 900) return false;
    const wins = [...document.querySelectorAll('.foafos-window')]
      .filter((w) => !w.classList.contains('maximized') && !w.classList.contains('minimized'));
    if (!wins.length) return false;
    const n = wins.length;
    const cols = Math.ceil(Math.sqrt(n));
    const rows = Math.ceil(n / cols);
    const top = 52, bottom = 70, gap = 8;
    const cw = (window.innerWidth - gap * (cols + 1)) / cols;
    const ch = (window.innerHeight - top - bottom - gap * (rows - 1)) / rows;
    wins.forEach((w, i) => {
      w.style.left = `${Math.round(gap + (i % cols) * (cw + gap))}px`;
      w.style.top = `${Math.round(top + Math.floor(i / cols) * (ch + gap))}px`;
      w.style.width = `${Math.round(cw)}px`;
      w.style.height = `${Math.round(ch)}px`;
    });
    return true;
  };

  // ACTIONS: a named operation handed to a running app (`queue` a track).
  // Held per node until the frame has had `app.init`, then posted; the app
  // reads them with `foafos.onAction`. Only names in the manifest's `actions`
  // pass: an asker can choose among what the app offers, nothing else.
  const heldActions = new Map();   // node id -> [{ action, args, from }]
  const initedNodes = new Set();
  function deliverAction(nodeId, app, opts) {
    const action = String(opts.action || '');
    if (!(app.actions || []).includes(action)) {
      bus.publish('app.action.refused', {
        summary: `${app.name} has no action "${action}"`, id: app.id, action,
      });
      return false;
    }
    const args = {};
    for (const [k, v] of Object.entries(opts.args || {})) args[String(k)] = String(v);
    const msg = { type: 'app.action', action, args, from: opts.from || null };
    bus.publish('app.action', {
      summary: `${opts.from?.label || 'someone'} → ${app.name}: ${action}`,
      id: app.id, action, args, from: opts.from || null,
    });
    if (!initedNodes.has(nodeId)) {
      if (!heldActions.has(nodeId)) heldActions.set(nodeId, []);
      heldActions.get(nodeId).push(msg);
      return true;
    }
    const frame = document.querySelector(`.foafos-window[data-instance="${nodeId}"] iframe`);
    try { frame?.contentWindow?.postMessage(msg, '*'); } catch (err) { /* closed */ }
    return true;
  }
  FoafOS.deliverAction = (id, action, args = {}, from = null) => {
    const node = [...apps.nodes.values()].find((n) => n.appId === id);
    return node ? deliverAction(node.id, appById(id), { action, args, from }) : false;
  };

  // One-tap deep link: `?app=<id>` opens an app straight after boot, so a
  // shareable URL can drop someone into the boxed Story Runner (or any app
  // the root offers) without hunting through the drawer. `rootOffers`/
  // attenuation still gate it — a link cannot open what the root withholds.
  try {
    const wanted = new URLSearchParams(location.search).get('app');
    // Pods moved into System; an old `?app=pods` link opens that tab.
    if (wanted) setTimeout(() => { try { if (wanted === 'pods') FoafOS.openSystem('pods'); else launchApp(wanted); } catch (e) { /* refused */ } }, 300);
  } catch (e) { /* no location */ }

  // The windows you had open come back after a reload, as a browser restores its tabs and a desktop
  // reopens an app's windows: the apps and widgets open now, kept on this device for this
  // installation, reopened in the order they were stacked, each at its kept place. Not when the
  // address names an app (?app=…): the link says what to open. Games and other stage apps, and
  // chrome, are not kept.
  const WINDOWS_KEY = `foafos.session.windows.${ROOT.id}`;
  const keepableWindow = (id) => (String(id).startsWith('widget-') ? WIDGET_CATALOG.some((w) => `widget-${w.key}` === id)
    : !!appById(id) && !['chrome', 'stage'].includes(appById(id).surface));
  const saveWindows = () => {
    // Each as its app, and "@n" when it is on workspace n (n > 1), so it goes back there.
    const ids = [...document.querySelectorAll('.foafos-window[data-opened-as]')]
      .sort((x, y) => Number(x.style.zIndex || 0) - Number(y.style.zIndex || 0))
      .filter((w) => keepableWindow(w.dataset.openedAs))
      .map((w) => (Number(w.dataset.ws || 1) > 1 ? `${w.dataset.openedAs}@${w.dataset.ws}` : w.dataset.openedAs)).slice(-12);
    try { localStorage.setItem(WINDOWS_KEY, JSON.stringify(ids)); } catch { /* not kept */ }
  };
  let windowsTimer = 0, restoringWindows = true;
  new MutationObserver(() => { if (restoringWindows) return; clearTimeout(windowsTimer); windowsTimer = setTimeout(saveWindows, 300); })
    .observe(document.body, { childList: true });
  addEventListener('pagehide', () => { if (!restoringWindows) saveWindows(); });
  let deepLinkedApp = false;
  try { deepLinkedApp = !!new URLSearchParams(location.search).get('app'); } catch { /* no location */ }
  setTimeout(() => {
    try {
      let saved = [];
      try { saved = JSON.parse(localStorage.getItem(WINDOWS_KEY)) || []; } catch { /* none */ }
      if (!deepLinkedApp) {
        // Windows the installation opened itself count against what was kept, so none is doubled.
        const have = {};
        for (const w of document.querySelectorAll('.foafos-window[data-opened-as]')) have[w.dataset.openedAs] = (have[w.dataset.openedAs] || 0) + 1;
        const placed = new Set();
        for (const entry of saved) {
          const [id, wsText] = String(entry).split('@');
          if (!keepableWindow(id)) continue;
          const ws = Math.max(1, Math.min(4, Number(wsText) || 1));
          let win = null;
          if (have[id] > 0) {
            have[id]--;
            win = [...document.querySelectorAll(`.foafos-window[data-opened-as="${CSS.escape(id)}"]`)].find((w) => !placed.has(w));
          } else {
            win = id.startsWith('widget-') ? FoafOS.openWidget(id.slice('widget-'.length)) : launchApp(id);
          }
          if (win) { placed.add(win); if (ws > 1) FoafOS.moveToWorkspace(win, ws, { quiet: true }); }
        }
        if (saved.length) bus.publish('wm.session', { summary: `reopened ${saved.length} window${saved.length === 1 ? '' : 's'}` });
      }
    } catch (e) { /* a window that would not reopen is left closed */ }
    restoringWindows = false;
    saveWindows();
  }, 700);

  // The sandbox an app gets, derived from its declared capabilities.
  //
  // `allow-scripts` alone yields an OPAQUE ORIGIN: no parent.document, no
  // shared storage, no reaching another app. That is the default and the
  // goal for everything.
  //
  // `same-origin` is the declared escape hatch for apps not yet moved off
  // ambient localStorage/indexedDB. It is genuinely dangerous — it puts
  // the app in the shell's own origin, where every broker becomes
  // advisory — so it is named in the registry, announced on the bus, and
  // listed in the drawer. It should trend to zero.
  function sandboxFor(app) {
    const caps = app.capabilities || [];
    const tokens = ['allow-scripts', 'allow-forms', 'allow-modals'];
    if (caps.includes('same-origin')) {
      tokens.push('allow-same-origin', 'allow-popups');
      bus.publish('sys.app.ambient', {
        summary: `${app.name} runs with ambient authority (same-origin)`,
        id: app.id, capabilities: caps,
      });
    }
    return tokens.join(' ');
  }
  FoafOS.sandboxFor = sandboxFor;

  // An app window is not a minigame, so none of FinkMinigames' guest
  // plumbing reaches it — and the first version of this shipped a
  // channel player the master volume could not touch. The same probe
  // applies: offer, listen, and register the app as governed or as
  // ungovernable depending on whether it answers.
  // ── capability USE ledger ────────────────────────────────────────────
  // "Granted" is a promise; "utilized" is a fact. Every brokered verb an
  // app actually exercises is tallied here, so the Running panel can show
  // requested / granted / USED side by side — the difference between an
  // app that could touch storage and one that has, four hundred times.
  const capUse = new Map();   // appId → { cap: count }
  FoafOS.capUse = (appId) => capUse.get(appId) || {};
  function tallyCap(appId, cap) {
    const u = capUse.get(appId) || {};
    u[cap] = (u[cap] || 0) + 1;
    capUse.set(appId, u);
  }

  // A foafos-lite app's menu of actions: a ⋯ button in its window bar, one row per action.
  function setLiteActions(win, items, choose) {
    const bar = win.querySelector('.foafos-window-bar');
    let btn = bar?.querySelector('.foafos-lite-menu');
    if (!items.length) { btn?.remove(); return; }
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'foafos-window-btn foafos-lite-menu';
      btn.textContent = '⋯';
      btn.setAttribute('aria-haspopup', 'menu');
      const controls = bar.querySelector('.foafos-window-controls');
      controls.insertBefore(btn, controls.firstChild);
      btn.title = 'Actions';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const open = win.querySelector('.foafos-lite-list');
        if (open) { open.remove(); return; }
        const list = document.createElement('div');
        list.className = 'foafos-lite-list';
        list.setAttribute('role', 'menu');
        for (const it of btn._items) {
          const row = document.createElement('button');
          row.type = 'button';
          row.setAttribute('role', it.checked === undefined ? 'menuitem' : 'menuitemcheckbox');
          if (it.checked !== undefined) row.setAttribute('aria-checked', String(it.checked));
          row.textContent = `${it.checked ? '✓ ' : ''}${it.label}`;
          row.addEventListener('click', () => { list.remove(); choose(it.id); });
          list.appendChild(row);
        }
        win.appendChild(list);
        list.querySelector('button')?.focus();
      });
    }
    btn._items = items;
    btn.setAttribute('aria-label', `${items.length} action${items.length === 1 ? '' : 's'}`);
  }

  function governAppFrame(frame, app, win, node) {
    const sinkId = `app:${app.id}:${win.dataset.wid}`;
    const caps = app.capabilities || [];
    // AUTHORITY IS THE NODE'S, asked at the moment of use. The registry row
    // says what the app REQUESTS; only the live node says what it HOLDS. A
    // closing window may still answer its snapshot request, and it holds
    // nothing while it does.
    const nodeId = node?.id || null;
    const holds = (cap) => !!nodeId && apps.can(nodeId, cap);
    // The store namespace: the app's, or the app's document's
    // (`<app>#<doc>`, which the store treats as the app's: same grant, same quota).
    const storeNs = win.dataset.doc ? `${app.id}#${win.dataset.doc}` : app.id;
    const refuseAtNode = (topic, cap, op, extra = {}) => {
      bus.publish(`${topic}.denied`, {
        summary: `${app.name} holds no ${cap} (${op})`, appId: app.id, op, node: nodeId, ...extra,
      });
      return { ok: false, reason: 'denied' };
    };
    // Only apps that make noise get a coverage placeholder. Listing
    // silent ones would drown the disclosure in spreadsheets.
    if (!app.silent) audio.register(sinkId, () => {}, { label: app.name, kind: 'uncontrollable' });

    // Window apps are bus citizens too — same scoped view, same wire
    // protocol as stage guests and <foafos-guest> widgets. A TV widget
    // is an app; it speaks in its own namespace and hears the shell
    // surfaces that shape it.
    // Recorded on the node, and the scoped bus is built from that record.
    const busGrants = apps.setScope(nodeId, 'bus', app.bus || {
      publish: [`app.${app.id}.*`],
      subscribe: ['wm.mode', 'wm.panes', 'audio.volume', 'ui.skin'],
    }) || { publish: [], subscribe: [] };
    const busName = `${app.id}#${win.dataset.wid}`;
    const scoped = scopeBus(bus, { name: busName, ...busGrants });
    scoped.subscribe('*', (e) => {
      if (e.source === `guest:${busName}`) return;
      try { frame.contentWindow?.postMessage({ type: 'bus-event', event: e }, '*'); }
      catch (err) { /* closed */ }
    });

    let bootTaken;                   // the boot story, if this window's launch took it
    // ── foafos-lite guests (docs/foafos-lite-contract.md) ─────────────
    // An app whose manifest declares `foafosLevel` speaks the guest contract through
    // @foafos/guest, not app-sdk.js. @foafos/host-lite answers it for the shell: at most level
    // 2 here (level 3's tools and bus are the full SDK's for now), storage in the app's own scope
    // of the shared pod (its pod grants, asked at each call), lifecycle from Task Manager's pause
    // and the window's close, the audio level, the frame's size, and its menu of actions; and at
    // level 3 its tools (in the shell's tool registry, FoafOS.tools, called under the same grants as
    // any app's) and the bus (it publishes as app.<id>.<topic>; it hears only granted topics).
    let lite = null, liteTools = null;
    if (Number.isInteger(app.foafosLevel)) {
      const rel = (k) => k.replace(/^app\/?/, '');
      const call = (verb, params) => pods.invoke(app.id, verb, params, { holder: nodeId });
      const podStore = {
        get: async (k) => { const r = await call('pod.get', { path: rel(k) }); if (r.ok) return { body: r.body, contentType: r.contentType, etag: r.etag }; if (r.status === 404) return undefined; throw new Error(r.reason); },
        put: async (k, v) => { const r = await call('pod.put', { path: rel(k), body: v.body, contentType: v.contentType }); if (!r.ok) throw new Error(r.reason); return { etag: r.etag }; },
        delete: async (k) => { const r = await call('pod.delete', { path: rel(k) }); if (!r.ok && r.status !== 404) throw new Error(r.reason); },
        keys: async () => [],
        list: async (prefix) => { const r = await call('pod.list', { path: rel(prefix) }); if (r.ok) return r.items; if (r.status === 404) return []; throw new Error(r.reason); },
      };
      const canStore = holds('pod:read') && holds('pod:write');
      lite = hostApp(frame, {
        offer: Math.max(0, Math.min(app.foafosLevel, canStore ? 3 : 1)), folder: 'app', store: canStore ? podStore : null, window,
        topics: (busGrants.subscribe || []).filter((t) => !t.includes('*')),
        onTools: (items) => {
          liteTools ??= appTools.attach({ id: app.id, label: app.name, source: frame.contentWindow, alive: () => frame.isConnected,
            post: (m) => {
              if (m.type !== 'webmcp.call') return;
              lite.callTool(m.name, m.args).then((r) => appTools.receive(liteTools, { type: 'webmcp.result', id: m.id, ok: r.ok, value: r.result ?? null, error: r.error }));
            } });
          if (liteTools) appTools.receive(liteTools, { type: 'webmcp.tools', api: null, tools: items });
        },
        onPublish: (topic, data) => scoped.publish(`app.${app.id}.${topic}`, data),
        audio: { level: audio.volume ?? 1, muted: !!audio.muted },
        onHello: (h) => bus.publish('sys.guest.lite', { summary: `${app.name} speaks foafos-lite, asks level ${h.level}`, id: app.id, asked: h.level }),
        onActions: (items) => setLiteActions(win, items, (id) => lite.action(id)),
      });
      win._liteHost = lite;
      scoped.subscribe('*', (e) => lite.emit(e.topic, e.data));
      audio.register(sinkId, (level) => lite.audio(level, audio.muted), { label: app.name, kind: 'app' });
      new ResizeObserver(() => lite.viewport()).observe(frame);
    }

    const onMsg = (e) => {
      if (e.source !== frame.contentWindow) return;      // provenance, always
      const d = e.data;
      if (!d || typeof d.type !== 'string') return;
      if (d.fl !== undefined) return;                    // the guest contract: host-lite answers it

      // ── the app protocol ──────────────────────────────────────────
      // An app that loads app-sdk.js says hello; we answer with its id,
      // its capabilities and its whole stored keyspace, so its
      // synchronous localStorage shim is warm before its first line runs.
      if (d.type === 'app.hello') {
        // the page's `?story=` reached foafos-boot.js, which made it the boot story; the address is not read again
        // here, because it now follows the reading (it names the story being read). Taken once per window.
        if (bootTaken === undefined) {
          bootTaken = !win.dataset.story && !app.story && (app.capabilities || []).includes('story:link') ? takeBootStory() : null;
        }
        const bootStory = win.dataset.story || app.story || bootTaken || null;
        const snapshot = holds('storage') ? store.snapshot(storeNs)
          : (refuseAtNode('store', 'storage', 'snapshot'), null);
        try {
          frame.contentWindow?.postMessage({
            type: 'app.init', appId: app.id, capabilities: [...(apps.get(nodeId)?.capabilities || [])],
            store: snapshot || {},
            config: {
              surface: app.surface, name: app.name, bus: busGrants,
              // WHICH story, in precedence order:
              //   the launch's own story (a launcher row that `opens` the
              //   runner) → registry override → the BOOT story (the page's
              //   `?story=`, else the root's; for an app that holds
              //   story:link), but only when this launch IS the boot surface.
              // The last clause is one-shot and deliberate. Reading
              // DEFAULT_FINK_FILE unconditionally made every direct launch
              // of the runner open the table of contents instead of its own
              // demo — which silently changed e2e-storyrunner's fixture and
              // broke its `# BG:`/`# AUDIO:` legs. An app launched on its
              // own keeps its own default; only the boot path imposes the
              // installation's.
              story: bootStory,
              // the launch that opens the page's story: the runner starts it fresh and offers a saved reading
              boot: !!bootTaken,
              // The GLOBAL media base — outermost layer of the layered chain
              // (global → story BASEHREF → file-relative). A boxed story
              // cannot read fink-config.js, so the shell hands it over.
              mediaBase: window.FinkConfig?.DEFAULT_MEDIA_PATH || null,
              // The skin, from the FIRST paint. `ui.skin` is retained on the
              // bus but a scoped subscription does not replay it, so without
              // this the box wore its own colours until someone changed skin
              // — a flash of foreign panel on every boot.
              skin: document.documentElement.dataset.skin || null,
              skinTokens: FoafOS.skinTokens ? FoafOS.skinTokens() : null,
            },
          }, '*');
        } catch (err) { /* closed */ }
        // Actions asked before the frame could hear them go now, after init.
        if (nodeId) {
          initedNodes.add(nodeId);
          for (const msg of heldActions.get(nodeId) || []) {
            try { frame.contentWindow?.postMessage(msg, '*'); } catch (err) { /* closed */ }
          }
          heldActions.delete(nodeId);
        }
        bus.publish('sys.app.ready', {
          summary: `${app.name} speaks the app protocol`,
          id: app.id, capabilities: caps, storage: !!snapshot,
        });
        return;
      }
      // A narrative effect from a BOXED story runtime. The runtime has no
      // host reach, so a tag that must touch the shell arrives here as a
      // capability-checked request — "sandboxed all the way up." Each verb
      // maps to a `story:<x>` capability; the effect is performed by the
      // shell's own APIs, never by the app. Refusal is a named answer.
      if (d.type === 'story.request') {
        const reply = (payload) => {
          try { frame.contentWindow?.postMessage({ type: 'story.result', rid: d.rid, ...payload }, '*'); }
          catch (err) { /* closed */ }
        };
        const verb = String(d.verb || '');
        // story.vars splits by direction: reading the economy and spending
        // it are different authorities, so they map to different caps.
        const need = verb === 'story.vars'
          ? (d.detail?.op === 'write' ? 'vars:write' : 'vars:read')
          : { 'story.launch': 'story:launch', 'story.world': 'story:launch',
              // `# APP: <app> then=go action=…`: an action handed to a
              // single-instance app (the playlist); the story goes on.
              'story.app': 'story:launch',
              'story.link': 'story:link',
              // A session IS the runner's composition of one or more finks,
              // so it answers to the composition authority.
              'story.session': 'story:link',
              // Watching is its OWN authority. It is not implied by playing a
              // story, and a runner that only plays should not silently get it.
              'story.observe': 'story:observe',
              'story.navigate': 'story:navigate', 'story.audio': 'audio' }[verb];
        bus.publish('story.request', {
          summary: `${app.name}: ${verb}`, appId: app.id, verb, detail: d.detail,
        });
        if (!need) { reply({ ok: false, reason: 'unknown-verb' }); return; }
        if (!holds(need)) { reply({ ok: false, reason: 'denied' }); return; }
        // Keep the Running ⓘ "utilized" ledger truthful: a boxed runner's
        // narrative effects are a broker path like storage/secrets/verb/
        // audio, and must tally the same way (parked-work note, 2026-07-28).
        tallyCap(app.id, need);
        try {
          if (verb === 'story.app') {
            // Only a single-instance app takes then=go: the action goes to
            // the one instance, so two stories reach the same playlist. Only
            // a name in its manifest `actions` passes (deliverAction).
            const target = appById(String(d.detail?.app || ''));
            if (!target || !rootOffers(ROOT, target.id)) { reply({ ok: false, reason: 'unknown-app' }); return; }
            if (target.instances !== 'single') { reply({ ok: false, reason: 'not-single' }); return; }
            const action = String(d.detail?.action || 'open');
            if (!(target.actions || []).includes(action)) { reply({ ok: false, reason: 'unknown-action' }); return; }
            const runnerNodeId = win.dataset.instance || null;
            const label = currentSession(runnerNodeId)?.label || app.name;
            const out = launchApp(target.id, {
              action, args: d.detail?.args || {}, quiet: true,
              from: { appId: app.id, label },
            });
            reply(out ? { ok: true, app: target.id, action } : { ok: false, reason: 'refused' });
            return;
          }
          if (verb === 'story.launch') {
            const chk = stageLaunchCheck(app, win, d.detail?.game, d.detail?.session);
            if (!chk.ok) {
              reply({ ok: false, reason: chk.reason, ...(chk.excess ? { excess: chk.excess } : {}) });
              return;
            }
            // A TALE IS A STORY, NOT A GAME (`# APP: drift tale=<id>`). The row's
            // `tales` maps the id to a story file; the shell answers with that
            // story instead of a launch, and the runner opens it as a dream
            // (godeeper): the runner is the only story engine, and the tale's
            // own `# WORLD:` opens the app beside it. Its END surfaces back to
            // the tag. Only an id in the row passes: no path comes from the tag.
            const tale = d.detail?.args?.tale;
            if (chk.entry.tales && tale !== undefined) {
              const path = Object.hasOwn(chk.entry.tales, String(tale)) ? chk.entry.tales[String(tale)] : null;
              if (!path) {
                bus.publish('app.launch.refused', {
                  summary: `${app.name} asked ${chk.game} for the tale "${tale}", which its row does not list`,
                  reason: 'unknown-tale', appId: app.id, game: chk.game,
                });
                reply({ ok: false, reason: 'unknown-tale' });
                return;
              }
              bus.publish('app.launch.tale', {
                summary: `${app.name}: ${chk.game} tale=${tale} opens ${path} in the story runner`,
                appId: app.id, game: chk.game, tale, story: path,
              });
              reply({ ok: true, story: new URL(path, location.href).href, rel: 'godeeper' });
              return;
            }
            // The story's last lines, for the game's init (config.story.recent).
            const recent = Array.isArray(d.detail?.recent) ? d.detail.recent : [];
            if (window.FinkMinigames) {
              window.FinkMinigames.storyRecent = recent.slice(-8).map((t) => String(t).slice(0, 500)).filter(Boolean);
            }
            const { game, entry, parentNodeId } = chk;
            // Record the real instantiator so the game parents under THIS
            // runner's node, reflecting the true control/instantiation/
            // capability border in the tree.
            _pendingGameParent = { type: game, parentNodeId };
            // Remember WHO is waiting. A boxed story pauses on a
            // `# MINIGAME:` beat exactly as the host engine does, and the
            // shell must hand the result back to that frame — the story
            // cannot resume itself and the shell cannot reach into its
            // ink. Frame-scoped, so a second runner's game cannot resume
            // the first one's story.
            // Snapshot the economy so completion can forward only what THIS
            // game changed. Forwarding the whole mirror would hand a story
            // the private variables an earlier story's game had written —
            // read is already narrowed to the shared set, and the writeback
            // has to be narrowed the same way or it is the wider hole.
            _storyLauncher = { frame, appId: app.id, game, nodeId: parentNodeId,
                               before: FoafOS.storyVars.all() };
            // Claim the economy for the duration: every write this game
            // makes belongs to the boxed story that launched it.
            FoafOS.storyVars._own(app.id);
            const { host: hostArgs, app: appArgs, dropped } = launchArgs(entry, d.detail?.args);
            if (dropped.length) {
              bus.publish('app.launch.args.dropped', {
                summary: `${app.name} gave ${game} ${dropped.join(', ')}, which ${game} does not take: dropped`,
                appId: app.id, game, dropped,
              });
            }
            window.FinkMinigames?.startMinigame?.(game, hostArgs.mode || 'normal',
              hostArgs.controls || null, appArgs);
            // The runner asked for a game; the game needs the glass.
            yieldScreenTo(win);
            reply({ ok: true, launched: game, awaiting: 'minigame.complete' });
          } else if (verb === 'story.world') {
            // `# WORLD: <app>`: the same checks as a game, none of the pause.
            const runnerNodeId = win.dataset.instance || null;
            const op = String(d.detail?.op || '');
            const world = runnerNodeId ? storyWorlds.get(runnerNodeId) : null;
            if (op === 'open') {
              const chk = stageLaunchCheck(app, win, d.detail?.app, d.detail?.session);
              if (!chk.ok) {
                reply({ ok: false, reason: chk.reason, ...(chk.excess ? { excess: chk.excess } : {}) });
                return;
              }
              const reads = chk.entry.variables?.read || [];
              const alive = world && (!world.nodeId || apps.get(world.nodeId));
              if (alive && world.game === chk.game) {
                reply({ ok: true, op, world: chk.game, reused: true, reads });
                return;
              }
              if (alive && world.nodeId) apps.close(world.nodeId);
              const { host: hostArgs, app: appArgs, dropped } = launchArgs(chk.entry, d.detail?.args);
              if (dropped.length) {
                bus.publish('app.launch.args.dropped', {
                  summary: `${app.name} gave ${chk.game} ${dropped.join(', ')}, which ${chk.game} does not take: dropped`,
                  appId: app.id, game: chk.game, dropped,
                });
              }
              storyWorlds.set(runnerNodeId, { frame, win, appId: app.id, game: chk.game,
                                              nodeId: null, instId: null, reads, entry: chk.entry });
              _pendingGameParent = { type: chk.game, parentNodeId: chk.parentNodeId };
              _pendingWorld = { type: chk.game, runnerNodeId };
              // `world=1` is the host's word, not the story's: the page learns
              // it is a world and not a game with a story of its own.
              window.FinkMinigames?.startMinigame?.(chk.game, hostArgs.mode || 'normal',
                hostArgs.controls || null, { ...appArgs, world: '1' });
              win.classList.add('foafos-with-world');
              document.body.classList.add('foafos-world-on');
              // The stage opens full. On a phone the reader then could not
              // see the story, so a world starts split there; after that
              // the mode is the reader's (the FinkWM toolbar).
              if (window.matchMedia?.('(max-width: 700px)').matches) window.FinkWM?.setMode?.('split');
              bus.publish('story.world', {
                summary: `${app.name} opened ${chk.entry.name || chk.game} as the world beside its story`,
                appId: app.id, world: chk.game,
              });
              reply({ ok: true, op, world: chk.game, reads });
              return;
            }
            if (!world) { reply({ ok: false, reason: 'no-world' }); return; }
            if (op === 'beat') {
              const lines = Array.isArray(d.detail?.lines) ? d.detail.lines.slice(0, 200) : [];
              const ok = worldSend(world, { type: 'story-beat', lines,
                base: d.detail?.base ? String(d.detail.base) : null, replay: !!d.detail?.replay });
              reply({ ok, op, lines: lines.length });
            } else if (op === 'vars') {
              // Only what the world's registry row says it reads.
              let sent = 0;
              for (const [name, value] of Object.entries(d.detail?.values || {})) {
                if (!world.reads.includes(name)) continue;
                if (worldSend(world, { type: 'variable-changed', name, value })) sent += 1;
              }
              keeper.note(world.game, d.detail?.values || {});   // the row's keep list only
              reply({ ok: true, op, sent });
            } else if (op === 'close') {
              keeper.flush(world.game).catch(() => {});
              world.win?.querySelector('.foafos-keep')?.remove();
              storyWorlds.delete(runnerNodeId);
              win.classList.remove('foafos-with-world');
              document.body.classList.toggle('foafos-world-on', storyWorlds.size > 0);
              if (world.nodeId && apps.get(world.nodeId)) apps.close(world.nodeId);
              reply({ ok: true, op });
            } else {
              reply({ ok: false, reason: 'bad-params' });
            }
          } else if (verb === 'story.session') {
            // A PLAYTHROUGH ANNOUNCES ITSELF and the shell gives it a node
            // (level 2). The runner holds no authority to make one; it asks,
            // and gets back an opaque token. The node holds exactly the
            // runner's own grant — equal, never wider, which attenuation
            // allows and which is what makes the level-3 border beneath it
            // mean something.
            const runnerNodeId = win.dataset.instance || null;
            const runnerNode = runnerNodeId ? apps.get(runnerNodeId) : null;
            if (!runnerNode) { reply({ ok: false, reason: 'no-node' }); return; }
            const op = String(d.detail?.op || '');
            const rel = String(d.detail?.rel || 'replace').toLowerCase();
            if (!storySessions.has(runnerNode.id)) storySessions.set(runnerNode.id, []);
            const stack = storySessions.get(runnerNode.id);

            if (op === 'end') {
              // A named session ends that one; unnamed ends the innermost. A
              // peer is not on top of the stack, so "close the peer" has to be
              // sayable. The name must be one of THIS runner's own sessions:
              // the runner may end what it started and nothing else.
              const named = d.detail?.id ? String(d.detail.id) : null;
              const at = named ? stack.indexOf(named) : stack.length - 1;
              if (at < 0) { reply({ ok: false, reason: 'not-mine' }); return; }
              const [id] = stack.splice(at, 1);
              if (id) apps.close(id);
              wakeDreamer(runnerNode.id);
              reply({ ok: true, op, id: currentSession(runnerNode.id)?.id || null });
              return;
            }
            if (op !== 'start') { reply({ ok: false, reason: 'bad-params' }); return; }

            // Surfacing ENDS the inner playthrough; it does not start a new
            // one. The outer session is still there, mid-breath, and gets its
            // reader back — spawning a second node for it would count one
            // story twice and orphan whatever the first node held.
            if (rel === 'surface' || rel === 'goshallower') {
              const inner = stack.pop();
              if (inner) apps.close(inner);
              wakeDreamer(runnerNode.id);
              const back = currentSession(runnerNode.id);
              reply({ ok: true, op, rel, id: back?.id || null, label: back?.label || null });
              return;
            }
            // A plain link or a one-way link ends every playthrough it
            // replaces. A dream keeps the outer one alive — that is precisely
            // what makes it a dream rather than a jump. So does a PEER, and the
            // difference between them is what they are to each other: a dream
            // is inside its outer session and surfaces back into it, a peer
            // stands beside it and neither one contains the other.
            if (rel !== 'godeeper' && rel !== 'peer') {
              while (stack.length) { const id = stack.pop(); if (id) apps.close(id); }
            }
            const outer = currentSession(runnerNode.id);
            const node = apps.spawn({
              appId: 'story-session', parentId: runnerNode.id,
              capabilities: runnerNode.capabilities,
              label: sessionLabel(d.detail?.url), surface: 'story',
              dreamOf: rel === 'godeeper' && outer ? outer.id : null,
              peerOf: rel === 'peer' && outer ? outer.id : null,
            });
            if (node.refused) { reply({ ok: false, reason: node.reason || 'refused' }); return; }
            stack.push(node.id);
            // The goDeeper link was asked by the OUTER session, so the story.link
            // handler counted it there. The dream is this new session: move the
            // depth to it, and give the outer one its own depth back. Without
            // this the dream read depth 0 (its spends were allowed) and the
            // waking story stayed at depth 1 after surfacing (locked out).
            if (rel === 'godeeper' && outer) {
              const d = storyDepth.get(outer.id) || 0;
              storyDepth.set(node.id, d);
              storyDepth.set(outer.id, Math.max(0, d - 1));
              // The outer story DREAMS: its session node, and the apps it
              // opened, are suspended until the dream ends. The dream is a
              // child of the runner, not of the outer session, so it stays
              // awake. Owner, 2026-10-22, on "session nodes in the app tree,
              // with the outer story suspended": "Probably yes".
              if (!outer.suspended && FoafOS.setSubtreeSuspended) { FoafOS.setSubtreeSuspended(outer.id, true); dreamSuspended.add(outer.id); }
            }
            bus.publish('story.session', {
              summary: `story session "${node.label}" started`
                + (node.dreamOf ? ` inside "${outer.label}"` : '')
                + (node.peerOf ? ` beside "${outer.label}"` : ''),
              id: node.id, appId: app.id, rel, dreamOf: node.dreamOf || null,
              peerOf: node.peerOf || null, sessions: stack.length,
            });
            reply({ ok: true, op, rel, id: node.id, label: node.label });
          } else if (verb === 'story.observe') {
            const runnerNodeId = win.dataset.instance || null;
            const runnerNode = runnerNodeId ? apps.get(runnerNodeId) : null;
            if (!runnerNode) { reply({ ok: false, reason: 'no-node' }); return; }
            const op = String(d.detail?.op || 'start');
            if (op === 'stop') {
              storyWatch.delete(runnerNode.id);
              bus.publish('story.observe', {
                summary: `${app.name} stopped watching its subtree`,
                appId: app.id, watching: false,
              }, { retain: true });
              reply({ ok: true, op });
              return;
            }
            if (op !== 'start') { reply({ ok: false, reason: 'bad-params' }); return; }
            // The starting set is the runner and everything already beneath it,
            // so a watch begun mid-play does not miss the session and game that
            // are already open.
            const members = new Set([runnerNode.id,
              ...apps.descendants(runnerNode.id).map((n) => n.id)]);
            storyWatch.set(runnerNode.id, { frame, appId: app.id, members });
            // IN THE OPEN, and retained, so the drawer shows it to a person who
            // opens the panel later rather than only to whoever was looking.
            bus.publish('story.observe', {
              summary: `${app.name} is watching its own subtree (${members.size} node${members.size === 1 ? '' : 's'})`,
              appId: app.id, watching: true, nodes: members.size,
            }, { retain: true });
            reply({ ok: true, op, nodes: members.size });
          } else if (verb === 'story.navigate') {
            // NAVIGATION / DEEP LINKS (#779). The address bar belongs to the
            // HOST page — a boxed story cannot touch `location`, and that is
            // the containment working, not a gap. So the split mirrors the
            // dream stack: the runner owns the POSITION and reports it; the
            // shell owns the URL, the breadcrumb and history.
            //
            //   op:'position'  the reader moved — mint the two-part link,
            //                  put it in the address bar, feed the breadcrumb
            //   op:'resolve'   what does the URL currently ask for?
            //
            // Hashes come from FinkLinks, the one definition of the link
            // format (docs/fink-linking-spec); the runner mints the same.
            const nav = window.FinkLinks;
            if (!nav) { reply({ ok: false, reason: 'no-navigator' }); return; }
            const op = d.detail?.op || 'position';
            if (op === 'position') {
              const storyUrl = String(d.detail?.url || '');
              const knot = String(d.detail?.knot || '');
              if (!storyUrl) { reply({ ok: false, reason: 'bad-params' }); return; }
              (async () => {
                let linkId = null;
                try {
                  // The url hash is made from the story URL as a string, so
                  // one story must always be named the same way: a
                  // same-origin story by its path, whatever form the runner
                  // loaded it by. Else Forward to a place gives a new link.
                  let named = storyUrl;
                  try {
                    const su = new URL(storyUrl, location.href);
                    if (su.origin === location.origin) named = su.pathname;
                  } catch (e) { /* hash the string as sent */ }
                  linkId = knot ? await nav.generateFinkLinkId(named, knot)
                                : await nav.generateUrlHash(named);
                  // replaceState, not a hash assignment: a beat is not a
                  // history entry, or Back would walk the reader backwards
                  // one sentence at a time. Explicit `push` asks for one.
                  // The link carries its STORY too: a reader who followed
                  // `# FINK:` out of the table of contents is in another
                  // story, and a link with only the knot hash reopened the
                  // boot story and missed (the host engine kept a hash→url
                  // index instead). Same-origin paths only.
                  const q = new URLSearchParams(location.search);
                  try {
                    const su = new URL(storyUrl, location.href);
                    if (su.origin === location.origin) q.set('story', su.pathname);
                  } catch (e) { /* keep the address's own story */ }
                  const qs = q.toString().replace(/%2F/gi, '/');   // a path reads as one
                  const to = `${location.pathname}${qs ? `?${qs}` : ''}#${linkId}`;
                  // BACK MEANS SOMETHING: each knot the reader reaches is a
                  // history entry; more beats in the same knot replace it.
                  // While the runner carries out Back or Forward it sends
                  // `replace`: the places it passes on the way must not
                  // push, or the Forward entries would be cut off.
                  const here = (location.hash || '').slice(1);
                  const move = !d.detail?.replace && (d.detail?.push || (here && here !== linkId));
                  const entry = { fink: linkId, story: q.get('story') || null };
                  if (move) history.pushState(entry, '', to);
                  else history.replaceState(entry, '', to);
                } catch (e) { /* crypto unavailable — the story still plays */ }
                // The breadcrumb is shell furniture and reads nav.* facts;
                // the runner may not publish those topics, so translate.
                try {
                  if (window.FinkBreadcrumb) {
                    if (storyUrl !== _navSeen.get(app.id)) {
                      window.FinkBreadcrumb.setFinkUrl(storyUrl);
                      _navSeen.set(app.id, storyUrl);
                    }
                    if (knot) window.FinkBreadcrumb.recordKnot(knot);
                  }
                } catch (e) { /* furniture parked on this root */ }
                reply({ ok: true, link: linkId, url: storyUrl, knot: knot || null });
              })();
              return;
            }
            if (op === 'resolve') {
              const frag = (location.hash || '').slice(1);
              const parsed = nav.parseFinkLinkId ? nav.parseFinkLinkId(frag) : null;
              reply({ ok: true, hash: frag || null, parsed: parsed || null,
                      story: new URLSearchParams(location.search).get('story') || null });
              return;
            }
            reply({ ok: false, reason: 'bad-params', op });
          } else if (verb === 'story.vars') {
            // The shared economy, brokered (#779). A boxed story reads the
            // canonical values to seed its own ink VARs, and asks to write
            // them; FoafVars decides. `declares` lets the runner tell the
            // shell which names its compiled story actually binds, so
            // `vars.unbound` stays truthful for a story the shell cannot
            // read — without it every write to a real VAR would be
            // announced as writing into a void.
            const op = d.detail?.op || 'read';
            const actor = { kind: 'story', id: app.id,
                            grants: { read: SHARED_ECONOMY, write: SHARED_ECONOMY } };
            if (op === 'declares') {
              const names = Array.isArray(d.detail?.names) ? d.detail.names.map(String) : null;
              vars.setBound(names);
              // which names are the shared economy: the runner keeps the
              // mirror up to date for those, both ways
              reply({ ok: true, bound: names ? names.length : null, shared: SHARED_ECONOMY });
            } else if (op === 'read') {
              // Only the shared economy crosses the boundary. A story's
              // private variables are its own business and stay in the box.
              // filterReadable, NOT `visibleTo` — the latter does not exist,
              // so the call threw and the catch-all reported the useless
              // `reason: 'failed'`. Visible on screen the whole time as
              // "story.vars refused: failed" under Hampstead; a wrong method
              // name on an object is exactly the type error a broad catch
              // hides. Found here and in #787 independently, which is a
              // reason to narrow that catch rather than keep re-finding it.
              // A `kind:'story'` actor reads only the shared economy and
              // the host context: games also write their own names into
              // the mirror, and those belong to the story that launched
              // the game (it gets them in the game's `complete`).
              reply({ ok: true, values: vars.filterReadable(actor, FoafOS.storyVars.all()) });
            } else if (op === 'write') {
              // WHOSE DEPTH? The broker holds one number, and the read-only
              // rule has to be checked against the depth of the session
              // ASKING — not the depth of whichever session moved last. With
              // a peer open those are different sessions, so this is set here,
              // immediately before the check, rather than trusted from the bus.
              applyDepthFor(depthKeyFor(app, win, d.detail?.session));
              const name = String(d.detail?.name || '');
              if (!SHARED_ECONOMY.includes(name)) {
                // Refuse by NAME, not silently: a story trying to broker a
                // private variable has misunderstood the boundary, and
                // saying so is how it finds out.
                reply({ ok: false, reason: 'not-shared', name });
                return;
              }
              const wrote = vars.write(actor, name, d.detail?.value, FoafOS.storyVars._apply);
              // SAY WHY. `vars.write` returns a boolean, but it has already
              // published the reason on `vars.denied` — so a refusal used to
              // reach the story as the bare word "denied", which reads like a
              // capability failure and is not. It cost a confused half hour
              // reading a dream refusal as a missing grant. The broker's own
              // words go back to the asker.
              const why = wrote ? null
                : (vars.log?.[vars.log.length - 1]?.reason || 'denied');
              reply({ ok: wrote, name, value: FoafOS.storyVars.get(name), reason: why });
            } else {
              reply({ ok: false, reason: 'bad-params', op });
            }
          } else if (verb === 'story.audio') {
            // Audio is a HOST service — and this is the iOS fix. A
            // sandboxed frame has no gesture unlock, so `new Audio()`
            // inside the box is throttled/blocked on iOS. Playing through
            // FinkAudio (this document, gesture-unlocked, already governed
            // by the master volume) is both the correct capability model
            // and the thing that actually plays on a phone.
            const action = d.detail?.action || 'play';
            if (action === 'stop') { window.FinkAudio?.stop?.(); reply({ ok: true, action }); return; }
            // `# AUDIO: synth:<layer>` is PROCEDURAL sound, generated by
            // the host's FinkFoley — there is no file to fetch and no way
            // to build it inside the box. So it is a host service like any
            // other: the story names a layer, the shell makes the noise
            // under its own master volume. Previously the runner just said
            // "synth is host-only" and played nothing (#779).
            if (action === 'foley') {
              const layer = String(d.detail?.layer || '').trim();
              if (!layer) { reply({ ok: false, reason: 'bad-params' }); return; }
              if (!window.FinkFoley?.playFoley) { reply({ ok: false, reason: 'no-foley' }); return; }
              try { window.FinkFoley.playFoley(layer); } catch { reply({ ok: false, reason: 'failed' }); return; }
              reply({ ok: true, action, layer });
              return;
            }
            if (action === 'stop-foley') { window.FinkFoley?.stop?.(); reply({ ok: true, action }); return; }
            let base, target;
            try { base = new URL(frame.src); target = new URL(String(d.detail?.url || ''), base); }
            catch { reply({ ok: false, reason: 'bad-url' }); return; }
            if (target.origin !== base.origin) { reply({ ok: false, reason: 'cross-origin-blocked' }); return; }
            window.FinkAudio?.play?.(target.href, target.href);
            reply({ ok: true, url: target.href });
          } else {
            // link (# FINK: follow) / navigate. The shell AUTHORIZES the
            // destination; the boxed runner does the contained fetch+render.
            // POLICY v0 (pre-Phase-3): same-origin only. The trust graph —
            // tiers, # INTEGRITY: hashes, plural signals — decides the rest
            // in Phase 3; this is the gate it will slot into.
            let base, target;
            try { base = new URL(frame.src); target = new URL(String(d.detail?.url || ''), base); }
            catch { reply({ ok: false, reason: 'bad-url' }); return; }
            if (target.origin !== base.origin) { reply({ ok: false, reason: 'cross-origin-blocked' }); return; }
            // DREAM STACK (#779 / spec §3.4). Composition is the shell's
            // call, and so is the DEPTH — a story that could report its own
            // depth could claim 0 from inside a dream and switch off the
            // read-only rule on the shared economy. So the runner ASKS
            // ("goDeeper" / "goShallower" / "oneWay") and the shell counts.
            // The ink state itself stays in the box: the shell holds the
            // number, never the story's saved position.
            const rel = String(d.detail?.rel || '').toLowerCase();
            // KEYED BY SESSION, not by runner. It used to be the runner's app
            // id, which was one number for the whole engine — fine while a
            // runner played one story, and wrong the moment peering let two
            // sessions read at once: a peer that dreamed made the reader's own
            // story read-only, and surfacing from the peer's dream unlocked it
            // again. Depth is a property of a playthrough.
            //
            // The COUNT still belongs to the shell, for the same reason as
            // before: a story that could report its own depth could claim 0
            // from inside a dream and switch off the read-only rule.
            const depthKey = depthKeyFor(app, win, d.detail?.session);
            // MERGE IS NOT A JOURNEY. The destination still needs authorizing —
            // it is a fetch of content, and the same-origin gate above has
            // already had its say — but nothing about the reader's position
            // changes: no session starts or ends, the dream depth is untouched,
            // and `story.state` is not republished. A merge chunk has no front
            // door, so there is nowhere for the reader to have gone. Answering
            // here, before the depth arithmetic, is what makes that true: fall
            // through and `rel: 'merge'` would be treated as a plain replace
            // and reset the depth to 0 mid-dream.
            if (rel === 'merge') {
              const at = storyDepth.get(depthKey) || 0;
              bus.publish('story.compose', {
                summary: `merged content into the story: ${target.pathname.split('/').pop()}`,
                phase: 'loading', appId: app.id, session: depthKey, depth: at,
                rel: 'merge', url: target.href,
              });
              reply({ ok: true, url: target.href, depth: at, rel: 'merge' });
              return;
            }
            let depth = storyDepth.get(depthKey) || 0;
            if (rel === 'godeeper') {
              if (depth >= DREAM_CAP) {
                bus.publish('story.state', { summary: 'the dream refuses: too deep',
                  phase: 'fault', reason: 'depth-cap', depth });
                reply({ ok: false, reason: 'depth-cap', depth });
                return;
              }
              depth += 1;
            } else if (rel === 'goshallower' || rel === 'surface') {
              depth = Math.max(0, depth - 1);
            } else if (rel === 'oneway') {
              depth = 0;                       // the way back is burned
            }
            storyDepth.set(depthKey, depth);
            // The shell's own topic — the runner may not publish this, and
            // the broker's dream rule keys off it (vars.setDepth), so it
            // must come from here.
            bus.publish('story.state', {
              summary: depth ? `dream depth ${depth}` : 'surfaced',
              phase: 'loading', depth, appId: app.id, session: depthKey,
              rel: rel || 'replace',
            }, { retain: true });
            document.body.dataset.finkDepth = String(depth);
            reply({ ok: true, url: target.href, depth, rel: rel || 'replace' });
          }
        } catch (err) {
          reply({ ok: false, reason: 'failed' });
        }
        return;
      }
      // Writes are PROPOSALS. The broker checks the capability and the
      // quota, and refuses in the open — the app already applied it to
      // its own in-memory view, so a refusal is reported rather than
      // silently diverging.
      if (d.type === 'store.set' || d.type === 'store.remove' || d.type === 'store.clear') {
        tallyCap(app.id, 'storage');
        const r = !holds('storage') ? refuseAtNode('store', 'storage', d.type, { key: d.key })
                : d.type === 'store.set' ? store.set(storeNs, d.key, d.value)
                : d.type === 'store.remove' ? store.remove(storeNs, d.key)
                : store.clear(storeNs);
        if (!r.ok) {
          try {
            frame.contentWindow?.postMessage({ type: 'store.refused', op: d.type, key: d.key, reason: r.reason }, '*');
          } catch (err) { /* closed */ }
        }
        return;
      }

      // Secrets travel the same way — as PROPOSALS — but only one
      // direction. There is no `secrets.get`, and a guest that asks is
      // answered with the reason rather than ignored.
      if (d.type === 'secrets.put' || d.type === 'secrets.forget' || d.type === 'secrets.names') {
        tallyCap(app.id, 'secrets');
        const reply = (payload) => {
          try { frame.contentWindow?.postMessage(payload, '*'); } catch (err) { /* closed */ }
        };
        if (!holds('secrets')) {
          refuseAtNode('secrets', 'secrets', d.type, { name: d.name });
          if (d.type === 'secrets.names') {
            reply({ type: 'secrets.names.result', rid: d.rid, names: null });
          } else {
            reply({ type: 'secrets.result', rid: d.rid, op: d.type, name: d.name,
                    ok: false, reason: 'denied', sealed: secrets.sealed });
          }
          return;
        }
        if (d.type === 'secrets.names') {
          reply({ type: 'secrets.names.result', rid: d.rid, names: secrets.names(app.id) });
          return;
        }
        const r = d.type === 'secrets.put'
          ? secrets.put(app.id, d.name, d.value)
          : secrets.forget(app.id, d.name);
        if (r.ok) secrets.flush();       // re-seal if we are sealed at all
        reply({ type: 'secrets.result', rid: d.rid, op: d.type, name: d.name,
                ok: r.ok, reason: r.reason, sealed: secrets.sealed });
        return;
      }
      // A VERB is the other half of secrets: the app names an outcome and
      // the shell performs it. Note what is NOT here — the app sends a verb
      // NAME and data, never a function and never a host. `ops` decides
      // what the name means and where it points; an unknown or unaimed verb
      // is refused with a reason.
      // A POD verb: the app names a path inside its own container; the pod,
      // the prefix and the connection are the shell's (FoafOS.pods). The
      // node must hold the capability at the moment of use.
      if (d.type === 'pod') {
        const reply = (r) => {
          try { frame.contentWindow?.postMessage({ type: 'pod.result', rid: d.rid, verb: d.verb, ...r }, '*'); }
          catch (err) { /* closed */ }
        };
        if (LOCATION_VERBS.has(d.verb)) {
          if (APPS.find((a) => a.id === app.id)?.wholePod !== true || !holds('pod:read')) { refuseAtNode('pods', 'pod:read', d.verb); reply({ ok: false, reason: 'denied' }); return; }
          locationVerb(app.id, d.verb, d.params || {}).then(reply, () => reply({ ok: false, reason: 'failed' }));
          return;
        }
        if (d.verb === 'pod.shared') { reply({ ok: true, share: pods.claimShare(app.id, nodeId) }); return; }
        // Its own handles only. There is no verb to list, name, add or ask for a pod.
        if (d.verb === 'pod.extras') {
          if (!holds('pod:read') && !holds('pod:write')) { refuseAtNode('pods', 'pod:read', d.verb); reply({ ok: false, reason: 'denied' }); return; }
          reply({ ok: true, extras: pods.extrasFor(app.id).map((x) => ({ ...x, read: x.read && holds('pod:read'), write: x.write && holds('pod:write') })) });
          return;
        }
        // Save a file to this computer, as a web file manager's Download does. App frames have no
        // allow-downloads, so the shell saves it from its own page, after reading it with the
        // app's own scope: an app can download only what it may read.
        if (d.verb === 'pod.download') {
          tallyCap(app.id, 'pod:read');
          if (!holds('pod:read')) { refuseAtNode('pods', 'pod:read', d.verb); reply({ ok: false, reason: 'denied' }); return; }
          const path = String(d.params?.path ?? '');
          const save = (bytes, type, name) => {
            const a = document.createElement('a');
            a.href = URL.createObjectURL(new Blob([bytes], { type }));
            a.download = name;
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 30000);
            bus.publish('pod.download', { summary: `${app.name} saved ${name} to this computer`, id: app.id, name });
            reply({ ok: true, name });
          };
          // A folder (a path ending in /) is saved as one .zip of all that is in it, read with the
          // app's own scope, up to 500 files or 50 MB. Hidden names (such as .folder) are left out.
          if (path.endsWith('/')) {
            (async () => {
              const entries = [], queue = [path];
              let bytes = 0;
              while (queue.length) {
                const dir = queue.shift();
                const l = await pods.invoke(app.id, 'pod.list', { path: dir }, { holder: nodeId });
                if (!l.ok) return reply(l);
                const kids = l.items.filter((i) => !i.path.replace(/\/$/, '').split('/').pop().startsWith('.'));
                if (!kids.length && dir !== path) entries.push({ name: dir.slice(path.length) });
                for (const it of kids) {
                  const p = dir + it.path.replace(/^\/+/, '');
                  if (it.container) { queue.push(p); continue; }
                  if (entries.length >= 500 || bytes > 50 * 1024 * 1024) return reply({ ok: false, reason: 'too-large' });
                  const g = await pods.invoke(app.id, 'pod.get', { path: p, as: 'bytes' }, { holder: nodeId });
                  if (!g.ok) return reply(g);
                  const data = new Uint8Array(g.body);
                  bytes += data.length;
                  entries.push({ name: p.slice(path.length), data });
                }
              }
              const base = path.replace(/\/$/, '').split('/').pop() || 'files';
              save(makeStoredZip(entries.map((e) => ({ ...e, name: `${base}/${e.name}` }))), 'application/zip', `${base}.zip`);
            })().catch(() => reply({ ok: false, reason: 'failed' }));
            return;
          }
          pods.invoke(app.id, 'pod.get', { path, as: 'bytes' }, { holder: nodeId }).then((r) => {
            if (!r.ok) { reply(r); return; }
            save(r.body, r.contentType || 'application/octet-stream', path.split('/').filter(Boolean).pop() || 'file');
          }, () => reply({ ok: false, reason: 'failed' }));
          return;
        }
        const need = POD_VERBS[d.verb];
        if (!need) { reply({ ok: false, reason: 'unknown-verb' }); return; }
        tallyCap(app.id, need);
        if (!holds(need)) { refuseAtNode('pods', need, d.verb); reply({ ok: false, reason: 'denied' }); return; }
        if ((d.params?.pod ?? null) === null && !pods.scopeFor(app.id, need)) { reply({ ok: false, reason: 'no-pod' }); return; }
        pods.invoke(app.id, d.verb, d.params || {}, { holder: nodeId }).then(reply);
        return;
      }
      if (d.type === 'verb') {
        tallyCap(app.id, d.verb?.startsWith('git.') ? 'git:write' : 'ops');
        const need = ops.list().find((o) => o.verb === d.verb)?.capability;
        if (need && !holds(need)) {
          refuseAtNode('ops', need, d.verb);
          try {
            frame.contentWindow?.postMessage({ type: 'verb.result', rid: d.rid, verb: d.verb,
              ok: false, reason: 'denied' }, '*');
          } catch (err) { /* closed */ }
          return;
        }
        ops.invoke(app.id, d.verb, d.detail || {}).then((r) => {
          try {
            frame.contentWindow?.postMessage({ type: 'verb.result', rid: d.rid, verb: d.verb, ...r }, '*');
          } catch (err) { /* closed */ }
        });
        return;
      }
      if (d.type === 'verbs.list') {
        try {
          frame.contentWindow?.postMessage({
            type: 'verbs.result', rid: d.rid,
            // Only what this app may actually call, and its destination —
            // an app has no business enumerating another's grants.
            verbs: ops.list().filter(o => holds(o.capability) && ops.can(app.id, o.verb)).map(o => ({
              verb: o.verb, capability: o.capability, secret: o.secret, note: o.note,
            })),
          }, '*');
        } catch (err) { /* closed */ }
        return;
      }
      if (d.type === 'secrets.get') {
        try {
          frame.contentWindow?.postMessage({
            type: 'secrets.refused', rid: d.rid, op: 'get', name: d.name,
            reason: 'not-readable',
            hint: 'secrets cannot be read back — ask the shell to use one instead',
          }, '*');
        } catch (err) { /* closed */ }
        bus.publish('secrets.denied', {
          summary: `${app.name} tried to READ a secret — refused by design`,
          appId: app.id, name: d.name, op: 'get',
        });
        return;
      }
      if (d.type === 'bus-publish') {
        scoped.publish(String(d.topic || ''), d.data);
        return;
      }
      // A window's title says what is open in it (Files — notes), as a desktop's windows do, so All
      // windows and the switcher can tell two windows of one app apart. The app's own name always
      // comes first, so no app can title itself as another; plain text, one line, 80 characters.
      // Back inside an app: an app with a step back (a phone's Files, out of a file to its folder)
      // says so, and the phone's Back (or the browser's) is handed to it, as Android's Back goes
      // back within an app before leaving it. One entry per window at a time.
      if (d.type === 'app.back-wanted') {
        // Only where an app has the screen to itself (a phone): on a desktop the browser's Back stays the browser's.
        if (d.on && !win._backDrop && window.innerWidth < 700) {
          win._backDrop = closeOnBack(win, () => { win._backDrop = null; try { frame.contentWindow?.postMessage({ type: 'app.back' }, '*'); } catch { /* closed */ } });
        } else if (!d.on && win._backDrop) { const drop = win._backDrop; win._backDrop = null; drop(); }
        return;
      }
      if (d.type === 'app.title') {
        const span = win?.querySelector('.foafos-window-bar span');
        if (!span) return;
        if (win.dataset.baseTitle === undefined) win.dataset.baseTitle = span.textContent;
        const text = String(d.text ?? '').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
        const full = text ? `${win.dataset.baseTitle} — ${text}` : win.dataset.baseTitle;
        if (span.textContent !== full) { span.textContent = full; win.setAttribute('aria-label', full); }
        return;
      }

      // SNAPSHOT (spec §5.5.4) for WINDOW apps, not just stage games.
      // A boxed story's playthrough lives in its frame, so closing the
      // window used to lose it outright: the runner holds `storage` for
      // nothing and the shell cannot reach into its ink. Same shape as
      // everywhere else — the app answers with what it wants kept, the
      // shell holds the bytes in ITS OWN namespace, and hands them back
      // after the next init. No guest can read another's save (#779).
      if (d.type === 'app.snapshot-data') {
        const waiter = _snapWaiters.get(app.id);
        if (waiter) { _snapWaiters.delete(app.id); waiter(d.state ?? null); }
        return;
      }
      // The same state, sent unasked each time it changes (`keepSnapshot`).
      // Held in memory only; it is written on close, and only when the ask
      // gets no answer in time (the fink skill, "Snapshot and restore").
      if (d.type === 'app.snapshot-keep') {
        if (appContracts.has('snapshot')) keptSnapshot = { state: d.state ?? null };
        return;
      }

      if (d.type !== 'conformance') return;
      if ((d.contracts || []).includes('snapshot')) {
        appContracts.add('snapshot');
        // A LATE registration must still be honoured: a deferred module
        // registers after init, and the state is already waiting.
        maybeRestore();
      }
      if (!(d.contracts || []).includes('audio')) return;
      tallyCap(app.id, 'audio');
      audio.unregister(sinkId);
      audio.register(sinkId, (level) => {
        try {
          frame.contentWindow?.postMessage({ type: 'audio-level', level,
            volume: audio.volume, muted: audio.muted }, '*');
        } catch (err) { /* closed */ }
      }, { label: app.name, kind: 'app' });
      bus.publish('sys.guest.conformance', {
        summary: `${app.name} speaks: audio`, id: app.id, contracts: d.contracts,
      });
    };
    window.addEventListener('message', onMsg);

    // Offer the contract. An app using minigame-sdk.js answers as soon as
    // it calls onAudio; one that never does keeps its own sound and is
    // reported as such.
    // Contracts this app has declared, and the state waiting for it.
    const appContracts = new Set();
    let keptSnapshot = null;         // the last state the app sent unasked
    const saved = loadAppSnapshot(app.id);
    let restoreSent = false;
    const maybeRestore = () => {
      if (restoreSent || saved === undefined || !appContracts.has('snapshot')) return;
      restoreSent = true;
      try { frame.contentWindow?.postMessage({ type: 'app.restore', state: saved }, '*'); }
      catch (err) { /* closed */ }
      bus.publish('app.restore', {
        summary: `${app.name} restored from a snapshot`, id: app.id,
      });
    };
    // Ask on the way out. Bounded, because a guest that never answers must
    // not hold the close: the window goes now, only the ASK waits.
    // No answer in time: use the state the app last sent unasked, if any.
    frame.__foafSnapshot = () => new Promise((resolve) => {
      if (!appContracts.has('snapshot')) { resolve({ state: undefined }); return; }
      const late = () => resolve(keptSnapshot ? { state: keptSnapshot.state, late: true } : { state: undefined });
      const t = setTimeout(() => { _snapWaiters.delete(app.id); late(); }, 400);
      _snapWaiters.set(app.id, (state) => { clearTimeout(t); resolve({ state }); });
      try { frame.contentWindow?.postMessage({ type: 'app.snapshot', rid: 's' }, '*'); }
      catch (err) { clearTimeout(t); _snapWaiters.delete(app.id); late(); }
    });
    frame.__foafAppId = app.id;

    const offer = () => {
      try {
        frame.contentWindow?.postMessage({ type: 'init', config: {
          mode: 'window', contracts: ['audio', 'snapshot'],
          audio: { level: audio.level, volume: audio.volume, muted: audio.muted },
          bus: busGrants,
          // The GLOBAL media base — the outermost layer of the layered
          // resolution chain (global → story BASEHREF → file-relative).
          // A boxed story cannot read `fink-config.js`, so the shell has
          // to hand it over, or the runner can only ever resolve media
          // relative to the story file and installations that keep their
          // art elsewhere break (#779).
          // NOTE: `story` and `mediaBase` belong on `app.init` (the
          // app.hello reply), NOT here — `foafos.onInit` is fed by that
          // message, and this one only carries the audio/snapshot contract
          // offer. Putting them here silently did nothing: the runner kept
          // playing its own demo and reported mediaBase null.
          //
        }, variables: {} }, '*');
      } catch (err) { /* not ready */ }
    };
    frame.addEventListener('load', offer);
    setTimeout(offer, 400);
    // An app that declares `snapshot` in its init conformance is ready
    // immediately; one that registers later is caught by maybeRestore() in
    // the conformance handler above.
    setTimeout(maybeRestore, 700);

    // Clean up with the window, or a closed app keeps a sink registered
    // and the coverage count lies.
    new MutationObserver((_, obs) => {
      if (!win.isConnected) {
        lite?.end(); lite?.detach();
        window.removeEventListener('message', onMsg);
        audio.unregister(sinkId);
        scoped.close();
        obs.disconnect();
      }
    }).observe(document.body, { childList: true });
  }

  // ── TASK MANAGER (the switcher) ───────────────────────────────────
  // What is running, what opened it, and what it may do. The format is the
  // one people know from Windows' Task Manager, macOS's Activity Monitor and
  // Chrome's task manager: a table, one row per running thing, sortable
  // columns, a filter, and the verbs a person reaches for (switch to, pause,
  // close, details). The rows are also the app TREE: a child sits under the
  // node that opened it, so "close" taking three things is visible before it
  // is pressed, and sorting reorders siblings only. Alt+Tab and the drawer's
  // button open it; the element id and FoafOS.openSwitcher() are unchanged.
  const TM_KIND = {
    root: 'Installation', story: 'Story', window: 'Window', stage: 'Game stage',
    chrome: 'Chrome', panel: 'Shell panel',
  };
  // Quick filters for the questions people ask: what is paused, and what may
  // keep data, hold a credential, or change the story's variables.
  const TM_ONLY = [['paused', 'Paused'], ['storage', 'Storage'], ['secrets', 'Secrets'],
                   ['vars:write', 'Writes variables']];
  const TM_COLS = [['name', 'Name'], ['kind', 'Kind'], ['state', 'State'],
                   ['powers', 'Powers'], ['place', 'On close']];
  // The view survives closing and reopening. Showing chrome also survives a
  // reload, per device: it is a developer's preference, not a reader's.
  const tm = { sort: null, dir: 1, query: '', only: new Set(), collapsed: new Set(),
               details: new Set(), chrome: false };
  try { tm.chrome = localStorage.getItem('foafos.tm.chrome') === '1'; } catch (e) { /* no storage */ }

  const powersNote = (n) => {
    const k = n.capabilities.length;
    return k ? `holds ${k} power${k === 1 ? '' : 's'}` : 'holds nothing';
  };

  // The tree as row models, siblings in the chosen order.
  function taskModel() {
    const by = {
      name: (a, b) => a.label.localeCompare(b.label),
      kind: (a, b) => a.kind.localeCompare(b.kind),
      state: (a, b) => Number(a.paused) - Number(b.paused),
      powers: (a, b) => a.powers.length - b.powers.length,
      place: (a, b) => a.place.localeCompare(b.place),
    }[tm.sort];
    const build = (node, depth, parent) => {
      const app = appById(node.appId);
      const isRoot = node.id === FoafOS.rootNode?.id;
      const r = {
        node, depth, parent, id: node.id, appId: node.appId, label: titledLabel(node), isRoot,
        icon: isRoot ? (FoafOS.root?.icon || '🏠')
          : (app?.icon || (node.surface === 'story' ? '📖' : '🪟')),
        kind: TM_KIND[isRoot ? 'root' : node.surface] || 'App',
        paused: !!node.suspended,
        powers: [...node.capabilities],
        // Said BEFORE ✕ is pressed: does closing throw the game away? A report
        // of whether the guest agreed to the snapshot contract; the shell
        // cannot serialise an opaque origin itself.
        place: node.surface === 'stage' ? snapshotNote() : '',
        extra: [
          node.surface === 'stage' ? (window.FinkWM?.mode || '') : '',
          ...Object.entries(node.scopes?.args || {}).map(([k, v]) => `${k}=${v}`),
        ].filter(Boolean),
        chrome: node.surface === 'chrome',
      };
      r.children = FoafOS.apps.children(node.id).map((k) => build(k, depth + 1, r));
      // Unsorted means spawn order with chrome last: chrome spawns at boot,
      // so it is oldest, and would otherwise sit above the story being read.
      r.children.sort(by
        ? (a, b) => (by(a, b) * tm.dir) || a.label.localeCompare(b.label)
        : (a, b) => Number(a.chrome) - Number(b.chrome));
      return r;
    };
    return FoafOS.rootNode ? build(FoafOS.rootNode, 0, null) : null;
  }

  // Which rows show. A row shows if it matches, or if something beneath it
  // does; then it is context, drawn dimmed, so a match never floats free of
  // the app that opened it. Folding is honoured only while no filter is on.
  function taskRows(root) {
    const q = tm.query.trim().toLowerCase();
    const filtering = !!q || tm.only.size > 0;
    const hit = (r) => (!q || [r.label, r.appId, r.kind, r.paused ? 'paused' : 'running',
      r.place, ...r.extra, ...r.powers].join(' ').toLowerCase().includes(q))
      && [...tm.only].every((f) => (f === 'paused' ? r.paused : r.powers.includes(f)));
    const keep = new Map();
    let available = 0;
    const mark = (r) => {
      if (r.chrome && !tm.chrome) return false;
      available++;
      let below = false;
      for (const k of r.children) if (mark(k)) below = true;
      const self = hit(r);
      if (self || below) keep.set(r.id, self ? 'match' : 'context');
      return self || below;
    };
    if (root) mark(root);
    const rows = [];
    const flat = (r) => {
      if (!keep.has(r.id)) return;
      r.status = keep.get(r.id);
      r.kids = r.children.filter((k) => keep.has(k.id));
      r.open = r.isRoot || filtering || !tm.collapsed.has(r.id);
      rows.push(r);
      if (r.open) r.kids.forEach(flat);
    };
    if (root) flat(root);
    return { rows, q, filtering, available };
  }

  // Put `text` into `el`, with every match of `q` marked.
  function tmMark(el, text, q) {
    el.textContent = '';
    const low = text.toLowerCase();
    let i = 0;
    for (let j = q ? low.indexOf(q) : -1; j !== -1; j = low.indexOf(q, i)) {
      if (j > i) el.append(text.slice(i, j));
      const m = document.createElement('mark');
      m.textContent = text.slice(j, j + q.length);
      el.append(m);
      i = j + q.length;
    }
    if (i < text.length) el.append(text.slice(i));
  }

  // A window's title says what is open in it ("Files — notes", foafos.setTitle): the Task Manager
  // shows that too, so two windows of one app can be told apart there as in All windows.
  function titledLabel(node) {
    const win = document.querySelector(`.foafos-window[data-instance="${CSS.escape(String(node.id))}"]`);
    const base = win?.dataset.baseTitle, now = win?.querySelector('.foafos-window-bar span')?.textContent;
    return base && now?.startsWith(`${base} — `) ? `${node.label} — ${now.slice(base.length + 3)}` : node.label;
  }
  function openSwitcher() {
    const old = document.getElementById('foafos-switcher');
    if (old) { old.remove(); return null; }
    const sw = document.createElement('div');
    sw.id = 'foafos-switcher';
    sw.className = 'foafos-overlay foafos-tm';
    sw.setAttribute('role', 'dialog');
    sw.setAttribute('aria-modal', 'true');
    sw.setAttribute('aria-labelledby', 'foafos-tm-title');
    sw.innerHTML = `<div class="foafos-overlay-head">
        <h2 id="foafos-tm-title">Task Manager <span class="hint"></span></h2>
        <button type="button" class="foafos-overlay-close" aria-label="Close Task Manager">✕</button>
      </div>
      <div class="foafos-tm-body">
        <div class="foafos-tm-tools">
          <input type="search" class="foafos-tm-filter" autocomplete="off" spellcheck="false"
                 placeholder="Filter by name, kind or power" aria-label="Filter by name, kind or power">
          <div class="foafos-tm-chips">
            <button type="button" class="foafos-tm-btn" data-focus="tools:chrome" aria-pressed="false"></button>
            <button type="button" class="foafos-tm-btn" data-focus="tools:fold"></button>
          </div>
        </div>
        <p class="foafos-tm-status" role="status"></p>
        <div class="foafos-tm-scroll">
          <table class="foafos-tm-table">
            <caption class="sr-only">Running apps. Each app is listed under the app that opened it.</caption>
            <colgroup><col class="c-name"><col class="c-kind"><col class="c-state"><col class="c-powers"><col class="c-place"><col class="c-act"></colgroup>
            <thead><tr></tr></thead>
            <tbody></tbody>
          </table>
          <section class="foafos-tm-widgets" hidden aria-labelledby="foafos-tm-widgets-h">
            <h3 id="foafos-tm-widgets-h">Widgets</h3>
            <ul></ul>
          </section>
          <details class="foafos-tm-limits">
            <summary><span aria-hidden="true">🧱</span> The sandbox and its limits</summary>
            <div class="foafos-tm-limits-body">
              <p>Each app runs in its own sandboxed frame. It cannot read another app's page or
                storage, and it reaches the shell and other apps only through messages, with the
                powers in its row.</p>
              <p>A brick row marks where one family of apps ends: nothing below it was opened by
                anything above it, or holds powers from it.</p>
              <p>The sandbox does not stop:</p>
              <ul>
                <li>data leaving: an app can send what it holds to any server on the
                  internet, including the text of any document you open in it. This site
                  is served by GitHub Pages, which cannot set the response headers that
                  would stop this. Open a secret document only in an app you trust;</li>
                <li>heavy use: an app can use much CPU, memory or battery, and in some browsers
                  that slows the shell too;</li>
                <li>timing side channels between apps in one browser.</li>
                <li class="foafos-tm-ambient" hidden></li>
              </ul>
            </div>
          </details>
        </div>
      </div>`;
    const $$ = (s) => sw.querySelector(s);
    const tbody = $$('tbody');
    // Open widgets have no app of their own, so the table above never listed them. A task
    // manager lists everything that runs: here they are, each with Show and Close.
    const drawWidgets = () => {
      const wins = [...document.querySelectorAll('.foafos-window[data-opened-as^="widget-"]')];
      const sec = $$('.foafos-tm-widgets');
      sec.hidden = !wins.length;
      sec.querySelector('ul').replaceChildren(...wins.map((w) => {
        const name = w.querySelector('.foafos-window-bar span')?.textContent || 'Widget';
        const li = document.createElement('li');
        const label = document.createElement('span');
        label.textContent = name + (w.classList.contains('minimized') ? ' (minimised)' : '');
        const show = document.createElement('button');
        show.type = 'button'; show.className = 'foafos-tm-btn'; show.textContent = 'Show';
        show.setAttribute('aria-label', `Show ${name}`);
        show.addEventListener('click', () => {
          sw.remove();
          if (w.classList.contains('minimized')) w.querySelector('.foafos-window-min')?.click();
          FoafOS.raiseWindow(w);
        });
        const shut = document.createElement('button');
        shut.type = 'button'; shut.className = 'foafos-tm-btn'; shut.textContent = '✕';
        shut.setAttribute('aria-label', `Close ${name}`);
        shut.addEventListener('click', () => { w.querySelector('.foafos-window-close')?.click(); drawWidgets(); });
        li.append(label, show, shut);
        return li;
      }));
    };
    drawWidgets();
    // How many columns are on screen: fewer at mid and phone widths, where
    // a row spanning all six would give the hidden ones a share of the row.
    const shownCols = () => [...sw.querySelectorAll('thead th')]
      .filter((th) => getComputedStyle(th).display !== 'none').length || TM_COLS.length + 1;
    const filter = $$('.foafos-tm-filter');
    filter.value = tm.query;
    const say = (text) => { $$('.foafos-tm-status').textContent = text; };
    const button = (cls, focus, text, label) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = cls;
      b.dataset.focus = focus;
      if (text) b.textContent = text;
      if (label) b.setAttribute('aria-label', label);
      return b;
    };
    const ICON = {
      pause: '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">'
        + '<rect x="3" y="2.5" width="3.5" height="11" rx="1"/><rect x="9.5" y="2.5" width="3.5" height="11" rx="1"/></svg>',
      play: '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4.5 2.5v11l9-5.5z"/></svg>',
    };
    const cell = (cls, text) => {
      const td = document.createElement('td');
      td.className = cls;
      if (text != null) td.textContent = text;
      return td;
    };

    // Column headers are sort buttons. First press: A to Z (Powers: most
    // first); second press: the reverse; third: back to tree order.
    for (const [key, text] of TM_COLS) {
      const th = document.createElement('th');
      th.scope = 'col';
      th.className = `c-${key}`;
      const b = button('', `sort:${key}`);
      b.innerHTML = '<span class="lbl"></span><span class="dir" aria-hidden="true"></span>';
      b.querySelector('.lbl').textContent = text;
      b.addEventListener('click', () => {
        const first = key === 'powers' ? -1 : 1;
        if (tm.sort !== key) { tm.sort = key; tm.dir = first; }
        else if (tm.dir === first) tm.dir = -first;
        else tm.sort = null;
        render();
      });
      th.appendChild(b);
      $$('thead tr').appendChild(th);
    }
    const thAct = document.createElement('th');
    thAct.scope = 'col';
    thAct.className = 'c-act';
    thAct.innerHTML = '<span class="sr-only">Actions</span>';
    $$('thead tr').appendChild(thAct);

    // Quick filters, first in the chip row. Each name contains its visible
    // text, so speech input ("click Storage") finds it.
    const chips = $$('.foafos-tm-chips');
    for (const [key, text] of TM_ONLY) {
      const b = button('foafos-tm-btn', `only:${key}`, text, `Show only: ${text}`);
      b.addEventListener('click', () => {
        if (tm.only.has(key)) tm.only.delete(key); else tm.only.add(key);
        render();
      });
      chips.insertBefore(b, $$('[data-focus="tools:chrome"]'));
    }
    $$('[data-focus="tools:chrome"]').addEventListener('click', () => {
      tm.chrome = !tm.chrome;
      try { localStorage.setItem('foafos.tm.chrome', tm.chrome ? '1' : '0'); } catch (e) { /* no storage */ }
      render();
    });
    const foldable = (root) => {
      const ids = [];
      const walk = (r) => {
        if (r.children.length && !r.isRoot && (tm.chrome || !r.chrome)) ids.push(r.id);
        r.children.forEach(walk);
      };
      if (root) walk(root);
      return ids;
    };
    $$('[data-focus="tools:fold"]').addEventListener('click', () => {
      const ids = foldable(taskModel());
      const anyOpen = ids.some((id) => !tm.collapsed.has(id));
      tm.collapsed = new Set(anyOpen ? ids : []);
      render();
    });
    filter.addEventListener('input', () => { tm.query = filter.value; render(); });

    // The brick row between two families of apps. Its meaning, and its
    // limits, are in the note under the table.
    const wallEl = () => {
      const tr = document.createElement('tr');
      tr.className = 'foafos-tm-wall';
      const td = document.createElement('td');
      td.colSpan = shownCols();
      td.innerHTML = '<span class="bricks" aria-hidden="true"></span><span class="sr-only">Sandbox partition</span>';
      td.querySelector('.bricks').textContent = '🧱'.repeat(16);
      td.title = 'Sandbox partition: nothing below was opened by anything above';
      tr.appendChild(td);
      return tr;
    };

    const rowEl = (r, q, filtering) => {
      const tr = document.createElement('tr');
      tr.className = 'foafos-switch-row' + (r.status === 'context' ? ' context' : '')
        + (r.paused ? ' paused' : '');
      tr.dataset.id = r.id;
      tr.style.setProperty('--depth', String(r.depth));
      const beneath = FoafOS.apps.descendants(r.id);
      const kin = beneath.length;
      const withKin = kin ? ` and ${kin} beneath it` : '';

      // NAME: fold control, then the switch-to button
      const nameTd = cell('c-name');
      const nm = document.createElement('div');
      nm.className = 'nm';
      if (r.kids.length && !r.isRoot) {
        const tw = button('foafos-tm-twisty', `${r.id}:twisty`, '',
          `${r.open ? 'Collapse' : 'Expand'} ${r.label}, ${kin} beneath it`);
        tw.setAttribute('aria-expanded', String(r.open));
        tw.disabled = filtering;          // a filter already shows every match
        tw.addEventListener('click', () => {
          if (tm.collapsed.has(r.id)) tm.collapsed.delete(r.id); else tm.collapsed.add(r.id);
          render();
        });
        nm.appendChild(tw);
      } else {
        const gap = document.createElement('span');
        gap.className = 'foafos-tm-twisty-gap';
        gap.setAttribute('aria-hidden', 'true');
        nm.appendChild(gap);
      }
      // The root cannot be switched to: it IS the shell. Its name is text.
      const card = r.isRoot ? document.createElement('span') : button('', `${r.id}:card`);
      card.classList.add('foafos-switch-card');
      card.innerHTML = '<span class="ico" aria-hidden="true"></span>'
        + '<span class="txt"><span class="ttl"></span><span class="sub"></span></span>';
      card.querySelector('.ico').textContent = r.icon;
      tmMark(card.querySelector('.ttl'), r.label, q);
      const sub = card.querySelector('.sub');
      sub.id = `foafos-tm-sub-${r.id}`;
      // a context row is dimmed for the eye; the description says it for
      // everyone else, and on a phone, where this line is shown
      // In two parts, so a mid-width layout can show only the first: the
      // columns it hides (kind, on close). A phone shows both.
      sub.innerHTML = '<span class="sub-a"></span><span class="sub-b"></span>';
      sub.firstChild.textContent = [r.status === 'context' ? 'Shown for context' : '', r.kind, r.place]
        .filter(Boolean).join(' · ');
      const rest = [r.paused ? 'paused' : '', ...r.extra, powersNote(r.node)].filter(Boolean).join(' · ');
      sub.lastChild.textContent = rest ? ` · ${rest}` : '';
      if (!r.isRoot) {
        card.setAttribute('aria-label', `Switch to ${r.label}`);
        card.setAttribute('aria-describedby', sub.id);
        card.addEventListener('click', () => { focusNode(r.node); sw.remove(); });
      }
      nm.appendChild(card);
      nameTd.appendChild(nm);
      tr.appendChild(nameTd);

      tr.appendChild(cell('c-kind', r.kind));
      const st = cell('c-state', r.paused ? 'Paused' : 'Running');
      if (r.extra.length) {
        const x = document.createElement('span');
        x.className = 'x';
        x.textContent = ` · ${r.extra.join(' · ')}`;
        st.appendChild(x);
      }
      tr.appendChild(st);

      const pw = cell('c-powers');
      const count = document.createElement('span');
      count.className = 'pw-n';
      count.textContent = String(r.powers.length);
      const names = document.createElement('span');
      names.className = 'pw-list';
      tmMark(names, r.powers.join(', ') || 'none', q);
      const pwBox = document.createElement('div');
      pwBox.className = 'pw';
      pwBox.append(count, names);
      pw.appendChild(pwBox);
      pw.title = r.powers.length ? `Holds: ${r.powers.join(', ')}` : 'Holds nothing';
      tr.appendChild(pw);

      tr.appendChild(cell('c-place', r.place === 'keeps its place' ? 'Keeps its place'
        : r.place === 'closing loses it' ? 'Loses its state' : '—'));

      // ACTIONS: details for every row; pause and close for all but the
      // root, because pausing or closing the shell from inside the shell is
      // a rug-pull, not a control.
      const act = cell('c-act');
      const acts = document.createElement('div');
      acts.className = 'acts';
      const info = button('foafos-switch-act foafos-switch-info', `${r.id}:info`, 'ⓘ',
        `Details for ${r.label}: origin and powers`);
      info.title = `Details for ${r.label}`;
      info.setAttribute('aria-expanded', String(tm.details.has(r.id)));
      info.addEventListener('click', () => {
        if (tm.details.has(r.id)) tm.details.delete(r.id); else tm.details.add(r.id);
        render();
      });
      acts.appendChild(info);
      if (!r.isRoot) {
        // PAUSE is a tristate: running → this app alone → with its whole tree
        // → running. Each press does the next thing, and its name says which.
        const allPaused = kin > 0 && beneath.every((k) => k.suspended);
        let icon, label, run;
        if (!r.paused) {
          icon = ICON.pause; run = () => setNodeSuspended(r.id, true);
          label = `Pause ${r.label}${kin ? ' (press again to pause its tree too)' : ''}`;
        } else if (kin && !allPaused) {
          icon = ICON.pause; run = () => setSubtreeSuspended(r.id, true);
          label = `Pause ${r.label}${withKin}`;
        } else {
          icon = ICON.play; run = () => setSubtreeSuspended(r.id, false);
          label = `Resume ${r.label}${withKin}`;
        }
        const pause = button('foafos-switch-act', `${r.id}:pause`, '', label);
        pause.innerHTML = icon;
        pause.title = label;
        pause.addEventListener('click', () => { run(); render(); });
        // 'foafos-danger', not 'danger': the player stylesheet has a global
        // .danger::before that bolted a warning triangle onto every close.
        const loss = r.node.surface === 'stage'
          ? (r.place === 'keeps its place' ? ', its place is kept' : ', its state is lost') : '';
        const close = button('foafos-switch-act foafos-danger', `${r.id}:close`, '✕',
          `Close ${r.label}${withKin}${loss}`);
        close.title = close.getAttribute('aria-label');
        close.addEventListener('click', () => {
          FoafOS.apps.close(r.id);
          render(r.parent && !r.parent.isRoot ? `${r.parent.id}:card` : null);
        });
        acts.append(pause, close);
      }
      act.appendChild(acts);
      tr.appendChild(act);
      return tr;
    };

    // The details row: provenance and every power in force (buildAppInfo),
    // plus a developer's handles on it: ids, the record as JSON, the log.
    const detailsEl = (r) => {
      const tr = document.createElement('tr');
      tr.className = 'foafos-tm-details';
      tr.dataset.for = r.id;
      tr.style.setProperty('--depth', String(r.depth));
      const td = document.createElement('td');
      td.colSpan = shownCols();
      const panel = buildAppInfo(r.node, r.label);
      const dev = document.createElement('div');
      dev.className = 'fi-row foafos-tm-dev';
      dev.innerHTML = '<span class="fi-k">ids</span><span class="fi-v"><code></code></span>';
      dev.querySelector('code').textContent = `${r.id} · ${r.appId}`;
      const copy = button('foafos-tm-btn', `${r.id}:copy`, 'Copy as JSON',
        `Copy the details of ${r.label} as JSON`);
      copy.addEventListener('click', async () => {
        const frame = document.querySelector(`.foafos-window[data-instance="${r.id}"] iframe`);
        const json = JSON.stringify({
          id: r.id, appId: r.appId, label: r.label, surface: r.node.surface,
          parentId: r.node.parentId, suspended: r.paused, capabilities: r.powers,
          requested: appById(r.appId)?.capabilities || [], used: FoafOS.capUse(r.appId),
          scopes: r.node.scopes, sandbox: frame?.getAttribute('sandbox') ?? null,
        }, null, 2);
        try {
          await navigator.clipboard.writeText(json);
          say(`Copied the details of ${r.label}`);
        } catch (e) {
          // no clipboard here (an insecure origin, a refused permission):
          // show the JSON, selectable, instead of failing quietly
          const pre = document.createElement('pre');
          pre.className = 'foafos-tm-json';
          pre.tabIndex = 0;
          pre.setAttribute('aria-label', `Details of ${r.label} as JSON`);
          pre.textContent = json;
          panel.appendChild(pre);
          pre.focus();
          say('The clipboard is not available here, so the JSON is shown in the details');
        }
      });
      const log = button('foafos-tm-btn', `${r.id}:log`, 'Show in Logger',
        `Open the Logger, filtered to ${r.appId}`);
      log.addEventListener('click', () => { sw.remove(); openLogger({ filter: r.appId }); });
      dev.querySelector('.fi-v').append(copy, log);
      panel.appendChild(dev);
      td.appendChild(panel);
      tr.appendChild(td);
      return tr;
    };

    // Draw everything, then put focus back on the same control.
    function render(focusKey = null) {
      const a = document.activeElement;
      const keyNow = focusKey || (a && a !== filter && sw.contains(a) ? a.dataset.focus : null);
      const root = taskModel();
      const { rows, q, filtering, available } = taskRows(root);

      // "3 apps + 6 chrome": the root and the chrome rack are structure, not
      // workload, and three status bars are not three things a person opened
      let apps = 0, chrome = 0;
      const tally = (r) => {
        if (!r.isRoot && r.id !== FoafOS.wmblingNode?.id) { if (r.chrome) chrome++; else apps++; }
        r.children.forEach(tally);
      };
      if (root) tally(root);
      $$('.hint').textContent = `${apps} app${apps === 1 ? '' : 's'}${chrome ? ` + ${chrome} chrome` : ''}`;

      for (const th of sw.querySelectorAll('thead th[class^="c-"]')) {
        const key = th.className.slice(2);
        if (key === 'act') continue;
        th.setAttribute('aria-sort', tm.sort === key ? (tm.dir > 0 ? 'ascending' : 'descending') : 'none');
      }
      for (const b of sw.querySelectorAll('[data-focus^="only:"]')) {
        b.setAttribute('aria-pressed', String(tm.only.has(b.dataset.focus.slice(5))));
      }
      const chromeBtn = $$('[data-focus="tools:chrome"]');
      chromeBtn.setAttribute('aria-pressed', String(tm.chrome));
      chromeBtn.textContent = `Chrome (${chrome})`;
      const ids = foldable(root);
      const foldBtn = $$('[data-focus="tools:fold"]');
      const anyOpen = ids.some((id) => !tm.collapsed.has(id));
      foldBtn.textContent = anyOpen ? 'Collapse all' : 'Expand all';
      foldBtn.disabled = filtering || !ids.length;

      tbody.textContent = '';
      let tops = 0;
      for (const r of rows) {
        // a new app directly under the root starts a new family: bricks
        if (r.depth === 1 && tops++ > 0) tbody.appendChild(wallEl());
        tbody.appendChild(rowEl(r, q, filtering));
        if (tm.details.has(r.id)) tbody.appendChild(detailsEl(r));
      }
      // An app in the shell's own origin is on no side of any wall; say so
      // while one runs (the registry's goal is that none ever does).
      const ambient = [];
      const findAmbient = (r) => {
        if (!r.isRoot && r.powers.includes('same-origin')) ambient.push(r.label);
        r.children.forEach(findAmbient);
      };
      if (root) findAmbient(root);
      const amb = $$('.foafos-tm-ambient');
      amb.hidden = !ambient.length;
      amb.textContent = ambient.length ? `and nothing at all for ${ambient.join(', ')}: `
        + `${ambient.length === 1 ? 'it runs' : 'they run'} in the shell's own origin (same-origin), `
        + 'where no wall holds.' : '';
      if (!rows.length) {
        const tr = document.createElement('tr');
        const td = cell('foafos-tm-empty', 'Nothing running matches this filter. ');
        td.colSpan = shownCols();
        const clear = button('foafos-tm-btn', 'tools:clear', 'Clear the filter');
        clear.addEventListener('click', () => {
          tm.query = ''; tm.only.clear(); filter.value = '';
          render(); filter.focus();
        });
        td.appendChild(clear);
        tr.appendChild(td);
        tbody.appendChild(tr);
      }

      const col = TM_COLS.find(([k]) => k === tm.sort)?.[1];
      const order = !col ? '' : tm.sort === 'powers'
        ? `, sorted by ${col}, ${tm.dir < 0 ? 'most first' : 'fewest first'}`
        : `, sorted by ${col}, ${tm.dir > 0 ? 'A to Z' : 'Z to A'}`;
      const matches = rows.filter((r) => r.status === 'match').length;
      say(filtering
        ? `${matches} of ${available} match${rows.length > matches
          ? `; ${rows.length - matches} more shown for context` : ''}${order}`
        : `${rows.length} of ${available} shown${order}`);

      if (keyNow) {
        const el = [...sw.querySelectorAll('[data-focus]')].find((x) => x.dataset.focus === keyNow);
        (el && !el.disabled ? el : filter).focus();
      }
    }

    // Keyboard, for a list people drive without a mouse: arrows move between
    // rows (keeping the column), Home/End jump, Left/Right fold and unfold
    // (and, as in a tree view, Right on an open row goes to its first child,
    // Left on a folded row or a leaf goes to the parent), and typing anywhere
    // in the list goes to the filter.
    tbody.addEventListener('keydown', (e) => {
      const tr = e.target.closest('tr.foafos-switch-row');
      if (!tr) return;
      if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        filter.focus();
        filter.value += e.key;
        tm.query = filter.value;
        render();
        return;
      }
      const all = [...tbody.querySelectorAll('tr.foafos-switch-row')];
      const i = all.indexOf(tr);
      const part = (e.target.dataset.focus || '').split(':')[1] || 'card';
      const go = (j) => {
        const row = all[Math.max(0, Math.min(all.length - 1, j))];
        const want = [part, 'card', 'info'].map((p) => row?.querySelector(`[data-focus="${row.dataset.id}:${p}"]`));
        want.find((b) => b && !b.disabled)?.focus();
      };
      if (e.key === 'ArrowDown') { e.preventDefault(); go(i + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); go(i - 1); }
      else if (e.key === 'Home') { e.preventDefault(); go(0); }
      else if (e.key === 'End') { e.preventDefault(); go(all.length - 1); }
      else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && (part === 'card' || part === 'twisty')) {
        e.preventDefault();
        const tw = tr.querySelector('.foafos-tm-twisty');
        const open = tw?.getAttribute('aria-expanded') === 'true';
        if (tw && !tw.disabled && (e.key === 'ArrowRight') !== open) { tw.click(); return; }
        if (e.key === 'ArrowRight') {
          // an open row: to its first child, which is always the next row
          if (all[i + 1] && FoafOS.apps.get(all[i + 1].dataset.id)?.parentId === tr.dataset.id) go(i + 1);
        } else {
          const pid = FoafOS.apps.get(tr.dataset.id)?.parentId;
          const up = all.find((x) => x.dataset.id === pid);
          (up?.querySelector(`[data-focus="${pid}:card"]`) || up?.querySelector('button'))?.focus();
        }
      }
    });

    sw.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      // Escape empties the filter first, then closes
      if (document.activeElement === filter && filter.value) {
        e.stopPropagation();
        filter.value = ''; tm.query = ''; render();
        return;
      }
      sw.remove();
    });
    $$('.foafos-overlay-close').addEventListener('click', () => sw.remove());

    // Live: the list follows the tree while it is open, so a game that ends
    // or an app that opens does not leave a stale row to press.
    let pending = 0;
    const later = () => {
      if (!pending) pending = setTimeout(() => { pending = 0; if (sw.isConnected) render(); }, 60);
    };
    const offs = ['app.spawn', 'app.close', 'app.suspend', 'app.resume', 'app.scope', 'wm.mode']
      .map((t) => bus.subscribe(t, later));
    // and when the layout changes: a tablet turned, a window resized
    for (const q of ['(max-width: 44.99rem)', '(max-width: 63.99rem)']) {
      const mq = window.matchMedia?.(q);
      if (!mq?.addEventListener) continue;
      mq.addEventListener('change', later);
      offs.push(() => mq.removeEventListener('change', later));
    }
    new MutationObserver((_, obs) => {
      if (sw.isConnected) return;
      offs.forEach((off) => off());
      clearTimeout(pending);
      obs.disconnect();
    }).observe(document.body, { childList: true });

    document.body.appendChild(sw);
    render();
    (tbody.querySelector('button.foafos-switch-card') || filter).focus();
    bus.publish('ui.switcher', {
      summary: `Task Manager: ${FoafOS.apps.nodes.size} running`,
    });
    return sw;
  }
  FoafOS.openSwitcher = openSwitcher;

  // Does the game currently on the stage speak `snapshot`? An inline
  // game has no guest frame to ask, so it answers no — accurately, since
  // nothing is asking it either.
  function snapshotNote() {
    const mg = window.FinkMinigames;
    if (!mg) return '';
    return mg.windowInstance?.contracts?.has('snapshot')
      ? 'keeps its place' : 'closing loses it';
  }

  // Which runner window owns this story SESSION, if any. storySessions is
  // keyed by runner node id, so the answer is a search, not a field.
  function boxedSessionWindow(sessionId) {
    for (const [runnerNodeId, sessions] of storySessions) {
      if (!sessions.includes(sessionId)) continue;
      return document.querySelector(`.foafos-window[data-instance="${runnerNodeId}"]`);
    }
    return null;
  }

  // How to bring a node to the front, per surface. Presentation only.
  function focusNode(node) {
    if (node.surface === 'stage') { window.FinkWM?.setMode('full'); return; }
    // Furniture cannot be raised — it is already there, possibly in a
    // corner the player was not looking at. Point at it instead.
    if (node.surface === 'chrome') {
      const el = document.getElementById(appById(node.appId)?.mount || '');
      if (!el) return;
      el.classList.add('foafos-chrome-flash');
      setTimeout(() => el.classList.remove('foafos-chrome-flash'), 1400);
      return;
    }
    if (node.surface === 'story') {
      // A story session lives in its runner's window, which
      // yieldScreenTo() hid when the story
      // launched a game. Splitting here gave a phone half a screen of
      // EMPTY host surface (field report: switcher read "stage · split"
      // over a story nobody could see). Revealing a boxed story means
      // giving its window the screen back.
      const runnerWin = boxedSessionWindow(node.id);
      if (runnerWin) {
        restoreYieldedScreen();
        document.querySelectorAll('.foafos-window').forEach(w => { w.style.zIndex = 2620; });
        runnerWin.style.zIndex = 2640;
        return;
      }
      if (window.FinkWM?.active && window.FinkWM.mode === 'full') window.FinkWM.setMode('split');
      return;
    }
    const win = document.querySelector(`.foafos-window[data-instance="${node.id}"]`);
    if (win) {
      // Switching to a minimised window brings it back, not just its title bar.
      if (win.classList.contains('minimized')) win.querySelector('.foafos-window-min')?.click();
      FoafOS.raiseWindow(win);
      win.scrollIntoView({ block: 'nearest' });
    }
  }

  // Suspending a subtree must actually reach the things in it: a flag
  // nobody acts on is the same bug as a capability nobody enforces.
  function applySuspendFx(ids, suspended) {
    for (const nid of ids) {
      const node = FoafOS.apps.get(nid);
      if (!node) continue;
      if (node.surface === 'stage' && window.FinkMinigames) {
        // the guest's own pause verb if it declared one, else the shell's
        try { window.FinkMinigames.togglePause?.(suspended); } catch (e) { /* no game */ }
      }
      const win = document.querySelector(`.foafos-window[data-instance="${nid}"]`);
      const frame = win?.querySelector('iframe');
      if (frame) {
        try {
          frame.contentWindow?.postMessage({ type: suspended ? 'app.suspend' : 'app.resume' }, '*');
        win._liteHost?.[suspended ? 'pause' : 'resume']();
        } catch (e) { /* closed */ }
        win.classList.toggle('suspended', suspended);
      }
    }
  }
  function setSubtreeSuspended(id, suspended) {
    const ids = FoafOS.apps.setSuspended(id, suspended);
    applySuspendFx(ids, suspended);
    return ids;
  }
  FoafOS.setSubtreeSuspended = setSubtreeSuspended;
  function setNodeSuspended(id, suspended) {
    const ids = FoafOS.apps.setSuspended(id, suspended, { subtree: false });
    applySuspendFx(ids, suspended);
    return ids;
  }
  FoafOS.setNodeSuspended = setNodeSuspended;

  // ── the ⓘ panel: where an app CAME FROM and what it MAY DO ──────────
  // Three ledgers side by side: requested (what the registry entry asks
  // for), granted (what attenuation actually allowed, and through whom),
  // utilized (what the app has really exercised, counted). For the story
  // node it also names the fink file that was TRUSTED to drive the UI —
  // with its salted link hash — and carries the story-overlay tree, which
  // used to float over the prose as its own widget.
  function buildAppInfo(node, label) {
    const app = appById(node.appId);
    const panel = document.createElement('div');
    panel.className = 'foafos-app-info';
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', `Details for ${label}`);

    const row = (k, v, cls = '') => {
      const d = document.createElement('div');
      d.className = 'fi-row ' + cls;
      d.innerHTML = `<span class="fi-k"></span><span class="fi-v"></span>`;
      d.querySelector('.fi-k').textContent = k;
      if (typeof v === 'string') d.querySelector('.fi-v').textContent = v;
      else d.querySelector('.fi-v').appendChild(v);
      panel.appendChild(d);
      return d;
    };

    // origin
    let origin = 'shell built-in';
    if (app?.url) {
      try {
        const u = new URL(app.url, location.href);
        origin = (u.origin === location.origin ? 'this site' : u.hostname) + ' · ' + u.pathname;
      } catch (e) { origin = app.url; }
    }
    row('origin', origin);

    // grant chain: who handed these capabilities down
    const chain = [];
    let p = node.parentId ? FoafOS.apps.get(node.parentId) : null;
    while (p) { chain.push(p.label || p.appId); p = p.parentId ? FoafOS.apps.get(p.parentId) : null; }
    chain.push(`root “${FoafOS.root?.label || 'root'}”`);
    row('granted by', chain.join(' ⊂ '));

    // capability chips: requested vs granted vs used
    const requested = app?.capabilities || node.capabilities || [];
    const granted = node.capabilities || [];
    const used = FoafOS.capUse(node.appId);
    const capWrap = document.createElement('span');
    capWrap.className = 'fi-caps';
    const all = [...new Set([...requested, ...granted, ...Object.keys(used)])];
    if (!all.length) capWrap.textContent = 'none';
    for (const cap of all) {
      const chip = document.createElement('span');
      const isGranted = granted.includes(cap);
      const n = used[cap] || 0;
      chip.className = 'fi-cap' + (isGranted ? ' granted' : ' refused') + (n ? ' used' : '');
      chip.textContent = cap + (n ? ` ×${n}` : '');
      chip.title = `${cap}: ${requested.includes(cap) ? 'requested' : 'not requested'}, ` +
        `${isGranted ? 'granted' : 'NOT granted'}, ${n ? `used ${n}×` : 'never used'}`;
      capWrap.appendChild(chip);
    }
    row('capabilities', capWrap);

    // POWERS IN FORCE, each read from the thing that enforces it, never a
    // copy. bus: the node's recorded scope, which its scoped bus was built
    // from. variables: the manifest lists the vars broker is handed for
    // this guest, behind the node's own vars caps. verbs: where each held
    // verb points. sandbox: the live frame's own attributes.
    const list = (a) => (a && a.length ? a.join(', ') : 'nothing');
    const scopes = node.scopes || {};
    if (scopes.bus) row('bus', `publishes ${list(scopes.bus.publish)} · hears ${list(scopes.bus.subscribe)}`);
    const mgId = [...gameNodes].find(([, nid]) => nid === node.id)?.[0];
    const inst = mgId ? window.FinkMinigames?.instances?.get(mgId) : null;
    if (inst) {
      const caps = node.capabilities || [];
      row('variables', `reads ${caps.includes('vars:read')
          ? list(['the shared economy', ...(inst.grants?.read || [])]) : 'nothing (no vars:read)'}`
        + ` · writes ${caps.includes('vars:write') ? list(inst.grants?.write) : 'nothing (no vars:write)'}`);
    }
    const aims = ops.list().filter((o) => (node.capabilities || []).includes(o.capability)).map((o) => {
      const sc = ops.scopeFor(node.appId, o.capability);
      return `${o.verb} → ${sc ? (sc.repo || sc.bucket || sc.base) : 'not aimed, so refused'}`;
    });
    if (aims.length) row('verbs', aims.join(' · '));
    const liveFrame = document.querySelector(`.foafos-window[data-instance="${node.id}"] iframe`)
      || inst?.iframe || null;
    if (liveFrame) {
      row('sandbox', `${liveFrame.getAttribute('sandbox') || 'none'}`
        + `${liveFrame.allow ? ` · allow ${liveFrame.allow}` : ''}`);
    }

    return panel;
  }

  // Keyboard: the two shortcuts every desktop already trains people on.
  // Not captured while typing — a text field must keep its keys.
  document.addEventListener('keydown', (e) => {
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (e.altKey && e.key === 'Tab') { e.preventDefault(); openSwitcher(); }
    // By the key's position, not the character: on a Mac, Option+H types "˙".
    else if (e.altKey && e.code === 'KeyH') { e.preventDefault(); openHome(); }
    else if (e.altKey && e.code === 'KeyM') { e.preventDefault(); audio.toggleMute(); }
  });

  // ── the Maker window: the creator's x-ray of the delivery engine ──
  // Zoom out: the dream stack + story state. Zoom mid: every live story
  // variable, editable (the currency of story↔minigame linkage). Zoom
  // in: a live tap of the minigame SDK protocol. All from standard
  // widgets — foaf-table, foafos-feed — so it stays skinnable/pooled.
  const makerBtn = document.createElement('button');
  makerBtn.type = 'button';
  makerBtn.className = 'foafos-chip';
  makerBtn.textContent = '🔧 Maker';
  makerBtn.addEventListener('click', () => { openMaker(); setDrawer(false); });
  launcher.appendChild(makerBtn);

  // The shell's mirror of the story's variables (the story itself runs in
  // the runner's frame): what games have read and written through the broker.
  function storyVarRows() {
    return Object.entries(FoafOS.storyVars.all()).map(([n, v]) => [n, String(v)]);
  }

  // The governance ledger: the guest's declared capability, then the
  // most recent attempts — allowed and refused. A denial nobody can see
  // looks exactly like a bug in the game.
  function govRows() {
    const v = FoafOS.vars;
    const rows = [];
    const g = window.FinkMinigames?.currentGrants;
    const who = window.FinkMinigames?.currentType;
    if (who && g) {
      rows.push([who, g.write.join(', ') || '(nothing)', 'may write']);
      if (g.read.length) rows.push([who, g.read.join(', '), 'may read']);
    }
    for (const e of v.log.slice(-14).reverse()) {
      rows.push([e.actor, `${e.name} = ${e.value}`,
        e.ok ? (e.depth ? `set · depth ${e.depth}` : 'set') : `DENIED · ${e.reason}`]);
    }
    for (const [n, val] of v.scratch) rows.push(['—', `${n} = ${val}`, 'unbound (no VAR)']);
    return rows;
  }

  // ── the logger ────────────────────────────────────────────────────
  // Everything this shell refuses, denies, attenuates or runs out of
  // quota for is published on the bus and then, until now, seen by
  // nobody. A capability system whose refusals are invisible teaches
  // people that nothing was refused.
  //
  // Deliberately NOT the drawer feed: that is a curated set of topics
  // rendered as friendly cards. This is the firehose, filterable, with
  // refusals coloured — a console, not a notification centre.
  const LOG_MAX = 400;
  const logBuffer = [];
  const isRefusal = (t) => /(refused|denied|quota|unrouted|failed|error|fault|ambient)/.test(t);
  // '*' is this bus's catch-all — '**' matches NOTHING (FoafBus.match
  // handles '*', an exact topic, or a 'prefix.*'), so subscribing with it
  // would have been a logger that silently logged nothing.
  bus.subscribe('*', (e) => {
    logBuffer.push({
      t: e.topic, s: e.data?.summary || '', ts: e.ts || 0,
      src: e.source || 'local', bad: isRefusal(e.topic),
    });
    if (logBuffer.length > LOG_MAX) logBuffer.shift();
    if (document.getElementById('foafos-logger')) renderLog();
  });

  let logFilter = '';
  let logPaused = false;
  function renderLog() {
    const list = document.getElementById('foafos-log-list');
    if (!list || logPaused) return;
    const rows = logBuffer.filter(r => !logFilter || (r.t + ' ' + r.s).includes(logFilter));
    list.textContent = '';
    for (const r of rows.slice(-160)) {
      const li = document.createElement('div');
      li.className = 'foafos-log-row' + (r.bad ? ' bad' : '');
      const topic = document.createElement('span');
      topic.className = 'lt';
      topic.textContent = r.t;
      const summary = document.createElement('span');
      summary.className = 'ls';
      summary.textContent = r.s;
      li.append(topic, summary);
      list.appendChild(li);
    }
    list.scrollTop = list.scrollHeight;
    const count = document.getElementById('foafos-log-count');
    if (count) {
      const bad = logBuffer.filter(r => r.bad).length;
      count.textContent = `${rows.length}/${logBuffer.length}${bad ? ` · ${bad} refused` : ''}`;
    }
  }

  function openLogger(opts = {}) {
    // `opts` may be a click event when this is wired straight to a button
    const want = typeof opts?.filter === 'string' ? opts.filter : null;
    const open = document.getElementById('foafos-logger');
    if (open) {
      if (want !== null) {
        open.querySelector('#foafos-log-filter').value = want;
        logFilter = want; renderLog();
      }
      return null;
    }
    const win = makeWindow('📜 Logger', 460, 420);
    win.id = 'foafos-logger';
    // Shell-native panels sit ABOVE app windows. An app's iframe is
    // composited into its own layer, which paints over same-z-index
    // content — so a panel opened on top of an app showed the app's
    // document straight through it. Seen in a screenshot, not in code.
    win.classList.add('foafos-panel');
    const body = document.createElement('div');
    body.style.cssText = 'flex:1;min-height:0;display:flex;flex-direction:column;gap:6px;padding:8px;';
    body.innerHTML = `
      <div class="foafos-row">
        <input id="foafos-log-filter" placeholder="filter topics" aria-label="Filter log by topic or text">
        <button type="button" id="foafos-log-pause" aria-pressed="false" aria-label="Pause the log tail">⏸</button>
        <button type="button" id="foafos-log-clear" aria-label="Clear the log">CLEAR</button>
      </div>
      <p class="foafos-sub" id="foafos-log-count" role="status"></p>
      <div id="foafos-log-list" role="log" aria-label="Event log" tabindex="0"></div>`;
    win.appendChild(body);
    document.body.appendChild(win);
    body.querySelector('#foafos-log-filter').addEventListener('input', (e) => {
      logFilter = e.target.value.trim(); renderLog();
    });
    if (want !== null) { body.querySelector('#foafos-log-filter').value = want; logFilter = want; }
    const pause = body.querySelector('#foafos-log-pause');
    pause.addEventListener('click', () => {
      logPaused = !logPaused;
      pause.textContent = logPaused ? '▶' : '⏸';
      pause.setAttribute('aria-pressed', String(logPaused));
      pause.setAttribute('aria-label', logPaused ? 'Resume the log tail' : 'Pause the log tail');
      if (!logPaused) renderLog();
    });
    body.querySelector('#foafos-log-clear').addEventListener('click', () => {
      logBuffer.length = 0; renderLog();
    });
    renderLog();
    bus.publish('ui.logger', { summary: 'Logger opened' });
    return win;
  }
  FoafOS.openLogger = openLogger;
  FoafOS._makeWindow = makeWindow;               // for shell panels defined outside this block (the Activity window)

  function openMaker() {
    if (document.getElementById('foafos-maker')) return;
    const win = makeWindow('🔧 Maker', 380, 520);
    win.id = 'foafos-maker';
    win.classList.add('foafos-panel');

    const body = document.createElement('div');
    body.style.cssText = 'flex:1;min-height:0;overflow-y:auto;padding:8px;display:flex;flex-direction:column;gap:8px;font:11px monospace;color:#eee;';
    body.innerHTML = `
      <div id="maker-state"></div>
      <div id="maker-clock" role="group" aria-label="Debug clock">
        <button type="button" data-scale="1" aria-label="Run at real time">▶ 1×</button>
        <button type="button" data-scale="0.2" aria-label="Run five times slower">5× slow</button>
        <button type="button" data-scale="0.02" aria-label="Run fifty times slower">50× slow</button>
        <button type="button" data-scale="0" aria-label="Freeze the game">⏸ freeze</button>
        <button type="button" id="maker-step" aria-label="Advance one frame">⏭ step</button>
      </div>
`;
    win.appendChild(body);

    const vars = document.createElement('foaf-table');
    body.insertBefore(vars, body.querySelector('#maker-clock'));
    // Who is allowed to change what, and every attempt that was refused.
    // Governance you cannot see is governance nobody trusts.
    const gov = document.createElement('foaf-table');
    body.insertBefore(gov, body.querySelector('#maker-clock'));
    const sdk = document.createElement('foafos-feed');
    sdk.bus = bus;
    sdk.setAttribute('topics', 'sys.sdk.*,sys.guest.*,story.state,vars.*,sys.debug');
    body.appendChild(sdk);

    const refresh = () => {
      if (!win.isConnected) return;
      const st = bus.retained('story.state')[0]?.data;
      const scale = window.FinkMinigames?.debug?.timeScale ?? 1;
      win.querySelector('#maker-state').textContent =
        `story: ${st?.phase || '—'} · depth ${st?.depth ?? 0}` +
        (scale !== 1 ? ` · clock ${scale === 0 ? 'frozen' : `${(1 / scale).toFixed(0)}× slow`}` : '');
      vars.data = { title: 'story variables', columns: ['name', 'value'], rows: storyVarRows() };
      gov.data = { title: 'variable governance', columns: ['actor', 'variable', 'verdict'], rows: govRows() };
    };
    const unsubs = ['story.state', 'story.beat', 'minigame.*', 'vars.*', 'sys.debug']
      .map(t => bus.subscribe(t, refresh));
    new MutationObserver(() => { if (!win.isConnected) unsubs.forEach(u => u()); })
      .observe(document.body, { childList: true });

    win.querySelector('#maker-clock').addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      if (btn.id === 'maker-step') { window.FinkMinigames?.debug.step(1); return; }
      window.FinkMinigames?.debug.setTimeScale(parseFloat(btn.dataset.scale));
      refresh();
    });

    document.body.appendChild(win);
    refresh();
    return win;
  }
  FoafOS.openMaker = openMaker;

  // ── Publishing: aim an app's verbs, and hold its key ──────────────────
  // Both halves belong to the SHELL, and that is the point of the panel
  // rather than a convenience of it:
  //
  //   · the destination, because an app that could choose its own repo
  //     could aim a working token at any repo that token reaches
  //   · the credential, because a token an app collects is a token an app
  //     has HELD, however briefly, and this way it never touches the guest
  //     at all — not even on the way in
  //
  // Before this existed, `git:write` was a granted, brokered, tested
  // capability that pointed nowhere and had no way for a person to point
  // it. Tested-but-unreachable is worth saying out loud, so the docs did;
  // this is the fix rather than a footnote.
  function openPublishing() {
    if (document.getElementById('foafos-publishing')) return;
    const win = makeWindow('🔑 Publishing', 420, 480);
    win.id = 'foafos-publishing';
    win.classList.add('foafos-panel');

    const body = document.createElement('div');
    body.style.cssText = 'flex:1;min-height:0;overflow-y:auto;padding:10px;display:flex;'
      + 'flex-direction:column;gap:10px;font:11px monospace;color:#eee;';
    win.appendChild(body);

    // Only apps this installation offers AND that declare a verb capability.
    // An empty list is a real answer, not a broken panel, so it says so.
    const verbCaps = (ops.list() || []).map(o => o.capability);
    const candidates = APPS.filter(a =>
      rootOffers(ROOT, a.id)
      && (a.capabilities || []).some(c => verbCaps.includes(c) && ROOT.capabilities.includes(c)));
    // The PERSON acts here, for an app that may not be running. The panel
    // borrows the app's secrets grant for one call; then the grant table
    // goes back to following the tree.
    const asOperator = (app, fn) => {
      secrets.grant(app.id, app.capabilities || []);
      try { return fn(); } finally { syncBrokerGrants(); }
    };

    const draw = () => {
      if (!win.isConnected) return;
      body.textContent = '';
      const note = document.createElement('p');
      note.style.cssText = 'margin:0;color:#9ad;line-height:1.5;';
      note.textContent = candidates.length
        ? 'The app asks for an outcome; this is where the outcome goes, and where '
          + 'the key lives. The app never sees either.'
        : `No app in the ${ROOT.label} installation asks for a brokered action.`;
      body.appendChild(note);

      for (const app of candidates) {
        for (const op of ops.list()) {
          if (!(app.capabilities || []).includes(op.capability)) continue;
          const scope = ops.scopeFor(app.id, op.capability);
          // Whether a key is held does not depend on the app running.
          const held = secrets.has(app.id, op.secret);

          const card = document.createElement('section');
          card.style.cssText = 'border:1px solid #345;padding:8px;display:flex;'
            + 'flex-direction:column;gap:6px;';
          const h = document.createElement('h3');
          h.style.cssText = 'margin:0;font:bold 11px monospace;color:#fff;';
          h.textContent = `${app.icon} ${app.name} — ${op.verb}`;
          card.appendChild(h);

          const state = document.createElement('p');
          state.style.cssText = 'margin:0;color:' + (scope && held ? '#8f8' : '#fa6') + ';';
          state.textContent = scope
            ? (held ? `ready — ${scope.repo || scope.bucket || scope.base}`
                    : `aimed at ${scope.repo || scope.bucket || scope.base}, but no key yet`)
            : 'not aimed anywhere, so it is refused';
          card.appendChild(state);

          // git.commit is the only op with a caller, so it is the only one
          // given a form. Inventing forms for s3/solid would put fields on
          // screen that nothing reads — see the note in ops.mjs about a
          // vocabulary that starts lying.
          if (op.verb === 'git.commit') {
            const row = (labelText, id, placeholder, value, type = 'text') => {
              const wrap = document.createElement('label');
              wrap.style.cssText = 'display:flex;gap:6px;align-items:center;';
              wrap.textContent = labelText;
              const input = document.createElement('input');
              input.type = type;
              input.id = `pub-${app.id}-${id}`;
              input.placeholder = placeholder;
              input.value = value || '';
              input.style.cssText = 'flex:1;min-width:0;background:#111;color:#eee;'
                + 'border:1px solid #456;padding:3px;font:11px monospace;';
              if (type === 'password') input.autocomplete = 'off';
              wrap.appendChild(input);
              card.appendChild(wrap);
              return input;
            };
            const repo = row('repo', 'repo', 'owner/name', scope?.repo);
            const branch = row('branch', 'branch', 'main', scope?.branch || 'main');
            const prefix = row('prefix', 'prefix', 'edot/ (optional)', scope?.pathPrefix);
            const key = row('token', 'token', held ? '•••• stored' : 'ghp_…', '', 'password');

            const buttons = document.createElement('div');
            buttons.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;';
            const mk = (label, fn) => {
              const b = document.createElement('button');
              b.type = 'button';
              b.textContent = label;
              b.addEventListener('click', fn);
              buttons.appendChild(b);
              return b;
            };
            mk('AIM', () => {
              const r = FoafOS.aimOp(app.id, op.capability, {
                repo: repo.value.trim(), branch: branch.value.trim() || 'main',
                pathPrefix: prefix.value.trim(),
              });
              if (!r.ok) state.textContent = `refused: ${r.detail || r.reason}`;
              else draw();
            });
            mk('HOLD KEY', () => {
              const v = key.value;
              if (!v) return;
              // Straight into the broker. Not stored here, not echoed back,
              // and the field is cleared so it does not sit in the DOM.
              const r = asOperator(app, () => secrets.put(app.id, op.secret, v));
              key.value = '';
              if (r.ok) secrets.flush();
              draw();
            });
            if (held) mk('FORGET KEY', () => { asOperator(app, () => secrets.forget(app.id, op.secret)); draw(); });
            if (scope) mk('UNAIM', () => { FoafOS.unaimOp(app.id); draw(); });
            card.appendChild(buttons);

            const warn = document.createElement('p');
            warn.style.cssText = 'margin:0;color:#888;line-height:1.5;';
            warn.textContent = secrets.sealed
              ? 'Sealed at rest with your session passphrase.'
              : 'No session passphrase, so the key is held for this run only — '
                + 'it is not written to disk in the clear.';
            card.appendChild(warn);
          }
          body.appendChild(card);
        }
      }
    };

    const feed = document.createElement('foafos-feed');
    feed.bus = bus;
    feed.setAttribute('topics', 'ops.*,secrets.*');
    const unsubs = ['ops.*', 'secrets.*'].map(t => bus.subscribe(t, () => draw()));
    new MutationObserver(() => { if (!win.isConnected) unsubs.forEach(u => u()); })
      .observe(document.body, { childList: true });

    document.body.appendChild(win);
    draw();
    body.appendChild(feed);
    return win;
  }
  FoafOS.openPublishing = openPublishing;

  // ── Pods: the Pods tab of System, the user's LWS storages (FoafPods) ──────────────────────
  // Shell chrome, not a sandboxed app, for the Publishing panel's reason: a password or token
  // is typed here, goes straight into FoafSecrets (pods.signIn) and the field is cleared. Apps
  // never see a pod's address, JID or password; they get pod.* verbs aimed at their own
  // container in the shared pod. docs/foafos-system-pods-20261107.md. Only this tab gives one
  // app an extra pod (drawExtras). docs/foafos-pods-per-app-20261107.md.
  function mountPods() {
    const body = document.createElement('div');
    body.id = 'foafos-pods';
    body.className = 'fp';

    const el = (tag, text, css) => {
      const e = document.createElement(tag);
      if (text != null) e.textContent = text;
      if (css) e.style.cssText = css;
      return e;
    };
    const button = (parent, label, fn, name) => {
      const b = el('button', label);
      b.type = 'button';
      if (name) b.setAttribute('aria-label', name);
      b.addEventListener('click', fn);
      parent.appendChild(b);
      return b;
    };
    const field = (parent, labelText, id, opts = {}) => {
      const wrap = el('label', labelText);
      wrap.className = 'fp-field';
      const input = document.createElement(opts.select ? 'select' : 'input');
      if (opts.select) for (const [v, text] of opts.select) input.appendChild(Object.assign(el('option', text), { value: v }));
      else { input.type = opts.type || 'text'; input.placeholder = opts.placeholder || ''; }
      input.autocomplete = opts.autocomplete || 'off';
      input.id = id;
      wrap.appendChild(input);
      parent.appendChild(wrap);
      return input;
    };
    let browsing = null;   // { id, path }
    // What is typed here. The tab redraws on pods.* and app events, and a redraw must not clear
    // it. It lives only in this closure, like the field itself. Signing in or ADD empties it.
    const draft = {};
    const forms = new Map();   // pod id -> its sign-in form: { way, username, note, open }; never the secret
    const formFor = (id) => { if (!forms.has(id)) forms.set(id, {}); return forms.get(id); };

    const drawBrowse = async (card, id, path) => {
      const out = el('div', 'loading…', 'border-top:1px solid #345;padding-top:6px;display:flex;flex-direction:column;gap:4px;');
      card.appendChild(out);
      const podFetch = pods.fetchFor(id);
      const base = pods.get(id)?.base;
      if (!podFetch || !base) { out.textContent = 'not connected'; return; }
      try {
        if (path === '' || path.endsWith('/')) {
          const r = await podFetch(base + path, { headers: { Accept: 'application/lws+json' } });
          out.textContent = '';
          const head = el('div', `/${path}  (${r.status})`, 'color:#9ad;');
          out.appendChild(head);
          if (path) {
            const up = path.replace(/[^/]+\/$/, '');
            button(out, '↑ up', () => { browsing = { id, path: up }; draw(); }, `Up to /${up}`);
          }
          if (!r.ok) return;
          const doc = await r.json();
          for (const it of doc.items || []) {
            const rel = String(it.id || '').startsWith(base) ? decodeURIComponent(String(it.id).slice(base.length)) : null;
            if (rel === null) continue;
            button(out, rel.slice(path.length) || rel, () => { browsing = { id, path: rel }; draw(); }, `Open /${rel}`);
          }
          if (!(doc.items || []).length) out.appendChild(el('div', '(empty)', 'color:#888;'));
        } else {
          const r = await podFetch(base + path.split('/').map(encodeURIComponent).join('/'));
          const type = r.headers.get('content-type') || '';
          out.textContent = '';
          out.appendChild(el('div', `/${path}  (${r.status}, ${type || 'no type'})`, 'color:#9ad;'));
          button(out, '↑ up', () => { browsing = { id, path: path.replace(/[^/]+$/, '') }; draw(); }, 'Up to the container');
          if (/^(text\/|application\/([a-z0-9.+-]*\+)?(json|xml|turtle|n-triples|n-quads|trig))/i.test(type)) {
            const text = await r.text();
            out.appendChild(el('pre', text.slice(0, 64 * 1024), 'margin:0;white-space:pre-wrap;max-height:16em;overflow:auto;background:#111;padding:4px;'));
          } else out.appendChild(el('div', 'not text; not shown', 'color:#888;'));
        }
      } catch (e) {
        out.textContent = `could not read (${e?.name || 'Error'})`;
      }
    };

    // What a pod's sign-in can be. A known server lists what it accepts; any other pod keeps its own way.
    const knownFor = (p) => KNOWN_PODS.find((k) => k.base === p.base) || null;
    const wayOf = (p) => (p.carriage === 'xmpp'
      ? { id: 'xmpp', title: 'Username and password', sub: 'Over XMPP', carriage: 'xmpp', relay: p.relay, podJid: p.podJid }
      : { id: 'https', title: 'Token', sub: 'Over HTTPS', carriage: 'https', auth: 'bearer' });
    const waysOf = (p) => knownFor(p)?.ways || [wayOf(p)];
    const hostName = (u) => { try { return new URL(u).host; } catch { return u; } };

    // Where a pod's files are, in plain words. The address is under More.
    const whereIs = (p) => {
      if (p.carriage === 'builtin') return p.kept === 'sealed' ? 'In this browser, kept on this device.' : 'In this browser, lost when this tab closes. Save your session to keep it.';
      if (p.carriage === 'device') return "On this device, in the browser's private storage.";
      if (p.carriage === 'xmpp') return p.relay.username ? `On ${hostName(p.base)}, over XMPP, as ${p.relay.username}@${p.relay.domain}` : `On ${hostName(p.base)}, over XMPP`;
      if (p.auth === 'did-key') return `On ${hostName(p.base)}, over HTTP, as this browser's own did:key agent`;
      return `On ${hostName(p.base)}, over HTTPS${p.auth === 'bearer' ? ', with a token' : ''}`;
    };
    const STATUS_WORDS = { online: 'Connected', connecting: 'Connecting', offline: 'Not connected', error: 'Could not connect', locked: 'Locked', 'needs-login': 'Sign in to connect', 'needs-ok': 'Needs your OK' };
    const statusOf = (p) => {
      if (p.locked && p.status !== 'online') return 'Locked. Unlock your saved logins to connect.';
      if ((p.carriage === 'xmpp' || p.auth === 'bearer') && !p.hasPassword && p.status === 'offline') return 'Sign in to connect.';
      if (p.status === 'needs-login') return p.detail || 'Sign in to connect.';
      return `${STATUS_WORDS[p.status] || p.status}${p.detail ? `. ${p.detail}` : '.'}`;
    };
    const act = (parent, label, fn, primary) => {
      const b = button(parent, label, fn);
      b.className = primary ? 'fp-btn fp-primary' : 'fp-btn';
      return b;
    };
    const useLocal = async (note) => {
      note.textContent = 'Connecting';
      try {
        const LOCAL = { id: 'laptop', label: 'This computer', carriage: 'https', base: 'http://127.0.0.1:3000/', auth: 'did-key' };
        if (!pods.get('laptop')) pods.add(LOCAL);
        else if (pods.get('laptop').base === LOCAL.base && pods.get('laptop').auth !== 'did-key') pods.update('laptop', { auth: 'did-key' });
        const r = await pods.connect('laptop', { ask: true });
        if (r?.ok === false) throw new Error(r.reason);
        pods.setAppsPod('laptop');
        if (r?.status === 'needs-ok') { note.textContent = r.detail; return; }
      } catch (e) {
        note.textContent = `Nothing answered on port 3000, or it does not allow this page (${location.origin}). Start the storage server, then try again.`;
      }
    };


    // One form: how to sign in, the account, the secret, one button. The secret goes to
    // pods.signIn and the field is cleared.
    const signInForm = (parent, p) => {
      const d = formFor(p.id);
      const ways = waysOf(p);
      const way = ways.find((w) => w.id === d.way) || ways.find((w) => w.carriage === p.carriage) || ways[0];
      const form = el('form');
      form.className = 'fp-signin';
      form.noValidate = true;
      if (ways.length > 1) {
        const set = el('fieldset');
        set.appendChild(el('legend', 'How do you sign in?'));
        for (const w of ways) {
          const row = el('label');
          row.className = 'fp-way';
          const radio = el('input');
          radio.type = 'radio'; radio.name = `pod-${p.id}-way`; radio.id = `pod-${p.id}-way-${w.id}`; radio.value = w.id; radio.checked = w === way;
          radio.addEventListener('change', () => { d.way = w.id; draw(true); });
          const words = el('span', w.title);
          words.appendChild(el('small', w.sub));
          row.append(radio, words);
          set.appendChild(row);
        }
        form.appendChild(set);
      } else form.appendChild(el('p', `${way.title} (${way.sub})`)).className = 'fp-note';
      const xmpp = way.carriage === 'xmpp';
      const user = xmpp ? field(form, 'Username', `pod-${p.id}-username`, { autocomplete: 'username' }) : null;
      if (user) {
        user.value = d.username ?? p.relay?.username ?? '';
        user.addEventListener('input', () => { d.username = user.value; });
      }
      const secret = field(form, xmpp ? 'Password' : 'Token', `pod-${p.id}-password`, { type: 'password', autocomplete: xmpp ? 'current-password' : 'off', placeholder: p.hasPassword ? 'Held already' : '' });
      if (way.help) form.appendChild(el('p', way.help)).className = 'fp-note';
      const note = el('p', d.note || '');
      note.className = 'fp-error'; note.setAttribute('role', 'status');
      const row = el('div'); row.className = 'fp-actions';
      const go = el('button', 'Sign in');
      go.type = 'submit'; go.className = 'fp-btn fp-primary';
      row.appendChild(go);
      form.append(row, note);
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        // A full JID is what people remember for an account; the relay wants its local part.
        const typed = user ? user.value.trim() : null;
        const username = typed?.endsWith(`@${way.relay?.domain}`) ? typed.slice(0, typed.lastIndexOf('@')) : typed;
        const value = secret.value;
        const sameWay = way.carriage === p.carriage && (!xmpp || username === p.relay?.username);
        d.note = xmpp && !username ? 'Enter your username.'
          : !value && !(sameWay && p.hasPassword) ? `Enter your ${xmpp ? 'password' : 'token'}.` : '';
        if (d.note) { draw(true); return; }
        secret.value = '';
        forms.delete(p.id);
        const change = xmpp ? { carriage: 'xmpp', relay: { ...way.relay, username }, podJid: way.podJid } : { carriage: 'https', auth: 'bearer' };
        const opening = pods.signIn(p.id, { way: change, secret: value || null });
        draw(true);
        await opening.catch((err) => bus.publish('pods.refused', { summary: `sign in to ${p.id} refused: ${err.message}`, id: p.id, reason: 'bad-record' }));
        draw(true);
      });
      parent.appendChild(form);
    };

    // A login lasts for this run until a passphrase seals it. The one form for all of them.
    const keepLogins = (list) => {
      const held = list.filter((p) => p.hasPassword);
      const keep = el('div'); keep.className = 'fp-keep';
      if (secrets.sealed) {
        if (held.length) keep.appendChild(el('p', 'Your logins are saved on this device, under your passphrase.')).className = 'fp-note';
      } else if (held.length && !secrets.hasSealed()) {
        keep.appendChild(el('p', 'Your login lasts until you reload. To keep it on this device, choose a passphrase. It locks your logins, and you enter it after a reload.'));
        const form = el('form'); form.className = 'fp-secret';
        const pass = field(form, 'Passphrase', 'pods-keep-pass', { type: 'password', autocomplete: 'new-password' });
        const save = el('button', 'Keep my login'); save.type = 'submit'; save.className = 'fp-btn fp-primary';
        const note = el('p', draft.keepNote || ''); note.className = 'fp-error'; note.setAttribute('role', 'status');
        form.append(save);
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const value = pass.value;
          pass.value = '';
          draft.keepNote = value ? '' : 'Choose a passphrase.';
          if (value && !(await FoafOS._saveLogins(value))) draft.keepNote = 'Your login was not saved. See Session.';
          draw(true);
        });
        keep.append(form, note);
      }
      if (keep.childNodes.length) body.appendChild(keep);
    };

    const mb = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(n >= 10 * 1048576 ? 0 : 1)} MB` : `${Math.ceil(n / 1024)} KB`);
    const drawCard = (p) => {
      const card = el('section');
      card.className = `fp-pod fp-${p.status}`;
      card.dataset.pod = p.id;
      const head = el('div'); head.className = 'fp-head';
      const dot = el('span'); dot.className = 'fp-dot'; dot.setAttribute('aria-hidden', 'true');
      head.appendChild(dot);
      head.appendChild(el('h3', p.label));
      if (p.forApps) head.appendChild(el('span', 'Shared pod')).className = 'fp-chip';
      card.appendChild(head);
      const st = el('p', statusOf(p));
      st.className = 'pod-status fp-status';
      card.appendChild(st);
      card.appendChild(el('p', whereIs(p))).className = 'fp-where';
      // The space limit: how full, once measured, and a warning from 90%.
      if (p.quota && p.usage != null) {
        const pct = Math.round((100 * p.usage) / p.quota);
        const line = el('p', `${mb(p.usage)} of ${mb(p.quota)} used (${pct}%)${pct >= 100 ? '. Full: new files are refused until space is freed.' : pct >= 90 ? '. Nearly full.' : ''}`);
        line.className = `fp-space${pct >= 90 ? ' fp-space-warn' : ''}`;
        card.appendChild(line);
      }
      // The grant it waits for, as a command to copy. A did:key is public: it names the agent.
      if (p.auth === 'did-key' && p.agent && p.status === 'needs-ok') {
        const cmd = el('code', `foafos-stack lws-allow ${p.agent}`);
        cmd.className = 'fp-command'; cmd.dataset.agent = p.agent;
        card.appendChild(cmd);
      }

      const remote = p.carriage === 'xmpp' || p.carriage === 'https';
      const wantsLogin = p.carriage === 'xmpp' || p.auth === 'bearer';
      const asking = p.status === 'needs-login' || (wantsLogin && !p.hasPassword && !p.locked);
      const open = formFor(p.id).open;
      if (asking || (open && !p.locked)) signInForm(card, p);

      const buttons = el('div'); buttons.className = 'fp-actions';
      if (p.locked && p.status !== 'online') act(buttons, 'Unlock', () => FoafOS._askToUnlock?.(), true);
      if (p.status === 'online' || p.status === 'connecting') {
        if (p.status === 'online') act(buttons, 'Browse', () => { browsing = browsing?.id === p.id ? null : { id: p.id, path: '' }; draw(true); }, true);
        act(buttons, 'Disconnect', () => pods.disconnect(p.id).then(() => draw(true)));
      } else if (!asking && !p.locked) act(buttons, 'Connect', () => { pods.connect(p.id, { ask: true }).then(() => draw(true)); draw(true); }, true);
      if (p.forApps) act(buttons, 'Stop sharing with apps', () => { pods.setAppsPod(null); draw(true); });
      else act(buttons, 'Make this the shared pod', () => { pods.setAppsPod(p.id); draw(true); });
      card.appendChild(buttons);

      const more = document.createElement('details');
      more.className = 'fp-more'; more.dataset.for = p.id; more.open = moreOpen.has(p.id);
      more.appendChild(el('summary', 'More'));
      more.appendChild(el('p', p.carriage === 'xmpp' ? `${p.base} through ${p.podJid}, relay ${p.relay.url}` : p.base || '')).className = 'fp-address';
      const more2 = el('div'); more2.className = 'fp-actions';
      if (p.auth === 'did-key' && p.agent) more.appendChild(el('p', `This browser's agent: ${p.agent}`)).className = 'fp-address';
      if (remote && p.auth !== 'did-key' && !asking && !p.locked) act(more2, open ? 'Cancel' : 'Change how you sign in', () => { formFor(p.id).open = !open; draw(true); });
      // The owner's space limit for this pod, in MB; empty for none.
      const lim = document.createElement('label');
      lim.className = 'fp-quota';
      lim.append('Space limit (MB) ');
      const limIn = document.createElement('input');
      limIn.type = 'number'; limIn.min = '1'; limIn.step = '1'; limIn.placeholder = 'none';
      limIn.value = p.quota ? String(Math.round(p.quota / 1048576)) : '';
      limIn.setAttribute('aria-label', `Space limit for ${p.label}, in MB; empty for none`);
      limIn.addEventListener('change', () => {
        const n = Number(limIn.value);
        try { pods.update(p.id, { quota: limIn.value === '' ? null : Math.round(n * 1048576) }); } catch (e) { limIn.setCustomValidity(e.message); limIn.reportValidity(); return; }
        limIn.setCustomValidity('');
        draw(true);
      });
      lim.appendChild(limIn);
      more.appendChild(lim);
      act(more2, 'Remove', () => { if (browsing?.id === p.id) browsing = null; forms.delete(p.id); pods.remove(p.id).then(() => draw(true)); });
      more.appendChild(more2);
      card.appendChild(more);
      // Build handlers in agi-bin/: what each reads and writes, whether the owner approved these
      // exact bytes, and the last runs. Approving names the program's SHA-256.
      if (p.status === 'online') {
        const box = document.createElement('details');
        box.className = 'fp-agi'; box.dataset.for = p.id;
        box.appendChild(el('summary', 'Build handlers'));
        card.appendChild(box);
        box.addEventListener('toggle', async () => {
          if (!box.open || box.dataset.drawn) return;
          box.dataset.drawn = '1';
          const hs = await pods.handlersFor(p.id);
          if (!hs.length) { box.appendChild(el('p', 'None. A handler is a .wasm and a .json in this pod\'s agi-bin/ folder.')); return; }
          for (const h of hs) {
            const row = el('div'); row.className = 'fp-agi-row'; row.dataset.handler = h.name;
            row.appendChild(el('strong', h.name));
            if (h.problem) { row.appendChild(el('p', `Cannot run: ${h.problem}`)).className = 'fp-space-warn'; box.appendChild(row); continue; }
            const m = h.manifest;
            row.appendChild(el('p', `${m.description ? m.description + ' — ' : ''}reads ${m.match}, writes ${m.output} (only under ${m.outputDir})`));
            row.appendChild(el('p', `Program ${h.programHash.slice(0, 12)}…, ${h.wasm.length.toLocaleString()} bytes, manifest ${h.manifestHash.slice(0, 12)}…; it has no network, clock or pod of its own. Approving covers both: a change to either asks again.`)).className = 'fp-address';
            if (h.approved) row.appendChild(el('p', 'Approved: runs when a matching file is saved.'));
            else act(row, 'Approve', async () => { await pods.approveHandler(p.id, h.name, h.hash); draw(true); }, true);
            box.appendChild(row);
          }
          const runs = pods.agiLog.filter((x) => x.pod === p.id).slice(0, 5);
          if (runs.length) box.appendChild(el('p', 'Last runs: ' + runs.map((x) => `${x.name} ${x.input} → ${x.ok ? x.output : x.reason}`).join('; '))).className = 'fp-address';
        });
      }
      if (browsing?.id === p.id && p.status === 'online') drawBrowse(card, p.id, browsing.path);
      body.appendChild(card);
    };

    // A server this site knows and the person has not set up: one press, and it is saved.
    const drawOffer = (k) => {
      const card = el('section');
      card.className = 'fp-pod fp-offer';
      card.dataset.known = k.id;
      card.appendChild(el('h3', k.label));
      card.appendChild(el('p', k.note)).className = 'fp-where';
      const row = el('div'); row.className = 'fp-actions';
      act(row, 'Add this server', () => {
        const w = k.ways[0];
        let id = k.id;
        for (let n = 2; pods.get(id); n++) id = `${k.id}-${n}`;
        const { relay, podJid, carriage, auth } = w;
        pods.add({ id, label: k.label, base: k.base, carriage, ...(auth ? { auth } : {}), ...(relay ? { relay, podJid } : {}) });
        draw(true);
        document.getElementById(`pod-${id}-username`)?.focus();
      }, true).setAttribute('aria-label', `Add ${k.label}`);
      card.appendChild(row);
      body.appendChild(card);
    };

    // One app, one more pod. Apps have no way to ask, so this is the only way in.
    const extraPick = {};
    const drawExtras = (list) => {
      const grants = pods.extraGrants();
      const others = list.filter((p) => !p.forApps);
      const offered = APPS.filter((a) => rootOffers(ROOT, a.id) && a.wholePod !== true && (a.capabilities || []).some((c) => POD_CAPS.includes(c)));
      if (!grants.length && (!others.length || !offered.length || list.length < 2)) return;
      const sec = el('section');
      sec.id = 'foafos-pod-extras';
      sec.className = 'fp-pod';
      sec.appendChild(el('h3', 'Extra pods for one app'));
      sec.appendChild(el('p', 'Every app uses the shared pod. An app cannot see your other pods or ask for one. Only you can give an app an extra pod, here. The app gets its own folder there.')).className = 'fp-note';
      if (!pods.appsPod()) sec.appendChild(el('p', 'There is no shared pod now, so no app can use an extra pod. Make a pod the shared pod to start them again.')).className = 'fp-warn';
      const nameOf = (id) => APPS.find((a) => a.id === id)?.name || id;
      for (const g of grants) {
        const row = el('div'); row.className = 'fp-extra'; row.dataset.app = g.appId; row.dataset.pod = g.pod;
        row.appendChild(el('span', `${nameOf(g.appId)} can use ${pods.get(g.pod)?.label || g.pod}`));
        act(row, 'Remove access', () => { pods.revokeExtra(g.appId, g.handle); draw(true); }).setAttribute('aria-label', `Remove access for ${nameOf(g.appId)} to ${pods.get(g.pod)?.label || g.pod}`);
        sec.appendChild(row);
      }
      if (others.length && offered.length) {
        const app = field(sec, 'App', 'pod-extra-app', { select: offered.map((a) => [a.id, a.name]) });
        const pod = field(sec, 'Extra pod', 'pod-extra-pod', { select: others.map((p) => [p.id, p.label]) });
        for (const [k, input] of Object.entries({ app, pod })) {
          if ([...input.options].some((o) => o.value === extraPick[k])) input.value = extraPick[k];
          input.addEventListener('change', () => { extraPick[k] = input.value; });
        }
        sec.appendChild(el('p', 'An app with two pods can copy data between them. Give an extra pod only to an app you trust with both pods.')).className = 'fp-warn';
        const note = el('p'); note.className = 'fp-error'; note.setAttribute('role', 'status');
        const row = el('div'); row.className = 'fp-actions';
        act(row, 'Give access', () => {
          try { pods.grantExtra(app.value, pod.value); draw(true); } catch (e) { note.textContent = `Refused: ${e.message}`; }
        }, true);
        sec.append(row, note);
      }
      body.appendChild(sec);
    };

    let moreOpen = new Set();
    let stale = false;
    const typing = () => {
      const a = document.activeElement;
      return body.contains(a) && /^(INPUT|SELECT)$/.test(a.tagName) && a.type !== 'radio';
    };
    function draw(force) {
      if (!body.isConnected || body.hidden) return;
      // A status event must not take the field from under someone typing: it waits for them.
      if (force !== true && typing()) { stale = true; return; }
      stale = false;
      const focused = document.activeElement?.id;
      const open = body.querySelector('#pod-add-details')?.open;
      moreOpen = new Set([...body.querySelectorAll('details.fp-more[open]')].map((d) => d.dataset.for));
      body.textContent = '';
      body.appendChild(el('p', 'Pods are where your apps keep their files. All apps use the shared pod, and each app has its own folder there.', null)).className = 'fp-intro';

      const list = pods.list();
      if (!list.length) body.appendChild(el('p', 'No pods yet. Add one below.'));
      for (const k of KNOWN_PODS) if (!list.some((p) => p.base === k.base)) drawOffer(k);
      list.forEach(drawCard);
      keepLogins(list);
      drawExtras(list);

      const holders = pods.holders();
      if (holders.length) body.appendChild(el('p', 'Using a pod now: ' + holders.map((h) => `${h.appId} ${h.capability} ${h.pod}:/${h.prefix}`).join('; '))).className = 'fp-note';

      const add = document.createElement('details');
      add.id = 'pod-add-details'; add.className = 'fp-add';
      add.open = !!open || Object.keys(draft).some((k) => k !== 'keepNote');
      add.appendChild(el('summary', 'Add another pod'));
      const quick = el('div'); quick.className = 'fp-actions';
      const quickNote = el('p'); quickNote.setAttribute('role', 'status'); quickNote.className = 'fp-note';
      if (!list.some((p) => p.carriage === 'builtin')) {
        // REMOVE keeps a built-in pod's data and key, so adding "browser" again reopens it.
        act(quick, 'This browser', () => {
          try { pods.add({ id: 'browser', label: 'This browser', base: BUILTIN_BASE, carriage: 'builtin' }); draw(true); }
          catch (e) { err.textContent = `Refused: ${e.message}`; }
        });
      }
      act(quick, 'This computer', () => useLocal(quickNote));
      add.append(quick, quickNote);
      const xmpp = draft.carriage === 'xmpp';
      const token = !xmpp && draft.auth === 'token';
      const f = {
        label: field(add, 'Name', 'pod-add-label', { placeholder: 'My pod at home' }),
        carriage: field(add, 'How to reach it', 'pod-add-carriage', { select: [['https', 'HTTPS: a web address'], ['xmpp', 'XMPP: through a chat server']] }),
        base: field(add, xmpp ? 'Storage address' : 'Address', 'pod-add-base', { placeholder: 'https://pod.example/' }),
      };
      if (!xmpp) f.auth = field(add, 'How do you sign in?', 'pod-add-auth', { select: [['none', 'No sign-in'], ['token', 'Token']] });
      if (xmpp) {
        const rows = el('div'); rows.className = 'fp-xmpp';
        Object.assign(f, {
          url: field(rows, 'Chat server', 'pod-add-relay', { placeholder: 'wss://xmpp.example/xmpp-websocket' }),
          domain: field(rows, 'Domain', 'pod-add-domain', { placeholder: 'xmpp.example' }),
          podJid: field(rows, 'Pod JID', 'pod-add-podjid', { placeholder: 'pod@xmpp.example/lws' }),
          username: field(rows, 'Username', 'pod-add-username', { placeholder: 'yourname' }),
        });
        add.appendChild(rows);
      }
      if (xmpp || token) f.password = field(add, xmpp ? 'Password' : 'Token', 'pod-add-password', { type: 'password' });
      const extra = document.createElement('details');
      extra.className = 'fp-more'; extra.open = !!draft.id;
      extra.appendChild(el('summary', 'Short id'));
      f.id = field(extra, 'Short id', 'pod-add-id', { placeholder: 'Made from the name if left empty' });
      add.appendChild(extra);
      for (const [k, input] of Object.entries(f)) {
        if (draft[k] !== undefined) input.value = draft[k];
        input.addEventListener('input', () => { draft[k] = input.value; });
        input.addEventListener('change', () => { draft[k] = input.value; if (k === 'carriage' || k === 'auth') draw(true); });
      }
      const err = el('p'); err.className = 'fp-error';
      err.setAttribute('role', 'status');
      const row = el('div'); row.className = 'fp-actions';
      act(row, 'Add pod', () => {
        // From the draft first: a redraw during typing leaves the text in the old field.
        const v = (k) => String(draft[k] ?? f[k]?.value ?? '');
        const isXmpp = v('carriage') === 'xmpp';
        const label = v('label').trim();
        const rec = {
          id: v('id').trim() || label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
          label, base: v('base').trim(), carriage: v('carriage'),
          ...(isXmpp ? { relay: { url: v('url').trim(), domain: v('domain').trim(), username: v('username').trim() },
            podJid: v('podJid').trim() } : {}),
          ...(!isXmpp && v('auth') === 'token' ? { auth: 'bearer' } : {}),
        };
        const password = v('password');
        if (f.password) f.password.value = '';
        delete draft.password;
        try {
          pods.add(rec, password ? { password } : {});
          for (const k of Object.keys(draft)) delete draft[k];
          pods.signIn(rec.id).then(() => draw(true));
          draw(true);
        } catch (e) { err.textContent = `Refused: ${e.message}`; }
      }, true).setAttribute('aria-label', 'Add this pod');
      add.append(row, err);
      body.appendChild(add);
      if (focused) document.getElementById(focused)?.focus();
    }

    // Late enough for a press on a button to end first: a redraw between press and release loses the click.
    body.addEventListener('focusout', () => setTimeout(() => { if (stale && !typing()) draw(); }, 300));
    for (const t of ['pods.*', 'app.spawn', 'app.close', 'secrets.sealed', 'secrets.unsealed', 'secrets.cleared']) bus.subscribe(t, () => draw());
    FoafOS._drawPods = () => draw(true);
    return body;
  }
  FoafOS._mountPods = mountPods;

  // ── Places: the Places tab of System, named places in the pod (FoafPlaces) ─────
  // The same tools an agent gets (places.*), called as the person, so the bus shows each one.
  function mountPlaces() {
    const body = document.createElement('div');
    body.id = 'foafos-places';
    body.className = 'fp';
    const el = (tag, text, cls) => {
      const e = document.createElement(tag);
      if (text != null) e.textContent = text;
      if (cls) e.className = cls;
      return e;
    };
    const button = (parent, label, fn, cls = 'fp-btn') => {
      const b = el('button', label, cls);
      b.type = 'button';
      b.addEventListener('click', fn);
      parent.appendChild(b);
      return b;
    };
    const field = (parent, label, opts = {}) => {
      const wrap = el('label', label, 'fp-field');
      const input = document.createElement('input');
      input.type = opts.type || 'text';
      if (opts.step) input.step = opts.step;
      input.placeholder = opts.placeholder || '';
      input.autocomplete = 'off';
      wrap.appendChild(input);
      parent.appendChild(wrap);
      return input;
    };
    const status = el('p', '', 'fp-status');
    status.setAttribute('role', 'status');
    const call = async (tool, args) => {
      const r = await appTools.call('places', tool, args, { caller: PERSON });
      status.textContent = r.ok ? '' : (r.error || r.reason);
      return r;
    };
    const intro = el('p', 'Places you name are kept in your pod, in places/, one small file each. Fly to one in Moglob, or let an agent use them with the places tools.', 'fp-intro');

    const save = el('div', null, 'fp-pod');
    save.appendChild(el('h3', 'Save where Moglob is looking'));
    const saveRow = el('div', null, 'fp-secret');
    const viewName = field(saveRow, 'Name', { placeholder: 'Greenland Dock' });
    button(saveRow, 'Save', async () => {
      if (!viewName.value.trim()) { status.textContent = 'Give the place a name.'; viewName.focus(); return; }
      const r = await call('save', { name: viewName.value });
      if (r.ok) { viewName.value = ''; status.textContent = `Saved ${r.value.saved.name}.`; }
    }, 'fp-btn fp-primary');
    save.appendChild(saveRow);

    const add = el('details', null, 'fp-add');
    add.appendChild(el('summary', 'Add a place by coordinates'));
    const name = field(add, 'Name');
    const lat = field(add, 'Latitude', { type: 'number', step: 'any', placeholder: '51.5055' });
    const lon = field(add, 'Longitude', { type: 'number', step: 'any', placeholder: '-0.0235' });
    const note = field(add, 'Note (optional)');
    const addRow = el('div', null, 'fp-actions');
    button(addRow, 'Add', async () => {
      // Empty coordinates would mean "where Moglob is looking" to the tool: not what this form asks.
      if (lat.value === '' || lon.value === '') { status.textContent = 'Give a latitude and a longitude.'; (lat.value === '' ? lat : lon).focus(); return; }
      const r = await call('save', { name: name.value, lat: lat.value === '' ? null : Number(lat.value), lon: lon.value === '' ? null : Number(lon.value), description: note.value });
      if (r.ok) { for (const i of [name, lat, lon, note]) i.value = ''; status.textContent = `Saved ${r.value.saved.name}.`; }
    }, 'fp-btn fp-primary');
    add.appendChild(addRow);

    const list = el('div', null, 'fp-places');
    body.append(intro, list, status, save, add);

    let drawing = 0;
    async function draw(fresh = false) {
      const mine = ++drawing;
      const r = await appTools.call('places', 'list', { fresh }, { caller: PERSON });
      if (mine !== drawing) return;
      list.textContent = '';
      if (!r.ok) { list.appendChild(el('p', r.error || r.reason, 'fp-warn')); return; }
      if (!r.value.places.length) { list.appendChild(el('p', 'No places yet.', 'fp-note')); return; }
      for (const p of r.value.places) {
        const card = el('div', null, 'fp-pod fp-place');
        card.dataset.place = p.id;
        card.appendChild(el('div', null, 'fp-head')).appendChild(el('h3', p.name));
        const where = `${p.lat.toFixed(5)}, ${p.lon.toFixed(5)}${p.view?.altitude != null ? `, seen from ${Math.round(p.view.altitude)} m up` : ''}`;
        card.appendChild(el('p', where, 'fp-address'));
        if (p.description) card.appendChild(el('p', p.description, 'fp-note'));
        const actions = el('div', null, 'fp-actions');
        button(actions, 'Fly to', async () => {
          status.textContent = `Flying to ${p.name}…`;
          const f = await call('fly_to', { place: p.id });
          if (f.ok) status.textContent = `Flying to ${p.name}.`;
        }, 'fp-btn fp-primary').setAttribute('aria-label', `Fly to ${p.name}`);
        // Delete asks on the row itself, not in a browser dialog: Delete? / Keep. Keep has the focus.
        const ask = el('div', null, 'fp-actions fp-ask');
        ask.hidden = true;
        const del = button(actions, 'Delete', () => { actions.hidden = true; ask.hidden = false; keep.focus(); });
        del.setAttribute('aria-label', `Delete ${p.name}`);
        const back = () => { ask.hidden = true; actions.hidden = false; yes.disabled = false; del.focus(); };
        ask.appendChild(el('span', `Delete ${p.name}?`, 'fp-note'));
        const yes = button(ask, 'Delete', async () => {
          yes.disabled = true;
          const d = await call('delete', { place: p.id });
          if (d.ok) status.textContent = `Deleted ${p.name}.`;
          else back();
        }, 'fp-btn fp-primary');
        yes.setAttribute('aria-label', `Yes, delete ${p.name}`);
        const keep = button(ask, 'Keep', back);
        keep.setAttribute('aria-label', `Keep ${p.name}`);
        ask.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); back(); } });
        card.append(actions, ask);
        list.appendChild(card);
      }
    }
    // Saved or deleted elsewhere (by an agent, say): show it while the tab is open.
    places.subscribe(() => { if (body.isConnected && !body.hidden) draw(); });
    FoafOS._drawPlaces = () => draw(true);   // opening the tab reads the pod again
    return body;
  }
  FoafOS._mountPlaces = mountPlaces;

  // ── Chat: rooms, direct messages and the apps' activity (FoafChat) ─────
  // Shell chrome for the Pods tab's reason: a server password typed here
  // goes straight into FoafSecrets (chat.configure) and the field is cleared.
  // The window itself is foafos-chat-ui.js; docs/foafos-chat-window-20261104.md.
  function openChat() {
    const existing = document.getElementById('foafos-chat');
    if (existing) return existing;
    const win = makeWindow('💬 Chat', 860, 600);
    win.id = 'foafos-chat';
    win.classList.add('foafos-panel');
    const body = document.createElement('div');
    body.style.cssText = 'flex:1;min-height:0;display:flex;flex-direction:column;';
    win.appendChild(body);
    const unmount = mountChat(body, { chat, tools: appTools, grants: toolGrants, run: runChatCommand });
    new MutationObserver((_, o) => { if (!win.isConnected) { unmount(); o.disconnect(); } })
      .observe(document.body, { childList: true });
    document.body.appendChild(win);
    return win;
  }
  FoafOS.openChat = openChat;

  // ── Backstage: the bus room's members, bots and actions, read only ─────
  // Reads the shell's own FoafChat and ToolGrants; joins nothing.
  // The window is foafos-backstage-ui.js; docs/foafos-backstage-20261106.md.
  function openBackstage() {
    const existing = document.getElementById('foafos-backstage');
    if (existing) return existing;
    const win = makeWindow('🎭 Backstage', 760, 560);
    win.id = 'foafos-backstage';
    win.classList.add('foafos-panel');
    const body = document.createElement('div');
    body.style.cssText = 'flex:1;min-height:0;display:flex;flex-direction:column;';
    win.appendChild(body);
    const unmount = mountBackstage(body, { chat, grants: toolGrants });
    new MutationObserver((_, o) => { if (!win.isConnected) { unmount(); o.disconnect(); } })
      .observe(document.body, { childList: true });
    document.body.appendChild(win);
    return win;
  }
  FoafOS.openBackstage = openBackstage;
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', buildUI);
} else {
  buildUI();
}
