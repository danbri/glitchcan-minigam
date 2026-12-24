// Breathing as one movement of the rest pose, for ribs, diaphragm, organs and muscles. Rest pose = end of a quiet breath out. No renderer.
// The ribs turn about their joints with the spine: the front goes up and forward (most in the upper ribs), the sides go up and outward (most in the lower
// ribs). The diaphragm goes down and pushes the belly organs down and forward. Record: docs/people-body/body-sdf.md, "Breathing". Check: scripts/layers/breath-check.mjs.
import { boneIndex } from './layer-rig.js'

const { min, max, sqrt, exp, PI } = Math, clamp = (v) => min(1, max(0, v)), step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
/** The movement at the amount 1. The skin of the trunk gains 1.4 l then (tests/breathing.test.js). Tissue does not get smaller, so the skin gains as much as the air that goes in: a quiet breath of about 0.5 l is the amount QUIET. The 0.5 l is a common textbook value; we have no source that we read. SLANT, FALL: how far a rib goes down for each metre to the front and to the side. PUMP, BUCKET: greatest turns, rad. DOWN: way of the diaphragm, m. SOFT: half width of the breast bone, m. */
export const BREATH = Object.freeze({ SLANT: 0.7, FALL: 0.4, PUMP: 0.066, BUCKET: 0.08, DOWN: 0.015, SOFT: 0.03, OUT: [0.075, 0.115], RATE: 14, QUIET: 0.35 })

/** rest: the `rest` entry of the file of the bones (discs from the pelvis up). -> the movement of this body. */
export function breathField({ disc }) {
  const low = disc[5][1], high = disc[16][1], chest = disc.slice(5, 17), { SLANT, FALL, PUMP, BUCKET, DOWN, SOFT, OUT } = BREATH
  // The line of the rib joints: a parabola through the discs of the chest.
  const S = [0, 0, 0, 0, 0], R = [0, 0, 0]; for (const [x, y] of chest) { const t = (y - low) / (high - low); for (let k = 0; k < 5; k++) S[k] += t ** k; for (let k = 0; k < 3; k++) R[k] += x * t ** k }
  const det = (a, b, c) => a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]), A = [S.slice(0, 3), S.slice(1, 4), S.slice(2, 5)], D = det(...A), C = [0, 1, 2].map((k) => det(...A.map((r, i) => r.map((v, j) => (j === k ? R[i] : v)))) / D)
  const back = C[0] + C[1] / 2 + C[2] / 4, tall = high - low, dome = disc[8][1] + 0.02, floor = disc[0][1] - 0.1, top = high - 0.005
  /** The ribs, the breast bone and what hangs on them; 3 numbers, m. */
  const ribs = ([x, y, z]) => {
    const s = sqrt(z * z + SOFT * SOFT), side = FALL * (s - SOFT), t = clamp((y + SLANT * (x - back) + side - low) / tall * 0.5 + 0.25) * 2 - 0.5, X = x - (C[0] + C[1] * t + C[2] * t * t), away = 1 - step(1.1, 1.45, t), a = PUMP * step(-0.35, 0.45, t) * away, b = BUCKET * step(-0.4, 0.2, t) * (1 - 0.8 * step(0.4, 1, t)) * away, drop = SLANT * X + side
    return [a * drop, a * X + b * (s - SOFT), (b * drop * z) / s]
  }
  const press = (y) => step(floor, dome - 0.07, y) * (1 - step(dome, top, y))
  /** The room below the ribs: down, and below the dome as much forward as it gets shorter, so that no volume is lost. */
  const belly = ([x, y]) => { const w = dome - 0.07 - floor, t = clamp((y - floor) / w); return [y < dome ? (DOWN * 6 * t * (1 - t) / w) * max(0, x - back + 0.01) : 0, -DOWN * press(y), 0] }
  /** The wall of the trunk, for skin, clothes and muscles: with the ribs, and the belly forward but not down. Outside the ribs it goes as far as the rib under it (OUT), not farther. Behind the joints of the ribs the turn alone would draw it in to the middle: there it keeps its width. */
  const wall = (p) => { const side = Math.sign(p[2]), r = ribs([min(p[0], OUT[0]), p[1], side * min(side * p[2], OUT[1])]); return [r[0] + belly(p)[0], r[1], side * max(0, side * r[2])] }
  const n = (v) => v.toFixed(6)
  return {
    ribs, belly, wall, dome,
    /** fn ribs(p) in WGSL, the same numbers. */
    wgsl: `fn breathRibs(p:vec3f)->vec3f{ let s=sqrt(p.z*p.z+${n(SOFT * SOFT)}); let side=${n(FALL)}*(s-${n(SOFT)}); let t=clamp((p.y+${n(SLANT)}*(p.x-(${n(back)}))+side-${n(low)})/${n(tall)}*.5+.25,0.,1.)*2.-.5; let X=p.x-(${n(C[0])}+(${n(C[1])})*t+(${n(C[2])})*t*t); let off=1.-smoothstep(1.1,1.45,t);
 let a=${n(PUMP)}*smoothstep(-.35,.45,t)*off; let b=${n(BUCKET)}*smoothstep(-.4,.2,t)*(1.-.8*smoothstep(.4,1.,t))*off; let drop=${n(SLANT)}*X+side; return vec3f(a*drop,a*X+b*(s-${n(SOFT)}),b*drop*p.z/s); }\n`,
    /** fn wall(p) in WGSL as breathWall(); it needs `wgsl`. */
    wallWgsl: `fn breathWall(p:vec3f)->vec3f{ let t=clamp((p.y-(${n(floor)}))/${n(dome - 0.07 - floor)},0.,1.); let r=breathRibs(vec3f(min(p.x,${n(OUT[0])}),p.y,clamp(p.z,-${n(OUT[1])},${n(OUT[1])}))); let side=sign(p.z); return vec3f(r.x+select(0.,${n((DOWN * 6) / (dome - 0.07 - floor))}*t*(1.-t)*max(0.,p.x-(${n(back)})+.01),p.y<${n(dome)}),r.y,side*max(0.,side*r.z)); }\n`,
  }
}

/** The best stiff or sheared movement without change of volume for one organ. points, ways: 3 numbers each. -> the way as a function of the place and of the amount of breaths: the second part, with the amount, gives back the volume that the turn takes. */
function firm(points, ways) {
  const n = points.length, c = [0, 1, 2].map((k) => points.reduce((s, p) => s + p[k], 0) / n), u = [0, 1, 2].map((k) => ways.reduce((s, p) => s + p[k], 0) / n), S = Array(9).fill(0), T = Array(9).fill(0)
  points.forEach((p, i) => { for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { S[3 * a + b] += (p[a] - c[a]) * (p[b] - c[b]); T[3 * a + b] += (ways[i][a] - u[a]) * (p[b] - c[b]) } })
  for (const k of [0, 4, 8]) S[k] += 1e-9
  const [a, b, d, , e, f, , , g] = S, D = a * (e * g - f * f) - b * (b * g - f * d) + d * (b * f - e * d), I = [e * g - f * f, d * f - b * g, b * f - d * e, d * f - b * g, a * g - d * d, b * d - a * f, b * f - d * e, b * d - a * f, a * e - b * b].map((v) => v / D)
  const A = [0, 1, 2].flatMap((r) => [0, 1, 2].map((q) => T[3 * r] * I[q] + T[3 * r + 1] * I[3 + q] + T[3 * r + 2] * I[6 + q])), third = (A[0] + A[4] + A[8]) / 3; for (const k of [0, 4, 8]) A[k] -= third
  let turn = 0; for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) turn += (A[3 * r + q] * A[3 * q + r]) / 6
  return (p, amount = 0) => [0, 1, 2].map((r) => u[r] + A[3 * r] * (p[0] - c[0]) + A[3 * r + 1] * (p[1] - c[1]) + A[3 * r + 2] * (p[2] - c[2]) + amount * turn * (p[r] - c[r]))
}
/** A sheet that goes with `whole` and keeps its volume: where its area grows it gets thinner, about the middle of the sheet in each upright column. */
function sheet(points, whole) {
  const columns = new Map(), key = (x, z) => Math.round(x * 1e4) + ',' + Math.round(z * 1e4), e = 0.004; for (const [x, y, z] of points) { const k = key(x, z), c = columns.get(k) ?? { x, z, low: 9, high: -9 }; c.low = min(c.low, y); c.high = max(c.high, y); columns.set(k, c) }
  const list = [...columns.values()], middle = (x, z) => { const c = columns.get(key(x, z)) ?? list.reduce((a, b) => ((a.x - x) ** 2 + (a.z - z) ** 2 < (b.x - x) ** 2 + (b.z - z) ** 2 ? a : b)); return (c.low + c.high) / 2 }
  return (p, amount = 0) => { const u = whole(p), grow = [0, 1, 2].reduce((s, k) => { const a = [...p], b = [...p]; a[k] += e; b[k] -= e; return s + (whole(a)[k] - whole(b)[k]) / (2 * e) }, 0); return [u[0], u[1] - (grow / (1 + amount * grow)) * (p[1] - middle(p[0], p[2])), u[2]] }
}
const plus = (a, b) => a.map((v, i) => v + b[i])
/** For each group of the file of the organs its way in one quiet breath, as a function of the place at rest. Lungs take the whole movement (they fill with air), the diaphragm goes with it and gets thinner; every other organ keeps its volume. */
export function organMoves(field, { groups }, { corner, cell }) {
  const whole = (p) => plus(field.ribs(p), field.belly(p))
  return groups.map((g) => { if (g.name === 'brain') return null; if (g.name === 'lungs') return whole; const points = cornersOf(g, cell).map((i) => [corner[3 * i], corner[3 * i + 1], corner[3 * i + 2]]); return g.name === 'diaphragm' ? sheet(points, whole) : firm(points, points.map(whole)) })
}
const cornersOf = (g, cell) => [...new Set(cell.subarray(8 * g.first, 8 * (g.first + g.count)))]
/** The same for each corner, 3 numbers. amount: as for firm(). */
export function organWays(field, muscles, a, amount = 0) {
  const out = new Float32Array(a.corner.length)
  organMoves(field, muscles, a).forEach((way, n) => { if (way) for (const i of cornersOf(muscles.groups[n], a.cell)) out.set(way([a.corner[3 * i], a.corner[3 * i + 1], a.corner[3 * i + 2]], amount), 3 * i) })
  return out
}
/** What each breath more adds to the ways of the organs. */
export function organBend(field, muscles, a) { const one = organWays(field, muscles, a, 1), none = organWays(field, muscles, a); return one.map((v, i) => v - none[i]) }
const TRUNK = new Set(['pelvis', 'chest', ...Array.from({ length: 17 }, (_, i) => 'v:' + (i + 1))].map((b) => boneIndex(b)))
const CHEST = boneIndex('chest'), GIRDLE = new Set(['scapula', 'clavicle', 'humerus'].flatMap((b) => [boneIndex(b), boneIndex(b, 1)]))
/** The same for muscles: with the ribs, and the wall of the belly forward. points: rest pose; bones, shares: 4 for each. A muscle that lies on the ribs goes with them, also where the arm carries it. -> { ways, bones }: the movement turns with the trunk, not with the arm. */
export function wallWays(field, points, bones, shares) {
  const ways = new Float32Array(points.length), turn = Uint8Array.from(bones, (b) => (TRUNK.has(b) ? b : CHEST))
  for (let i = 0; i < points.length / 3; i++) {
    let own = 0, arm = 0, all = 0; for (let k = 0; k < 4; k++) { const s = shares[4 * i + k], b = bones[4 * i + k]; all += s; if (TRUNK.has(b)) own += s; else if (GIRDLE.has(b)) arm += s }
    const p = [points[3 * i], points[3 * i + 1], points[3 * i + 2]], on = (own + arm * (1 - step(0.125, 0.165, Math.abs(p[2])))) / all; if (!on) continue
    ways.set(field.wall(p).map((v) => v * on), 3 * i)
  }
  return { ways, bones: turn }
}
/** Add `amount` breaths of the ways (bend: organBend()), turned by the bones, to the placed points (4 numbers each, from number `from`). */
export function breathe({ ways, bend }, amount, M, bones, shares, placed, from = 0) {
  if (!amount) return
  for (let i = 0; i < ways.length / 3; i++) {
    const at = (k) => (ways[k] + (bend ? amount * bend[k] : 0)) * amount, x = at(3 * i), y = at(3 * i + 1), z = at(3 * i + 2); if (!x && !y && !z) continue; let all = 0; for (let k = 0; k < 4; k++) all += shares[4 * i + k]
    const o = 4 * (from + i); for (let k = 0; k < 4; k++) { const s = shares[4 * i + k] / all, m = 12 * bones[4 * i + k]; if (!s) continue; placed[o] += s * (M[m] * x + M[m + 1] * y + M[m + 2] * z); placed[o + 1] += s * (M[m + 4] * x + M[m + 5] * y + M[m + 6] * z); placed[o + 2] += s * (M[m + 8] * x + M[m + 9] * y + M[m + 10] * z) }
  }
}

/**
 * The clock of the breath. load: the work of the muscles against quiet standing (0: rest, 1: hard work). Rate 14 a minute at rest, up to 34; the amount BREATH.QUIET at rest,
 * up to 2.2 times that. The need follows the work slowly (up in 25 s, down in 45 s). These limits and times are our own.
 */
export function breathClock({ rate = BREATH.RATE } = {}) {
  let phase = 0, need = 0, deep = BREATH.QUIET
  return {
    get rate() { return rate + 20 * need }, get need() { return need }, get depth() { return deep },
    /** -> 0 at the end of a breath out, BREATH.QUIET at the end of a quiet breath in. */
    advance(dt, load = 0) {
      const to = clamp(load); need += (to - need) * (1 - exp(-dt / (to > need ? 25 : 45))); const before = phase; phase = (phase + (dt * (rate + 20 * need)) / 60) % 1; if (phase < before) deep = BREATH.QUIET * (1 + 1.2 * need)
      return deep * breathShape(phase)
    },
  }
}
/** In for 40 % of the time, then out, first fast and then slow, with a short rest at the end. */
export function breathShape(p) { if (p < 0.4) return 0.5 - 0.5 * Math.cos((PI * p) / 0.4); const t = clamp((p - 0.4) / 0.52); return (1 - t) ** 2 * (1 + 2 * t) * (1 - 0.35 * t * (1 - t) * 4 * 0.5) }

/** The work of her muscles, 0 quiet standing to 1 hard work, from the 62 activations of the solver (mean of the squares). QUIET and HARD: measured on our own tasks. */
export function effort(activation) { if (!activation?.length) return 0; let s = 0; for (const v of activation) s += v * v; return clamp((s / activation.length - QUIET) / (HARD - QUIET)) }
const QUIET = 0.0015, HARD = 0.02 // measured means over 12 s: balance 0.001, dance 0.005, bin 0.009 (greatest 0.056)
