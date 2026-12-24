// Smallest distance to a muscle or tendon in the rest pose, from the bytes of ana-body-muscles.bin. -> (p: m, her right side) => distance in m, or null where no brick is.
import { gunzipSync } from 'node:zlib'
const { floor, max, min, round } = Math, XYZ = [0, 1, 2]
export function fleshOf(bytes) {
  const b = gunzipSync(bytes), L = b.readUInt32LE(4), head = JSON.parse(b.subarray(8, 8 + L)), get = (k) => { const [at, n, t] = head.arrays[k], T = globalThis[t]; return new T(b.buffer.slice(b.byteOffset + 8 + L + at, b.byteOffset + 8 + L + at + n * T.BYTES_PER_ELEMENT)) }
  const corner = get('corner'), cell = get('cell'), bricks = get('bricks'), { h, band, groups } = head.muscles, S = 8 * h, base = Array.from(corner.subarray(0, 3)), at = new Map()
  for (const g of groups) for (let q = g.first; q < g.first + g.count; q++) { const k = XYZ.map((r) => round((corner[3 * cell[8 * q] + r] - base[r]) / S)).join(); if (!at.has(k)) at.set(k, []); at.get(k).push(q) }
  return (p) => {
    const c = XYZ.map((k) => floor((p[k] - base[k]) / S + 1e-6)), l = at.get(c.join()); if (!l) return null
    const u = XYZ.map((k) => max(0, min(7.999, (p[k] - base[k]) / h - 8 * c[k]))), i = u.map(floor), f = u.map((v, k) => v - i[k]); let best = 9e9
    for (const q of l) { let d = 0; for (let k = 0; k < 8; k++) { const o = [k & 1, (k >> 1) & 1, k >> 2]; d += o.reduce((s, v, r) => s * (v ? f[r] : 1 - f[r]), 1) * bricks[729 * q + i[0] + o[0] + 9 * (i[1] + o[1] + 9 * (i[2] + o[2]))] } best = min(best, d) }
    return (best / 127) * band
  }
}
