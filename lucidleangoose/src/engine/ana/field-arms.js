// A draw cache of the zero level set from scripts/sdf-body/hand-surface.py.
// Positions are millimetres in the straight right wrist frame. Only the rest
// surface is shared. Each side follows its own forearm, palm and digit links.
import { armWeights } from './arm-in-sleeve.js'
import { handSegments } from './hand-tissue.js'
import { BONE_INDEX } from '../characters/skin-shapes.js'

const step = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t) }
const segments = handSegments.map(({ p, along, long }) => ({
  base: p, direction: along.map(x => -x), length: long,
}))
function along(p, { base, direction }) {
  return (p[0] - base[0]) * direction[0] + (p[1] - base[1]) * direction[1] + (p[2] - base[2]) * direction[2]
}

// Find the nearest digit. Transfer weight across each joint through the
// half-turn frame already computed by the articulated skinning palette.
function weights(p, side, y, rest) {
  const palm = BONE_INDEX.palm[side]
  if (p[1] > -12) {
    const fore = step((p[1] + 12) / 44)
    return [...armWeights(side, fore, y, rest), [palm, 1 - fore]]
  }
  let nearest = Infinity, digit = 0
  for (const [i, s] of segments.entries()) {
    const t = Math.min(s.length, Math.max(0, along(p, s)))
    let d = 0
    for (let k = 0; k < 3; k++) d += (p[k] - s.base[k] - t * s.direction[k]) ** 2
    if (d < nearest) { nearest = d; digit = i - i % 3 }
  }
  const thumb = digit === 12
  const support = 1 - step((Math.sqrt(nearest) - (thumb ? 11 : 10)) / 9)
  let prev = 0
  const result = []
  for (let j = 0; j < 3; j++) {
    const i = digit + j, segment = segments[i], range = j ? 8 : 13
    const t = step(.5 + along(p, segment) / (2 * range))
    if (t === 1) { prev = i + 1; continue }
    if (!j && !t) return [[palm, 1]]
    result.push([palm + prev, (1 - t) ** 2], [palm + 17 + i, 2 * t * (1 - t)], [palm + i + 1, t * t])
    break
  }
  if (!result.length) result.push([palm + prev, 1])
  const map = new Map([[palm, 1 - support]])
  for (const [b, w] of result) map.set(b, (map.get(b) ?? 0) + support * w)
  return [...map].filter(([, w]) => w > 0)
}

export function fieldArms(a, { position, normal, triangle }, wrists, rest) {
  const count = position.length / 3, offset = a.n
  if (!count || normal.length !== position.length || !triangle.length || triangle.some(i => i >= count)) throw Error('Invalid forearm field cache')
  // Preserve wardrobe vertex IDs for stitching and fit offsets. Remove its
  // entire skin draw list before introducing any generated triangles.
  const lists = a.lists.map(([material, index]) => {
    const keep = []
    for (let i = 0; i < index.length; i += 3) {
      if (a.part[index[i]] !== 1) keep.push(index[i], index[i+1], index[i+2])
    }
    return [material, keep]
  })
  const skin = lists.find(([material]) => material === 0)[1]
  for (let i = 0; i < offset; i++) if (a.part[i] === 1) { a.part[i] = 0; a.flesh[i] = 0 }
  a.n += 2 * count
  a.garmentPoints = offset
  for (const name of ['pos', 'nor', 'uv', 'tint', 'flesh', 'bone', 'wt', 'way', 'dye', 'part', 'hem']) {
    const old = a[name]
    a[name] = new old.constructor(a.n * (old.length / offset))
    a[name].set(old)
  }
  for (const [side, { at, k }] of wrists.entries()) {
    const sign = side ? -1 : 1, base = offset + side * count
    for (let j = 0; j < count; j++) {
      const i = base + j, p = position.subarray(3*j, 3*j+3)
      for (let c = 0; c < 3; c++) {
        const s = c === 2 ? sign : 1
        a.pos[3*i+c] = at[c] + p[c] * s * k / 1000
        a.nor[3*i+c] = normal[3*j+c] * s
      }
      a.part[i] = 1
      a.flesh[i] = 1
      const links = weights(p, side, a.pos[3*i+1], rest)
      for (const [u, [b, w]] of links.entries()) {
        a.bone[6*i+u] = b
        a.wt[6*i+u] = w
      }
    }
    for (let i = 0; i < triangle.length; i += 3) skin.push(base+triangle[i], base+triangle[i+1+side], base+triangle[i+2-side])
  }
  a.lists = lists.map(([m, t]) => [m, Uint32Array.from(t)])
  return a
}
