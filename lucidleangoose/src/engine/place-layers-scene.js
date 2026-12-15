// Place layers in a geo-referenced world (the Docklands scene frame: x grid
// east, y up, z grid south, metres from One Canada Square, drawn at `scale`
// world units a metre). Reads files with place-layers.js, draws each item
// (a hosted glTF model, or a ribbon for lines and outlines). No status stamp,
// pin or credit text is drawn over the view (owner, 2026-12-14): the status and
// credit stay in the data (list(), the Sources panel, list_sources;
// docs/sources-and-credits-20261214.md). Items are shown or hidden by their time interval
// against the world clock (setClock). Same-origin files only.
// Design: docs/time-and-place-layers-20261214.md.
import {
  Box3,
  BufferAttribute,
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  Vector3,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { docklandsFrame } from './webmcp-world.js'
import { creditLine, gate, readLayer, sameOrigin, statusLabel } from './place-layers.js'
import { FLOOR_HEIGHT, USE, floorsOf, nightRecord, seedOf } from './night-windows.js'

const QUAY = 3.8 // metres: ground of the London world's extract
const COLOURS = {
  existing: [0.95, 0.95, 0.9],
  proposal: [0.62, 0.72, 0.98],
  historical: [0.85, 0.7, 0.45],
  reconstruction: [0.8, 0.62, 0.4],
  artistic: [0.95, 0.55, 0.85],
  fictional: [0.7, 0.95, 0.6],
  memory: [0.9, 0.85, 0.6],
}

/** Route options: ?places=0 turns the default layers off; ?places=<path>,<path> adds same-origin files. */
export function placeOptions(hash = globalThis.location?.hash ?? '') {
  const q = new URLSearchParams(hash.split('?')[1] ?? '')
  const v = q.get('places')
  if (v == null) return { defaults: true, extra: [] }
  if (v === '0' || v === 'off') return { defaults: false, extra: [] }
  return { defaults: true, extra: v.split(',').filter(Boolean) }
}

function ribbon(points, width, colour) {
  const pos = []
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i],
      b = points[i + 1]
    const len = Math.hypot(b[0] - a[0], b[2] - a[2])
    if (!len) continue
    const nx = (-(b[2] - a[2]) / len) * (width / 2),
      nz = ((b[0] - a[0]) / len) * (width / 2)
    pos.push(
      ...[a[0] + nx, a[1], a[2] + nz],
      ...[a[0] - nx, a[1], a[2] - nz],
      ...[b[0] - nx, b[1], b[2] - nz],
      ...[a[0] + nx, a[1], a[2] + nz],
      ...[b[0] - nx, b[1], b[2] - nz],
      ...[b[0] + nx, b[1], b[2] + nz],
    )
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.computeVertexNormals()
  const m = new Mesh(g, new MeshBasicMaterial({ color: 0xffffff }))
  m.material.color.setRGB(...colour)
  return m
}

/**
 * Lit windows at night for a hosted model (gpu-mesh.js buildingNight): every
 * lit (standard) material of the model gets userData.nightWindows, the
 * emission gain. Moglob lights its buildings after dark; a model with its own
 * emission keeps it and gets none added. Returns the number of materials marked.
 * record (night-windows.js nightRecord, in the model's metres): put on every
 * vertex of the model's meshes (attribute panel), so the floor bands are the
 * building's; without it the shader uses 3.75 m floors and an unknown use.
 */
export function markNightWindows(root, gain = 1, record = null) {
  const seen = new Set()
  let marked = 0
  root.traverse((o) => {
    if (!o.isMesh) return
    if (record && !o.geometry.attributes.panel) {
      const n = o.geometry.attributes.position.count
      const a = new Uint16Array(4 * n)
      for (let i = 0; i < n; i++) a.set(record, 4 * i)
      o.geometry.setAttribute('panel', new BufferAttribute(a, 4))
    }
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || seen.has(m) || m.isMeshBasicMaterial || m.isShaderMaterial) continue
      seen.add(m)
      if (m.emissive && (m.emissive.r || m.emissive.g || m.emissive.b) && m.emissiveIntensity) continue
      m.userData.nightWindows = gain
      marked++
    }
  })
  return marked
}

/**
 * Night facts of a hosted model: use and floors from its manifest item
 * (use, floors: not in Moglob's manifest version 1; kept for a manifest that
 * adds them), else a typed default: an office tower (FLOOR_HEIGHT) over the
 * item's height (height_m, else the model's top). from says which.
 */
export function modelNight(it, scene) {
  let top = it.height_m
  if (!(top > 0) && scene) {
    const box = new Box3().setFromObject(scene)
    top = box.isEmpty() ? 30 : box.max.y
  }
  const named = it.use && USE[it.use] != null ? USE[it.use] : null
  const use = named ?? USE.office
  const f = floorsOf({ height: top, levels: it.floors ?? null, use })
  return {
    ...f,
    height: top,
    use,
    base: 0,
    podium: false,
    seed: seedOf(it.id ?? 'model'),
    floors_from: f.from === 'data' ? 'the model manifest (floors)' : 'typed default: ' + FLOOR_HEIGHT[use] + ' m a floor over ' + top + ' m',
    use_from: named != null ? 'the model manifest (use)' : 'typed default (an office tower); the scheme data give no use per floor',
  }
}

/**
 * Load place layers into a world. specs: [{ id, url, kind, label, status, note,
 * credit, licence, source, on }]. Returns the api also set on world.placeLayers.
 * Items are drawn before this returns (no pins); glTF models arrive later.
 */
export async function attachPlaceLayers(world, specs, options = {}) {
  const scale = options.scale ?? 0.1
  const page = options.base ?? globalThis.location?.href
  const fetcher = options.fetch ?? globalThis.fetch?.bind(globalThis)
  const frame = docklandsFrame()
  const groundAt = (x, z) => (world.groundAt ? world.groundAt(x * scale, z * scale) / scale : QUAY)
  const loader = options.loader ?? new GLTFLoader()
  const layers = []
  let clock = { time_system: 'lighting', instant: null }

  const local = (lon, lat) => {
    const p = frame.toLocal(lon, lat, 0)
    return [p[0], 0, p[2]]
  }
  const yOf = (x, z, h = 0, mode = 'relativeToGround') => (mode === 'absolute' ? h : groundAt(x, z) + h)

  function drawItem(it, root) {
    const g = new Group()
    g.name = 'place ' + it.id
    g.userData.place = it
    const colour = COLOURS[it.status] ?? COLOURS.existing
    const geo = it.geometry
    let anchor = null
    g.userData.base = [0, 0, 0]
    if (geo?.type === 'Point') {
      const [lon, lat, h = 0] = geo.coordinates
      const [x, , z] = local(lon, lat)
      g.position.set(x, yOf(x, z, h, it.altitude_mode), z)
      const [dx, dz] = frame.direction(it.heading_deg || 0)
      g.rotation.y = Math.atan2(-dx, -dz)
      const top = it.height_m ?? 30
      anchor = [0, top + 8, 0]
    } else if (geo?.type === 'LineString' || geo?.type === 'Polygon') {
      const rings =
        geo.type === 'LineString' ? [geo.coordinates] : geo.coordinates.map((r) => [...r, r[0]])
      for (const ring of rings) {
        const pts = ring.map(([lon, lat, h = 0]) => {
          const [x, , z] = local(lon, lat)
          return [x, yOf(x, z, h, it.altitude_mode) + 1.5, z]
        })
        g.add(ribbon(pts, 4, colour))
      }
      const r0 = rings[0]
      const mid = r0[Math.floor(r0.length / 2)]
      const [x, , z] = local(mid[0], mid[1])
      anchor = [x, yOf(x, z, 0) + 20, z]
      g.userData.base = [x, yOf(x, z, 0), z]
    }
    root.add(g)
    g.userData.anchor = anchor
    return g
  }

  async function loadModel(it, g, url) {
    if (!sameOrigin(url, page)) throw Error('model not on the page origin; not fetched')
    const { scene } = await loader.loadAsync(url)
    // The night windows' floors and use (docs/night-windows-data-20261215.md): the
    // manifest's use and floor count where it gives them, else an office tower's
    // typed default (4 m floors) over its height. Neither londat nor the manifest
    // has the scheme's floor count or uses per floor for riverside-south.
    const night = modelNight(it, scene)
    g.userData.night = night
    markNightWindows(scene, 1, nightRecord(night))
    g.add(scene)
    world.revision = (world.revision ?? 0) + 1
  }

  for (const spec of specs) {
    const entry = { spec, layer: null, error: null, groups: new Map(), models: 0, modelErrors: 0 }
    layers.push(entry)
    let url
    try {
      url = new URL(spec.url, page).href
    } catch {
      entry.error = 'not a URL'
      continue
    }
    entry.url = url
    if (!sameOrigin(url, page)) {
      entry.error = 'not on the page origin; not fetched (same-origin files only in this step)'
      continue
    }
    try {
      const r = await fetcher(url)
      if (!r.ok) throw Error('HTTP ' + r.status)
      const body = await r.text()
      entry.layer = readLayer(spec.kind, body, url, {
        id: spec.id,
        label: spec.label,
        status: spec.status,
        note: spec.note,
        credit: spec.credit,
        licence: spec.licence,
        source: spec.source,
      })
    } catch (e) {
      entry.error = 'failed to load: ' + (e?.message ?? e)
      console.warn('place layer', spec.id, e)
      continue
    }
    const root = new Group()
    root.scale.setScalar(scale)
    root.name = 'place:' + spec.id
    world.add('place:' + spec.id, root)
    root.visible = spec.on !== false
    for (const it of entry.layer.items) {
      const g = drawItem(it, root)
      entry.groups.set(it.id, g)
      if (it.model)
        loadModel(it, g, it.model).then(
          () => entry.models++,
          (e) => {
            entry.modelErrors++
            console.warn('place layer model', it.id, e)
          },
        )
    }
  }

  function applyClock() {
    for (const e of layers)
      for (const it of e.layer?.items ?? []) {
        it.gate = gate(it.when, clock)
        const g = e.groups.get(it.id)
        if (g) g.visible = it.gate.shown
      }
    world.revision = (world.revision ?? 0) + 1
  }
  const isOn = (e) => !!e.layer && world.objects?.get('place:' + e.spec.id)?.visible !== false
  const api = {
    /** Layers with on/off, status, credit, counts and any load error. */
    list() {
      return layers.map((e) => {
        const items = e.layer?.items ?? []
        const statuses = [...new Set(items.map((i) => i.status))]
        return {
          id: e.spec.id,
          kind: 'place',
          label: e.layer?.label ?? e.spec.label ?? e.spec.id,
          on: isOn(e),
          url: e.url ?? e.spec.url,
          statuses,
          status_labels: statuses.map(statusLabel).filter(Boolean),
          note: e.layer?.note ?? e.spec.note ?? null,
          credit: e.layer ? creditLine(e.layer) : null,
          credit_text: e.layer?.credit ?? e.spec.credit ?? null,
          licence: e.layer?.licence ?? e.spec.licence ?? null,
          source: e.layer?.source ?? e.spec.source ?? null,
          items: items.length,
          shown_now: items.filter((i) => i.gate?.shown).length,
          models_loaded: e.models,
          ...(e.modelErrors ? { models_failed: e.modelErrors } : {}),
          error: e.error,
        }
      })
    },
    has: (id) => layers.some((e) => e.spec.id === id && e.layer),
    set(id, on) {
      const e = layers.find((x) => x.spec.id === id)
      if (!e?.layer) return false
      world.show('place:' + id, on)
        return true
    },
    /** Items of layers that are on, with their gate and world position (world units). */
    items() {
      const out = []
      for (const e of layers) {
        if (!isOn(e)) continue
        for (const it of e.layer.items) {
          const g = e.groups.get(it.id)
          if (!g) continue
          let at = null
          if (it.geometry) {
            g.updateWorldMatrix(true, false)
            at = g.localToWorld(new Vector3(...g.userData.base)).toArray()
          }
          out.push({ item: it, group: g, at, shown: it.gate?.shown !== false })
        }
      }
      return out
    },
    setClock(c) {
      clock = {
        time_system: c?.time_system ?? 'lighting',
        instant: Number.isFinite(c?.instant) ? c.instant : null,
      }
      applyClock()
    },
    clock: () => clock,
  }
  applyClock()
  world.placeLayers = api
  return api
}
