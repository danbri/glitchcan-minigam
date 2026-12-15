// Place layers in a geo-referenced world (the Docklands scene frame: x grid
// east, y up, z grid south, metres from One Canada Square, drawn at `scale`
// world units a metre). Reads files with place-layers.js, draws each item
// (a hosted glTF model, a marker, or a ribbon for lines and outlines), adds a
// pin whose title carries the status label for anything not "existing", and a
// visible credit line. Items are shown or hidden by their time interval
// against the world clock (setClock). Same-origin files only.
// Design: docs/time-and-place-layers-20261214.md.
import {
  BufferGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  Vector3,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { docklandsFrame } from './webmcp-world.js'
import { creditLine, gate, readLayer, sameOrigin, statusLabel } from './place-layers.js'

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
 * Lit windows at night for a hosted model (gpu-mesh.js placeNight): every
 * lit (standard) material of the model gets userData.nightWindows, the
 * emission gain. Moglob lights its buildings after dark; a model with its own
 * emission keeps it and gets none added. Returns the number of materials marked.
 */
export function markNightWindows(root, gain = 1) {
  const seen = new Set()
  let marked = 0
  root.traverse((o) => {
    if (!o.isMesh) return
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

function creditElement() {
  const doc = globalThis.document
  if (!doc?.body) return null
  const el = doc.createElement('div')
  el.className = 'place-credit'
  el.setAttribute('role', 'note')
  el.style.cssText =
    'position:fixed;left:1.1rem;bottom:5.2rem;max-width:min(34rem,80vw);font:11px/1.3 system-ui,sans-serif;color:#f4f6f8;text-shadow:0 1px 2px #000c;z-index:5;pointer-events:none'
  doc.body.append(el)
  return el
}

/**
 * Load place layers into a world. specs: [{ id, url, kind, label, status, note,
 * credit, licence, source, on }]. Returns the api also set on world.placeLayers.
 * Pins are added before this returns (main.js reads world.pins once a world
 * has loaded); glTF models arrive later.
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
  const credit = creditElement()
  world.cleanup?.(() => credit?.remove())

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
      if (!it.model) {
        const post = new Mesh(
          new CylinderGeometry(1.5, 1.5, top, 8),
          new MeshBasicMaterial({ color: 0xffffff }),
        )
        post.material.color.setRGB(...colour)
        post.position.y = top / 2
        g.add(post)
      }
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
    if (anchor && it.name && world.pin)
      world.pin({
        title: (it.status_label ? it.status_label + ' · ' : '') + it.name,
        detail: it.note ?? it.status_label ?? '',
        position: anchor,
        object: g,
        layer: 'place:' + it.layer,
      })
    return g
  }

  async function loadModel(it, g, url) {
    if (!sameOrigin(url, page)) throw Error('model not on the page origin; not fetched')
    const { scene } = await loader.loadAsync(url)
    markNightWindows(scene)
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
    showCredits()
  }
  const isOn = (e) => !!e.layer && world.objects?.get('place:' + e.spec.id)?.visible !== false
  function showCredits() {
    if (!credit) return
    // Each line names the shown items that are not "existing" with their
    // status first, so the status is visible even with the pin labels off.
    const lines = layers
      .filter((e) => isOn(e) && e.layer.items.some((i) => i.gate?.shown))
      .map((e) => {
        const named = e.layer.items
          .filter((i) => i.gate?.shown && i.status_label && i.name)
          .slice(0, 3)
          .map((i) => i.status_label.toUpperCase() + ': ' + i.name)
        return (named.length ? named.join('; ') + ' · ' : '') + creditLine(e.layer)
      })
    credit.textContent = lines.join(' ')
    credit.hidden = !lines.length
  }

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
      showCredits()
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
