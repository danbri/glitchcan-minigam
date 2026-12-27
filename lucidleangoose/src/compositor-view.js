// The compositor on the page: it runs the graph of engine/compositor.js. For each output
// it makes the drawn camera (the source camera or drone, then relief, telephoto or top
// down), puts the finish (looks.js) and style on it (userData.comp, read by field-gpu.js),
// applies the layers node to the world (buildings solid, ghost or off; below ground with
// the cut and its gauge; mirror; shadows), moves the drones, draws the panels (inset,
// minimap, agent view) on their own small stages under the tier budget, and takes the
// record node's stills with the credit strip. Design: docs/compositor-20261215.md.
import { Matrix4, PerspectiveCamera, Vector3 } from 'three'
import { NODE_TYPES, PRESETS, chainOf, fromShort, graphFromQuery, normalise, panelBudget, plan, presetGraph, STYLE_TIERS, setPart, toJsonLd, toShort, xrayOf } from './engine/compositor.js'
import { FIGURES, changedFigures, drawable, resolveFigure } from './engine/person-layers.js'
import { fieldStage } from './engine/field-gpu.js'
import { blendFinish, finishSettings, lookFor, timeOfDay, waterFor, waterSettings } from './engine/looks.js'
import { earth1Vars, glitchStrength } from './engine/earth-mirror.js'
import { docklandsFrame } from './engine/webmcp-world.js'
import { floatingOrigin } from './engine/floating-origin.js'
import { SMALL_TIERS, sharedGovernor } from './engine/governor.js'
import { creditStrip, sourcesOf } from './engine/sources.js'
import { underLayer } from './worlds/moglob-under.js'

const RIVER = 'https://danbri.github.io/londat/cwplans/docklands/data/river.json'
const PANELS = ['inset', 'minimap', 'agent']
// Building layers: the city, the Canary Wharf detail models, Moglob's cells and gap fill, and the place layers
// (proposals and past buildings, 'place:<id>').
const BUILDING_GROUPS = ['buildings', 'wharfDetail', 'moglobCells', 'moglobGap']
const buildingGroups = (w) => [...BUILDING_GROUPS, ...[...(w.objects?.keys() ?? [])].filter((k) => String(k).startsWith('place:'))]
const GROUND_GROUPS = ['terrain', 'land']
const GHOST = 0.2
const FAINT = 0.25
const DOCKLANDS_WORLDS = ['moglob', 'london']
const DRONE_OWNER = Object.freeze({ kind: 'installation', id: 'compositor-drones', label: 'Drone' })

/** Ease a value from a to b by the share k (0..1). */
const deg = Math.PI / 180

// ---------- drones: moving cameras in the Docklands model frame (metres; x east, z south)
function polyline(pts) {
  const cum = [0]
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  return { pts, cum, len: cum.at(-1) }
}
function along(pl, s) {
  s = Math.max(0, Math.min(pl.len - 0.01, s))
  let lo = 0,
    hi = pl.cum.length - 1
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1
    if (pl.cum[m] <= s) lo = m
    else hi = m
  }
  const a = pl.pts[lo],
    b = pl.pts[hi]
  const t = (s - pl.cum[lo]) / Math.max(0.01, pl.cum[hi] - pl.cum[lo])
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    l = Math.hypot(dx, dz) || 1
  return { x: a[0] + dx * t, z: a[1] + dz * t, hx: dx / l, hz: dz / l }
}

/**
 * A drone: vehicle copter (circles 400 m round a centre at 120 m), boat (the Thames
 * centre line, 3 m eye, back and forth), walk (Crumble's walking loop, 1.7 m eye).
 * pose(dt) moves it and returns { eye, target } in world units.
 */
export function createDrone(vehicle, { scale, groundAt, centre, river = null, loop = null, speed = 1 }) {
  const camera = new PerspectiveCamera(55, 16 / 9, 0.2 * scale, 9000)
  camera.name = 'drone:' + vehicle
  let s = 0,
    dir = 1,
    angle = 0
  const ground = (x, z) => (groundAt ? groundAt(x * scale, z * scale) / scale : 3.8)
  const path = vehicle === 'boat' && river ? polyline(river) : vehicle === 'walk' && loop ? polyline([...loop, loop[0]]) : null
  if (vehicle === 'boat' && path) s = path.len * 0.62
  const eye = new Vector3(),
    target = new Vector3()
  function pose(dt) {
    let x, z, y, hx, hz, down
    if (vehicle === 'copter' || !path) {
      const R = vehicle === 'copter' ? 400 : 30
      const v = (vehicle === 'copter' ? 15 : 1.4) * speed
      angle += (v * dt) / R
      x = centre[0] + R * Math.cos(angle)
      z = centre[1] + R * Math.sin(angle)
      hx = -Math.sin(angle)
      hz = Math.cos(angle)
      y = vehicle === 'copter' ? ground(centre[0], centre[1]) + 120 : ground(x, z) + 1.7
      down = vehicle === 'copter' ? 20 : 2
    } else if (vehicle === 'boat') {
      s += 6 * speed * dt * dir
      if (s > path.len - 1 || s < 1) dir = -dir
      const p = along(path, s)
      x = p.x
      z = p.z
      hx = p.hx * dir
      hz = p.hz * dir
      y = 3
      down = 3
    } else {
      s = (s + 1.4 * speed * dt) % path.len
      const p = along(path, s)
      x = p.x
      z = p.z
      hx = p.hx
      hz = p.hz
      y = ground(x, z) + 1.7
      down = 2
    }
    eye.set(x, y, z).multiplyScalar(scale)
    const d = 100
    target.set(x + hx * d, y - Math.tan(down * deg) * d, z + hz * d).multiplyScalar(scale)
    camera.position.copy(eye)
    camera.up.set(0, 1, 0)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    return { eye, target }
  }
  return { vehicle, camera, pose, eye, target, path: !!path }
}

// ---------- camera operations
const S = new Matrix4()
const v3 = new Vector3()
/** Telephoto: the eye far back along a fixed pitch and a heading in steps; the lens narrowed to keep the framing. */
export function telephoto(cam, target, p) {
  const d = Math.max(1e-3, cam.position.distanceTo(target))
  v3.copy(cam.position).sub(target)
  let a = Math.atan2(v3.x, v3.z)
  if (p.snap > 0) a = Math.round((a / deg - p.offset) / p.snap) * p.snap * deg + p.offset * deg
  const pitch = p.pitch * deg
  const D = d * p.factor
  cam.position.set(Math.sin(a) * Math.cos(pitch), Math.sin(pitch), Math.cos(a) * Math.cos(pitch)).multiplyScalar(D).add(target)
  cam.fov = (2 * Math.atan(Math.tan((cam.fov * deg) / 2) / p.factor)) / deg
  cam.near = Math.max(cam.near, D - d * 3)
  cam.far = D + d * 6
  cam.up.set(0, 1, 0)
  cam.lookAt(target)
}
/** Top down over target, north (-z) up, height in metres. */
export function topdown(cam, target, p, scale) {
  const h = p.height * scale
  cam.position.set(target.x, target.y + h, target.z)
  cam.up.set(0, 0, -1)
  cam.lookAt(target.x, target.y, target.z)
  cam.fov = p.fov
  cam.near = Math.max(0.5 * scale, h - 600 * scale)
  cam.far = h + 300 * scale
}
/** Vertical exaggeration: the drawn camera's world matrix with a y scale of 1 / vz (as Moglob's setVz). */
export function relief(cam, vz) {
  cam.updateMatrixWorld()
  S.makeScale(1, 1 / vz, 1).multiply(cam.matrixWorld)
  cam.matrixAutoUpdate = false
  cam.matrix.copy(S)
  cam.matrixWorld.copy(S)
  cam.matrixWorldInverse.copy(S).invert()
  cam.position.setFromMatrixPosition(S)
}

/**
 * Mount the compositor. player: the Player; cameras: the camera registry;
 * unitsPerMetre(): world units a metre; worldId(): the open world's id.
 */
export function compositorView(player, { cameras, unitsPerMetre = () => 1, worldId = () => null, parent = document.body, base = '/' } = {}) {
  let graph = presetGraph('default')
  let current = { ...plan(graph), xray: xrayOf(graph) }
  let error = null
  const listeners = new Set()
  const derived = new Map()
  const last = new Map()
  const drones = new Map()
  const panels = new Map()
  const captures = []
  const ghosted = new WeakMap()
  let applied = { world: null, buildings: 'solid', faint: false, revision: -1, at: 0 }
  let under = null,
    underWorld = null,
    underData = null,
    underLoading = null
  let river = null,
    riverLoading = null
  let clock = performance.now()
  const stats = { mainDerived: false, frames: 0, look: null, context: null }
  // One history for the graph and for what other layer lists do (record): entries { undo, redo }.
  const past = [],
    future = []
  let revision = 0,
    settled = graph,
    replaying = false

  // ---------- set and read
  function input(x) {
    if (x == null || x === '') return presetGraph('default')
    if (typeof x === 'string') return fromShort(x)
    if (x.preset && !x.nodes) return presetGraph(x.preset)
    if (x.short) return fromShort(x.short)
    return normalise(x.graph ?? x)
  }
  function set(x, { hash = true, quiet = false } = {}) {
    const g = input(x)
    const p = plan(g)
    graph = g
    current = { ...p, xray: xrayOf(p.graph) }
    error = null
    syncDrones()
    syncPanels()
    applied.revision = -1
    player.stillFrame = null
    if (hash && !quiet) writeHash()
    if (!quiet) {
      const from = settled
      settled = g
      if (toShort(from) !== toShort(g)) record({ undo: () => set({ graph: from }), redo: () => set({ graph: g }) })
      for (const f of listeners) f()
    }
    return get()
  }
  /** A change that is done: undo() and redo() of this view then take it back and do it again. */
  function record(entry) {
    revision++
    if (replaying) return
    past.push(entry)
    if (past.length > 24) past.shift()
    future.length = 0
  }
  function replay(from, to, op) {
    const entry = from.at(-1)
    if (!entry) throw new Error('No layer or compositor change to ' + op + '.')
    replaying = true
    try {
      entry[op]()
    } finally {
      replaying = false
    }
    to.push(from.pop())
    return get()
  }
  function get() {
    return {
      revision,
      can_undo: past.length > 0,
      can_redo: future.length > 0,
      short: toShort(graph),
      preset: graph.preset && toShort(graph) === graph.preset ? graph.preset : null,
      graph: toJsonLd(graph),
      outputs: current.outputs.map((o) => ({
        id: o.id,
        type: o.type,
        source: o.source,
        camera_ops: Object.keys(o.camera),
        style: o.style?.type ?? null,
        ...(PANELS.includes(o.type) ? { panel: panelStatus(o.id) } : {}),
      })),
      layers: { ...current.layers, under_stats: under ? { ...under.stats } : null },
      people: Object.fromEntries(people().map((k) => [k, person(k).map(({ id, state, clear, ops, dropped }) => ({ layer: id, state, ...(!drawable(state) ? {} : { clear, ...(Object.keys(ops).length ? { ops } : {}), ...(dropped ? { dropped } : {}) }) }))])),
      drones: [...drones.values()].map((d) => ({ id: d.id, vehicle: d.drone.vehicle, ride: d.ride, path: d.drone.path })),
      main_camera_derived: stats.mainDerived,
      look: stats.look,
      // the Earth -1 glitch now, 0..1 (60 s after a crossing it is 0: earth-mirror.js glitchStrength)
      glitch: stats.glitch ?? 0,
      place_time: stats.context,
      scene_target: player.stage?.scene ? { hdr: player.stage.scene.hdr, format: player.stage.scene.format, bytes_per_pixel: player.stage.scene.bytes } : null,
      tier: sharedGovernor().stats().tier,
      pressure: sharedGovernor().stats().pressure?.level ?? null,
      error,
    }
  }

  // ---------- the layers of a person (engine/person-layers.js). A world gives the states of its people:
  // world.personLayers() -> { ana: { shirt: 'live', coat: 'none' } }.
  const statesOf = (figure) => player.world?.personLayers?.()?.[figure] ?? null
  const people = () => Object.keys(player.world?.personLayers?.() ?? {}).filter((k) => FIGURES[k])
  /** What a person draws now: each layer with its state, clearness and operations; set: the nodes, also those that change nothing. */
  function person(figure) {
    const parts = current.figures[figure] ?? {}
    return resolveFigure(figure, parts, { tier: sharedGovernor().stats().tier, live: statesOf(figure) }).map((l) => ({ ...l, set: parts[l.id] ?? {}, kind: player.world?.personKinds?.()?.[figure]?.[l.id] ?? null }))
  }
  /** One operation on one layer; null takes the operation away. quiet: while a finger moves (no link, no listeners). */
  function setPersonPart(figure, layer, op, values, options) {
    return set({ graph: setPart(graph, figure, layer, op, values) }, options)
  }
  function showParts(figure, clear) {
    let g = graph
    for (const [id, v] of Object.entries(clear)) g = setPart(g, figure, id, 'show', v === (FIGURES[figure].off.includes(id) ? 0 : 1) ? null : { clear: v })
    // A layer that was asked for and would go away with its holder (a belt without trousers) is named in the graph.
    const now = resolveFigure(figure, plan(g).figures[figure] ?? {}, { live: statesOf(figure) })
    for (const [id, v] of Object.entries(clear)) if (v > 0 && now.find((l) => l.id === id)?.clear === 0) g = setPart(g, figure, id, 'show', { clear: v })
    return set({ graph: g })
  }
  function clearPerson(figure) {
    const g = structuredClone(graph), join = g.nodes.find((n) => n.type === 'join')
    delete g.preset
    if (!join) return get()
    const at = new Map(g.nodes.map((n) => [n.id, n])), gone = new Set()
    join.in = join.in.filter((id) => {
      const chain = []
      for (let n = at.get(id); n; n = at.get(n.in[0])) chain.push(n)
      if (chain.at(-1).figure !== figure) return true
      for (const n of chain) gone.add(n.id)
      return false
    })
    if (!join.in.length) { gone.add(join.id); for (const n of g.nodes) n.in = n.in.filter((id) => id !== join.id) }
    g.nodes = g.nodes.filter((n) => !gone.has(n.id))
    return set({ graph: g })
  }

  // ---------- the deep link: #<world>?...&comp=<short> (left out for the default)
  function writeHash() {
    const h = location.hash
    if (!h || h === '#') return
    const [route, query = ''] = h.slice(1).split('?')
    const q = new URLSearchParams(query)
    const short = toShort(graph)
    if (short === 'default') q.delete('comp')
    else q.set('comp', short)
    const enc = (v) => encodeURIComponent(v).replace(/%3A/gi, ':').replace(/%2F/gi, '/').replace(/%2C/gi, ',').replace(/%40/gi, '@')
    const text = [...q].map(([k, v]) => (v === '' ? enc(k) : enc(k) + '=' + enc(v))).join('&')
    const next = '#' + route + (text ? '?' + text : '')
    if (next !== h) history.replaceState(history.state, '', location.pathname + location.search + next)
  }
  function worldLoaded() {
    try {
      const g = graphFromQuery(location.hash, location.search)
      set(g ?? graph, { hash: false })
    } catch (e) {
      error = String(e?.message || e)
      set('default', { hash: false })
      error = 'The compositor link was not read: ' + error
    }
    past.length = future.length = 0
  }

  // ---------- drones
  function syncDrones() {
    const want = new Map()
    for (const o of current.outputs) if (o.source.drone) want.set(o.sourceId, o.source)
    for (const [id, d] of drones)
      if (!want.has(id) || want.get(id).drone !== d.drone.vehicle) {
        cameras?.remove(d.cameraId)
        drones.delete(id)
      }
    for (const [id, src] of want) {
      if (drones.has(id)) {
        Object.assign(drones.get(id), { ride: src.ride, speed: src.speed })
        continue
      }
      const w = player.world
      if (!w) continue
      const scale = unitsPerMetre()
      const t = player.controls.target
      if (src.drone === 'boat' && !river) loadRiver()
      const drone = createDrone(src.drone, {
        scale,
        groundAt: w.groundAt,
        centre: [t.x / scale, t.z / scale],
        river: river?.thames?.map((p) => [p[0], p[1]]) ?? null,
        loop: w.moglob?.loop?.points ?? null,
        speed: src.speed,
      })
      const cameraId = 'drone:' + src.drone
      try {
        cameras?.remove(cameraId)
        cameras?.create({ owner: DRONE_OWNER, name: src.drone[0].toUpperCase() + src.drone.slice(1) + ' drone', purpose: 'look', id: cameraId })
      } catch {}
      drones.set(id, { id, drone, ride: src.ride, speed: src.speed, cameraId, world: w })
    }
  }
  function loadRiver() {
    riverLoading ??= fetch(RIVER)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        river = j
        // A boat made before the river came in starts again on it.
        for (const [id, d] of drones) if (d.drone.vehicle === 'boat' && !d.drone.path) drones.delete(id)
        syncDrones()
      })
      .catch(() => null)
  }
  function stepDrones(dt) {
    for (const d of drones.values()) {
      if (d.world !== player.world) continue
      const { eye, target } = d.drone.pose(dt)
      const e = cameras?.get(d.cameraId)
      if (e?.object) {
        e.object.position.copy(eye)
        e.target.copy(target)
        e.object.up.set(0, 1, 0)
        e.object.lookAt(target)
        e.object.updateMatrixWorld()
      }
      if (d.ride && !player.immersive) {
        player.followHeld = true
        player.camera.position.copy(eye)
        player.controls.target.copy(target)
        player.camera.lookAt(target)
        player.camera.updateMatrixWorld()
      }
    }
  }

  // ---------- the source camera of an output and its target
  function sourceOf(o) {
    if (o.source.drone) {
      const d = drones.get(o.sourceId)
      return d ? { cam: d.drone.camera, target: d.drone.target, label: d.drone.vehicle + ' drone' } : null
    }
    const id = o.source.camera
    if (id === 'person') return { cam: player.camera, target: player.controls.target, label: 'Your view' }
    const e = cameras?.get(id)
    if (!e?.object) return null
    return { cam: e.object, target: e.target ?? player.controls.target, label: e.owner?.label ? e.owner.label + ' · ' + e.name : e.name }
  }
  // The drawn camera of an output: the source itself when nothing changes it (the main view, your camera).
  function cameraFor(o, aspect = null, src = sourceOf(o)) {
    if (!src) return null
    const plain = !Object.keys(o.camera).length && !o.style && !o.finish && aspect == null
    if (plain && (o.source.camera === 'person' || o.source.drone?.length)) return src.cam
    let cam = derived.get(o.id)
    if (!cam) derived.set(o.id, (cam = new PerspectiveCamera()))
    cam.copy(src.cam, false)
    cam.matrixAutoUpdate = true
    if (aspect != null) {
      cam.aspect = aspect
      cam.clearViewOffset()
    }
    const scale = unitsPerMetre()
    if (o.camera.telephoto) telephoto(cam, src.target, o.camera.telephoto)
    if (o.camera.topdown) topdown(cam, src.target, o.camera.topdown, scale)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    if (o.camera.relief && o.camera.relief.vz !== 1 && !player.immersive) relief(cam, o.camera.relief.vz)
    const moved = last.get(o.id)
    const now = cam.matrixWorld.elements.join(',')
    last.set(o.id, now)
    const tier = sharedGovernor().stats().tier
    cam.userData.comp =
      o.finish || o.style
        ? {
            finish: o.finish ? { ...finishFor(o.finish, tier), tier, ...(o.film && { film: o.film }) } : null,
            style: o.style ? { passes: [o.style] } : null,
            styleFrame: {
              moving: moved != null && moved !== now,
              dpr: Math.min(2, globalThis.devicePixelRatio || 1),
              paintScale: (STYLE_TIERS[tier] ?? STYLE_TIERS.desktop).paintScale,
              metres: 1 / scale,
            },
          }
        : undefined
    return cam
  }

  // The place and time of the open world, for the looks (looks.js LOOK_RULES): world id, body, time of day, lon, lat.
  function placeTime() {
    const w = player.world
    const id = worldId()
    const body = w?.body ?? (/titan|expedition|drift/.test(id ?? '') || w?.titanCity ? 'titan' : 'earth')
    let lat = null,
      lon = null,
      solarHour = null
    if (DOCKLANDS_WORLDS.includes(id)) {
      const k = unitsPerMetre() || 1
      const t = player.controls.target
      try {
        const g = docklandsFrame().toGeodetic([t.x / k, t.y / k, t.z / k])
        lat = g.lat
        lon = g.lon
      } catch {}
    }
    if (w?.sunInstant != null && lon != null) solarHour = ((((w.sunInstant / 3600000) % 24) + lon / 15) % 24 + 24) % 24
    // The sun at the looked-at point where the world has one (Moglob's sky), else the world's named lighting
    // (Titan's own clock: world.lighting), else its clock's look.
    const sunUp = w?.sky?.targetSunUp ?? null
    const named = w?.lighting ?? w?.clock?.look ?? (w?.preset?.night ? 'night' : null)
    const time = timeOfDay(sunUp != null ? { sunUp, solarHour } : { look: named, solarHour })
    // Story state the world has applied (Moglob's world.earth1: the Earth -1 achievements, earth-mirror.js).
    const vars = w?.earth1 ? earth1Vars(w.earth1) : null
    return { world: id, body: body === 'earth-1' ? 'earth-1' : body, time, lat, lon, vars }
  }
  // The finish for this tier and world: the look (the node's, or the place and time's) and the tier's caps.
  function finishFor(f, tier) {
    const ctx = placeTime()
    let look = f.look === 'auto' ? lookFor(ctx) : f.look
    look = player.world?.atlas?.finishes?.looks?.[look] ?? look // a person near the camera has looks of its own
    // The Earth -1 glitch runs for a minute after a crossing, then eases out into the place's own look
    // (earth-mirror.js glitchStrength; docs/multiverse-20261215.md section 0h). Reduced motion: a short tint only.
    let out
    if (f.look === 'auto' && look === 'earth-1-glitch') {
      const w = player.world
      const still = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      const since = w?.earth1Since != null ? (performance.now() - w.earth1Since) / 1000 : null
      const k = glitchStrength(since, { reduced: still })
      const clean = lookFor({ ...ctx, vars: { ...ctx.vars, earth1_clear: true } })
      stats.glitch = k
      out = blendFinish(finishSettings(f, look, tier), finishSettings(f, clean, tier), k, { still })
      if (k <= 0) look = clean
    } else {
      stats.glitch = 0
      out = finishSettings(f, look, tier)
    }
    stats.look = look
    stats.context = ctx
    // The world's veil (Moglob's dip that masks the Earth -1 mirror turning: earth-mirror.js createDip).
    const veil = player.world?.veil ?? 0
    // untouched: the node has its first values. A world with its own tone (world.atlas.finishes) then keeps it.
    // On phones, tablets and headsets, and in Lite, such a world starts with the colours of its look only (simple): portrait took 23 to 36 % more time for a frame (docs/one-platform.md).
    // A world with a start look (finishes.looks) draws 'portrait' itself in its last pass (engine/ana/look.js); 'plain' gives its own tone; another look comes from the finish pass.
    const first = NODE_TYPES.finish.params, looks = player.world?.atlas?.finishes?.looks, plain = f.look === 'plain', own = !looks || plain || look === 'portrait'
    const untouched = !(veil > 0) && own && Object.keys(first).every((k) => f[k] === first[k].default || (k === 'look' && (plain || look === 'portrait')))
    return { ...out, untouched, plain: plain && untouched, simple: untouched && !!looks && f.look === 'auto' && (SMALL_TIERS.includes(sharedGovernor().stats().tier) || !!player.economy), ...(veil > 0 && { exposure: out.exposure * (1 - veil) }) }
  }

  /** The camera the main view draws this frame (Player calls it before each render). */
  function drawCamera() {
    const now = performance.now()
    const dt = Math.min(0.2, (now - clock) / 1000)
    clock = now
    const w = player.world
    if (!w) return player.camera
    if (applied.world !== w) worldChanged(w)
    stepDrones(player.paused ? 0 : dt)
    applyLayers(w, now)
    const main = current.outputs.find((o) => o.type === 'main')
    // A headset's eyes (field-gpu.js, a float target): the main chain's look with the xr caps (no glow, contact
    // shade, depth of field, vignette or glitch band; the same for both eyes).
    if (player.stage && !player.immersive) player.stage.xrFinish = main?.finish ? finishFor(main.finish, 'xr') : null
    if (player.immersive || !main) return player.camera
    const ride = main.source.drone && drones.get(main.sourceId)?.ride
    const o = ride ? { ...main, source: { camera: 'person' } } : main
    const cam = cameraFor(o) ?? player.camera
    stats.mainDerived = cam !== player.camera
    return cam
  }

  // ---------- layers
  function worldChanged(w) {
    applied = { world: w, buildings: 'solid', faint: false, revision: -1, at: 0 }
    under?.dispose()
    under = null
    underWorld = null
    for (const [id, d] of drones) {
      cameras?.remove(d.cameraId)
      drones.delete(id)
    }
    syncDrones()
  }
  function eachMaterial(names, fn) {
    const w = player.world
    for (const name of names) {
      const g = w.objects?.get(name)
      if (!g) continue
      g.traverse((o) => {
        if (!o.isMesh || o.isPoints) return
        for (const m of Array.isArray(o.material) ? o.material : [o.material])
          // The WebGPU mesh pass reads transparent, opacity and depthWrite of every material, shader materials too.
          if (m && !m.isPointsMaterial && m.blending !== 2 /* AdditiveBlending */) fn(m)
      })
    }
  }
  function see(m, opacity) {
    if (!ghosted.has(m)) ghosted.set(m, { transparent: m.transparent, opacity: m.opacity, depthWrite: m.depthWrite })
    m.transparent = true
    m.opacity = opacity
    m.depthWrite = false
  }
  function unsee(m) {
    const o = ghosted.get(m)
    if (!o) return
    Object.assign(m, o)
    ghosted.delete(m)
  }
  let figures = {}
  function applyLayers(w, now) {
    const L = current.layers
    w.shadows = L.shadows
    // the analytic sky's cloud layer (gpu-ocean.js), Titan's street smog and height haze (titan-city.js)
    w.clouds = L.clouds
    w.streetSmog = L.smog
    // Titan's height haze (titan-city.js preset.haze; was ?haze=0)
    w.titanHaze = L.haze !== false
    // the water's optics (looks.js WATERS: the layers node's water, or the place's), lit for the time of day: the
    // light of bodies in water (field-water.js) and the underwater fog of the finish (field-gpu.js)
    const ctx = placeTime()
    w.water = waterSettings(L.water === 'auto' || !L.water ? waterFor(ctx) : L.water, ctx.time)
    stats.water = w.water.id
    // the anatomy x-ray of the character the anatomy panel shows (src/anatomy-panel.js reads it)
    const xray = current.xray
    w.anatomyLook = xray.skin === 'solid' && !xray.anatomy ? null : xray
    // A figure as at the start is no figure: then the world takes its short path (after "Dressed").
    if (figures.from !== current.figures) figures = { from: current.figures, changed: changedFigures(current.figures) }
    w.personLook = figures.changed
    const faint = !!L.under
    const mode = L.buildings
    // Streamed tiles bring new materials: look again when the world changes, at most twice a second.
    const stale = w.revision !== applied.revision && now - applied.at > 500
    if (stale || mode !== applied.buildings || faint !== applied.faint) {
      for (const name of buildingGroups(w)) {
        const g = w.objects?.get(name)
        if (g) g.visible = mode !== 'off'
      }
      eachMaterial(buildingGroups(w), (m) => (mode === 'ghost' ? see(m, GHOST) : unsee(m)))
      eachMaterial(GROUND_GROUPS, (m) => (faint ? see(m, FAINT) : unsee(m)))
      applied.buildings = mode
      applied.faint = faint
      applied.revision = w.revision
      applied.at = now
      w.revision++
      applied.revision = w.revision
    }
    if (L.under && DOCKLANDS_WORLDS.includes(worldId())) {
      if (!underData) loadUnder()
      else {
        if (!under || underWorld !== w) {
          under?.dispose()
          under = underLayer(underData, { scale: unitsPerMetre(), cut: L.cut })
          underWorld = w
          w.scene.add(under.group)
          w.revision++
        }
        if (under.set(L.cut)) w.revision++
        under.group.visible = true
      }
    } else if (under) {
      // Free the below-ground meshes when the layer is off: they count against the memory governor's budget,
      // and under pressure the panels pause. Rebuilding takes about 150 ms.
      under.group.removeFromParent()
      under.dispose()
      under = null
      underWorld = null
      w.revision++
    }
    gauge.show(!!L.under && DOCKLANDS_WORLDS.includes(worldId()), L.cut)
    // the traffic draws the cars in tunnels only while the ground is see-through (moglob-traffic.js)
    w.belowGround = !!L.under && DOCKLANDS_WORLDS.includes(worldId())
  }
  function loadUnder() {
    underLoading ??= fetch(base + 'moglob/under.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(Error('under.json ' + r.status))))
      .then((j) => (underData = j))
      .catch((e) => {
        error = 'Below ground data unavailable: ' + String(e?.message || e)
        underLoading = null
      })
  }

  // ---------- the depth gauge (Moglob's: 60 to -40 m above ODN), at the right edge
  const gauge = (() => {
    const box = document.createElement('div')
    box.className = 'comp-gauge'
    box.setAttribute('role', 'slider')
    box.setAttribute('aria-label', 'Cut height, metres above Ordnance Datum Newlyn')
    box.setAttribute('aria-valuemin', '-40')
    box.setAttribute('aria-valuemax', '60')
    box.tabIndex = 0
    Object.assign(box.style, {
      position: 'fixed', right: '6px', top: '22%', height: '46%', width: '44px', zIndex: '6', borderRadius: '10px',
      background: 'linear-gradient(#8fd3ff33, #b05cff55)', border: '1px solid #ffffff55', touchAction: 'none', cursor: 'ns-resize',
    })
    const mark = document.createElement('div')
    Object.assign(mark.style, { position: 'absolute', left: '-2px', right: '-2px', height: '3px', background: '#ffd36b', boxShadow: '0 0 6px #ffd36b' })
    const label = document.createElement('div')
    Object.assign(label.style, { position: 'absolute', right: '48px', transform: 'translateY(-50%)', font: '600 12px/1.2 system-ui, sans-serif', color: '#fff', background: '#000a', padding: '2px 6px', borderRadius: '6px', whiteSpace: 'nowrap' })
    const zero = document.createElement('div')
    Object.assign(zero.style, { position: 'absolute', left: '0', right: '0', top: '60%', borderTop: '1px dashed #fff8' })
    box.append(zero, mark, label)
    box.hidden = true
    parent.append(box)
    const at = (cut) => (60 - cut) / 100
    function setFromY(y) {
      const r = box.getBoundingClientRect()
      const cut = Math.round((60 - ((y - r.top) / r.height) * 100) * 2) / 2
      setCut(Math.max(-40, Math.min(60, cut)))
    }
    box.addEventListener('pointerdown', (e) => {
      box.setPointerCapture(e.pointerId)
      setFromY(e.clientY)
    })
    box.addEventListener('pointermove', (e) => {
      if (box.hasPointerCapture(e.pointerId)) setFromY(e.clientY)
    })
    box.addEventListener('keydown', (e) => {
      const step = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0
      if (step) setCut(Math.max(-40, Math.min(60, current.layers.cut + step)))
    })
    return {
      el: box,
      show(on, cut) {
        box.hidden = !on || !!player.immersive
        if (box.hidden) return
        mark.style.top = at(cut) * 100 + '%'
        label.style.top = at(cut) * 100 + '%'
        const text = 'Cut ' + cut + ' m'
        if (label.textContent !== text) {
          label.textContent = text
          box.setAttribute('aria-valuenow', String(cut))
          box.setAttribute('aria-valuetext', cut + ' metres above ODN')
        }
      },
    }
  })()
  function setCut(cut) {
    const nodes = graph.nodes.map((n) => (n.type === 'layers' ? { ...n, cut } : n))
    if (!nodes.some((n) => n.type === 'layers')) return
    set({ nodes })
  }

  // ---------- panels: inset, minimap, agent view, each a small stage of its own
  const corners = { br: { right: '8px', bottom: '88px' }, bl: { left: '8px', bottom: '88px' }, tr: { right: '8px', top: '64px' }, tl: { left: '8px', top: '64px' } }
  function makePanel(o) {
    const box = document.createElement('figure')
    box.className = 'comp-panel comp-' + o.type
    Object.assign(box.style, { position: 'fixed', margin: '0', zIndex: '5', background: '#000', border: '2px solid ' + (o.type === 'agent' ? '#ffb02e' : o.type === 'minimap' ? '#7ee081' : '#4fd6ff'), borderRadius: '6px', overflow: 'hidden', pointerEvents: 'none' })
    const canvas = document.createElement('canvas')
    Object.assign(canvas.style, { display: 'block', position: 'static', inset: 'auto', cursor: 'default' })
    const caption = document.createElement('figcaption')
    Object.assign(caption.style, { font: '600 11px/1.3 system-ui, sans-serif', color: '#fff', padding: '2px 6px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' })
    box.append(canvas, caption)
    let dot = null
    if (o.type === 'minimap') {
      dot = document.createElement('div')
      Object.assign(dot.style, { position: 'absolute', left: '50%', top: '50%', width: '0', height: '0', borderLeft: '6px solid transparent', borderRight: '6px solid transparent', borderBottom: '14px solid #ffd36b', transformOrigin: '50% 70%', filter: 'drop-shadow(0 0 2px #000)' })
      const north = document.createElement('div')
      north.textContent = 'N'
      Object.assign(north.style, { position: 'absolute', top: '3px', left: '50%', transform: 'translateX(-50%)', font: '700 11px system-ui', color: '#fff', textShadow: '0 0 3px #000' })
      box.append(dot, north)
    }
    box.hidden = true
    parent.append(box)
    return { id: o.id, type: o.type, box, canvas, caption, dot, stage: null, starting: false, error: null, last: 0, frames: 0, budget: null, origin: null, world: null, pool: null }
  }
  function disposePanel(p) {
    p.stage?.dispose()
    p.pool?.dispose?.()
    p.box.remove()
  }
  function syncPanels() {
    const want = current.outputs.filter((o) => PANELS.includes(o.type))
    for (const [id, p] of panels)
      if (!want.some((o) => o.id === id && o.type === p.type)) {
        disposePanel(p)
        panels.delete(id)
      }
    for (const o of want) if (!panels.has(o.id)) panels.set(o.id, makePanel(o))
  }
  function panelStatus(id) {
    const p = panels.get(id)
    if (!p) return null
    return { running: !!p.stage, frames: p.frames, budget: p.budget, error: p.error, ms: p.ms ?? null }
  }
  function drawPanels(now) {
    const gov = sharedGovernor()
    const st = gov.stats()
    let index = 0
    for (const o of current.outputs) {
      if (!PANELS.includes(o.type)) continue
      const p = panels.get(o.id)
      if (!p) continue
      const budget = (p.budget = panelBudget({ tier: st.tier, pressure: st.pressure.level, quality: st.pressure.quality, xr: !!player.xr, software: !!player.stage?.software, type: o.type, index: index++ }))
      if (!budget.on) {
        p.box.hidden = true
        // Free a stopped panel's stage, also when paused for memory pressure, and wait 10 s before a restart
        // (no on-off flicker at the edge of the budget).
        if (p.stage) {
          p.stage.dispose()
          p.stage = null
          if (budget.paused) p.holdUntil = now + 10000
        }
        continue
      }
      const src = sourceOf(o)
      p.box.hidden = false
      Object.assign(p.box.style, { left: '', right: '', top: '', bottom: '' }, corners[o.params.corner] ?? corners.br)
      p.caption.textContent = o.type === 'minimap' ? 'Map · north up' : o.type === 'inset' && o.params.label !== 'Inset' ? o.params.label : src?.label ?? 'Camera ' + (o.source.camera ?? o.source.drone) + ' (not yet made)'
      if (p.canvas.width !== budget.width || p.canvas.height !== budget.height) {
        p.canvas.width = budget.width
        p.canvas.height = budget.height
        p.canvas.style.width = budget.width + 'px'
        p.canvas.style.height = budget.height + 'px'
        // The box is the picture's width: a long caption (an agent's name and camera) widened it, and the black
        // figure background showed as a black right part of the panel.
        p.box.style.width = budget.width + 'px'
      }
      if (p.dot) {
        const c = player.camera.position,
          t = player.controls.target
        const a = Math.atan2(t.x - c.x, -(t.z - c.z))
        p.dot.style.transform = 'translate(-50%, -70%) rotate(' + a / deg + 'deg)'
      }
      if (!src) continue
      if (!p.stage) {
        if (p.starting || p.error || now < (p.holdUntil ?? 0)) continue
        p.starting = true
        fieldStage(p.canvas, (err) => (p.error = String(err?.message || err)))
          .then((s) => {
            s.panel = true
            p.stage = s
          })
          .catch((err) => (p.error = String(err?.message || err)))
          .finally(() => (p.starting = false))
        continue
      }
      if (now - p.last < 1000 / budget.hz || p.stage.busy) continue
      p.last = now
      const world = player.world
      if (p.world !== world) {
        p.world = world
        p.origin = floatingOrigin(world.originOptions)
      }
      const cam = cameraFor(o, budget.width / budget.height)
      const saved = world.floatingOrigin
      world.floatingOrigin = p.origin
      const t0 = performance.now()
      try {
        p.stage.render(world, cam, true)
        p.frames++
        p.ms = Math.round((performance.now() - t0) * 10) / 10
      } catch (err) {
        p.error = String(err?.message || err)
        p.stage.dispose()
        p.stage = null
      } finally {
        world.floatingOrigin = saved
      }
    }
  }

  // ---------- record: a still of the main view with the credit strip
  function capture({ output = 'main', quality, format = 'jpeg' } = {}) {
    const o = current.outputs.find((x) => x.id === output || x.type === output)
    if (!o) return Promise.reject(Error('No output ' + output + '. Outputs: ' + current.outputs.map((x) => x.id).join(', ') + '.'))
    // A record node of the main view's chain is a still of the main view; another source is not built yet.
    const main = current.outputs.find((x) => x.type === 'main')
    if (o.type === 'record' && o.sourceId !== main.sourceId) return Promise.reject(Error('A record node of another camera than the main view is not built yet; record the main view, or make that camera the main view.'))
    if (player.world?.atlas) player.world.atlas.whole = true // also what an open sheet covers (ana-controls.js)
    return new Promise((resolve, reject) => {
      const one = { resolve, reject, quality: quality ?? (o.type === 'record' ? o.params.quality : 0.85), format, t: performance.now() }
      captures.push(one)
      setTimeout(() => {
        const i = captures.indexOf(one)
        if (i < 0) return
        captures.splice(i, 1)
        if (!captures.length && player.world?.atlas) player.world.atlas.whole = false
        reject(new Error('The page drew no frame in 60 s. A picture of a character or of a camera (character, camera) does not need one.'))
      }, 60000)
      player.stillFrame = null
    })
  }
  function takeCaptures() {
    if (!captures.length) return
    const stage = player.stage
    // Offscreen (readback) stages put the picture on the canvas a moment later.
    if (stage?.readback && stage.pending > 0 && performance.now() - captures[0].t < 4000) {
      player.stillFrame = null // a paused page must draw again, or this is not asked a second time
      return
    }
    const src = player.outputCanvas ?? player.canvas
    const list = captures.splice(0)
    if (player.world?.atlas) player.world.atlas.whole = false
    try {
      for (const q of list) q.resolve({ ...sheet(src, src.width, src.height, q), compositor: toShort(graph) })
    } catch (e) {
      for (const q of list) q.reject(e)
    }
  }
  /** A picture with the credit strip of the world's sources under it, as a data URL. */
  function sheet(src, w, h, { quality, format }) {
    const credit = creditStrip(sourcesOf(player.world, worldId()))
    const c = document.createElement('canvas')
    const ctx = c.getContext('2d')
    const px = w < 480 ? 9 : 12, step = Math.round(px * 1.25), font = `600 ${px}px system-ui, sans-serif`
    ctx.font = font
    const words = credit.split(' ')
    const lines = []
    let line = ''
    for (const word of words) {
      const t = line ? line + ' ' + word : word
      if (ctx.measureText(t).width > w - 16 && line) {
        lines.push(line)
        line = word
      } else line = t
    }
    if (line) lines.push(line)
    const band = lines.length * step + 8
    c.width = w
    c.height = h + band
    ctx.drawImage(src, 0, 0)
    ctx.fillStyle = '#0c1220'
    ctx.fillRect(0, h, w, band)
    ctx.fillStyle = '#e8eef8'
    ctx.font = font
    lines.forEach((l, i) => ctx.fillText(l, 8, h + 4 + px + i * step))
    const mime = format === 'png' ? 'image/png' : 'image/jpeg'
    return { image: c.toDataURL(mime, quality), mime, width: w, height: h + band, credit }
  }
  /**
   * A picture from a camera of its own; the view of the person stays. camera: a three.js camera (default: theirs);
   * eye, target: another place for it (world units); look: a preset or a short form for this picture only.
   */
  async function still({ camera = player.camera, eye = null, target = null, width, height, look = null, quality = 0.85, format = 'jpeg' }) {
    const stage = player.stage,
      w = player.world
    if (!stage?.still) throw new Error('This picture needs the WebGPU renderer. capture_view with no other argument than quality or format works here.')
    if (player.immersive) throw new Error('No still while a headset shows the scene.')
    const shown = look == null ? null : plan(input(look))
    if (shown && JSON.stringify(changedFigures(shown.figures)) !== JSON.stringify(changedFigures(current.figures)) && Object.keys(shown.figures).length)
      throw new Error('A look for one picture cannot change the layers of a person. Use set_person_layer first.')
    const main = (shown ?? current).outputs.find((o) => o.type === 'main')
    if (!main) throw new Error('This look has no main view.')
    for (const until = performance.now() + 20000; stage.busy && performance.now() < until; ) await new Promise((r) => setTimeout(r, 20))
    if (player.world !== w || player.stage !== stage) throw new Error('The world changed before the picture.')
    const from = new PerspectiveCamera().copy(camera, false)
    const to = target ? new Vector3(...target) : player.controls.target
    if (eye) {
      from.position.set(...eye)
      from.up.set(0, 1, 0)
      from.lookAt(to)
      from.near = Math.min(from.near, 0.05 * from.position.distanceTo(to))
    }
    from.updateMatrixWorld()
    const now = performance.now(),
      before = current,
      whole = w.atlas?.whole
    let picture
    try {
      if (shown) {
        current = { ...shown, figures: before.figures, xray: before.xray }
        applied.revision = -1
        applyLayers(w, now)
      }
      if (w.atlas) w.atlas.whole = true
      const cam = cameraFor({ ...main, id: 'still', source: { camera: 'person' } }, width / height, { cam: from, target: to })
      if (cam.userData.comp) cam.userData.comp.styleFrame.moving = false
      picture = stage.still(w, cam, width, height)
    } finally {
      if (w.atlas) w.atlas.whole = whole
      if (shown) {
        current = before
        applied.revision = -1
        applyLayers(w, now)
      }
      derived.delete('still')
      last.delete('still')
      player.stillFrame = null
    }
    const data = await picture
    const c = document.createElement('canvas')
    c.width = width
    c.height = height
    c.getContext('2d').putImageData(data, 0, 0)
    return { ...sheet(c, width, height, { quality, format }), compositor: toShort(shown ? shown.graph : graph) }
  }

  /** After each drawn frame of the main view: the mirror switch, panels, stills. */
  function frame(now = performance.now()) {
    const w = player.world
    if (!w) return
    stats.frames++
    // The main stage drew last, so world.mirrorStats is its own (each stage assigns its object in prepare).
    if (w.mirrorStats) w.mirrorStats.mode = current.layers.mirror ? 'portal' : 'off'
    takeCaptures()
    if (!player.immersive) drawPanels(now)
    else for (const p of panels.values()) p.box.hidden = true
  }

  return {
    set,
    get,
    presets: () => Object.entries(PRESETS).map(([id, p]) => ({ id, label: p.label, note: p.note })),
    graph: () => graph,
    people,
    /** Builds the shaders of the layers before they are needed. */
    /** The shared editor on the distance functions of the person, where the world has it (engine/ana/edit.js). */
    canEditPerson: () => !!player.world?.makeEditable,
    editPerson: async (part) => player.world.openSdfEditor(part),
    /** The parts of the figure that have a switch or an editor, as data (engine/ana/shape-parts.js). */
    shapeParts: () => player.world?.shapeParts ?? [],
    /** The design of the body in words and tape measures, where the world has it (design-panel.js). */
    canDesignPerson: () => !!player.world?.openDesign,
    openDesign: async () => player.world.openDesign(),
    bodyDesign: () => player.world?.bodyDesign ?? null,
    /** Move the camera to a part of the person: whole, trunk or face, where the world has these views. */
    viewPerson: (view) => player.world?.viewLayers?.(view),
    warmPerson: () => player.world?.warmLayers?.()?.catch((e) => console.error(e)),
    person,
    setPart: setPersonPart,
    showParts,
    clearPerson,
    key: () => toShort(graph),
    plan: () => current,
    chainOf: (id) => chainOf(graph, id),
    drawCamera,
    frame,
    worldLoaded,
    capture,
    still,
    /** The most pixels of a still on this device. */
    stillLimit: () => (SMALL_TIERS.includes(sharedGovernor().stats().tier) ? 1e6 : 2.5e6),
    fov: () => player.camera.fov,
    /** The direction from the looked-at point to the eye of the person. */
    way: () => player.camera.position.clone().sub(player.controls.target).normalize().toArray(),
    size: () => ({ width: (player.outputCanvas ?? player.canvas).width, height: (player.outputCanvas ?? player.canvas).height }),
    record,
    undo: () => replay(past, future, 'undo'),
    redo: () => replay(future, past, 'redo'),
    get revision() {
      return revision
    },
    onChange(f) {
      listeners.add(f)
      return () => listeners.delete(f)
    },
    stats,
    dispose() {
      for (const p of panels.values()) disposePanel(p)
      panels.clear()
      under?.dispose()
      gauge.el.remove()
    },
  }
}
