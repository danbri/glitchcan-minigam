// Points that go with the tissue volume (tissue.js): each one belongs to a tetrahedron, in it or beside it. The solver runs in a worker and can be one or two
// pictures late, so it sends how far each node is from where the bones alone put it; the bones of the present picture are added here. No renderer.
import { boneIndex } from './layer-rig.js'

/** The matrices of the limbs; all others are the trunk. */
const LIMB = new Map([0, 1].flatMap((s) => [...['humerus', 'ulna', 'radius'].map((b) => [boneIndex(b, s), 1 + s]), ...['femur', 'shin', 'foot', 'patella'].map((b) => [boneIndex(b, s), 3 + s])]))
/** How much the shape of the tissue counts when it is `late` seconds behind the bones: a shape of an old pose on a new one stands out of the skin by some centimetres. was: the value before, dt: s since then; it changes in steps that nobody sees. */
export function lateTrust(late, was = 1, dt = 1) {
  const t = Math.min(1, Math.max(0, (late - 0.12) / 0.28)), to = 1 - t * t * (3 - 2 * t); return Math.min(was + 3 * dt, Math.max(was - 8 * dt, to))
}
/** file: readHeadSdf() of scripts/layers/volume.py. */
export function tissueCarrier(file) {
  const { a, volume } = file, n = a.node.length / 3, nt = a.tet.length / 4, names = volume.bones.map((b) => boneIndex(b.replace(/\/1$/, ''), b.endsWith('/1') ? 1 : 0)), bone = Uint8Array.from(a.bone, (b) => names[b]), at = new Float32Array(3 * n), shift = new Float32Array(3 * n), size = 0.03, cells = new Map(), key = (x, y, z) => (x + 64) * 65536 + (y + 64) * 256 + z + 64
  const inverse = new Float32Array(12 * nt), cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
  for (let t = 0; t < nt; t++) {
    const p = [0, 1, 2, 3].map((k) => [0, 1, 2].map((c) => a.node[3 * a.tet[4 * t + k] + c])), e = [1, 2, 3].map((k) => p[k].map((v, c) => v - p[0][c])), r = [cross(e[1], e[2]), cross(e[2], e[0]), cross(e[0], e[1])], det = e[0][0] * r[0][0] + e[0][1] * r[0][1] + e[0][2] * r[0][2]
    inverse.set([...r.flat().map((v) => v / det), ...p[0]], 12 * t)
    const lo = [0, 1, 2].map((c) => Math.floor((Math.min(...p.map((q) => q[c])) - 0.012) / size)), hi = [0, 1, 2].map((c) => Math.floor((Math.max(...p.map((q) => q[c])) + 0.012) / size))
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = key(x, y, z), list = cells.get(k); if (list) list.push(t); else cells.set(k, [t]) }
  }
  let now = null // the matrices of the last follow()
  return {
    nodes: n,
    /** What the worker sent: 3 numbers for each node, m at the size of the rest pose; null: the bones only. */
    take(s) { if (s) shift.set(s); else shift.fill(0) },
    /** Places of the nodes in the world. M: 12 numbers for each matrix. trust: 1 the shape of the tissue counts in full, 0 the bones only (lateTrust). */
    follow(M, trust = 1) {
      const k = Math.hypot(M[0], M[4], M[8]) * trust; now = M
      for (let i = 0; i < n; i++) {
        const x = a.node[3 * i], y = a.node[3 * i + 1], z = a.node[3 * i + 2]; let u = shift[3 * i] * k, v = shift[3 * i + 1] * k, w = shift[3 * i + 2] * k
        for (let j = 0; j < 4; j++) { const s = a.share[4 * i + j]; if (!s) continue; const m = 12 * bone[4 * i + j]; u += s * (M[m] * x + M[m + 1] * y + M[m + 2] * z + M[m + 3]); v += s * (M[m + 4] * x + M[m + 5] * y + M[m + 6] * z + M[m + 7]); w += s * (M[m + 8] * x + M[m + 9] * y + M[m + 10] * z + M[m + 11]) }
        at[3 * i] = u; at[3 * i + 1] = v; at[3 * i + 2] = w
      }
      return at
    },
    /** Tie points (3 numbers each, rest pose). How sure each one is: 1 in the volume or near it, 0 far away from it, for example in the hand or the head.
     * bones, shares: 4 for each point, the bones that carry it without the volume: a point goes only with cells of its own limb, so a hand beside the thigh does not stick to it. */
    bind(points, bones = null, shares = null) {
      const same = (i, t) => { if (!bones) return true; let s = 0, all = 0; for (let j = 0; j < 4; j++) { const u = shares[4 * i + j]; all += u; for (let k = 0; k < 4 && u; k++) for (let q = 0; q < 4; q++) { const n = 4 * a.tet[4 * t + k] + q; if (a.share[n] > 0.02 && bone[n] === bones[4 * i + j]) { s += u; k = 9; break } } } return s > 0.6 * all }
      const count = points.length / 3, node = new Uint16Array(4 * count), share = new Float32Array(4 * count), sure = new Float32Array(count), off = new Float32Array(3 * count), w = [0, 0, 0, 0]
      const limb = (b) => LIMB.get(b) ?? 0, parts = new Float32Array(5), mix = (b, v, at, w) => { for (let j = 0; j < 4; j++) parts[limb(b[at + j])] += w * v[at + j] }
      /** How much a point and a place in a tetrahedron belong to the same limb, 0 to 1. */
      const agree = (i, t) => { parts.fill(0); for (let k = 0; k < 4; k++) mix(bone, a.share, 4 * a.tet[4 * t + k], Math.max(0, w[k])); const all = parts.reduce((u, v) => u + v, 0), cell = Array.from(parts, (v) => v / all); parts.fill(0); mix(bones, shares, 4 * i, 1); const own = parts.reduce((u, v) => u + v, 0); return cell.reduce((u, v, k) => u + Math.min(v, parts[k] / own), 0) }
      for (let i = 0; i < count; i++) {
        const x = points[3 * i], y = points[3 * i + 1], z = points[3 * i + 2]; let best = -1, low = -1.2, fit = 1, top = -9
        for (const t of cells.get(key(Math.floor(x / size), Math.floor(y / size), Math.floor(z / size))) ?? []) {
          const o = 12 * t, p = x - inverse[o + 9], q = y - inverse[o + 10], r = z - inverse[o + 11]; for (let k = 0; k < 3; k++) w[k + 1] = inverse[o + 3 * k] * p + inverse[o + 3 * k + 1] * q + inverse[o + 3 * k + 2] * r
          w[0] = 1 - w[1] - w[2] - w[3]; const least = Math.min(...w); if (least <= -1.2 || !same(i, t)) continue
          const g = bones ? agree(i, t) : 1, score = Math.min(0, least) + 1.5 * Math.min(1, g / 0.7); if (score > top) { top = score; low = least; fit = g; best = t; share.set(w, 4 * i) } if (low >= -1e-4 && fit > 0.7) break
        }
        if (best < 0) continue
        if (bones) { // outside its cell: the nearest place in the cell by these numbers, and the rest of the way, which the bones turn. The map of a sheared cell, made longer, turns the muscle inside out.
          let all = 0; for (let k = 0; k < 4; k++) all += share[4 * i + k] = Math.max(0, share[4 * i + k]); off.set([x, y, z], 3 * i)
          for (let k = 0; k < 4; k++) { const u = (share[4 * i + k] /= all), n = 3 * a.tet[4 * best + k]; for (let c = 0; c < 3; c++) off[3 * i + c] -= u * a.node[n + c] }
        }
        node.set(a.tet.subarray(4 * best, 4 * best + 4), 4 * i); sure[i] = Math.min(1, Math.max(0, (low + 1.2) / 0.4)) * Math.min(1, Math.max(0, (fit - 0.15) / 0.35))
      }
      return { node, share, sure, off, bones, shares }
    },
    /** Move bound points: 4 numbers for each in `out`; where a point is not sure the place that is there already counts. from: number of the first point in `out`. */
    move({ node, share, sure, off, bones, shares }, out, from = 0) {
      for (let i = 0; i < sure.length; i++) {
        const s = sure[i]; if (!s) continue; let x = 0, y = 0, z = 0; for (let k = 0; k < 4; k++) { const w = share[4 * i + k], j = 3 * node[4 * i + k]; x += w * at[j]; y += w * at[j + 1]; z += w * at[j + 2] }
        const p = off[3 * i], q = off[3 * i + 1], r = off[3 * i + 2]; if (p * p + q * q + r * r > 1e-10) { let all = 0; for (let k = 0; k < 4; k++) all += shares[4 * i + k]; for (let k = 0; k < 4; k++) { const u = shares[4 * i + k] / all, m = 12 * bones[4 * i + k]; if (!u) continue; x += u * (now[m] * p + now[m + 1] * q + now[m + 2] * r); y += u * (now[m + 4] * p + now[m + 5] * q + now[m + 6] * r); z += u * (now[m + 8] * p + now[m + 9] * q + now[m + 10] * r) } }
        const o = 4 * (i + from); out[o] += s * (x - out[o]); out[o + 1] += s * (y - out[o + 1]); out[o + 2] += s * (z - out[o + 2])
      }
    },
  }
}
