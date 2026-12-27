// The memory governor: one budget, in bytes, for everything that streams
// (GPU vertex and index bytes, textures, splats, SDF field buffers, height
// tiles, cell caches). Ported from Moglob's governor (londat
// docklands/governor.js): a device tier sets the budgets, layers register
// pools and report what they hold, and the governor frees idle items of all
// pools together when a budget is near. Nothing on screen is freed.
// Design, tier numbers and their sources: docs/governor-20261214.md.

import { BUDGETS } from './budgets.js'

const MB = 1048576
/** Eviction starts above HIGH x budget and frees idle items down to LOW x budget (Moglob's values). */
export const HIGH = 0.85
export const LOW = 0.7

/** Pool kinds. A pool has one kind; each kind has a byte budget per tier. */
export const KINDS = ['geometry', 'texture', 'splat', 'field', 'height', 'cache']

// Share of a tier's total for each kind. The kinds compete: the shares sum to
// more than 1, and the total also binds.
const SHARE = { geometry: 0.5, texture: 0.35, splat: 0.3, field: 0.2, height: 0.02, cache: 0.06 }

/**
 * Tiers. total: MB of streamed data (the pools only; not the page's own code,
 * the canvas or the fixed worlds). vertices: resident vertices of geometry
 * pools (a draw-cost cap, not memory). sse: factor on the layers' screen-space
 * error. fetch: requests in flight per layer. triangles: drawn triangles per
 * eye (the main pass, no planar mirror) that the governor keeps by raising the
 * layers' screen-space error (drawScale, below); absent: no drawn budget.
 * Sources: the classes and whole-tab budgets of Moglob's governor (iPhone 640
 * MB, iPad 900, phone 640 / 400, computer 1,400 / 800, Mac Safari 1,100; a
 * measured iPhone view used 610-740 MB of a 640 MB budget). The streamed total
 * here is about half of Moglob's whole-tab budget: a GUESS for the share the
 * page's code, canvas and fixed worlds leave. The quest tier is a GUESS (no
 * Quest 3 measurement yet): see docs/governor-20261214.md.
 */
export const TIERS = {
  desktop: { label: 'computer', total: 700, vertices: 1_500_000, sse: 1, fetch: 6 },
  mac: { label: 'Mac (Safari)', total: 520, vertices: 1_200_000, sse: 1, fetch: 6 },
  'desktop-low': { label: 'computer with 4 GB or less', total: 380, vertices: 800_000, sse: 1.5, fetch: 4 },
  'ios-tablet': { label: 'iPad', total: 420, vertices: 800_000, sse: 1.5, fetch: 4 },
  'ios-phone': { label: 'iPhone', total: 300, vertices: 400_000, sse: 2, fetch: 4, triangles: BUDGETS.phone.governorTriangles },
  phone: { label: 'phone', total: 300, vertices: 400_000, sse: 2, fetch: 4, triangles: BUDGETS.phone.governorTriangles },
  'phone-low': { label: 'phone with 2 GB or less', total: 180, vertices: 250_000, sse: 2, fetch: 3, triangles: BUDGETS.phone.governorTriangles },
  // triangles: Meta's guide is under 750K per eye (quest-webxr skill, section 2); 600K leaves room for p95.
  // The frame budgets of the tier are in budgets.js (the bench's census and gate read the same file).
  quest: { label: 'Quest 3 browser', total: BUDGETS.quest.governorMB, vertices: 400_000, sse: 2, fetch: 4, triangles: BUDGETS.quest.governorTriangles },
}

/** Tiers with a small GPU: phones, tablets and headsets. Ana (worlds/ana.js) and the start look (compositor-view.js) use the short path there. */
export const SMALL_TIERS = Object.freeze(['phone', 'ios-phone', 'phone-low', 'ios-tablet', 'quest'])

/** Budgets of a tier in bytes, per kind and in total. */
export function tierBudgets(name, totalMB = TIERS[name]?.total) {
  const t = TIERS[name] ?? TIERS.desktop
  const total = totalMB === Infinity ? Infinity : (totalMB ?? t.total) * MB
  const kinds = {}
  for (const k of KINDS) kinds[k] = total === Infinity ? Infinity : Math.round(total * SHARE[k])
  return { total, kinds, vertices: total === Infinity ? Infinity : t.vertices, triangles: t.triangles ?? Infinity }
}

/**
 * The drawn-triangle controller (pure; the governor holds one). Each rendered
 * eye reports its main-pass triangles (drawn()). When the high quantile of the
 * reports since the last step is over the budget, the error factor rises by
 * about the square root of the excess (tiles of a quadtree: triangles fall
 * with the square of the error), at most x1.5 a step; under LOW_DRAWN x budget
 * it falls by x1.15 a step back to 1. A step waits for `settleMs` and
 * `minReports` reports, so the layers can answer the last one (streaming).
 * Docs: docs/draw-calls-20261214.md, section 9.
 */
export const LOW_DRAWN = 0.6
export function drawController({ budget = Infinity, clock, settleMs = 750, minReports = 3, max = 6, quantile = 0.9 } = {}) {
  const D = { scale: 1, reports: [], last: 0, lastStep: -Infinity, steps: 0, up: 0, down: 0, peak: 0 }
  return {
    get scale() {
      return D.scale
    },
    get budget() {
      return budget
    },
    set budget(b) {
      budget = b
      if (!(b < Infinity)) D.scale = 1
    },
    report(triangles) {
      D.last = triangles
      D.peak = Math.max(D.peak, triangles)
      if (!(budget < Infinity)) return D.scale
      D.reports.push(triangles)
      if (D.reports.length > 120) D.reports.shift()
      const now = clock()
      if (D.reports.length < minReports || now - D.lastStep < settleMs) return D.scale
      const sorted = [...D.reports].sort((a, b) => a - b)
      const q = sorted[Math.min(sorted.length - 1, Math.floor(quantile * sorted.length))]
      let next = D.scale
      if (q > budget) next = Math.min(max, D.scale * Math.min(1.5, Math.max(1.1, Math.sqrt(q / budget))))
      else if (q < budget * LOW_DRAWN && D.scale > 1) next = Math.max(1, D.scale / 1.15)
      if (next !== D.scale) {
        if (next > D.scale) D.up++
        else D.down++
        D.scale = next
        D.steps++
        D.lastStep = now
        D.reports.length = 0
      }
      return D.scale
    },
    stats: () => ({ scale: D.scale, budget, last: D.last, peak: D.peak, steps: D.steps, up: D.up, down: D.down }),
  }
}

/**
 * Device signals from the browser. Every field is optional; detectTier
 * reads what it is given (tests pass plain objects).
 */
export function deviceSignals(nav = globalThis.navigator ?? {}, scr = globalThis.screen ?? {}, gpu = null) {
  return {
    userAgent: nav.userAgent ?? '',
    deviceMemory: nav.deviceMemory ?? null,
    maxTouchPoints: nav.maxTouchPoints ?? 0,
    cores: nav.hardwareConcurrency ?? null,
    screen: { width: scr.width ?? 0, height: scr.height ?? 0 },
    xr: !!nav.xr,
    gpu: gpu ? { maxBufferSize: gpu.maxBufferSize, maxTextureDimension2D: gpu.maxTextureDimension2D } : null,
  }
}

/** The tier for device signals, with the reason. Rules after Moglob's deviceClass, plus Quest. */
export function detectTier(s = deviceSignals()) {
  const ua = s.userAgent ?? ''
  const dm = s.deviceMemory
  const short = Math.min(s.screen?.width || 0, s.screen?.height || 0)
  if (/OculusBrowser|Quest/.test(ua)) return { name: 'quest', why: 'Quest browser user agent' }
  const touchMac = /Macintosh/.test(ua) && (s.maxTouchPoints || 0) > 1
  if (/iPhone|iPad|iPod/.test(ua) || touchMac)
    return short && short < 600
      ? { name: 'ios-phone', why: 'iOS user agent, screen under 600 px' }
      : { name: 'ios-tablet', why: 'iOS user agent (or a touch Mac), screen 600 px or more' }
  if ((short && short < 600) || /Android.+Mobile|Mobile Safari/.test(ua))
    return dm && dm <= 2
      ? { name: 'phone-low', why: 'phone, deviceMemory ' + dm + ' GB' }
      : { name: 'phone', why: 'phone (mobile user agent or screen under 600 px)' }
  if (dm && dm <= 4) return { name: 'desktop-low', why: 'deviceMemory ' + dm + ' GB' }
  // A GUESS: a GPU that cannot hold a 256 MiB buffer or an 8192 px texture is a small one.
  const g = s.gpu
  if (g && ((g.maxBufferSize && g.maxBufferSize < 256 * MB) || (g.maxTextureDimension2D && g.maxTextureDimension2D < 8192)))
    return { name: 'desktop-low', why: 'small GPU limits' }
  if (/Macintosh/.test(ua) && !/Chrome|Firefox/.test(ua)) return { name: 'mac', why: 'Safari on a Mac' }
  return { name: 'desktop', why: 'default' }
}

/** Overrides from a query string or a route hash: ?tier=<name>, ?mem=<MB>|full. */
export function governorOptions(search = '', hash = '') {
  const q = new URLSearchParams(search)
  const h = new URLSearchParams(hash.split('?')[1] ?? '')
  const get = (k) => h.get(k) ?? q.get(k)
  const tier = (get('tier') || '').toLowerCase()
  const mem = (get('mem') || '').toLowerCase()
  return {
    tier: TIERS[tier] ? tier : tier === 'ios' ? 'ios-phone' : null,
    mem: /^(full|off|no)$/.test(mem) ? Infinity : /^\d+$/.test(mem) && +mem > 0 ? +mem : null,
    // ?tris=<triangles per eye>|off: the drawn budget (default: the tier's).
    triangles: /^(off|no)$/.test(get('tris') || '') ? Infinity : +get('tris') > 0 ? +get('tris') : null,
  }
}

/**
 * options:
 *   tier       a TIERS name, or null to detect from `signals`
 *   signals    deviceSignals(); default from the browser
 *   mem        total MB override (Infinity: no byte budgets)
 *   vertices   vertex cap override
 *   triangles  drawn triangles per eye override (Infinity: no drawn budget)
 *   clock      () => ms (tests)
 *   stepUpMs   ms over budget before a quality step (Moglob: 5 s, then 10 s)
 *   stepDownMs ms under 0.88 x budget before a step back (Moglob: 20 s)
 */
export function createGovernor({
  tier = null,
  signals = null,
  mem = null,
  vertices = null,
  triangles = null,
  clock = () => globalThis.performance?.now?.() ?? Date.now(),
  stepUpMs = 5000,
  stepDownMs = 20000,
} = {}) {
  const detected = tier ? { name: tier, why: 'override' } : detectTier(signals ?? deviceSignals())
  const T = TIERS[detected.name] ?? TIERS.desktop
  const B = tierBudgets(detected.name, mem ?? T.total)
  if (vertices != null) B.vertices = vertices
  if (triangles != null) B.triangles = triangles
  const drawnControl = drawController({ budget: B.triangles, clock })
  const pools = new Map()
  const listeners = new Set()
  const S = {
    evictions: 0,
    evictedBytes: 0,
    evictedByKind: Object.fromEntries(KINDS.map((k) => [k, 0])),
    peak: 0,
    level: 'ok',
    quality: 0,
    overSince: null,
    underSince: null,
    events: 0,
    lastEvent: null,
  }

  function emit(e) {
    S.events++
    S.lastEvent = e
    for (const f of listeners)
      try {
        f(e)
      } catch (error) {
        console.warn('governor listener', error)
      }
  }

  const sum = (kind, field) => {
    let t = 0
    for (const p of pools.values()) if (!kind || p.kind === kind) t += p[field]
    return t
  }
  const used = (kind) => sum(kind, 'bytes')
  const vertexTotal = () => sum('geometry', 'vertices')
  const budgetOf = (kind) => (kind ? B.kinds[kind] : B.total)

  /**
   * Idle items of the given pools, eviction order first: never an item on
   * screen (visible) or drawn in its pool's current or last frame (age < 1);
   * then the oldest (age in frames, in powers of two), then the farthest,
   * then the largest.
   */
  function candidates(filter) {
    const items = []
    for (const p of pools.values()) {
      if (!filter(p) || !p.idle) continue
      for (const it of p.idle()) {
        if (it.visible || !(it.age >= 1)) continue
        items.push({ ...it, pool: p })
      }
    }
    const band = (a) => Math.floor(Math.log2(1 + a))
    items.sort(
      (a, b) =>
        band(b.age) - band(a.age) ||
        (b.distance ?? 0) - (a.distance ?? 0) ||
        b.age - a.age ||
        (b.bytes ?? 0) - (a.bytes ?? 0),
    )
    return items
  }

  // Free items until `done()` is true. Returns the bytes freed.
  function free(filter, done) {
    if (done()) return 0
    let got = 0
    for (const it of candidates(filter)) {
      if (done()) break
      let b = 0
      try {
        b = it.free() ?? it.bytes ?? 0
      } catch (error) {
        console.warn('governor: free', it.pool.id, error)
        continue
      }
      got += b
      S.evictions++
      S.evictedBytes += b
      S.evictedByKind[it.pool.kind] += b
    }
    return got
  }

  /**
   * Keep every budget: for each kind, the total and the vertex cap, free idle
   * items when above HIGH (vertex cap: above the cap) down to LOW (vertex cap:
   * 0.85). Then the pressure level and, over time, the quality step.
   * `need` bytes of kind `needKind` about to be added count as used (room()).
   */
  function enforce(need = 0, needKind = null) {
    let freed = 0
    for (const k of KINDS) {
      const b = B.kinds[k],
        n = k === needKind ? need : 0
      if (used(k) + n > b * HIGH) freed += free((p) => p.kind === k, () => used(k) + n <= b * LOW)
    }
    if (used() + need > B.total * HIGH) freed += free(() => true, () => used() + need <= B.total * LOW)
    if (vertexTotal() > B.vertices)
      freed += free((p) => p.kind === 'geometry', () => vertexTotal() <= B.vertices * 0.85)
    const total = used()
    S.peak = Math.max(S.peak, total)
    let worst = 0,
      worstKind = null
    for (const k of KINDS) {
      const r = used(k) / B.kinds[k]
      if (r > worst) [worst, worstKind] = [r, k]
    }
    const rt = total / B.total,
      rv = vertexTotal() / B.vertices
    if (rt > worst) [worst, worstKind] = [rt, 'total']
    // The vertex cap may be passed by one refinement step (four children load
    // together): 'over' for vertices only above 1.05 x the cap.
    if (rv / 1.05 > worst) [worst, worstKind] = [rv / 1.05, 'vertices']
    const level = worst > 1 ? 'over' : worst > HIGH ? 'high' : 'ok'
    const now = clock()
    if (level !== S.level || freed) {
      const prev = S.level
      S.level = level
      if (level !== prev || freed) emit({ type: 'pressure', level, from: prev, kind: worstKind, ratio: worst, freed })
    }
    // Quality steps only when what is on screen is over a budget after the idle items went (Moglob rule 6).
    if (level === 'over') {
      S.underSince = null
      S.overSince ??= now
      const need = S.quality >= 1 ? stepUpMs * 2 : stepUpMs
      if (S.quality < 2 && now - S.overSince >= need) {
        S.quality++
        S.overSince = now
        emit({ type: 'quality', quality: S.quality, kind: worstKind, ratio: worst })
      }
    } else {
      S.overSince = null
      if (worst < 0.88 && S.quality > 0) {
        S.underSince ??= now
        if (now - S.underSince >= stepDownMs) {
          S.quality--
          S.underSince = now
          emit({ type: 'quality', quality: S.quality, kind: worstKind, ratio: worst })
        }
      } else S.underSince = null
    }
    return freed
  }

  const G = {
    tier: detected.name,
    label: T.label,
    why: detected.why,
    signals,
    budgets: B,
    HIGH,
    LOW,
    /**
     * A pool: register once by id (a second call returns the same pool and
     * takes new options). options: kind (KINDS), idle() -> [{ bytes, age
     * (frames since drawn), distance (m), visible, free() -> bytes }],
     * stats() -> object for the report, reserve: vertices (or () =>
     * vertices) of the vertex cap that other geometry pools leave to this one.
     */
    pool(id, { kind = 'geometry', idle = null, stats = null, reserve = 0 } = {}) {
      if (!KINDS.includes(kind)) throw Error('governor: unknown kind ' + kind)
      let p = pools.get(id)
      if (!p) {
        p = { id, kind, bytes: 0, vertices: 0, idle, stats, reserve }
        pools.set(id, p)
      } else {
        p.kind = kind
        if (idle) p.idle = idle
        if (stats) p.stats = stats
        if (reserve) p.reserve = reserve
      }
      return {
        id,
        /** Report what the pool holds now. */
        report({ bytes, vertices } = {}) {
          if (bytes != null) p.bytes = bytes
          if (vertices != null) p.vertices = vertices
        },
        get bytes() {
          return p.bytes
        },
        get vertices() {
          return p.vertices
        },
        /**
         * May the pool add `bytes` (and `verts`)? Frees idle items first when
         * the sum would pass HIGH x budget; true when it then fits the budget
         * of the kind, the total and the vertex cap.
         */
        room(bytes = 0, verts = 0) {
          const b = B.kinds[p.kind]
          if (used(p.kind) + bytes > b * HIGH || used() + bytes > B.total * HIGH) enforce(bytes, p.kind)
          const res = (o) => (typeof o.reserve === 'function' ? o.reserve() : o.reserve) || 0
          // Inside its own reserve a pool may always add vertices.
          const own = p.kind === 'geometry' && p.vertices + verts < res(p)
          let kept = 0
          for (const o of pools.values())
            if (o !== p && o.kind === 'geometry' && o.reserve)
              kept += Math.max(0, res(o) - o.vertices)
          return (
            used(p.kind) + bytes <= b &&
            used() + bytes <= B.total &&
            (p.kind !== 'geometry' || own || vertexTotal() + verts + kept < B.vertices)
          )
        },
        /** Remove the pool (its layer is gone). */
        dispose() {
          if (pools.get(id) === p) pools.delete(id)
        },
      }
    },
    enforce,
    used,
    vertices: vertexTotal,
    budget: budgetOf,
    /** Change the vertex cap (?budget=) or the total (MB). */
    setLimits({ vertices: v, mem: m, triangles: t } = {}) {
      if (v != null) B.vertices = v
      if (t != null) B.triangles = drawnControl.budget = t
      if (m != null) {
        const nb = tierBudgets(detected.name, m)
        B.total = nb.total
        B.kinds = nb.kinds
      }
    },
    /** Factor for the layers' screen-space error: the tier's, times the quality step's. */
    sseScale: () => T.sse * [1, 1.5, 2][S.quality],
    /**
     * The factor the layers apply every frame to their base error (which already has
     * the tier's): the quality step's times the drawn-triangle controller's.
     */
    qualityScale: () => [1, 1.5, 2][S.quality] * drawnControl.scale,
    /** The drawn-triangle controller's factor alone (1 without a drawn budget). */
    drawScale: () => drawnControl.scale,
    /** A rendered eye's main-pass triangles (field-gpu.js). Returns the drawn factor. */
    drawn: (n) => drawnControl.report(n),
    maxFetch: () => T.fetch,
    get quality() {
      return S.quality
    },
    get level() {
      return S.level
    },
    /** Listen for { type: 'pressure' | 'quality', ... }. Returns a remover. */
    on(f) {
      listeners.add(f)
      return () => listeners.delete(f)
    },
    stats() {
      const kinds = {}
      for (const k of KINDS) {
        const ps = [...pools.values()].filter((p) => p.kind === k)
        if (!ps.length && !used(k)) continue
        kinds[k] = { used: used(k), budget: B.kinds[k], pools: ps.map((p) => p.id) }
      }
      return {
        tier: G.tier,
        label: G.label,
        why: G.why,
        total: { used: used(), budget: B.total, peak: S.peak },
        vertices: { used: vertexTotal(), cap: B.vertices },
        kinds,
        pools: Object.fromEntries(
          [...pools.values()].map((p) => [
            p.id,
            { kind: p.kind, bytes: p.bytes, vertices: p.vertices, ...(p.stats ? p.stats() : {}) },
          ]),
        ),
        pressure: { level: S.level, quality: S.quality, sseScale: G.sseScale(), drawScale: drawnControl.scale, events: S.events, last: S.lastEvent },
        drawn: drawnControl.stats(),
        evictions: { items: S.evictions, bytes: S.evictedBytes, byKind: { ...S.evictedByKind } },
      }
    },
    /** Lines for the performance report. */
    lines() {
      const s = G.stats()
      const mb = (b) => (b === Infinity ? 'no limit' : (b / MB).toFixed(b < 10 * MB ? 1 : 0))
      const kinds = Object.entries(s.kinds)
        .map(
          ([k, v]) =>
            k + ' ' + mb(v.used) + '/' + mb(v.budget) + ' MB (' + v.pools.map((id) => id + ' ' + mb(s.pools[id].bytes)).join(', ') + ')',
        )
        .join(' · ')
      return [
        'Memory · tier ' + s.tier + ' (' + s.label + '; ' + s.why + ') · streamed ' + mb(s.total.used) + ' / ' + mb(s.total.budget) +
          ' MB, peak ' + mb(s.total.peak) + ' · pressure ' + s.pressure.level + ' · quality step ' + s.pressure.quality,
        ...(kinds ? ['Memory pools · ' + kinds] : []),
        'Memory · vertices ' + s.vertices.used.toLocaleString('en') + ' / ' +
          (s.vertices.cap === Infinity ? 'no cap' : s.vertices.cap.toLocaleString('en')) + ' · evicted ' + s.evictions.items + ' items, ' +
          mb(s.evictions.bytes) + ' MB',
        ...(s.drawn.budget < Infinity
          ? ['Memory · drawn triangles per eye ' + s.drawn.last.toLocaleString('en') + ' (peak ' + s.drawn.peak.toLocaleString('en') + ') / ' +
              s.drawn.budget.toLocaleString('en') + ' · error factor ' + s.drawn.scale.toFixed(2) + ' after ' + s.drawn.steps + ' steps']
          : []),
      ]
    },
  }
  return G
}

let shared = null
/** The page's governor (created at first use from the browser and the address). */
export function sharedGovernor() {
  if (!shared) {
    const o = governorOptions(globalThis.location?.search ?? '', globalThis.location?.hash ?? '')
    shared = createGovernor({ tier: o.tier, mem: o.mem, triangles: o.triangles })
  }
  return shared
}
/** The page's governor if one exists (for reports), else null. */
export const peekGovernor = () => shared

/** GPU bytes of an Object3D's geometries: vertex attributes, index, instance arrays. */
export function geometryBytes(object) {
  let bytes = 0
  object.traverse?.((o) => {
    const g = o.geometry
    if (g) {
      for (const a of Object.values(g.attributes ?? {})) bytes += a?.array?.byteLength ?? 0
      bytes += g.index?.array?.byteLength ?? 0
    }
    if (o.isInstancedMesh) bytes += (o.instanceMatrix?.array?.byteLength ?? 0) + (o.instanceColor?.array?.byteLength ?? 0)
  })
  return bytes
}
