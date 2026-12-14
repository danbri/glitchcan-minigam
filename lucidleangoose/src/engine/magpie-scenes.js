// Producer side of the studio. Every scene is an ordinary editable v1
// document. Its rest cloud still works in readers unaware of motion.
import { Quaternion, Vector3 } from 'three'
import { painter, splatObject, splatAsset, pollen, firefly, sunbirdScene } from './splat-library.js'
import { decodeSplat } from './splat-formats.js'
import { Critter, SPLATS_PER_CRITTER } from './magpie/critters.js'
import { mulberry32 } from './magpie/pose-math.js'

export const magpieViews = {
  sunbird: 'Sunbird',
  critters: 'Jelly grove',
  ghost: 'Ghost light',
  garden: 'May queen',
  chorus: 'The chorus',
}
export const faceIDs = ['04', '20', '21', '24', '28', '35', '40']
const foliage = ['fern', 'vine', 'hedge', 'canopy', 'pond']
const tau = Math.PI * 2
const color = (hex) => [16, 8, 0].map((b) => ((hex >> b) & 255) / 255)
const gardenCredit =
  'Botanical Garden Kiel, Victoria House · Simon Bethke · https://superspl.at/scene/6f697c4d · CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ · cropped, decimated and converted by Magpie and Lucid Goose'
const faceCredit = 'Synthetic face · aigc3d LAM · Apache 2.0 · https://github.com/aigc3d/LAM_WebRender'
// The original LAM scans stop abruptly just below the chin. Feather their
// edge in local coordinates, both at rest and when the head is skinned.
export function featherPortrait(data, height) {
  for (let j = 0; j < data.length; j += 14) {
    const h = Math.min(1, Math.max(0, (data[j + 1] / height - 0.17) * 6.4))
    data[j + 13] *= h * h * (3 - 2 * h)
  }
  return data
}
function scene(view) {
  return { meridianWorld: 'splats', version: 1, view, title: magpieViews[view], assets: [], objects: [] }
}
function place(doc, asset, params = {}) {
  let i = doc.assets.indexOf(asset)
  if (i < 0) i = doc.assets.push(asset) - 1
  doc.objects.push(splatObject(i, params))
}

// Avatars are shared with Drift. Only these seven known local portraits can
// request a rig when a JSON file is opened. Documents cannot supply URLs.
async function loadFace(id) {
  const root = new URL('./magpie/splatweb/', document.baseURI)
  const library = new URL('lib/lam-splats.js', root).href
  const { loadLamAvatar } = await import(/* @vite-ignore */ library)
  return loadLamAvatar(new URL('third_party/lam-synth-faces-tpdne/tpdne-' + id + '/', root).href, {
    meshBase: new URL('third_party/lam-sample/', root).href,
    packed: true,
    yaw: 0,
  })
}
async function loadStamp(name) {
  const response = await fetch('./magpie/' + name + '.splat')
  if (!response.ok) throw Error('Could not load the ' + name + ' stamp')
  const data = decodeSplat(await response.arrayBuffer())
  const lo = [Infinity, Infinity, Infinity],
    hi = lo.map((v) => -v)
  for (let i = 0; i < data.length; i += 14)
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], data[i + k])
      hi[k] = Math.max(hi[k], data[i + k])
    }
  const span = Math.max(...lo.map((v, k) => hi[k] - v)) || 1
  for (let i = 0; i < data.length; i += 14)
    for (let k = 0; k < 3; k++) {
      data[i + k] = (data[i + k] - (k === 1 ? lo[k] : (lo[k] + hi[k]) / 2)) / span
      data[i + 7 + k] = Math.min(0.065, data[i + 7 + k] / span)
    }
  const asset = splatAsset(name[0].toUpperCase() + name.slice(1), data)
  return { ...asset, credit: gardenCredit }
}

export function magpieLibrary({ face = loadFace, stamp = loadStamp } = {}) {
  const rigs = new Map(),
    pending = new Map()
  function cached(key, load) {
    if (!pending.has(key))
      pending.set(
        key,
        Promise.resolve()
          .then(load)
          .catch((e) => {
            pending.delete(key)
            throw e
          }),
      )
    return pending.get(key)
  }
  function portrait(id) {
    if (!faceIDs.includes(id)) throw new Error('Unknown portrait')
    return cached('face' + id, async () => {
      const rig = await face(id)
      const asset = splatAsset('Voice ' + id, featherPortrait(rig.toFloat32(), rig.heightM))
      rigs.set(id, rig)
      return { ...asset, rig: 'lam', face: id, credit: faceCredit }
    })
  }
  return {
    rigs,
    portrait,
    stamp(name) {
      if (!foliage.includes(name)) throw new Error('Unknown garden stamp')
      return cached(name, () => stamp(name))
    },
    async prepare(doc) {
      if (!Array.isArray(doc?.assets)) return
      for (const asset of doc.assets)
        if (asset?.rig === 'lam' && faceIDs.includes(asset.face)) await portrait(asset.face)
    },
  }
}

const jellySeeds = [42, 61, 32, 9, 51, 59, 36, 70]
export function jellyAsset(seed) {
  const agent = new Critter(seed)
  agent.pos = [0, 0, 0]
  agent.facing = 0
  const data = new Float32Array(SPLATS_PER_CRITTER * 14)
  agent.build(data, 0)
  const name = ['Rose', 'Pistachio', 'Bluebell', 'Lemon', 'Apricot', 'Violet'][seed % 6]
  const parts = [
    ['Belly', 150],
    ['Ears', 16],
    ['Eyes', 6],
    ['Mouth', 2],
    ['Feet', 12],
  ]
  let start = 0
  return {
    ...splatAsset(name, data),
    rig: 'jelly',
    seed,
    parts: parts.map(([name, count]) => {
      const part = { name, start, count }
      start += count
      return part
    }),
  }
}

function islet() {
  const { dot, stroke, part, asset, rand } = painter(7531)
  part('Moss')
  for (let i = 0; i < 1900; i++) {
    const a = rand() * tau,
      r = 2.35 * Math.sqrt(rand())
    const y = rand() * 0.09 - 0.11,
      edge = r / 2.35
    dot(
      [r * Math.cos(a), y, r * Math.sin(a)],
      [0.108, 0.038, 0.082],
      color(edge > 0.94 ? 0x64afae : rand() < 0.68 ? 0x23625d : 0x338775),
      0.94,
    )
    if (i % 3 === 0)
      dot(
        [r * Math.cos(a), y - 0.14 - 0.36 * (1 - edge), r * Math.sin(a)],
        [0.15, 0.1, 0.136],
        color(0x122441),
      )
  }
  part('Waterline')
  for (let i = 0; i < 230; i++) {
    const a = (tau * i) / 230
    dot([2.36 * Math.cos(a), -0.12, 2.36 * Math.sin(a)], [0.06, 0.022, 0.06], color(0x89fff6), 0.79)
    if (i % 4 === 0)
      dot([2.36 * Math.cos(a), -0.28, 2.36 * Math.sin(a)], [0.075, 0.24, 0.075], color(0x30c5ff), 0.16)
  }
  part('Wildflowers')
  for (let i = 0; i < 122; i++) {
    const a = rand() * tau,
      r = 2.1 + rand() * 0.19,
      x = r * Math.cos(a),
      z = r * Math.sin(a)
    const y = 0.12 + (0.5 - 0.4 * Math.sin(a)) * rand() * 0.78
    stroke([x, -0.06, z], [x * 1.06, y, z * 1.06], 0.016, color(0x62b591), 0.81)
    if (rand() < 0.67) continue
    const p = [x * 1.06, y, z * 1.06],
      c = color(rand() < 0.5 ? 0xffb372 : 0xf476bb)
    dot(p, [0.043, 0.062, 0.043], c)
    dot(p, [0.135, 0.135, 0.135], c, 0.15)
  }
  return asset('Floating glade')
}

function grove() {
  const doc = scene('critters')
  const positions = [
    [-0.26, 0.93],
    [0.69, 0.69],
    [-0.95, 0.08],
    [1.32, -0.34],
    [-1.57, -0.69],
    [0.03, -0.62],
    [-0.49, -1.4],
    [0.73, -1.39],
  ]
  for (const [i, seed] of jellySeeds.entries()) {
    const [x, z] = positions[i]
    const asset = jellyAsset(seed)
    const scale = i === 0 ? 2.45 : 1.37
    place(doc, asset, { position: [x, -1.04 + new Critter(seed).r * scale, z], scale, seed })
  }
  place(doc, islet(), { position: [0, -1.04, 0], physics: 'static' })
  place(doc, firefly(), {
    position: [-0.65, 1, -0.55],
    scale: 0.41,
    spread: 2.65,
    copies: 37,
    motion: 'drift',
    physics: 'none',
  })
  place(doc, pollen(), { physics: 'none', opacity: 0.58 })
  return doc
}

// LAM portraits are front-facing scans. A second, independently editable
// half-shell covers the open back at oblique angles, as in Magpie's ghost.
function dome() {
  const { dot, part, asset, rand } = painter(94)
  part('Velvet')
  for (let i = 0; i < 980; i++) {
    const y = (i + 0.5) / 490 - 1
    const angle = (i * 2.39996323) % Math.PI
    const r = Math.sqrt(1 - y * y)
    dot(
      [Math.cos(angle) * r * 1.02, y * 1.02, -Math.sin(angle) * r * 0.96],
      [0.09, 0.1, 0.09],
      color(rand() < 0.74 ? 0x163348 : 0x265956),
      0.91,
    )
  }
  return asset('Velvet backing')
}
function wreath() {
  const { dot, stroke, part, asset, rand } = painter(925)
  const gold = color(0xf5be6d),
    bright = color(0xffefb4),
    up = new Vector3(0, 1, 0)
  part('Sun disk')
  for (let i = 0; i < 210; i++) {
    const a = (tau * i) / 210,
      x = Math.sin(a),
      y = Math.cos(a)
    dot(
      [x * 2.14, y * 2.14 + 0.28, -1.28],
      [0.052, 0.012, 0.012],
      gold,
      0.93,
      new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -a),
    )
    if (i % 3 === 0) {
      const r = i % 9 === 0 ? 2.32 : 2.22
      stroke([x * 2.17, y * 2.17 + 0.28, -1.28], [x * r, y * r + 0.28, -1.28], 0.008, bright)
    }
  }
  part('Laurel')
  for (let i = 0; i < 66; i++) {
    const a = (i / 65 - 0.5) * 4.8,
      x = Math.sin(a),
      z = Math.cos(a)
    const y = 0.98 + 0.39 * z + 0.08 * Math.cos(a * 7)
    const c = [1.14 * x, y, 0.95 * z]
    dot(c, [0.09, 0.024, 0.025], gold, 0.94, new Quaternion().setFromAxisAngle(up, a))
    for (const side of [-1, 1]) {
      const s = 0.12 + rand() * 0.19
      stroke(
        c,
        [c[0] + 0.14 * z + s * x, c[1] + s * side, c[2] - 0.13 * x + s * z],
        0.058,
        color(rand() > 0.43 ? 0x338e61 : 0x82ad51),
        0.89,
        0.027,
      )
    }
    if (i % 4 === 0) {
      const p = [1.32 * x, y + 0.15, 1.15 * z],
        shade = color(i % 12 ? 0xff969d : 0xf5b238)
      for (let j = 0; j < 6; j++) {
        const w = (tau * j) / 6
        dot(
          [p[0] + 0.064 * Math.cos(w), p[1] + 0.064 * Math.sin(w), p[2]],
          [0.045, 0.038, 0.037],
          shade,
          0.97,
        )
      }
      dot([p[0], p[1], p[2] + 0.04], [0.04, 0.04, 0.04], bright, 0.99)
    }
  }
  return asset('Laurel and sun disk')
}
function lantern() {
  const { dot, stroke, part, asset, rand } = painter(71)
  const amber = color(0xf7a653),
    bright = color(0xffecaf),
    metal = color(0x725040)
  const up = new Vector3(0, 1, 0)
  part('Bronze rings')
  for (const [r, y, c, s] of [
    [1.44, -1.87, metal, 0.091],
    [1.48, -1.91, amber, 0.022],
    [1.59, -2.12, metal, 0.114],
    [1.67, -2.1, bright, 0.023],
    [1.4, -1.72, bright, 0.02],
    [1.44, 1.73, metal, 0.07],
    [1.48, 1.75, amber, 0.026],
    [1.36, 1.83, bright, 0.016],
    [1.2, 1.95, metal, 0.069],
    [0.92, 2.06, amber, 0.024],
    [0.33, 2.22, metal, 0.084],
  ]) {
    for (let i = 0; i < 123; i++) {
      const a = (tau * i) / 123
      dot(
        [r * Math.cos(a), y, r * Math.sin(a)],
        [0.05, s, s],
        c,
        0.94,
        new Quaternion().setFromAxisAngle(up, Math.PI / 2 - a),
      )
    }
  }
  part('Clockwork')
  for (let i = 0; i < 52; i++) {
    const a = (i * tau) / 52,
      x = Math.cos(a),
      z = Math.sin(a)
    stroke([x * 1.54, -2.1, z * 1.54], [x * 1.47, -1.89, z * 1.47], 0.017, i % 4 ? amber : bright)
    stroke([x * 1.41, 1.75, z * 1.41], [x * 0.32, 2.2, z * 0.32], 0.042, i % 4 ? metal : amber)
  }
  part('Glass')
  for (let i = 0; i < 56; i++) {
    const a = (i * tau) / 56,
      x = Math.cos(a),
      z = Math.sin(a)
    const edge = Math.abs(x) ** 18
    stroke(
      [x * 1.4, -1.77, z * 1.4],
      [x * 1.4, 1.75, z * 1.4],
      0.064,
      color(0x95eaff),
      0.025 + edge * 0.21,
      0.046,
    )
    if (i % 14 === 2 && z < 0)
      stroke([x * 1.42, -1.77, z * 1.42], [x * 1.42, 1.75, z * 1.42], 0.023, metal, 0.87)
  }
  part('Ghost light')
  for (let i = 0; i < 180; i++) {
    const a = rand() * tau,
      r = rand() * 1.21
    dot(
      [r * Math.cos(a), -1.76 + rand() * 0.08, r * Math.sin(a)],
      [0.15, 0.041, 0.14],
      color(0x49edff),
      0.45,
    )
  }
  dot([0, -1.69, 0], [1.12, 0.35, 1.12], color(0x24d2ff), 0.46)
  dot([0, 0, -1], [1.55, 1.55, 0.35], color(0x2dafa5), 0.36)
  return asset('Bell jar')
}

function flame() {
  const { part, dot, asset, rand } = painter(19)
  part('Embers')
  for (let i = 0; i < 420; i++) {
    const y = rand(),
      a = rand() * tau,
      r = rand() ** 0.45,
      w = rand() ** 3 * 0.05 + 0.009
    dot(
      [Math.cos(a) * r, y, Math.sin(a) * r],
      [w, w * 1.85, w],
      color(i % 5 ? 0x56faff : 0xffcc81),
      0.65,
    )
  }
  return asset('Cold fire')
}

// Hemisphere stamping, adapted from Magpie's blended LAM crowns. Keep the
// foliage as shared objects so the artist can rearrange individual tufts.
export async function plantCrown(doc, library, seed = 25) {
  const random = mulberry32(seed)
  const stamps = await Promise.all(foliage.map((name) => library.stamp(name)))
  for (let i = 0; i < 11; i++) {
    const h = 0.55 + (0.35 * i) / 10,
      r = Math.sqrt(1 - h * h),
      angle = i * 2.39996323
    const index = i % 3 ? (random() < 0.5 ? 0 : 1) : i === 0 ? 4 : i === 3 ? 2 : 3
    place(doc, stamps[index], {
      position: [1.25 * r * Math.cos(angle), 0.59 + h * 1.09, 1.12 * r * Math.sin(angle) - 0.26],
      rotation: [0, random() * 360, 0],
      scale: 0.65 + 0.41 * random(),
      tint: i % 4 ? '#d4ffeb' : '#ffc28d',
    })
  }
}

export async function createMagpieScene(view, library = magpieLibrary()) {
  if (view === 'sunbird') return sunbirdScene()
  if (view === 'critters') return grove()
  if (!Object.hasOwn(magpieViews, view)) throw Error('Unknown Magpie scene')
  const doc = scene(view)
  if (view === 'chorus') {
    // Five facets, one shared pivot. The player changes the speaker by
    // turning the carousel. Back faces use the cheaper rest pose.
    for (const [i, id] of ['04', '21', '35', '20', '40'].entries()) {
      const face = await library.portrait(id)
      const angle = (i * tau) / 5
      place(doc, face, {
        position: [1.38 * Math.sin(angle), 0.14, 1.38 * Math.cos(angle)],
        origin: [0, 0.18, 0],
        scale: 7.1,
        rotation: [0, (angle * 180) / Math.PI, 0],
        motion: 'chorus',
        ghost: 0.41,
        dissolve: 0.33,
        seed: i + 10,
      })
    }
  } else {
    const garden = view === 'garden'
    place(doc, await library.portrait(garden ? '24' : '04'), {
      position: [0, garden ? 0.04 : -0.08, 0],
      origin: [0, 0.18, 0],
      scale: garden ? 11.5 : 9.2,
      ghost: garden ? 0.08 : 0.81,
      dissolve: garden ? 0 : 0.44,
      lag: garden ? 0 : 0.64,
    })
    place(doc, dome(), {
      physics: 'none',
      scale: garden ? 1.23 : 0.97,
      position: [0, garden ? 0.4 : 0.22, -0.65],
    })
    if (garden) {
      await plantCrown(doc, library)
      place(doc, wreath(), { physics: 'none' })
    } else place(doc, lantern(), { physics: 'none' })
  }
  if (view !== 'garden')
    place(doc, flame(), { position: [0, -1.75, 0], motion: 'flame', physics: 'none' })
  place(doc, pollen(), { physics: 'none', opacity: 0.58 })
  return doc
}
