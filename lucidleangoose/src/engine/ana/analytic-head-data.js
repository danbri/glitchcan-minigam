// The numbers of the analytic head for the GPU, from the list of public/characters/ana-head.json. No GPU and no DOM here, so that the tests run in Node.
//   shapes: 2 places for each operation (right, left), 4 vec4f each. ellipsoid: middle, radius x | row of the turn, radius y | row, radius z | row, 0. round cone: end, radius | end, radius.
//   operations: vec4f(cone, cut, 1 has a left one + 2 is one tube with the next, k). bumps: as an ellipsoid, the last number is the amplitude. lids and mouth: plain numbers.
import { chestShare } from './body-joins.js'

const turn = ([x, y, z]) => {
  const a = Math.hypot(x, y, z); if (a < 1e-9) return [1, 0, 0, 0, 1, 0, 0, 0, 1]
  const c = Math.cos(a), s = Math.sin(a), t = 1 - c; x /= a; y /= a; z /= a
  return [c + t * x * x, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, c + t * y * y, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, c + t * z * z]
}
export const LID = [['up', 7], ['low', 7], ['shell', 8], ['crease', 5], ['fold', 4], ['k', 2]]
const FLIP = { e: [1, 1, -1, 1, 1, 1, -1, -1, 1], c: [1, 1, -1, 1, 1, -1, 1, 1] }
const seven = (v) => (v.length === 7 ? v : [v[0], 0, v[1], 0, v[2], 0, v[3]])
/** How many free numbers the list has. */
export const NUMBERS = (d) => d.shapes.reduce((s, x) => s + 1 + (x.s === 'mid' ? 6 : x.v.length) - (x.link ? 5 : 0), 0) + d.bumps.reduce((s, x) => s + (x.s === 'mid' ? 7 : 10), 0) + 33 + 9

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** The flat list of field.py with two uneven sides, which 'moves' counts in: where each part starts, and the place and sign of each number in the mirror image. */
function flat(data) {
  const x = [], to = [], sign = [], parts = []
  const put = (vals, pair, sgn, after = []) => {
    const o = x.length, n = vals.length, k = after.length; x.push(...vals, ...after); if (pair) x.push(...vals)
    vals.forEach((_, i) => { to[o + i] = pair ? o + n + k + i : o + i; sign[o + i] = pair ? 1 : sgn[i]; if (pair) { to[o + n + k + i] = o + i; sign[o + n + k + i] = 1 } })
    after.forEach((_, i) => { to[o + n + i] = o + n + i; sign[o + n + i] = 1 }); parts.push([o, pair ? o + n + k : o]); return o
  }
  for (const s of data.shapes) put(s.v, s.s === 'pair', FLIP[s.t], [s.k])
  for (const b of data.bumps) put([...b.v, b.a], b.s === 'pair', [...FLIP.e, 1])
  const lids = put(LID.flatMap(([k]) => data.lids[k]), true, []), mouth = put([...seven(data.mouth.up), ...seven(data.mouth.low), data.mouth.k], false, [1, -1, 1, -1, 1, -1, 1, 1, -1, 1, -1, 1, -1, 1, 1])
  return { x: Float64Array.from(x), to, sign, parts, lids, mouth }
}
/** Lips that touch: while the two curves cross everywhere, move them farther past each other, so that the soft edge of the cut makes no groove between closed lips. */
export function seal(x, m) {
  let gap = -99; for (let i = -9; i <= 9; i++) { const z = i / 12; let g = 0; for (let k = 6; k >= 0; k--) g = g * z + x[m + k] - x[m + 7 + k]; gap = Math.max(gap, g) }
  const more = (1 - smooth(-1.5, 0.5, gap)) * Math.max(0, gap + 9) / 2; x[m] -= more; x[m + 7] += more
}
/** The GPU numbers of the head. pose(state) writes them for a face; without it they are the face at rest. */
export function pack(data) {
  const n = data.shapes.length, bumps = data.bumps.flatMap((b, i) => (b.s === 'pair' ? [[i, 0], [i, 1]] : [[i, 0]])), m = bumps.length
  if (n > 64 || m > 192) throw Error('Too many parts for the lists of the cells')
  const at = { shapes: 0, ops: 32 * n, bumps: 36 * n, lids: 36 * n + 16 * m }, values = new Float32Array(at.lids + 4 * Math.ceil((33 * 2 + 15 + 2) / 4)), F = flat(data), x = F.x.slice()
  const ellipsoid = (o, v, w, C) => { let R = turn(v.slice(6, 9)); if (C) R = [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => R[3 * i] * C[4 * j] + R[3 * i + 1] * C[4 * j + 1] + R[3 * i + 2] * C[4 * j + 2])); const r = v.slice(3, 6).map((q) => Math.max(0.4, Math.abs(q))); values.set([v[0], v[1], v[2], r[0], R[0], R[1], R[2], r[1], R[3], R[4], R[5], r[2], R[6], R[7], R[8], w], o) }
  // The neck goes with the chest, more from top to bottom, as in head.js of the faces. C: three rows of the chest in the frame of the head, mm.
  const carry = (v, o, C) => { const s = chestShare(v[o + 1]), p = [v[o], v[o + 1], v[o + 2]]; if (s > 0) for (let k = 0; k < 3; k++) v[o + k] += s * (C[4 * k] * p[0] + C[4 * k + 1] * p[1] + C[4 * k + 2] * p[2] + C[4 * k + 3] - p[k]); return s }
  const write = (chest) => {
    data.shapes.forEach((s, i) => {
      const len = s.v.length, end = data.shapes[i - 1] && F.parts[i - 1]
      for (const side of [0, 1]) {
        const start = F.parts[i][side], v = Array.from(x.subarray(start, start + len)), o = at.shapes + 32 * i + 16 * side
        if (s.link) { const q = end[side]; v[0] = x[q + 3]; v[1] = x[q + 4]; v[2] = x[q + 5]; v[6] = x[q + 7] }
        if (side && s.s === 'pair') FLIP[s.t].forEach((f, k) => { v[k] *= f })
        let C = null; if (chest && s.s === 'one') { if (s.t === 'c') carry(v, 3, chest); if (carry(v, 0, chest) > 0.5 && s.t === 'e') C = chest }
        if (s.t === 'e') ellipsoid(o, v, 0, C); else values.set([v[0], v[1], v[2], Math.max(0.4, Math.abs(v[6])), v[3], v[4], v[5], Math.max(0.4, Math.abs(v[7]))], o)
      }
      values.set([+(s.t === 'c'), +(s.o === '-'), +(s.s === 'pair') + 2 * !!data.shapes[i + 1]?.link, Math.max(0.05, x[F.parts[i][0] + len])], at.ops + 4 * i)
    })
    bumps.forEach(([b, side], i) => { const start = F.parts[n + b][side], v = Array.from(x.subarray(start, start + 10)); if (side) FLIP.e.forEach((f, k) => { v[k] *= f }); if (chest && data.bumps[b].s === 'one') carry(v, 0, chest); ellipsoid(at.bumps + 16 * i, v, v[9]) })
    values.set(x.subarray(F.lids, F.lids + 66), at.lids); values.set(x.subarray(F.mouth, F.mouth + 15), at.lids + 66); values.set([data.eyes.at, data.eyes.r], at.lids + 81)
  }
  const add = (name, amount, other) => { if (Math.abs(amount) > 1e-4) for (const [i, v] of data.moves?.[name] ?? []) { if (other) x[F.to[i]] += amount * v * F.sign[i]; else x[i] += amount * v } }
  /** state: { q: { muscle: force of [left, right] }, open: angle of the jaw, eyes: [{ up, low }] left and right, chest: 12 numbers or null }. */
  const pose = ({ q = {}, open = 0, eyes, chest = null }) => {
    x.set(F.x)
    for (const [m, [l, r]] of Object.entries(q)) { const f = data.full?.[m]; if (f) { add(m, l / f, false); add(m, r / f, true) } }
    add('jaw', open); add('jaw2', open * open)
    const t = data.turn; if (t && eyes) for (const side of [0, 1]) { const e = eyes[1 - side], o = F.lids + 33 * side, over = 0.23 * Math.min(1, Math.max(0, (e.up + e.low - 0.62) / 0.15)) /* the soft edges go past each other, so that closed lids show no slit */; for (let i = 0; i < 14; i++) x[o + i] += (e.up + over - t.rest[0]) * t.up[i] + (e.low - t.rest[1]) * t.low[i] }
    // Whole expressions that the sum of the muscles does not meet: a correction that fades with the distance from that expression.
    for (const c of data.poses ?? []) { let d = ((open - c.open) / 0.45) ** 2, s = (c.open / 0.45) ** 2; for (const m in data.full) for (const i of [0, 1]) { const a = data.full[m] ? (q[m]?.[i] ?? 0) / data.full[m] : 0, b = c.at[m]?.[i] ?? 0; d += (a - b) ** 2; s += b * b }
      const w = Math.max(0, 1 - d / s) ** 3; if (w > 0) for (const [i, v] of c.moves) x[i] += w * v }
    seal(x, F.mouth); write(chest)
  }
  seal(x, F.mouth); write(null)
  const names = Object.keys(FEATURES), features = featureOf(data).map((f) => Math.max(0, names.indexOf(f)))
  return { features, values, at, n, m, pose, flat: x, nostril: data.shapes.findIndex((s) => s.n === 'nostril') }
}
/** The parts of the head by name, for a picture of its distance functions: feature -> names in the list 'shapes'. Read numbers with featureOf, not by hand: a new fit can change the list. */
export const FEATURES = Object.freeze({
  skull: ['skull', 'forehead', 'temple'],
  brow: ['brow', 'glabella', 'orbit'],
  cheeks: ['face', 'cheek bone', 'cheek'],
  nose: ['nose bridge', 'nose tip', 'nose wing', 'columella', 'nostril'],
  lips: ['muzzle', 'philtrum ridge', 'upper lip', 'lower lip', 'mouth corner'],
  jaw: ['jaw', 'chin'],
  ears: ['ear', 'ear root', 'concha', 'scapha', 'lobe', 'tragus', 'helix'],
  neck: ['neck', 'nape', 'collar', 'sternomastoid', 'trapezius', 'throat'],
})
/** The feature of each shape, in the order of the shader (shape i, both sides). The lids and the cut of the mouth are no shapes: they have their own functions. */
export const featureOf = (data) => data.shapes.map((s) => Object.keys(FEATURES).find((f) => FEATURES[f].includes(s.n.replace(/ (right|left|\d+)$/, ''))))
