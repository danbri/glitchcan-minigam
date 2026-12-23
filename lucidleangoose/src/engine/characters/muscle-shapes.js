// Shape of the muscles in motion: the corners of their lattice follow the bones, and a belly that gets shorter gets thicker, so that its volume stays.
// The length comes from the moment arms of the solver (rummage/src/d3/body.rs): dl = -r(q) dq, r(q) = r0 (0.6 + 0.4 cos(q - best)). Plain numbers, no GPU.
// Record: docs/people-body/body-sdf.md, "Muscles and tendons".
const { sin, cos, atan2, sqrt, min, max, PI } = Math, rad = PI / 180
// Matrices of the figure: right side, left side. knee: positive when it bends.
const LINK = { pelvis: [0, 0], chest: [1, 1], upper: [2, 8], fore: [3, 9], thigh: [10, 13], shin: [11, 14], foot: [12, 15] }
const Z = (sign) => (M, p, c) => { const e = (i, j) => M[p + i] * M[c + j] + M[p + 4 + i] * M[c + 4 + j] + M[p + 8 + i] * M[c + 8 + j]; return sign * atan2(e(1, 0), e(0, 0)) }
const OUT = (M, p, c, side) => { const e = (i, j) => M[p + i] * M[c + j] + M[p + 4 + i] * M[c + 4 + j] + M[p + 8 + i] * M[c + 8 + j]; return atan2(side ? e(2, 1) : -e(2, 1), e(1, 1)) }
const JOINT = { elbow: ['upper', 'fore', Z(1)], hip: ['pelvis', 'thigh', Z(1)], knee: ['thigh', 'shin', Z(-1)], ankle: ['shin', 'foot', Z(1)], lift: ['chest', 'upper', OUT] }
// [joint, moment arm (m, positive: the muscle shortens when the angle grows), angle of the best arm (deg)] and the length of the belly with its tendons in the group (m, measured in the fit).
const best = (lo, hi, t) => (lo + t * (hi - lo)) * rad
export const WORK = Object.freeze({
  shoulder: { long: 0.15, over: [['lift', 0.036, best(-35, 100, 0.45)]] },
  'upper arm front': { long: 0.26, over: [['elbow', 0.032, best(2, 145, 0.45)]] },
  'upper arm back': { long: 0.26, over: [['elbow', -0.025, best(2, 145, 0.55)]] },
  seat: { long: 0.22, over: [['hip', -0.062, best(-25, 125, 0.55)]] },
  'thigh front': { long: 0.42, over: [['knee', -0.044, best(-3, 145, 0.55)]] },
  'thigh back': { long: 0.40, over: [['knee', 0.036, best(-3, 145, 0.45)], ['hip', -0.062, best(-25, 125, 0.55)]] },
  calf: { long: 0.36, over: [['ankle', -0.047, best(-50, 35, 0.55)]] },
  shin: { long: 0.34, over: [['ankle', 0.038, best(-50, 35, 0.45)]] },
})
/** Length of the muscle against rest at angle q of its joints. M: matrices with 12 numbers. */
export function lengthOf(name, M, side) {
  const w = WORK[name]; let l = w.long
  for (const [joint, r, b] of w.over) { const [p, c, angle] = JOINT[joint], q = angle(M, 12 * LINK[p][side], 12 * LINK[c][side], side); l -= r * (0.6 * q + 0.4 * (sin(q - b) + sin(b))) }
  return min(1.35, max(0.65, l / w.long))
}

/** lean: side shift of the neck, [m, from height, to height]. data: { groups, a: { corner, bone, share, cell, bricks } } of ana-body-muscles.bin. */
export function muscleShapes({ groups, lean = [0, 0, 1], a: { corner, bone, share, cell, bricks } }) {
  const corners = corner.length / 3, moved = new Float32Array(3 * corners), working = groups.filter((g) => WORK[g.name])
  // For each belly: its middle at each height, and how far each corner is from it. A corner of two bellies takes the mean.
  const shares = new Uint8Array(corners), bellies = working.map((g) => {
    const rows = new Map(), mine = new Set()
    for (let b = g.first; b < g.first + g.count; b++) {
      const at = 3 * cell[8 * b], far = 3 * cell[8 * b + 7], e = [0, 1, 2].map((r) => (corner[far + r] - corner[at + r]) / 8), y = corner[at + 1]; for (let k = 0; k < 8; k++) mine.add(cell[8 * b + k])
      if (!rows.has(y)) rows.set(y, [0, 0, 0]); const s = rows.get(y)
      for (let z = 0; z < 8; z++) for (let q = 1; q < 8; q += 3) for (let x = 0; x < 8; x++) if (bricks[729 * b + x + 9 * (q + 9 * z)] < 0) { s[0] += corner[at] + x * e[0]; s[1] += corner[at + 2] + z * e[2]; s[2]++ }
    }
    const line = [...rows].filter(([, s]) => s[2]).sort((p, q) => p[0] - q[0]).map(([y, s]) => [y + 0.008, s[0] / s[2], s[1] / s[2]]), low = line[0][0], high = line.at(-1)[0]
    const middle = (y) => { let i = 0; while (i < line.length - 2 && line[i + 1][0] < y) i++; const [p, q] = [line[i], line[i + 1]], t = min(1, max(0, (y - p[0]) / (q[0] - p[0]))); return [p[1] + t * (q[1] - p[1]), p[2] + t * (q[2] - p[2])] }
    const list = [...mine], way = new Float32Array(2 * list.length)
    list.forEach((c, i) => { shares[c]++; const y = corner[3 * c + 1], m = middle(y), t = min(1, max(0, (y - low) / (high - low))), w = min(1, 1.6 * sin(PI * t)); way[2 * i] = w * (corner[3 * c] - m[0]); way[2 * i + 1] = w * (corner[3 * c + 2] - m[1]) })
    return { name: g.name, list, way }
  })
  for (const b of bellies) b.list.forEach((c, i) => { b.way[2 * i] /= shares[c]; b.way[2 * i + 1] /= shares[c] })
  const lengths = {}
  return {
    corners, bellies, lengths,
    /** Writes 4 numbers for each corner to `out`: the right side, then the left side. bulge: false for the bones only. */
    place(M, out, bulge = true) {
      for (let side = 0; side < 2; side++) {
        moved.set(corner)
        if (bulge) for (const b of bellies) { const l = lengthOf(b.name, M, side), s = 1 / sqrt(l) - 1; (lengths[b.name] ??= [1, 1])[side] = l; for (let i = 0; i < b.list.length; i++) { const c = 3 * b.list[i]; moved[c] += s * b.way[2 * i]; moved[c + 2] += s * b.way[2 * i + 1] } }
        for (let i = 0; i < corners; i++) {
          const x = moved[3 * i], y = moved[3 * i + 1], t = min(1, max(0, (y - lean[1]) / (lean[2] - lean[1]))), z = (side ? -moved[3 * i + 2] : moved[3 * i + 2]) + lean[0] * t, o = 4 * (i + side * corners); let u = 0, v = 0, w = 0
          for (let k = 0; k < 4; k++) { const s = share[4 * i + k]; if (!s) continue; const m = 12 * bone[8 * i + 4 * side + k]; u += s * (M[m] * x + M[m + 1] * y + M[m + 2] * z + M[m + 3]); v += s * (M[m + 4] * x + M[m + 5] * y + M[m + 6] * z + M[m + 7]); w += s * (M[m + 8] * x + M[m + 9] * y + M[m + 10] * z + M[m + 11]) }
          out[o] = u / 255; out[o + 1] = v / 255; out[o + 2] = w / 255
        }
      }
      return out
    },
  }
}
