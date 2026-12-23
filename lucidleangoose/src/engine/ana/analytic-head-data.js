// The numbers of the analytic head for the GPU, from the list of public/characters/ana-head.json. No GPU and no DOM here, so that the tests run in Node.
//   shapes: 2 places for each operation (right, left), 4 vec4f each. ellipsoid: middle, radius x | row of the turn, radius y | row, radius z | row, 0. round cone: end, radius | end, radius.
//   operations: vec4f(cone, cut, 1 has a left one + 2 is one tube with the next, k). bumps: as an ellipsoid, the last number is the amplitude. lids and mouth: plain numbers.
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

export function pack(data) {
  const n = data.shapes.length, bumps = data.bumps.flatMap((b) => (b.s === 'pair' ? [[b, 0], [b, 1]] : [[b, 0]])), m = bumps.length
  if (n > 64 || m > 192) throw Error('Too many parts for the lists of the cells')
  const at = { shapes: 0, ops: 32 * n, bumps: 36 * n, lids: 36 * n + 16 * m }, values = new Float32Array(at.lids + 4 * Math.ceil((33 * 2 + 15 + 2) / 4))
  const ellipsoid = (o, v, w) => { const R = turn(v.slice(6)), r = v.slice(3, 6).map((x) => Math.max(0.4, Math.abs(x))); values.set([v[0], v[1], v[2], r[0], R[0], R[1], R[2], r[1], R[3], R[4], R[5], r[2], R[6], R[7], R[8], w], o) }
  const write = (d) => {
    d.shapes.forEach((s, i) => {
      for (const side of [0, 1]) { const v = s.v.map((x, k) => (side ? x * FLIP[s.t][k] : x)), o = at.shapes + 32 * i + 16 * side; if (s.t === 'e') ellipsoid(o, v, 0); else values.set([v[0], v[1], v[2], Math.abs(v[6]), v[3], v[4], v[5], Math.abs(v[7])], o) }
      values.set([+(s.t === 'c'), +(s.o === '-'), +(s.s === 'pair') + 2 * !!d.shapes[i + 1]?.link, Math.max(0.05, s.k)], at.ops + 4 * i)
    })
    bumps.forEach(([b, side], i) => ellipsoid(at.bumps + 16 * i, b.v.map((x, k) => (side ? x * FLIP.e[k] : x)), b.a))
    const lid = LID.flatMap(([k]) => d.lids[k]); values.set([...lid, ...lid, ...seven(d.mouth.up), ...seven(d.mouth.low), d.mouth.k, d.eyes.at, d.eyes.r], at.lids)
  }
  write(data)
  return { values, at, n, m, write }
}
