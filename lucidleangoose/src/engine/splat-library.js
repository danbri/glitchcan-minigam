// Portable records match Magpie. Each asset owns its original Gaussians,
// object edits and swarm instances share those records until composition.
import { Euler, Vector3, Quaternion } from 'three'
import { MAX_SPLATS } from './splat-formats.js'

const tau = Math.PI * 2
const radians = Math.PI / 180
function random(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
const rgb = (hex) => [16, 8, 0].map((shift) => ((hex >> shift) & 255) / 255)
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t)
const axis = new Vector3(1, 0, 0)
const vec = (v) => new Vector3(...v)
const quat = (a, b) => new Quaternion().setFromUnitVectors(axis, vec(b).sub(vec(a)).normalize())
const shade = (c, s) => c.map((v) => Math.min(1, Math.max(0, v * s)))
export function painter(seed) {
  const data = [],
    parts = []
  const rand = random(seed)
  function part(name) {
    parts.push({ name, start: data.length / 14 })
  }
  function dot(p, size, c, opacity = 0.91, q = new Quaternion()) {
    data.push(...p, ...q.toArray(), ...size, ...c, opacity)
  }
  function stroke(a, b, width, c, alpha = 0.91, depth = width) {
    dot(mix(a, b, 0.5), [vec(b).distanceTo(vec(a)) * 0.235, width, depth], c, alpha, quat(a, b))
  }
  function ellipsoid(p, radii, count, color, grain = 1) {
    const [u, v, w] = radii
    const s = Math.sqrt((u * v + v * w + w * u) / count) * 0.92 * grain
    for (let i = 0; i < count; i++) {
      const y = 1 - (2 * (i + 0.5)) / count,
        r = Math.sqrt(1 - y * y)
      const a = i * 2.3999632,
        x = r * Math.cos(a),
        z = r * Math.sin(a)
      const light = 0.76 + 0.26 * (y * 0.73 + z * 0.5 - x * 0.46) + 0.09 * rand()
      const center = [p[0] + u * x, p[1] + v * y, p[2] + w * z]
      const tangent = new Quaternion().setFromUnitVectors(
        axis,
        new Vector3(1, -0.28 * x, -x * z).normalize(),
      )
      dot(center, [s * 1.25, s, s], shade(color(x, y, z), light), 0.92, tangent)
    }
  }
  function asset(name) {
    parts.forEach((part, i) => (part.count = (parts[i + 1]?.start ?? data.length / 14) - part.start))
    return { name, parts, data: data.map((v) => Number(v.toFixed(6))) }
  }
  return { rand, part, dot, stroke, ellipsoid, asset }
}

// Swept feather shafts carry hundreds of overlapping barbs. The view-dependent
// appearance comes from the projected, rotated covariances of the barbs.
function sunbird() {
  const { part, dot, stroke, ellipsoid, asset, rand } = painter(173)
  function feather(a, b, width, start, end) {
    const direction = vec(b).sub(vec(a)),
      len = direction.length()
    const normal = new Vector3(-direction.y, direction.x, 0).normalize()
    const at = (t, w = 0) =>
      mix(a, b, t).map((x, i) => x + normal.getComponent(i) * (Math.sin(t * Math.PI) * width * 0.38 + w))
    const q = quat(a, b)
    for (let i = 0; i < 32; i++) {
      const t = i / 32,
        r = width * Math.pow(Math.sin((0.05 + 0.94 * t) * Math.PI), 0.61)
      const color = mix(rgb(start), rgb(end), t)
      dot(at(t), [len * 0.037, r * 0.57, 0.031], color, 0.96, q)
      for (const side of [-1, 1]) {
        const tint = shade(color, 0.7 + rand() * 0.46 + (side > 0 ? 0.18 : 0))
        stroke(at(t), at(t + 0.09 * (1 - t), r * side), 0.012, tint, 0.83)
      }
    }
    stroke(at(0.1), at(0.9), 0.009, shade(rgb(end), 1.55), 0.73)
  }
  for (const side of [-1, 1]) {
    part(side === 1 ? 'Near wing' : 'Far wing')
    const root = [0.27, 0.06, side * 0.25]
    for (let i = 0; i < 14; i++) {
      const t = i / 13
      const tip = [
        -0.82 + 1.9 * t + side * 0.98,
        1.05 + 1.06 * (1 - t * t),
        side * (1.3 + 0.8 * (1 - t)),
      ]
      feather(root, tip, 0.095, i % 2 ? 0x0f435f : 0x381568, side > 0 ? 0x82f6ef : 0x91a5ff)
    }
    for (let i = 0; i < 12; i++) {
      const t = i / 11
      feather(
        root,
        [0.05 + side * 0.62 + t * 0.76, 0.5 + 0.58 * (1 - t * t), side * (0.72 + 0.28 * (1 - t))],
        0.097,
        0x103267,
        0x18bfa3,
      )
    }
  }
  part('Tail')
  for (let i = -3; i <= 3; i++)
    feather(
      [0.6, -0.23, 0],
      [1.72 + i * 0.17, -1.63 + i * 0.19, -i * 0.12],
      0.1,
      0x067d84,
      i % 2 ? 0x1c2446 : 0x553b96,
    )
  part('Breast')
  ellipsoid([0.23, -0.1, 0], [0.77, 0.5, 0.49], 3200, (x, y, z) => {
    const plumage =
      y < -0.38 ? mix(rgb(0xffb485), rgb(0xffecd9), -y) : mix(rgb(0x00828f), rgb(0x40f6a3), Math.abs(z))
    return x < -0.57 && y < 0.66
      ? mix(rgb(0xb42365), rgb(0xff944b), rand())
      : shade(plumage, 0.8 + 0.36 * rand())
  })
  part('Crown')
  ellipsoid([-0.35, 0.29, 0.02], [0.5, 0.52, 0.52], 2950, (x, y, z) => {
    if (y < -0.35) return mix(rgb(0xcd184f), rgb(0xff9146), rand())
    if (y < 0.19 && Math.abs(z) > 0.46) return rgb(0x102949)
    return mix(rgb(0x00a99e), rgb(0x95ffe5), y * rand())
  })
  for (const side of [-1, 1]) {
    for (let i = 0; i < 28; i++) {
      const t = i / 27,
        a = [-0.38 + 0.4 * t, 0.19 + 0.15 * t, side * (0.53 - 0.165 * t * t)]
      dot(a, [0.043, 0.03, 0.036], rgb(0xffecb5))
    }
  }
  part('Eyes')
  for (const side of [-1, 1]) {
    const eye = [-0.578, 0.371, side * 0.472]
    ellipsoid(eye, [0.14, 0.145, 0.114], 600, () => rgb(0xffba56))
    ellipsoid([eye[0] - 0.006, eye[1] + 0.004, side * 0.509], [0.121, 0.127, 0.12], 580, (x, y) =>
      rgb(y < -0.6 ? 0x254857 : 0x080d19),
    )
    dot([eye[0] - 0.044, eye[1] + 0.056, side * 0.61], [0.028, 0.029, 0.022], [1, 1, 1], 1)
    dot([eye[0] + 0.041, eye[1] - 0.042, side * 0.62], [0.013, 0.013, 0.013], [0.55, 0.9, 1], 1)
  }
  part('Bill')
  for (let i = 0; i <= 68; i++) {
    const t = i / 68,
      w = 0.085 * (1 - t) + 0.008,
      pos = [-0.75 - 1.03 * t, 0.28 - 0.25 * t - 0.08 * t * t, 0.015]
    dot(pos, [0.031, w, w], rgb(0x110d25), 0.98)
    dot([pos[0], pos[1] + w * 0.94, pos[2]], [0.025, 0.007, 0.013], rgb(0xffdd92), 0.86)
    dot([pos[0], pos[1] - 0.7 * w, pos[2] + w * 0.65], [0.023, 0.015, w * 0.24], rgb(0xe66c41), 0.84)
  }
  return asset('Sunbird')
}

function blossom() {
  const { part, dot, stroke, ellipsoid, asset, rand } = painter(62)
  part('Petals')
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < 10; i++) {
      const a = (tau * (i + 0.29 * layer)) / 10
      const length = 0.93 - 0.19 * layer
      for (let j = 0; j < 20; j++) {
        const t = j / 20,
          r = 0.05 + t * length
        const w = 0.055 + 0.135 * Math.sin(t * Math.PI)
        const c = mix(rgb(0x90184c), rgb(layer === 2 ? 0xff985d : 0xff6598), t)
        const y = 0.1 * t + (0.11 + layer * 0.145) * t * t
        const p = [Math.cos(a) * r, y, Math.sin(a) * r]
        dot(
          p,
          [w, 0.045, 0.056],
          c,
          0.95,
          new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -a + Math.PI / 2),
        )
        dot([p[0], p[1] + 0.041, p[2]], [0.012, 0.011, 0.043], shade(c, 1.42), 0.75)
      }
    }
  }
  part('Heart')
  ellipsoid([0, 0.17, 0], [0.29, 0.18, 0.29], 420, () => mix(rgb(0xf65a0e), rgb(0xffdf3b), rand()))
  for (let i = 0; i < 42; i++) {
    const a = i * 2.4,
      p = [0.23 * Math.cos(a), 0.37 + 0.13 * rand(), 0.23 * Math.sin(a)]
    stroke([0, 0.18, 0], p, 0.007, rgb(0xf29512))
    dot(p, [0.031, 0.034, 0.035], rgb(0xffef87))
  }
  part('Stem')
  for (let i = 0; i < 45; i++) {
    const t = i / 44
    dot([-0.2 * t * t, -t * 2, 0], [0.042, 0.06, 0.042], rgb(0x438957))
  }
  return asset('Lotus')
}

export function firefly() {
  const { part, dot, stroke, asset } = painter(0)
  part('Lantern')
  dot([0, 0, 0], [0.066, 0.092, 0.066], rgb(0xffb237), 1)
  dot([0, 0.028, 0.014], [0.046, 0.054, 0.07], rgb(0xffffaf), 1)
  dot([0, 0, 0], [0.21, 0.21, 0.21], rgb(0xffa422), 0.25)
  part('Wings')
  for (const s of [-1, 1]) stroke([0, 0.054, 0], [0.165 * s, 0.187, 0.038], 0.041, rgb(0xb3eeff), 0.64)
  return asset('Firefly')
}

export function pollen() {
  const { part, dot, asset, rand } = painter(705)
  part('Motes')
  for (let i = 0; i < 530; i++) {
    const w = 0.003 + rand() ** 4 * 0.026
    const pos = [(rand() - 0.5) * 10, (rand() - 0.5) * 6, -rand() * 4]
    const c = rand() < 0.48 ? rgb(0xffbe71) : rgb(0x8edffc)
    dot(pos, [w, w, w], c, 0.27 + rand() * 0.68)
    dot(pos, [4 * w, 4 * w, 4 * w], c, 0.077)
  }
  return asset('Pollen')
}

export function splatObject(asset, partial = {}) {
  const zero = () => [0, 0, 0]
  return {
    asset,
    position: zero(),
    rotation: zero(),
    scale: 1,
    opacity: 1,
    tint: '#ffffff',
    size: 1,
    copies: 1,
    spread: 2,
    seed: 7,
    edits: [],
    ...partial,
  }
}

export function sunbirdScene() {
  return {
    meridianWorld: 'splats',
    version: 1,
    title: 'Sunbird',
    view: 'sunbird',
    assets: [sunbird(), blossom(), firefly(), pollen()],
    objects: [
      splatObject(0, { position: [0.27, 0.03, 0], rotation: [-7, -6, 3] }),
      splatObject(1, { position: [-1.62, -0.52, 0], rotation: [11, 0, -12], scale: 0.89 }),
      splatObject(2, { position: [1.3, 0.12, -0.4], scale: 0.51, copies: 16, spread: 4 }),
      splatObject(3, { physics: 'none' }),
    ],
  }
}

const check = (ok, message) => {
  if (!ok) throw new Error(message)
}
const triple = (value) => Array.isArray(value) && value.length === 3 && value.every(Number.isFinite)
function rangeValid(range, asset) {
  return (
    Number.isInteger(range.start) &&
    range.start >= 0 &&
    Number.isInteger(range.count) &&
    range.count > 0 &&
    range.start + range.count <= asset.data.length / 14
  )
}
function checkedAsset(asset) {
  check(typeof asset.name === 'string' && asset.name.trim(), 'Name this splat asset')
  const data = asset.data
  check(
    Array.isArray(data) && data.length && !(data.length % 14) && data.length / 14 <= MAX_SPLATS,
    'Expected an array of 14 numbers per splat',
  )
  for (let i = 0; i < data.length; i++) {
    check(
      Number.isFinite(data[i]) && Number.isFinite(Math.fround(data[i])),
      'Non-finite splat attribute',
    )
    if (i % 14 >= 7 && i % 14 <= 9) check(data[i] >= 0, 'Splat widths must be positive')
  }
  check(
    Array.isArray(asset.parts) &&
      asset.parts.every((p) => typeof p.name === 'string' && rangeValid(p, asset)),
    'Invalid Gaussian part',
  )
  return asset
}

export function splatAsset(name, records) {
  check(Array.isArray(records) || records instanceof Float32Array, 'Expected a Gaussian point array')
  const data = Array.from(records)
  return checkedAsset({ name, data, parts: [] })
}

function bounds(data, start = 0, count = data.length / 14) {
  const min = [Infinity, Infinity, Infinity],
    max = [-Infinity, -Infinity, -Infinity]
  let size = 0
  for (let i = start * 14; i < (start + count) * 14; i += 14)
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k], data[i + k])
      max[k] = Math.max(max[k], data[i + k])
      size = Math.max(size, data[i + k + 7])
    }
  return { center: mix(min, max, 0.5), span: Math.max(1e-6, 4 * size, ...max.map((n, i) => n - min[i])) }
}
// Fit imports without mutating source coordinates. Instancing the same asset
// in a different coordinate frame is always reversible.
export function fittedSplat(index, asset) {
  const { center, span } = bounds(asset.data)
  const scale = 2.4 / span
  return splatObject(index, { origin: center, scale })
}

function transform(t, pivot = [0, 0, 0]) {
  check(triple(t.rotation) && triple(t.position), 'Invalid splat transform')
  check(
    Number.isFinite(t.scale) && t.scale > 0 && Number.isFinite(t.size) && t.size > 0,
    'Invalid splat scale',
  )
  check(
    Number.isFinite(t.opacity) && t.opacity >= 0 && t.opacity <= 1 && /^#[0-9a-f]{6}$/i.test(t.tint),
    'Invalid splat color or opacity',
  )
  const q = new Quaternion().setFromEuler(new Euler(...t.rotation.map((n) => n * radians)))
  if (t.origin !== undefined) check(triple(t.origin), 'Invalid splat origin')
  const offset = vec(t.origin ?? pivot)
    .applyQuaternion(q)
    .multiplyScalar(-t.scale)
    .add(vec(pivot))
    .add(vec(t.position))
  return {
    q,
    offset,
    scale: t.scale,
    width: t.size * t.scale,
    tint: [...rgb(parseInt(t.tint.slice(1), 16)), t.opacity],
  }
}
function apply(data, out, i, j, t, p, q) {
  p.fromArray(data, i).multiplyScalar(t.scale).applyQuaternion(t.q).add(t.offset).toArray(out, j)
  q.fromArray(data, i + 3)
    .normalize()
    .premultiply(t.q)
    .toArray(out, j + 3)
  for (let k = 0; k < 3; k++) out[j + 7 + k] = data[i + 7 + k] * t.width
  for (let k = 0; k < 4; k++) out[j + 10 + k] = data[i + 10 + k] * t.tint[k]
}

// A shared prototype can be posed once, then placed in many instances.
// The saved transforms preserve edit order and the original part pivots.
export function poseSplatInstance(instance, local, out, scratch) {
  const { t, start, edits, point, rotation } = instance
  let data = local
  if (edits.length) {
    scratch.set(local)
    data = scratch
    for (const edit of edits)
      for (let i = edit.first; i < edit.end; i += 14) apply(data, data, i, i, edit.t, point, rotation)
  }
  for (let i = 0; i < data.length; i += 14) apply(data, out, i, start + i, t, point, rotation)
}

export function composeSplats(doc, instances) {
  const { assets, objects } = doc
  let count = 0
  check(Array.isArray(objects) && objects.length, 'Keep at least one splat object')
  for (const object of objects) {
    check(Array.isArray(object.edits), 'Expected a list of splat edits')
    check(Number.isInteger(object.asset) && assets[object.asset], 'Unknown splat asset')
    check(
      Number.isInteger(object.copies) && object.copies >= 1 && object.copies <= 4096,
      'Use 1–4096 copies',
    )
    check(
      Number.isFinite(object.spread) && object.spread >= 0 && Number.isInteger(object.seed),
      'Invalid swarm',
    )
    count += (object.copies * assets[object.asset].data.length) / 14
  }
  check(count <= MAX_SPLATS, 'Composition exceeds 1,048,576 Gaussians')
  const out = new Float32Array(count * 14)
  const point = new Vector3(),
    rotation = new Quaternion()
  let cursor = 0
  for (const [index, obj] of objects.entries()) {
    const asset = assets[obj.asset]
    const edits = []
    const data = obj.edits.length ? new Float32Array(asset.data) : asset.data
    for (const edit of obj.edits) {
      check(rangeValid(edit, asset), 'Invalid Gaussian selection')
      const t = transform(edit, bounds(data, edit.start, edit.count).center)
      if (instances) edits.push({ t, first: edit.start * 14, end: (edit.start + edit.count) * 14 })
      for (let i = edit.start * 14; i < (edit.start + edit.count) * 14; i += 14)
        apply(data, data, i, i, t, point, rotation)
    }
    const rand = random(obj.seed)
    for (let n = 0; n < obj.copies; n++) {
      const t = transform(obj)
      if (n) {
        const theta = rand() * tau,
          z = rand() * 2 - 1,
          r = obj.spread * Math.cbrt(rand()),
          s = r * Math.sqrt(1 - z * z)
        t.offset.add(new Vector3(Math.cos(theta) * s, z * r, Math.sin(theta) * s))
      }
      instances?.push({ obj, index, asset, copy: n, start: cursor, edits, t, point, rotation })
      for (let i = 0; i < data.length; i += 14, cursor += 14)
        apply(data, out, i, cursor, t, point, rotation)
    }
  }
  check(out.every(Number.isFinite), 'Splat transform out of range')
  return out
}

export function openSplatScene(doc) {
  check(
    doc?.version === 1 && doc.meridianWorld === 'splats' && Array.isArray(doc.assets),
    'Expected a splat studio JSON scene',
  )
  const next = structuredClone(doc)
  next.assets.forEach(checkedAsset)
  return next
}

// History uses structural sharing: edits only copy object metadata. No large
// point array is cloned on a slider event or on undo.
export function splatLibrary(source, render = () => {}) {
  let doc = source ? openSplatScene(source) : sunbirdScene()
  let selected = 0
  const past = [],
    future = []
  function compose(next) {
    const instances = []
    render(composeSplats(next, instances), next, instances)
  }
  function commit(next, index, preview = false) {
    compose(next)
    if (preview) return
    past.push({ doc, selected })
    if (past.length > 60) past.shift()
    future.length = 0
    doc = next
    selected = index
  }
  function restore(from, to) {
    if (!from.length) return
    const next = from.at(-1)
    compose(next.doc)
    to.push({ doc, selected })
    ;({ doc, selected } = from.pop())
  }
  function insert(obj, assets = doc.assets) {
    commit({ ...doc, assets, objects: [...doc.objects, obj] }, doc.objects.length)
  }
  compose(doc)
  return {
    get scene() {
      return doc
    },
    get index() {
      return selected
    },
    get object() {
      return doc.objects[selected]
    },
    get canUndo() {
      return !!past.length
    },
    get canRedo() {
      return !!future.length
    },
    select(index) {
      check(Number.isInteger(index) && doc.objects[index], 'Unknown splat object')
      selected = index
    },
    edit(patch, range, preview = false) {
      const objects = doc.objects.slice()
      const obj = { ...objects[selected] }
      if (range) {
        const same = (e) => e.start === range.start && e.count === range.count
        const edits = obj.edits.slice()
        const i = edits.findIndex(same)
        const base =
          i < 0
            ? {
                ...range,
                scale: 1,
                size: 1,
                tint: '#ffffff',
                opacity: 1,
                position: [0, 0, 0],
                rotation: [0, 0, 0],
              }
            : edits[i]
        if (patch === null) {
          if (i >= 0) edits.splice(i, 1)
        } else edits[i < 0 ? edits.length : i] = { ...base, ...patch }
        obj.edits = edits
      } else Object.assign(obj, patch)
      objects[selected] = obj
      commit({ ...doc, objects }, selected, preview)
    },
    cancelPreview() {
      compose(doc)
    },
    add(index) {
      const asset = doc.assets[index]
      check(asset, 'Unknown splat asset')
      insert(fittedSplat(index, asset))
    },
    append(source) {
      const added = openSplatScene(source)
      const offset = doc.assets.length
      // Validate each index in its original namespace before rebasing it.
      for (const o of added.objects)
        check(Number.isInteger(o.asset) && added.assets[o.asset], 'Unknown splat asset')
      commit(
        {
          ...doc,
          assets: doc.assets.concat(added.assets),
          objects: doc.objects.concat(added.objects.map((o) => ({ ...o, asset: o.asset + offset }))),
        },
        doc.objects.length,
      )
    },
    duplicate() {
      const obj = this.object
      insert({ ...obj, position: obj.position.map((v, k) => (k ? v : v + 0.55)) })
    },
    remove() {
      const objects = doc.objects.filter((_, i) => i !== selected)
      commit({ ...doc, objects }, Math.max(0, selected - 1))
    },
    import(asset) {
      const assets = [...doc.assets, checkedAsset(asset)]
      insert(fittedSplat(doc.assets.length, asset), assets)
    },
    extract(range) {
      const obj = this.object
      const data = composeSplats({ ...doc, objects: [{ ...obj, copies: 1 }] })
      check(rangeValid(range, doc.assets[obj.asset]), 'Invalid Gaussian selection')
      const asset = splatAsset(
        range.name || 'Selection',
        data.subarray(range.start * 14, (range.start + range.count) * 14),
      )
      const credit = doc.assets[obj.asset].credit
      if (credit) asset.credit = credit
      this.import(asset)
    },
    replace(doc) {
      commit(openSplatScene(doc), 0)
    },
    undo() {
      restore(past, future)
    },
    redo() {
      restore(future, past)
    },
    toDocument() {
      return structuredClone(doc)
    },
  }
}
