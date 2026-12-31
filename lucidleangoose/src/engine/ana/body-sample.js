// Bin, Orchard and Dance use the same 17-link WASM snapshot. Render between
// two ticks without scaling the body, the object or their contact geometry.
import { Matrix4, Quaternion } from 'three'
import table from './anatomy-table.json' with { type: 'json' }

const parents = table.links.map(([parent]) => parent)
const LINKS = parents.length, MUSCLES = 2 * table.hinges.length
const START = 24, ACT = START + 12 * LINKS, OBJECT = ACT + MUSCLES
const matrix = new Matrix4(), from = new Quaternion(), to = new Quaternion()

function rotation(q, s, i) {
  matrix.set(s[i+3], s[i+4], s[i+5], 0,
    s[i+6], s[i+7], s[i+8], 0,
    s[i+9], s[i+10], s[i+11], 0,
    0, 0, 0, 1)
  return q.setFromRotationMatrix(matrix).normalize()
}

function rotate(out, a, b, t, i) {
  const q = rotation(from, a, i).slerp(rotation(to, b, i), t)
  const m = matrix.makeRotationFromQuaternion(q).elements
  for (let j = 0; j < 3; j++) {
    out[i+3+3*j] = m[j]
    out[i+4+3*j] = m[j+4]
    out[i+5+3*j] = m[j+8]
  }
}

// Keep event flags from the latest tick. Path telemetry follows the same
// sample time as the displayed body, including during slow replay.
export function bodySample(a, b, t, rest, size, objects = 0) {
  const out = b.slice()
  if (a === b || t === 1) return out
  const blend = (first, end) => {
    for (let i = first; i < end; i++) out[i] = a[i] + (b[i] - a[i]) * t
  }
  blend(size, out.length)
  if (t === 0) {
    out.set(a.subarray(START, OBJECT + 16 * objects), START)
    return out
  }
  blend(ACT, OBJECT)
  blend(START, START + 3)
  blendLinks(out, a, b, t, rest, START, parents)
  for (let n = 0; n < objects; n++) {
    const i = OBJECT + 16*n
    blend(i, i+3)
    rotate(out, a, b, t, i)
  }
  return out
}

export function blendLinks(out, a, b, t, rest, start, tree, offset = j => 12*j, order) {
  for (let n = 0; n < tree.length; n++) {
    const j = order ? order[n] : n
    const i = start + offset(j), parent = tree[j]
    rotate(out, a, b, t, i)
    if (parent < 0) continue
    // The joint origin is fixed in its parent's frame. Use the task's
    // actual rest lengths, including any body-specific proportions.
    const p = start + offset(parent), u = rest[j], v = rest[parent]
    for (let k = 0; k < 3; k++) {
      const r = p + 3 + 3*k
      out[i+k] = out[p+k] + out[r]*(u[0]-v[0]) + out[r+1]*(u[1]-v[1]) + out[r+2]*(u[2]-v[2])
    }
  }
}
