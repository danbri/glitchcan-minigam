// Direct, georeferenced subsets of londat cw-synth and cw-trained. A tile
// owns whole buildings, so no tower acquires a seam when its neighbour
// changes resolution. The day/night city remains the opaque depth layer.
import { Frustum, Group, Sphere, Vector3, WebGPUCoordinateSystem } from 'three'
import { createSplats, decodeSplat } from '../engine/splats.js'
import { fittedSplat, splatAsset } from '../engine/splat-library.js'

export const splatView = {
  label: 'Splats',
  camera: [-17, 25, -22],
  target: [1.5, 14.6, -0.8],
  min: 2,
  max: 214,
  near: 0.08,
  ground: 0.4,
  fov: 49,
  portraitZoom: 23,
}

const canada = new Map([
  [38583, 'North face'],
  [38584, 'East face'],
  [38585, 'West face'],
  [38586, 'South face'],
  [38760, 'Crown'],
  [38761, 'Tower'],
])

export function londonSplatKind(hash) {
  const [scene, query] = (hash || '').split('?')
  if (scene !== '#london') return null
  const choice = new URLSearchParams(query).get('splats')
  if (choice === 'trained') return 'trained'
  return choice === '' || choice === 'synth' ? 'synth' : null
}

// Keep the source datum and precision for editing. Only the displayed copy
// gets shifted to match the district's shared quay height.
function renderTile(tile, stride, quay, kind) {
  const out = new Float32Array(Math.ceil(tile.data.length / (14 * stride)) * 14)
  const width = Math.sqrt(stride)
  let source = 0,
    end = 0,
    target = 0
  for (const [id, x, z, bottom, top, count] of tile.groups) {
    // The HSBC roof consists of separate upper storeys on the same base.
    const base = id >= 38764 && id <= 38769 ? 1.6 : bottom
    const lift = base < 20 ? quay - base : 0
    end += count * 14
    for (; source < end; source += stride * 14, target += 14) {
      for (let k = 0; k < 14; k++) out[target + k] = tile.data[source + k]
      out[target + 1] += lift
      let gain = width
      if (kind === 'trained') {
        // The CPU training set includes deviations up to 25 m. Limit
        // far-field halos while retaining each covariance's aspect ratio.
        const major = Math.max(out[target + 7], out[target + 8], out[target + 9])
        if (major * gain > 6) gain = 6 / major
      }
      if (id === 38760 && tile.data[source + 1] > top - 25) {
        // cw-synth sampled the crown as a flat extrusion. The city has
        // a tapered 25 m spire here. Fit this layer to that roof only.
        const taper = Math.max(0, (top - tile.data[source + 1]) / 25)
        if (kind === 'synth') {
          out[target] = x + (out[target] - x) * taper
          out[target + 2] = z + (out[target + 2] - z) * taper
        }
        gain *= Math.sqrt(taper)
        out[target + 13] *= taper
      }
      for (let k = 7; k <= 9; k++) out[target + k] *= gain
    }
  }
  return out
}

function release(tile) {
  const mesh = tile.mesh
  if (mesh) {
    mesh.removeFromParent()
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
  tile.mesh = null
}

async function readTile(name, signal) {
  const response = await fetch(import.meta.env.BASE_URL + 'london/splats/' + name + '.bin', { signal })
  if (!response.ok) throw Error('Tower splats unavailable (' + response.status + ')')
  const decoded = response.body.pipeThrough(new DecompressionStream('gzip'))
  return decodeSplat(await new Response(decoded).arrayBuffer())
}

// Distances are in scene units (ten metres per unit). Hysteresis keeps
// discretely sampled tile changes out of ordinary head movement.
export function splatStride(distance, economy, previous) {
  const d = distance * (economy ? 1.35 : 1)
  if (d < (previous === 1 ? 30 : 26)) return 1
  if (d < (previous === 2 ? 51 : 46)) return 2
  if (d < (previous === 4 ? 88 : 82)) return 4
  if (d < (previous === 8 ? 162 : 155)) return 8
  return 0
}

export async function londonSplats(world, kind, scale, quay, index, read = readTile) {
  const root = world.add('Tower splats', new Group())
  root.scale.setScalar(scale)
  const jobs = new AbortController()
  const { signal } = jobs
  const frustum = new Frustum()
  const tiles = Object.entries(index[kind]).map(([key, groups]) => {
    const center = new Vector3(
      (Number(key[0]) - 1) * 180 * scale,
      10,
      (Number(key[1]) - 1) * 180 * scale,
    )
    return { key, groups, volume: new Sphere(center, 255 * scale), stride: 0 }
  })
  const central = tiles.find((t) => t.key === '11')
  let active = 0
  function load(tile) {
    if (!tile.pending) {
      active++
      tile.pending = read(kind + '-' + tile.key, signal)
        .then((data) => {
          if (signal.aborted) throw signal.reason
          if (data.length !== tile.groups.reduce((sum, g) => sum + g[5] * 14, 0))
            throw Error('Incomplete tower tile')
          tile.data = data
          world.revision++
        })
        .catch((err) => {
          tile.error = err
          throw err
        })
        .finally(() => {
          active--
        })
    }
    return tile.pending
  }
  function show(tile, stride) {
    if (tile.stride !== stride) {
      release(tile)
      tile.stride = stride
      if (stride) {
        tile.mesh = createSplats(renderTile(tile, stride, quay, kind))
        tile.mesh.name = 'Docklands ' + kind + ' ' + tile.key
        root.add(tile.mesh)
      }
    }
    if (tile.mesh)
      tile.mesh.material.opacity = world.preset.night ? 0.14 : kind === 'trained' ? 0.58 : 0.72
  }
  world.cleanup(() => jobs.abort())
  // Load the anchor with the world, then request at most one neighbour at
  // once. Each camera, including XR, can select detail while time is paused.
  await load(central)
  show(central, 1)
  return {
    kind,
    get stats() {
      let loaded = 0,
        visible = 0,
        count = 0
      for (const t of tiles) {
        if (t.data) loaded++
        if (t.mesh) {
          visible++
          count += t.mesh.splatCount
        }
      }
      return { loaded, visible, count, requests: active }
    },
    update({ camera, vp, economy }) {
      if (signal.aborted || !root.visible) return
      frustum.setFromProjectionMatrix(vp, WebGPUCoordinateSystem)
      const m = camera.matrixWorld.elements
      let closest = Infinity,
        next
      for (const t of tiles) {
        const c = t.volume.center
        const distance = Math.hypot(c.x - m[12], c.y - m[13], c.z - m[14])
        const stride = frustum.intersectsSphere(t.volume) ? splatStride(distance, economy, t.stride) : 0
        if (t.data) show(t, stride)
        else if (stride && !t.pending && distance < closest) {
          closest = distance
          next = t
        }
      }
      if (next && !active)
        load(next).catch((err) => {
          if (!signal.aborted) console.warn(err)
        })
    },
    // Retrieve a single georeferenced model building, or all six components
    // of One Canada Square as named, editable subranges in the studio.
    buildings: tiles.flatMap((t) =>
      t.groups.map(([id, x, z, base, top, count]) => ({ id, x, z, base, top, count })),
    ),
    async toDocument(modelId) {
      const wanted = (id) => (modelId == null ? canada.has(id) : id === modelId)
      const rows = [],
        parts = []
      for (const t of tiles) {
        if (!t.groups.some((g) => wanted(g[0]))) continue
        await load(t)
        let cursor = 0
        for (const [id, , , , , count] of t.groups) {
          if (wanted(id)) {
            parts.push({ name: canada.get(id) ?? 'Building ' + id, start: rows.length / 14, count })
            for (let i = cursor; i < cursor + 14 * count; i++) rows.push(t.data[i])
          }
          cursor += count * 14
        }
      }
      if (!rows.length) throw Error('Building is outside the splat district')
      const asset = splatAsset(
        (modelId == null ? 'One Canada Square' : 'Building ' + modelId) + ' · ' + kind,
        rows,
      )
      asset.parts = parts
      asset.credit =
        'londat cw-' + kind + ' · © OpenStreetMap contributors (ODbL) · Environment Agency (OGL v3)'
      const object = fittedSplat(0, asset)
      object.scale *= 1.9
      return { version: 1, meridianWorld: 'splats', assets: [asset], objects: [object] }
    },
  }
}
