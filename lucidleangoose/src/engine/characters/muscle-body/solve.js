// People with bones, joints and muscles who stand, step and fall by reflexes, in one room with loose things and solid shapes: the reference for tests, in JavaScript with 64 bit numbers.
// The program of the pages is solve-gpu.js, with the same steps in the same order. Equations and values: rummage/src/d3 (world.rs, step.rs, fall.rs); record: docs/character-physics-gpu.md.
//   const room = createRoom({ people: [person()], shapes: [{ kind: 'ground' }] })
//   room.step()                                    // 1/240 s
//   room.people[0].kin.p[link], .kin.r[link]       // place and turn of each link
// A link is a body of the tree of joints, so a joint cannot open. Contact and friction are impulses that act equally on both sides. A force comes only from muscles, tissue, contact, weight and a push.
import { beginWork, accountContacts, auditVelocity, endWork } from './energy.js'
import { createNetwork, recruit } from './paths.js'
import { FLOOR, FREE, GROUP, HINGES, HIP, LINK, LINKS, MASS, MUSCLES, SOLE, SOLE_HALF, armWay, range } from './model.js'
import { EYE, add, clamp, cross, dot, len, mul, mv, nearest, qmat, qturn, sub, tmv, turn, unit } from './vec.js'

const { sin, cos, sqrt, exp, atan2, asin, abs, min, max, hypot, PI } = Math
// Metres. Roundoff at a resting sole must not switch compliance off in f32.
export const CONTACT_EPS = 1e-6
export const DT = 1 / 240, G = 9.81, ROUNDS = 14, MARGIN = 0.015
const { spine: SPINE, arm: ARM, hand: HAND, armLeft: LARM, leg: RLEG, legLeft: LLEG, neck: NECK } = GROUP
const FOOT = [LINK.foot, LINK.footLeft], LEGS = [RLEG, LLEG], SIDE = [1, -1]
/** Angles of hip, knee and ankle in quiet standing (rad). */
export const STAND = [0.1, 0.2, 0.1]
/** lead time of the mass centre, gain on its error (x, z), pelvis stiffness (pitch, roll, yaw), its damping, legs: stiffness (hip pitch, others) and damping, spine stiffness (flexion, others) and damping, damping of the arms, neck stiffness, knee stiffness, place of the pressure in front of the ankle (m) */
export const REFLEX = [0.4234, 1.0004, 0.6246, 16.5, 69.6, 154.8, 23.5, 13.5, 132.9, 16.3, 24.9, 75.8, 46.5, 2.043, 15, 92.4, 0.0477]
/** The step reflex, in the order of step.rs. */
export const STEP = [0.0128, 0.3091, 0.0573, 0.0181, 1.6074, 3372.4157, 260.1349, 41.1514, 4.155, 1985.5919, 394.0025, 82.7099, 35.1279, 0.8088, 0.5629, 0.0416, 0.4363, 51.8916, 0.0139, 115.7003, 0.7947, 0.0743]
export const PHASE = Object.freeze({ quiet: 0, swing: 1, double: 2, shift: 3 })
const { quiet: QUIET, swing: SWING, double: DOUBLE, shift: SHIFT } = PHASE
const LONG = 0.877, HELD = 0.8, FORE = 0.075, FIRM = [7000, 900], UP = 0.25, ASKED = 0.42
const BACK = SOLE[0] + 0.012, FRONT = SOLE[1] - 0.02, HALF = SOLE_HALF - 0.008, MIDX = 0.045, GAP = 0.13, STANCE = 0.172, LOW = 0.4
const TONE = [[140, 14], [22, 2.2], [45, 4], [30, 2.5], [4, 0.35], [0.6, 0.03], [130, 13], [90, 9], [30, 2.5]], RELAXED = 0.16, LOOSE = 0.02
/** Sides of a contact: links of person p are 32 p + link, loose things THING + n, solid shapes SOLID + n. */
export const THING = 4096, SOLID = 8192
const personOf = (a) => a >> 5, linkOf = (a) => a & 31, zero = (n) => new Float64Array(n), mix = (a, b, k) => a + (b - a) * k
const about = ([x, y, z], a) => [cos(a) * x + sin(a) * z, y, cos(a) * z - sin(a) * x]

// ---------- one person
export function createPerson(model, { anatomical = false, audit = false, strength = 1, firm = true, at = [0, 0], heading = 0, step = true, hang = [0.05, 0.08, 0.1, 0.3], nod = 0.06 } = {}) {
  const s = { model, strength, know: strength, firm, x: [0, HIP, 0], quat: [1, 0, 0, 0], q: zero(HINGES), qd: zero(FREE), act: zero(MUSCLES).fill(0.02), force: zero(MUSCLES), len: zero(MUSCLES).fill(1), speed: zero(MUSCLES), arm: zero(MUSCLES), fl: zero(MUSCLES).fill(1),
    l0: zero(MUSCLES), trig: [], reflex: [...REFLEX], wish: [0, 0, 0], nod: 0.52, ext: [0, 0, 0], stepper: null, tumble: null, steps: 0, kin: null, touch: [], hang }
  if (!anatomical) model.pairs.forEach((p, j) => { for (let k = 0; k < 2; k++) { const e = (q) => p.r0[k] * (0.6 * q + 0.4 * sin(q - p.best[k])); s.trig[2 * j + k] = [sin(p.best[k]), cos(p.best[k]), 0.6 * p.lo + 0.4 * sin(p.lo - p.best[k])]; s.l0[2 * j + k] = (e(p.hi) - e(p.lo)) / 0.76 } })
  for (const l of LEGS) { s.q[l] = STAND[0]; s.q[l + 3] = STAND[1]; s.q[l + 4] = STAND[2] }
  for (const a of [ARM, LARM]) { s.q[a + 3] = 0.25; s.q[a + 1] = 0.05 }
  for (let i = 0; i < 4; i++) s.q[ARM + i] = hang[i]
  for (let i = 0; i < 3; i++) s.q[HAND + i] = -0.2
  s.q[NECK] = nod
  if (audit && !anatomical) throw Error('Work audit needs anatomical muscles')
  if (audit) s.audit = {}
  if (anatomical) s.network = createNetwork(model, anatomical === true ? undefined : anatomical)
  if (step) s.stepper = newStepper()
  onGround(s)
  if (at[0] || at[1] || heading) { s.home = { at, heading } }
  return s
}
export const newStepper = () => ({ g: STEP, phase: QUIET, t: 0, leg: 0, from: [0, 0, 0], to: [0, 0, 0], time: 0.3, steps: 0, tidy: false, up: false, tall: HIP - 0.012, calm: 0, free: false, led: false, ask: [0, 0, 0], yaw: 0, yaw0: 0 })
/** Put the lower sole on the ground and the feet under the mass centre, with the muscles that hold the pose. */
export function onGround(s) {
  kinematics(s); let y = Infinity; for (let k = 0; k < 8; k++) y = min(y, sole(s, k)[1][1])
  const f = midFeet(s); s.x = [s.x[0] + 0.02 - f[0], s.x[1] - y, s.x[2] - f[2]]; kinematics(s); lengths(s)
  if (s.network) s.act.fill(0)
  else s.act.set(excite(s, zero(HINGES)))
}
export const place = (s, b, p) => add(s.kin.p[b], mv(s.kin.r[b], p))
/** Corner k of the soles: 0 to 3 right (heel in, heel out, toe in, toe out), 4 to 7 left. */
export const sole = (s, k) => { const b = k < 4 ? LINK.foot : LINK.footLeft, side = k < 4 ? 1 : -1; return [b, place(s, b, [SOLE[(k % 4) >> 1], -FLOOR, side * (k % 2 ? SOLE_HALF : -SOLE_HALF)])] }
export const midFeet = (s) => mul(add(place(s, LINK.foot, [0.045, -FLOOR, 0]), place(s, LINK.footLeft, [0.045, -FLOOR, 0])), 0.5)
const speedAt = (s, b, x) => { const v = s.kin.vel[b]; return add(v.v, cross(v.w, sub(x, s.x))) }
const yawOf = (s, b) => atan2(-s.kin.r[b][2][0], s.kin.r[b][0][0])

const plus = (a, b, k) => ({ w: add(a.w, mul(b.w, k)), v: add(a.v, mul(b.v, k)) }), carry = (a, s) => ({ w: cross(a.w, s.w), v: add(cross(a.w, s.v), cross(a.v, s.w)) }), power = (s, f) => dot(s.w, f.n) + dot(s.v, f.f)
/** Force that gives the body `o` (mass, first moment, inertia about the pelvis) the change s. */
const on = (o, { w, v }) => { const i = o.i; return { n: add([i[0] * w[0] + i[1] * w[1] + i[2] * w[2], i[1] * w[0] + i[3] * w[1] + i[4] * w[2], i[2] * w[0] + i[4] * w[1] + i[5] * w[2]], cross(o.c, v)), f: add(mul(v, o.m), cross(w, o.c)) } }
/** Places, speeds, mass matrix and the forces that depend on speed. */
export function kinematics(s) {
  const md = s.model, k = { r: [], p: [], s: [], vel: [], comp: [], M: Array.from({ length: FREE }, () => zero(FREE)), bias: zero(FREE) }, o = s.x, acc = [], own = []
  for (let b = 0; b < LINKS; b++) {
    const l = md.links[b]; let r, v, a, p
    if (!b) {
      r = qmat(s.quat); p = [0, 0, 0]; v = { w: [0, 0, 0], v: [s.qd[0], s.qd[1], s.qd[2]] }; a = { w: [0, 0, 0], v: [0, G, 0] }; const base = v
      for (let n = 0; n < 3; n++) { k.s[n] = { w: [0, 0, 0], v: [...EYE[n]] }; k.s[3 + n] = { w: [...EYE[n]], v: [0, 0, 0] }; a = plus(a, carry(base, k.s[3 + n]), s.qd[3 + n]); v = plus(v, k.s[3 + n], s.qd[3 + n]) }
    } else {
      const u = l.parent; p = add(sub(k.p[u], o), mv(k.r[u], l.at)); r = k.r[u]; v = k.vel[u]; a = acc[u]
      for (let d = md.first[b]; d < md.first[b] + md.count[b]; d++) { const h = md.hinges[d - 6], w = [0, 1, 2].map((i) => r[i][h.axis] * h.sign), e = { w, v: cross(p, w) }; a = plus(a, carry(v, e), s.qd[d]); v = plus(v, e, s.qd[d]); k.s[d] = e; r = turn(r, h.axis, s.q[d - 6] * h.sign) }
    }
    k.r[b] = r; k.p[b] = add(o, p); k.vel[b] = v; acc[b] = a
    const c = add(p, mv(r, l.c)), i = l.i, g = (x, y) => r[x][0] * r[y][0] * i[0] + r[x][1] * r[y][1] * i[1] + r[x][2] * r[y][2] * i[2], cc = dot(c, c), m = l.m
    own[b] = { m, c: mul(c, m), i: [g(0, 0) + m * (cc - c[0] * c[0]), g(0, 1) - m * c[0] * c[1], g(0, 2) - m * c[0] * c[2], g(1, 1) + m * (cc - c[1] * c[1]), g(1, 2) - m * c[1] * c[2], g(2, 2) + m * (cc - c[2] * c[2])] }
  }
  const f = own.map((o, b) => { const h = on(o, k.vel[b]), g = on(o, acc[b]), v = k.vel[b]; return { n: add(g.n, add(cross(v.w, h.n), cross(v.v, h.f))), f: add(g.f, cross(v.w, h.f)) } })
  let mom = [0, 0, 0]; own.forEach((o, b) => { mom = add(mom, on(o, k.vel[b]).f) })
  k.comp = own.map((o) => ({ m: o.m, c: [...o.c], i: [...o.i] }))
  for (let b = LINKS - 1; b >= 0; b--) {
    for (let d = md.first[b]; d < md.first[b] + md.count[b]; d++) { k.bias[d] = power(k.s[d], f[b]); const g = on(k.comp[b], k.s[d]); k.M[d][d] = power(k.s[d], g); for (const a of md.up[d]) k.M[d][a] = power(k.s[a], g) }
    const u = md.links[b].parent; if (u >= 0) { const c = k.comp[b], t = k.comp[u]; t.m += c.m; t.c = add(t.c, c.c); t.i = t.i.map((x, n) => x + c.i[n]); f[u] = { n: add(f[u].n, f[b].n), f: add(f[u].f, f[b].f) } }
  }
  const c = k.comp[0]; k.com = add(o, mul(c.c, 1 / c.m)); k.vcom = mul(mom, 1 / c.m); s.kin = k
}
/** Moment arms, lengths and speeds of the muscles. */
export function lengths(s) {
  if (s.network) return
  s.model.pairs.forEach((p, j) => {
    const q = s.q[j], sn = sin(q), cs = cos(q)
    for (let k = 0; k < 2; k++) {
      const m = 2 * j + k, [sb, cb, lo] = s.trig[m], r = p.r0[k] * (0.6 + 0.4 * (cs * cb + sn * sb)), path = (p.r0[k] * (0.6 * q + 0.4 * (sn * cb - cs * sb) - lo)) / s.l0[m]
      s.arm[m] = r; s.len[m] = k ? 0.62 + path : 1.38 - path; const z = (s.len[m] - 1) / 0.62; s.fl[m] = max(1 - z * z, 0.05); s.speed[m] = ((s.qd[j + 6] * r) / s.l0[m]) * (k ? 1 : -1)
    }
  })
}

// ---------- reflexes: they ask the muscles for torque, nothing else
const neckAim = (s) => { const r = s.kin.r[1]; return [clamp(s.nod - atan2(r[0][1], r[1][1]), -0.7, 0.9), clamp(-atan2(-r[2][0], r[0][0]), -1, 1)] }
const freeArm = (s) => { const c = s.kin.r[1]; return clamp(0.6 * atan2(c[0][1], c[1][1]), 0, 0.9) } // the free arm hangs when the trunk bends
const DAMP = [6, 6, 2, 3, 0.4, 0.3, 0.3, 0.012, 0.012, 0.015]
/** Posture and balance: the torque of each hinge. The legs give the ground force that returns the mass centre over the feet. */
function balance(s) {
  if (s.tumble) return protect(s)
  const p = s.reflex, k = s.kin, md = s.model, t = zero(HINGES), o = s.x
  for (let d = 6; d < FREE; d++) { const c = k.comp[md.hinges[d - 6].body]; t[d - 6] = -power(k.s[d], { n: cross(c.c, [0, -G, 0]), f: [0, -G * c.m, 0] }) }
  const m = midFeet(s), feet = FOOT.map((b) => place(s, b, [0, -FLOOR, 0])), h = max(k.com[1] - m[1], 0.4), cop = [0, 2].map((a, n) => { const xi = k.com[a] + p[0] * k.vcom[a], aim = m[a] + (a ? s.wish[0] : p[16] - 0.045); return xi + p[1 + n] * (xi - aim) })
  const lo = max(feet[0][0], feet[1][0]) + SOLE[0] + 0.01, hi = min(feet[0][0], feet[1][0]) + SOLE[1] - 0.015; cop[0] = clamp(cop[0], min(lo, hi), max(lo, hi))
  const zr = feet[0][2], zl = feet[1][2], w = clamp((cop[1] - zl) / max(zr - zl, 0.05), 0, 1), over = clamp(cop[1] - (zl + w * (zr - zl)), -HALF, HALF), cz = zl + w * (zr - zl) + over
  const f = [((MASS * G) / h) * (k.com[0] - cop[0]), MASS * G, ((MASS * G) / h) * (k.com[2] - cz)]
  const up = [k.r[0][0][1], k.r[0][1][1], k.r[0][2][1]], om = k.vel[0].w, yaw = atan2(-k.r[0][2][0], k.r[0][0][0]), mw = [-p[4] * up[2] - p[6] * om[0], -p[5] * yaw - p[6] * om[1], p[3] * up[0] - p[6] * om[2]]
  const st = s.stepper
  if (st && (st.free || st.phase !== QUIET)) stepLegs(s, st, t)
  else for (let n = 0; n < 2; n++) {
    const l = LEGS[n], share = n ? 1 - w : w, at = [cop[0], feet[n][1], feet[n][2] + over], g = mul(f, share), wr = { n: cross(sub(at, o), g), f: g }
    for (let j = l; j < l + 6; j++) t[j] -= power(k.s[j + 6], wr)
    for (let j = l; j < l + 3; j++) t[j] -= share * dot(k.s[j + 6].w, mw)
    const c = s.wish[1], wide = s.wish[2], want = [STAND[0] + 0.5 * c, wide, 0, STAND[1] + c, STAND[2] + 0.5 * c, wide], kp = [p[7], p[8], p[8] * 0.4, p[15], 15, 15], kd = [1.6, 1, 0.4, 1.6, 1, 0.4]
    for (let j = 0; j < 6; j++) t[l + j] += kp[j] * (want[j] - s.q[l + j]) - p[9] * kd[j] * s.qd[l + j + 6]
  }
  for (let j = 0; j < 3; j++) t[SPINE + j] += -(j ? p[11] : p[10]) * s.q[SPINE + j] - p[12] * s.qd[6 + SPINE + j]
  const hang = [freeArm(s), 0.05, 0, 0.25]
  for (let j = 0; j < 10; j++) { t[ARM + j] -= p[13] * DAMP[j] * s.qd[6 + ARM + j]; if (j < 4) t[LARM + j] -= p[13] * DAMP[j] * s.qd[6 + LARM + j] + 8 * (s.q[LARM + j] - hang[j]) }
  const look = neckAim(s); for (let j = 0; j < 2; j++) t[NECK + j] += -p[14] * (s.q[NECK + j] - look[j]) - 1.5 * s.qd[6 + NECK + j]
  return t
}
/** Torque for a level head, arms that hang and an open relaxed hand. */
export function upright(s) {
  const t = zero(HINGES), h = s.hang; if (s.tumble) return t
  const r = s.kin.r[1], pitch = atan2(r[0][1], r[1][1]), side = [freeArm(s), 0.05, 0, 0.25]; t[NECK] = s.reflex[14] * (clamp(0.06 - pitch, -0.7, 0.9) - neckAim(s)[0])
  for (let i = 0; i < 4; i++) { t[ARM + i] = 8 * (h[i] - s.q[ARM + i]); t[LARM + i] = 8 * (h[i] - side[i]) }
  for (const [j, k, q] of [[7, 1.5, 0.1], [8, 0.9, 0], [9, 0.9, 0], [10, 0.15, 0.42], [11, 0.15, 0.55], [12, 0.15, 0.2]]) t[j] = k * (q - s.q[j]) - 0.06 * k * s.qd[j + 6]
  return t
}
/** Excitation of each muscle that gives the torque of the reflex and `extra`, with a little of both sides. */
export function excite(s, extra) {
  const t = balance(s), u = zero(MUSCLES)
  for (let m = 0; m < MUSCLES; m++) { const j = m >> 1, k = m & 1, want = (t[j] + extra[j]) * (k ? -1 : 1); u[m] = min(0.02 + max(want, 0) / (s.arm[m] * s.fl[m] * s.model.pairs[j].peak[k] * max(s.know, 0.3)), 1) }
  return u
}

// The step reflex: when the moving mass centre will pass the edge of the feet, one foot goes to the place where the fall can stop.
const ankle = (s, n) => s.kin.p[FOOT[n]], omega = (s) => sqrt(G / max(s.kin.com[1] - min(ankle(s, 0)[1], ankle(s, 1)[1]) + FLOOR, 0.5))
const capture = (s) => { const w = omega(s), k = s.kin; return [k.com[0] + k.vcom[0] / w, k.com[2] + k.vcom[2] / w] }
/** Nearest point to c that the feet can press on, and the share of the right foot. */
function press(s, c, feet, ix = 0, iz = 0) {
  iz = min(iz, HALF); const a = ankle(s, 0), b = ankle(s, 1), r = [a[0] + MIDX, a[2]], l = [b[0] + MIDX, b[2]], d = [r[0] - l[0], r[1] - l[1]]
  const w = feet[0] && feet[1] ? clamp(((c[0] - l[0]) * d[0] + (c[1] - l[1]) * d[1]) / max(d[0] * d[0] + d[1] * d[1], 1e-4), 0, 1) : feet[0] ? 1 : 0, base = [l[0] + w * d[0], l[1] + w * d[1]]
  return [[base[0] + clamp(c[0] - base[0], BACK - MIDX + ix, FRONT - MIDX - ix), base[1] + clamp(c[1] - base[1], -HALF + iz, HALF - iz)], w]
}
const outside = (s, feet, ix, iz) => { const xi = capture(s), [c] = press(s, xi, feet, ix, iz); return hypot(xi[0] - c[0], xi[1] - c[1]) }
const away = (v, lo, hi) => (v < lo ? v - lo : v > hi ? v - hi : 0)
/** Where the foot n must land, and how bad that place is. */
function landing(s, n, left, g, tidy) {
  const o = 1 - n, xi = capture(s), a = ankle(s, o), f = ankle(s, n), [cop] = press(s, [xi[0] + 0.5 * (xi[0] - a[0] - MIDX), xi[1] + 0.5 * (xi[1] - a[2])], [o === 0, o === 1]), e = exp(omega(s) * left), d = [(xi[0] - cop[0]) * e, (xi[1] - cop[1]) * e], l = max(hypot(...d), 1e-6)
  const reach = (cop[1] + d[1] - a[2]) * SIDE[n]; if (tidy && reach >= -0.05 && reach < STANCE + 0.03 && abs(cop[0] + d[0] - a[0] - MIDX) < 0.1) return [[a[0], FLOOR, a[2] + SIDE[n] * STANCE], 0]
  const ideal = [cop[0] + d[0] * (1 + g[3] / l) - MIDX, cop[1] + d[1] * (1 + g[21] / l)]
  let x = ideal[0], z = n ? min(ideal[1], a[2] - GAP) : max(ideal[1], a[2] + GAP); const r = [x - a[0], z - a[2]], far = hypot(...r); if (far > g[13]) { x = a[0] + (r[0] * g[13]) / far; z = a[2] + (r[1] * g[13]) / far }
  const miss = hypot(away(ideal[0] - x, BACK - MIDX, FRONT - MIDX), away(ideal[1] - z, -HALF, HALF)); return [[x, FLOOR, z], miss + 0.15 * hypot(x - f[0], z - f[2]) + 0.4 * max(footShare(s, n) - 0.75, 0)]
}
// Contacts of a person with something solid under her: { foot (0, 1, or -1), at, load (N), rub }.
const footLoad = (s, n) => s.touch.reduce((a, c) => a + (c.foot === n ? c.load : 0), 0), footShare = (s, n) => footLoad(s, n) / (1 + s.touch.reduce((a, c) => a + c.load, 0))
/** Moment about the vertical that the friction under foot n can hold (N m). */
function twistHeld(s, n) {
  const c = s.touch.filter((c) => c.foot === n && c.load > 0); let m = 0, x = 0, z = 0; for (const a of c) { m += a.load; x += a.load * a.at[0]; z += a.load * a.at[2] }
  return m > 0 ? c.reduce((t, a) => t + a.rub * a.load * hypot(a.at[0] - x / m, a.at[2] - z / m), 0) : 0
}
const tallOn = (s, feet, leg) => { let high = HIP - 0.012; for (let n = 0; n < 2; n++) if (feet[n]) { const h = s.kin.p[LINK.thigh + 3 * n], f = ankle(s, n); high = min(high, f[1] + sqrt(max(leg * leg - (h[0] - f[0]) ** 2 - (h[2] - f[2]) ** 2, 0.36))) } return high }
/** Quiet and safe enough for a step of her own. */
export const stands = (s) => !!s.stepper && outside(s, [true, true], s.stepper.g[0], s.stepper.g[18]) <= 0.002
/** When and where to step; once in each step of the solver. */
function plan(s) {
  const st = s.stepper; if (!st) return
  const g = st.g, both = [true, true]; st.t += DT; const out = outside(s, both, 0, 0), near = outside(s, both, g[0], g[18]), v = len(s.kin.vcom)
  const lift = (n, tidy, time) => { st.phase = SWING; st.t = 0; st.leg = n; st.from = ankle(s, n); st.time = time; st.tidy = tidy; st.led = false; st.steps++; st.up = false; st.to = landing(s, n, time, g, tidy)[0] }
  const save = () => lift(landing(s, 0, g[1], g, false)[1] <= landing(s, 1, g[1], g, false)[1] ? 0 : 1, false, g[1]), n = st.leg
  if (st.phase === QUIET) { if (near > 0.002) save() }
  else if (st.phase === SWING) {
    const left = st.time - st.t; if (st.led && outside(s, [n === 1, n === 0], 0, 0) > 0.045) st.led = false
    if (!st.led && left > 0.22 * st.time) st.to = landing(s, n, left, g, st.tidy)[0]
    const load = footLoad(s, n); if (load < 10 && ankle(s, n)[1] > FLOOR + 0.004) st.up = true
    if ((st.up && st.t > 0.6 * st.time && load > 30) || st.t > st.time + 0.3) { st.phase = DOUBLE; st.t = 0; st.calm = 0 }
  } else if (st.phase === DOUBLE && st.led) { if (out > 0.002 && st.t > g[15]) save(); else if (st.t > 0.06) { st.phase = QUIET; st.led = false } }
  else if (st.phase === DOUBLE && st.free && out <= 0.002 && st.t > 0.1) { st.phase = QUIET; st.steps = 0 }
  else if (st.phase === DOUBLE) {
    st.calm = v < 0.06 && out < 0.001 ? st.calm + DT : 0
    if (out > 0.002 && st.t > g[15]) save()
    else if (st.calm > 0.35) { const d = sub(ankle(s, 0), ankle(s, 1)); if (abs(d[0]) < 0.05 && abs(d[2] - STANCE) < 0.05) { st.phase = QUIET; st.steps = 0 } else { st.phase = SHIFT; st.t = 0; const c = s.kin.com, far = (n) => abs(c[0] - ankle(s, n)[0] - MIDX) + abs(c[2] - ankle(s, n)[2]); st.leg = far(0) > far(1) ? 0 : 1 } }
  } else {
    const a = ankle(s, 1 - n), xi = capture(s), inner = (xi[1] - a[2]) * SIDE[n], front = abs(xi[0] - a[0] - MIDX)
    if (st.led) { // her own step: the weight goes over the other foot first; if that does not work in half a second, she stays
      if (out > 0.004) save()
      else if (front < FORE && inner > -0.02 && inner < 0.05) {
        const yaw = yawOf(s, FOOT[1 - n]); st.phase = SWING; st.time = clamp(ASKED - st.t, 0.2, 0.36); st.t = 0; st.from = ankle(s, n); st.tidy = false; st.up = false; st.yaw = yaw + st.ask[2]; st.yaw0 = yawOf(s, FOOT[n])
        const d = about([st.ask[0], 0, SIDE[n] * (0.23 + st.ask[1])], 0.5 * st.ask[2] + yaw); st.to = [a[0] + d[0], FLOOR, a[2] + d[2]]
      } else if (st.t > 0.5) { st.phase = QUIET; st.led = false }
    } else if (out > 0.002) save()
    else if (front < 0.075 && inner > -0.004 && inner < (st.t > 0.7 ? 0.11 : 0.045)) lift(n, true, 0.32)
    else if (st.t > 3) { st.phase = DOUBLE; st.t = 0; st.calm = 0 }
  }
  const feet = st.phase === SWING || st.phase === SHIFT ? [st.leg === 1, st.leg === 0] : both, own = st.led || st.free, high = tallOn(s, feet, own ? LONG : g[20])
  st.tall = min(high, own ? st.tall + 2 * DT : min(st.tall, s.x[1] + 0.03) + (st.tidy || st.phase === SHIFT ? 0.12 : 0.8) * DT)
}
/** Torque of the legs while she steps, or stands with her feet apart. */
function stepLegs(s, st, t) {
  const g = st.g, k = s.kin, o = s.x, w = omega(s), xi = capture(s), swing = st.phase === SWING, feet = swing ? [st.leg === 1, st.leg === 0] : [true, true], f = [ankle(s, 0), ankle(s, 1)], m = [0.5 * (f[0][0] + f[1][0]) + MIDX, 0.5 * (f[0][2] + f[1][2])]
  let aim = [m[0], m[1] + (st.free && st.phase === QUIET ? s.wish[0] : 0)]
  if (swing || st.phase === SHIFT) { const a = f[1 - st.leg]; aim = [a[0] + MIDX, a[2] + (swing && !st.tidy ? 0 : SIDE[st.leg] * (st.led ? -0.01 : 0.016))] }
  if (st.phase === SHIFT) { const e = min(st.t / (st.led ? 0.15 : 1), 1); aim = [mix(m[0], aim[0], e), mix(m[1], aim[1], e)] } // the wanted point moves over 1 s
  const [cop, share] = press(s, [xi[0] + g[4] * (xi[0] - aim[0]), xi[1] + g[4] * (xi[1] - aim[1])], feet)
  const bend = STAND[1], high = st.tall - (st.led || st.free ? 0.79 * (cos(0.5 * bend) - cos(0.5 * (bend + max(s.wish[1], 0)))) : 0), [stiff, damp] = st.free ? FIRM : [g[9], g[10]]
  const fy = clamp(MASS * G + stiff * (high - o[1]) - damp * s.qd[1], 0.3 * MASS * G, 1.8 * MASS * G), h = G / (w * w), force = [(fy / h) * (k.com[0] - cop[0]), fy, (fy / h) * (k.com[2] - cop[1])]
  const up = [k.r[0][0][1], k.r[0][1][1], k.r[0][2][1]], om = k.vel[0].w, yaw = atan2(-k.r[0][2][0], k.r[0][0][0]), mw = [-g[11] * up[2] - g[12] * om[0], -g[11] * yaw - g[12] * om[1], g[11] * up[0] - g[12] * om[2]]
  if (swing) {
    const n = st.leg, a = min(st.t / st.time, 1), late = st.led ? UP : 0, span = (1 - late) * st.time, c = max((a - late) / (1 - late), 0), e = c * c * c * (10 - 15 * c + 6 * c * c), de = (30 * c * c * (1 - c) * (1 - c)) / span, dde = a < 1 ? (60 * c * (1 - c) * (1 - 2 * c)) / (span * span) : 0
    const way = sub(st.to, st.from), over = max(st.t - st.time, 0), p = add(st.from, mul(way, e)), v = mul(way, de), acc = mul(way, dde), beat = PI / st.time
    p[1] += g[2] * sin(PI * a) - 0.02 * e - 0.5 * over; v[1] += a < 1 ? g[2] * beat * cos(PI * a) : -0.4; acc[1] -= g[2] * beat * beat * sin(PI * a)
    const vf = speedAt(s, FOOT[n], f[n]), pull = [0, 1, 2].map((i) => clamp(g[5] * (p[i] - f[n][i]) + g[6] * (v[i] - vf[i]) + g[16] * 8 * acc[i], -500, 500))
    const r = k.r[FOOT[n]], fo = k.vel[FOOT[n]].w, y = st.yaw0 + e * (st.yaw - st.yaw0) - yawOf(s, FOOT[n]), turning = [-g[7] * r[2][1] - g[8] * fo[0], g[7] * (st.led ? sin(y) : r[2][0]) - g[8] * fo[1], g[7] * r[0][1] - g[8] * fo[2]]
    const back = cross(sub(f[n], o), pull), wr = { n: back, f: pull }, l = LEGS[n]; for (let j = l; j < l + 6; j++) t[j] += power(k.s[j + 6], wr) + (j - l > 3 ? dot(k.s[j + 6].w, turning) : 0)
    t[l + 2] += (st.led ? g[17] * y * k.s[l + 8].w[1] : -g[17] * s.q[l + 2]) - 3 * s.qd[l + 8]; if (a < 0.6) t[l + 3] += g[19] * (1 - a / 0.6) * clamp(1.1 - s.q[l + 3], 0, 1)
    for (let i = 0; i < 3; i++) mw[i] += g[14] * back[i]
  }
  const grip = st.free ? HELD : s.firm ? 1 : 0; if (swing && grip > 0) { const most = grip * twistHeld(s, 1 - st.leg); mw[1] = clamp(mw[1], -most, most) }
  for (let n = 0; n < 2; n++) {
    if (!feet[n]) continue
    const l = LEGS[n], part = n ? 1 - share : share, base = [f[1][0] + MIDX + share * (f[0][0] - f[1][0]), f[1][2] + share * (f[0][2] - f[1][2])], at = [f[n][0] + MIDX + cop[0] - base[0], f[n][1] - FLOOR, f[n][2] + cop[1] - base[1]], gr = mul(force, part), wr = { n: cross(sub(at, o), gr), f: gr }
    for (let j = l; j < l + 6; j++) t[j] -= power(k.s[j + 6], wr)
    for (let j = l; j < l + 3; j++) t[j] -= part * dot(k.s[j + 6].w, mw)
    if (!st.led) t[l + 2] += -g[17] * s.q[l + 2]
    for (let j = 0; j < 6; j++) t[l + j] -= [4, 4, 3, 5, 3, 2][j] * s.qd[l + j + 6]
    if (part < 0.3) { const r = k.r[FOOT[n]], e = [r[2][1], 0, -r[0][1]]; t[l + 4] -= 25 * dot(k.s[l + 10].w, e); t[l + 5] -= 25 * dot(k.s[l + 11].w, e) } // a foot with little load stays flat
  }
}

// She falls: hips and knees bend, the chin goes in, the arms go out to the side of the fall. When she lies still, the muscles relax.
export const fallen = (s) => { const c = s.kin.com, m = midFeet(s), p = s.kin.p; return c[1] < 0.58 || (!s.stepper && (abs(c[0] - m[0]) > 0.32 || abs(c[2] - m[2]) > 0.36)) || s.x[1] < 0.55 || p[1][1] < 0.5 || p[LINK.shank][1] < 0.12 || p[LINK.shankLeft][1] < 0.12 }
export function drop(s) { s.stepper = null; if (s.tumble) return; const m = midFeet(s), k = s.kin; s.tumble = { t: 0, down: 0, rest: 0, dir: unit([(k.com[0] - m[0]) / 0.3 + k.vcom[0], 0, (k.com[2] - m[2]) / 0.3 + k.vcom[2]]) } }
const abduct = (d) => [atan2(d[0], -d[1]), asin(clamp(d[2], -1, 1))]
function protect(s) {
  const f = s.tumble, r = s.kin.r[1], fw = unit([r[0][0], 0, r[2][0]]), back = clamp(0.5 - 0.9 * dot(f.dir, fw), 0, 1), rest = f.rest, want = zero(HINGES), kind = new Uint8Array(HINGES).fill(5), set = (j, q, k) => { want[j] = q; kind[j] = k }
  set(SPINE, mix(mix(0.1, 0.55, back), 0.2, rest), 0); set(SPINE + 1, 0, 0); set(SPINE + 2, 0, 0); set(NECK, mix(mix(-0.35, 0.75, back), 0.15, rest), 1); set(NECK + 1, 0, 1)
  for (const [a, side] of [[ARM, 1], [LARM, -1]]) {
    const w = unit(add(add(f.dir, [0, -0.75, 0]), mul([r[0][2] * side, r[1][2] * side, r[2][2] * side], 0.45))); let d = tmv(r, w); d[2] *= side
    for (let i = 0; i < 8; i++) { const [x, y] = abduct(d); if (s.model.shoulder.past([x, y, 0])[0] < -0.15) break; d = unit(add(mul(d, 0.8), mul(armWay(0.87, 0.52), 0.2))) }
    const [x, y] = abduct(unit(add(mul(d, 1 - rest), mul(armWay(0.45, 0.45), rest)))); set(a, x, 2); set(a + 1, y, 2); set(a + 2, mix(0, 0.2, rest), 2); set(a + 3, mix(0.4, 0.45, rest), 3)
  }
  set(ARM + 4, mix(0.5, 0.2, rest), 4); set(ARM + 5, mix(-0.6, -0.15, rest), 4); set(ARM + 6, 0, 4); set(ARM + 7, mix(-0.1, 0.45, rest), 5); set(ARM + 8, mix(-0.1, 0.5, rest), 5); set(ARM + 9, mix(-0.1, 0.25, rest), 5)
  for (const l of LEGS) { set(l, mix(mix(0.35, 1, back), 0.55, rest), 6); set(l + 1, 0.08, 7); set(l + 2, 0, 7); set(l + 3, mix(mix(0.6, 1.3, back), 0.75, rest), 6); set(l + 4, mix(0, -0.3, rest), 8); set(l + 5, 0, 8) }
  return want.map((q, j) => { const [k, d] = TONE[kind[j]]; return mix(1, j >= ARM && j < RLEG ? LOOSE : RELAXED, rest) * k * (q - s.q[j]) - mix(1, 0.5, rest) * d * s.qd[j + 6] })
}

// ---------- one step of a person without contact: muscles, tissue, weight
/** Moment and stiffness of the tissue at x rad past a limit (negative: before it). It rises as a square in the soft zone. */
function tissue(x, stop, t, span) { const w = min(t[1], 0.2 * span); if (x <= -w) return [0, 0]; if (x < 0) { const u = (x + w) / w, m = t[0] * stop; return [m * u * u, (2 * m * u) / w] } return [t[0] * stop + stop * x, stop] }
/** Reflexes: the excitation of each muscle for this step. */
function think(s, extra, drive) {
  s.know += ((s.strength - s.know) * DT) / 0.4
  if (s.tumble) { const f = s.tumble; f.t += DT; if (s.kin.com[1] < LOW) f.down += DT; const x = clamp((f.down - 0.5) / 1.5, 0, 1); f.rest = x * x * (3 - 2 * x) }
  plan(s)
  if (s.network) {
    if (drive != null) throw Error('Set network.drive by anatomical path')
    return balance(s).map((v, j) => (v + extra[j]) / max(s.know, 0.3))
  }
  const u = excite(s, extra); return drive ? u.map((v, m) => clamp(v + drive[m], 0, 1)) : u
}
/** The factor of (mass + dt stiffness) = L' D L along the tree, and the free speed in the coordinates sqrt(D) L v: there each contact row is a plain vector. */
function free(s, u) {
  const md = s.model, L = s.kin.M.map((r) => r.slice()), b = zero(FREE), kd = zero(FREE), tau = zero(FREE)
  const work = s.audit && (s.work = beginWork(s))
  if (work && !s.network) throw Error('Anatomical network disconnected')
  const torques = s.network && recruit(s, u, DT)
  md.pairs.forEach((p, j) => {
    const d = j + 6, q = s.q[j], qd = s.qd[d]; let t = 0, k = 0
    if (torques) {
      t = torques[j]
      s.act[2*j] = s.act[2*j+1] = s.force[2*j] = s.force[2*j+1] = 0
    } else for (let i = 0; i < 2; i++) {
      const m = 2 * j + i, tc = (u[m] > s.act[m] ? 0.025 : 0.05) * md.slow; s.act[m] = min(s.act[m] + ((u[m] - s.act[m]) * DT) / (tc + DT), 1)
      const v = clamp(-s.speed[m] / 10, -1, 1), e = v >= 0 ? 1 + 4 * v : 1 - 7.56 * v, fv = v >= 0 ? (1 - v) / e : 1.4 - (0.4 * (1 + v)) / e, df = v >= 0 ? 5 / (e * e) : (0.4 * 8.56) / (e * e)
      const g = p.peak[i] * s.strength * s.fl[m] * s.act[m], r = s.arm[m]; s.force[m] = (g * fv) / p.peak[i]; t += g * fv * r * (i ? -1 : 1); k += (g * r * r * df) / (10 * s.l0[m])
    }
    k += p.damp * 0.25; t -= p.damp * 0.25 * qd
    const [lo, hi] = range(md, s.q, j), upper = q > 0.5 * (lo + hi), [f, stiff] = tissue(upper ? q - hi : lo - q, p.stop, md.tissue, hi - lo); if (stiff > 0) { const c = stiff * (md.tissue[2] + DT); t -= (upper ? f : -f) + c * qd; k += c }
    if (work) {
      const damping = p.damp * 0.25 + stiff * (md.tissue[2] + DT)
      work.passive[d] = -DT * ((upper ? f : -f) + damping * qd)
      work.resistance.push([d, [1], damping])
    }
    tau[d] = t; kd[d] = k
  })
  // The shoulder: the torque is the gradient of the angle past the edge of the reach.
  for (const a of [ARM, LARM]) {
    const q = [s.q[a], s.q[a + 1], s.q[a + 2]], x = md.shoulder.past(q), side = [0, 1, 2].map((n) => { const z = [...q]; z[n] += 1e-4; return md.shoulder.past(z) })
    for (let i = 0; i < 3; i++) {
      const [f, stiff] = tissue(x[i], md.armStop[+(i > 0)], md.tissue, 2); if (stiff <= 0) continue
      const g = side.map((z) => clamp((z[i] - x[i]) / 1e-4, -3, 3)), c = stiff * (md.tissue[2] + DT), v = f + c * (g[0] * s.qd[a + 6] + g[1] * s.qd[a + 7] + g[2] * s.qd[a + 8])
      if (work) {
        work.resistance.push([a+6, g, c])
        g.forEach((x, n) => { work.passive[a+6+n] -= DT * v * x })
      }
      for (let n = 0; n < 3; n++) { tau[a + 6 + n] -= v * g[n]; for (let m = 0; m <= n; m++) L[a + 6 + n][a + 6 + m] += DT * c * g[n] * g[m] }
    }
  }
  for (let d = 0; d < FREE; d++) { L[d][d] += DT * kd[d]; b[d] = DT * (tau[d] - s.kin.bias[d]) }
  if (s.ext[0] || s.ext[1] || s.ext[2]) { const w = { n: cross(sub(place(s, 1, [0, 0.25, 0]), s.x), s.ext), f: s.ext }; for (let d = md.first[1] + md.count[1] - 1; d >= 0; d = md.parent[d]) { const impulse = power(s.kin.s[d], w); b[d] += impulse; if (work) work.push[d] = impulse } }
  const di = zero(FREE); for (let i = FREE - 1; i >= 0; i--) { const own = L[i], e = 1 / own[i], up = md.up[i]; for (let n = 0; n < up.length; n++) { const j = up[n], a = own[j] * e; for (let m = n; m < up.length; m++) L[j][up[m]] -= a * own[up[m]]; own[j] = a } di[i] = sqrt(e) }
  s.L = L; s.di = di; s.down = (z) => { for (let i = FREE - 1; i >= 0; i--) { const v = z[i]; if (v) for (const j of md.up[i]) z[j] -= L[i][j] * v } for (let i = 0; i < FREE; i++) z[i] *= di[i]; return z }
  s.down(b); s.vel = zero(FREE); for (let i = 0; i < FREE; i++) { let v = s.qd[i]; for (const j of md.up[i]) v += L[i][j] * s.qd[j]; s.vel[i] = v / di[i] + b[i] }
}
function move(s) {
  const { L, di, vel, model: md } = s; for (let i = 0; i < FREE; i++) { let v = vel[i] * di[i]; for (const j of md.up[i]) v -= L[i][j] * s.qd[j]; s.qd[i] = v }
  if (s.audit) auditVelocity(s, DT)
  for (let j = 0; j < HINGES; j++) s.q[j] += DT * s.qd[j + 6]
  s.x = add(s.x, [s.qd[0] * DT, s.qd[1] * DT, s.qd[2] * DT]); s.quat = qturn(s.quat, [s.qd[3] * DT, s.qd[4] * DT, s.qd[5] * DT]); s.steps++; s.ext = [0, 0, 0]; kinematics(s); lengths(s)
  if (s.audit) endWork(s, G)
}

// ---------- the room: contacts between everything, and their impulses
/** Way out of a solid shape (surroundings.js): [normal, distance]. */
export function outOf(s, p) {
  const [qx, qy, qz, qw] = s.turn ?? [0, 0, 0, 1], R = qmat([qw, qx, qy, qz]), q = tmv(R, sub(p, s.at ?? [0, 0, 0])), round = s.round ?? 0
  if (s.kind === 'ground') return [mv(R, [0, 1, 0]), q[1]]
  if (s.kind === 'capsule') { const h = s.half?.[1] ?? 0, d = [q[0], q[1] - clamp(q[1], -h, h), q[2]], l = len(d); return [mv(R, l > 1e-9 ? mul(d, 1 / l) : [1, 0, 0]), l - round] }
  const a = q.map((v, i) => abs(v) - s.half[i]), sg = q.map((v) => (v >= 0 ? 1 : -1)), o = a.map((v) => max(v, 0)), l = len(o); if (l > 1e-9) return [mv(R, o.map((v, i) => (sg[i] * v) / l)), l - round]
  const m = max(...a), i = a.indexOf(m); return [mv(R, [0, 1, 2].map((k) => (k === i ? sg[k] : 0))), m - round]
}
/** people: from createPerson, or models. things: { at, turn (w x y z), speed, spin, mass, inertia, caps: [[a, b, radius]] }. shapes: as surroundings.js. */
export function createRoom({ people, things = [], shapes = [{ kind: 'ground' }] }) {
  people = people.map((p) => (p.kin ? p : createPerson(p)))
  things = things.map((t) => ({ x: t.at, q: t.turn ?? [1, 0, 0, 0], v: t.speed ?? [0, 0, 0], w: t.spin ?? [0, 0, 0], m: t.mass, i: t.inertia, caps: t.caps, r: qmat(t.turn ?? [1, 0, 0, 0]) }))
  let contacts = [], old = new Map()
  const touch = (key, a, b, pt, n, gap, rub, k, d, foot = -1) => {
    const t0 = unit(cross(n, abs(n[1]) > 0.7 ? [0, 0, 1] : [0, 1, 0])), t1 = cross(n, t0), lam = [0, 0, 0], o = gap <= 0.002 && old.get(key)
    if (o) { const w = add(mul(o.t[0], o.lam[1]), mul(o.t[1], o.lam[2])), keep = foot >= 0 && b >= SOLID && people[personOf(a)].firm ? 1 : 0.95; lam[0] = o.lam[0] * keep; lam[1] = dot(w, t0) * keep; lam[2] = dot(w, t1) * keep }
    contacts.push({ key, a, b, pt, n, t: [t0, t1], gap, rub, k, d, foot, lam })
  }
  const caps = (key, a, b, p, q, rub, k, d) => {
    const m = p[2] + q[2] + MARGIN; for (let i = 0; i < 3; i++) if (min(p[0][i], p[1][i]) > max(q[0][i], q[1][i]) + m || min(q[0][i], q[1][i]) > max(p[0][i], p[1][i]) + m) return
    const [x, y] = nearest(p[0], p[1], q[0], q[1]), e = sub(x, y), l = len(e); if (l > m || l < 1e-7) return
    const n = mul(e, 1 / l), gap = l - p[2] - q[2]; touch(key, a, b, add(y, mul(n, q[2] + 0.5 * gap)), n, gap, rub, k, d)
  }
  /** A capsule on a solid shape: at its nearest point, and at each end that is far from it. */
  const lies = (key, a, c, [p, q, r], sh, rub, k, d, foot) => {
    const dir = sub(q, p), put = (t, tag) => { const x = add(p, mul(dir, t)), [n, l] = outOf(sh, x); if (l < r + MARGIN) touch(key + tag, a, SOLID + c, add(x, mul(n, -l)), n, l - r, rub, k, d, foot) }, ball = len(dir) < 1e-6
    if (sh.kind === 'ground' || ball) { put(0, 0); if (!ball) put(1, 1); return }
    const way = (t) => dot(outOf(sh, add(p, mul(dir, t)))[0], dir); let t = 0
    if (way(0) >= 0) t = 0; else if (way(1) <= 0) t = 1; else { let lo = 0, hi = 1; for (let i = 0; i < 12; i++) { const m = 0.5 * (lo + hi); if (way(m) > 0) hi = m; else lo = m } t = 0.5 * (lo + hi) }
    put(t, 0); for (const e of [0, 1]) if (abs(e - t) > 0.3) put(e, 1 + e)
  }
  const find = () => {
    old = new Map(contacts.map((c) => [c.key, c])); contacts = []
    const all = people.map((s, i) => { const own = s.model.caps.map((c, id) => ({ c, id, body: 32 * i + c.body, zone: c.zone, foot: -1 })); s.model.parts.forEach((c, id) => { if (c.body === LINK.foot || c.body === LINK.footLeft) own.push({ c, id: 50 + id, body: 32 * i + c.body, zone: 10, foot: c.body === LINK.foot ? 0 : 1 }) }); return own.map((o) => ({ ...o, at: [place(s, o.c.body, o.c.a), place(s, o.c.body, o.c.b), o.c.r] })) })
    const loose = things.map((t) => t.caps.map((c) => [add(t.x, mv(t.r, c[0])), add(t.x, mv(t.r, c[1])), c[2]]))
    people.forEach((s, i) => {
      for (let k = 0; k < 8; k++) { const [b, p] = sole(s, k); shapes.forEach((sh, c) => { const [n, l] = outOf(sh, p); if (l < MARGIN && (sh.kind === 'ground' || l > -0.05)) touch(`${i}s${k},${c}`, 32 * i + b, SOLID + c, add(p, mul(n, -l)), n, l, sh.rub ?? 0.8, 2e5, 2500, k < 4 ? 0 : 1) }) }
      for (const o of all[i]) shapes.forEach((sh, c) => lies(`${i}c${o.id},${c},`, o.body, c, o.at, sh, 0.6, 6e4, 1500, o.foot))
      const list = all[i]; for (let x = 0; x < 6; x++) if (list[x].zone < 4) for (let y = x + 1; y < 6; y++) if (list[y].zone > 3) caps(`${i}d${x},${y}`, list[x].body, list[y].body, list[x].at, list[y].at, 0.8, 1e4, 25)
      const e = s.model.parts.map((c) => [place(s, c.body, c.a), place(s, c.body, c.b), c.r]); for (const [x, y, z] of s.model.own) caps(`${i}o${x},${y}`, 32 * i + s.model.parts[x].body, 32 * i + s.model.parts[y].body, [e[x][0], e[x][1], e[x][2] + z], e[y], 0.4, 2e4, 300)
    })
    // People on people, things on people, things on things and on the shapes.
    for (let i = 0; i < people.length; i++) for (let j = i + 1; j < people.length; j++) if (len(sub(people[i].kin.com, people[j].kin.com)) < 2.4) for (const a of all[i]) for (const b of all[j]) caps(`${i}p${j},${a.id},${b.id}`, a.body, b.body, a.at, b.at, 0.5, 2e4, 300)
    loose.forEach((list, t) => list.forEach((c, id) => {
      for (const o of all.flat()) caps(`t${t},${id},${o.body},${o.id}`, o.body, THING + t, o.at, c, o.zone < 9 ? 0.8 : 0.5, 1e4, 25)
      shapes.forEach((sh, n) => lies(`t${t},${id}s${n},`, THING + t, n, c, sh, 0.5, 3e4, 30, -1))
      for (let u = t + 1; u < loose.length; u++) loose[u].forEach((e, v) => caps(`t${t},${id}t${u},${v}`, THING + t, THING + u, c, e, 0.4, 2e4, 25))
    }))
  }
  const speedOf = (sh, p) => (sh.speed || sh.spin ? add(sh.speed ?? [0, 0, 0], cross(sh.spin ?? [0, 0, 0], sub(p, sh.at ?? [0, 0, 0]))) : null)
  const auditing = people.some(s => s.audit)
  const rows = () => {
    for (const c of contacts) {
      c.rows = [c.n, ...c.t].map((dir) => {
        const sides = [], put = (a, sg) => {
          if (a >= SOLID) return
          if (a >= THING) { const t = things[a - THING], w = tmv(t.r, cross(sub(c.pt, t.x), dir)), m = 1 / sqrt(t.m); sides.push([t, Float64Array.of(...dir.map((v) => sg * v * m), ...w.map((v, i) => (sg * v) / sqrt(t.i[i])))]); return }
          const s = people[personOf(a)], at = sub(c.pt, s.x), wr = { n: cross(at, dir), f: dir }; let e = sides.find((e) => e[0] === s); if (!e) sides.push((e = [s, zero(FREE)]))
          const b = linkOf(a), last = s.model.first[b] + s.model.count[b] - 1; for (const d of [last, ...s.model.up[last]]) e[1][d] += sg * power(s.kin.s[d], wr)
        }
        put(c.a, 1); put(c.b, -1)
        const audit = auditing ? sides.filter(([s]) => s.audit).map(([s, z]) => [s, z.slice()]) : null
        for (const [s, z] of sides) if (s.down) s.down(z)
        const flow = c.b >= SOLID ? speedOf(shapes[c.b - SOLID], c.pt) : null
        return { sides, audit, a: max(sides.reduce((t, [, z]) => t + z.reduce((u, v) => u + v * v, 0), 0), 1e-9), move: flow ? dot(flow, dir) : 0 }
      })
      c.rows.forEach((r, k) => { if (c.lam[k]) push(r, c.lam[k]) })
    }
  }
  const push = (r, l) => { for (const [o, z] of r.sides) for (let i = 0; i < z.length; i++) o.vel[i] += z[i] * l }, pace = (r) => { let v = -r.move; for (const [o, z] of r.sides) for (let i = 0; i < z.length; i++) v += z[i] * o.vel[i]; return v }
  const solve = () => {
    for (let round = 0; round < ROUNDS; round++) for (const c of contacts) {
      // Two parts of one body can have almost no free motion along the normal: then the contact is soft before it closes.
      const [n, u, v] = c.rows, e = c.d + DT * c.k, opened = c.gap > CONTACT_EPS, soft = opened && c.b >= THING ? 0 : 1 / (DT * e), bias = opened ? c.gap / DT : (c.gap * c.k) / e, was = c.lam[0]
      c.lam[0] = max(was - (pace(n) + bias + soft * was) / (n.a + soft), 0); if (c.lam[0] !== was) push(n, c.lam[0] - was)
      const cap = c.rub * c.lam[0]; if (!cap && !c.lam[1] && !c.lam[2]) continue
      const a = max(u.a, v.a); let x = c.lam[1] - pace(u) / a, y = c.lam[2] - pace(v) / a; const l = hypot(x, y); if (l > cap) { x *= cap / l; y *= cap / l }
      push(u, x - c.lam[1]); push(v, y - c.lam[2]); c.lam[1] = x; c.lam[2] = y
    }
  }
  return {
    people, things, shapes, get contacts() { return contacts },
    /** 1/240 s. drives: for each person the change of the excitation of each muscle; extras: more requested torque, subject to muscle recruitment. */
    step(drives = [], extras = []) {
      const u = people.map((s, i) => think(s, extras[i] ?? upright(s), drives[i])); find(); people.forEach((s, i) => free(s, u[i]))
      for (const t of things) { t.v[1] -= G * DT; const l = tmv(t.r, t.w), m = sqrt(t.m); t.vel = Float64Array.of(...t.v.map((v) => v * m), ...l.map((v, i) => v * sqrt(t.i[i]))) }
      rows(); solve()
      if (auditing) accountContacts(people, contacts)
      people.forEach(move)
      for (const t of things) {
        const m = 1 / sqrt(t.m), l = [0, 1, 2].map((i) => t.vel[3 + i] / sqrt(t.i[i])), big = mv(t.r, l.map((v, i) => v * t.i[i])); t.v = [0, 1, 2].map((i) => t.vel[i] * m); t.w = mv(t.r, l)
        t.x = add(t.x, mul(t.v, DT)); t.q = qturn(t.q, mul(t.w, DT)); t.r = qmat(t.q); t.w = mv(t.r, tmv(t.r, big).map((v, i) => v / t.i[i]))
      }
      people.forEach((s, i) => { s.touch = contacts.filter((c) => personOf(c.a) === i && c.a < THING && c.b >= SOLID && c.n[1] > 0.5).map((c) => ({ foot: c.foot, at: c.pt, load: c.lam[0] / DT, rub: c.rub })); if (!s.tumble && fallen(s)) drop(s) })
    },
  }
}
