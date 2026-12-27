// The face as a body part: muscles that only pull, a soft layer that slides on skull and jaw, a jaw joint with mass, lids that slide on the eyeballs, lips
// that touch. No Three.js here, so the tests run in Node. Frame of the muscles: cm, x to the left of the person, y up, z forward. Frame of the points: metres
// in the rest pose of the body (x forward, y up, z to the right). Method, sources and choices: docs/people-body/faces.md.
import { uneven } from './uneven.js?v=2'
const TYPE = { u1: Uint8Array, i1: Int8Array, u2: Uint16Array, i2: Int16Array, f4: Float32Array }
export function unpack(buffer) {
  const d = new DataView(buffer), size = d.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 8, size))), out = { ...head, a: {} }
  if (String.fromCharCode(...new Uint8Array(buffer, 0, 4)) !== 'LGF1') throw Error('not a face file')
  for (const [k, v] of Object.entries(head.a)) { out.a[k] = new TYPE[v.t](buffer, 8 + size + v.at, v.n); out.a[k].k = v.k ?? 1 } return out
}
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (v, to, dt, tau) => v + (to - v) * (1 - Math.exp(-dt / tau))
const RISE = .015, FALL = .05, SKIN = .035 // s: activation (Thelen 2003, as in the tongue gym); delay of the soft layer (choice)
const MEET = .77 // up + low where the edges of the lids touch and no eyeball shows (measured on Ana, docs/people-body/look-of-people.md, "Lashes"); before, the upper lid went 4 mm on into the lower one
export const JAW = { inertia: .0011, stiff: 6.2, damp: .055, arm: { masseter: .034, temporalis: .031, openers: .040 }, force: { masseter: 190, temporalis: 140, openers: 48 }, most: .56, slide: [.012, -.004], thrust: .007, side: .008 }

export class Face {
  /** common: unpack(face.bin). person: unpack(<name>.bin). uneven: size of the difference between left and right, 0 to 1. age: 0 (28 years) to 1 (78 years) */
  constructor(common, person, { uneven: amount = 1, age = .3, wide = 1, soft = 0 } = {}) {
    const c = this.common = common, a = c.a, p = person.a, n = this.n = c.points, all = this.all = n + c.extra; this.person = person; this.size = person.size
    this.ids = c.muscles.map(m => m.id); this.at = Object.fromEntries(this.ids.map((k, i) => [k, i])); const M = this.M = c.muscles.length
    this.openLook = false // true: lids as in the first version of the faces (the owner's choice for Ana)
    this.wander = [0, 0] // small own movements of the eyes (rad), written by drive.js
    this.drive = new Float32Array(2 * M); this.act = new Float32Array(2 * M); this.force = new Float32Array(2 * M) // index 2 m: left, 2 m + 1: right
    this.pull = c.muscles.filter(m => a['u_' + m.id]).map((m, i) => ({ m, i, k: this.at[m.id], ids: a['i_' + m.id], u: a['u_' + m.id] })); const P = this.pull.length; this.q = new Float32Array(2 * P); this.short = new Float32Array(2 * P)
    this.rest = new Float32Array(3 * n); for (let i = 0; i < 3 * n; i++) this.rest[i] = (p.p[i]) * p.p.k + person.at[i % 3]
    if (wide !== 1) this.widen(person.eyes, wide)
    if (soft) this.soften(person.eyes, soft)
    const own = this.uneven = uneven(person, amount, age), move = [0, 0, 0]; if (amount) this.bend(own, move, a)
    this.lid = p.lid; this.grow = wide; this.hold = p.hold; this.pos = new Float32Array(3 * all); this.nor = new Float32Array(3 * all); this.d = new Float32Array(3 * n); this.fold = new Float32Array(2 * all); this.W = Float32Array.from(a.jaw, v => v / 65535)
    this.lidded = []; for (let i = 0; i < n; i++) if (this.hold[i]) this.lidded.push(i)
    this.jaw = { open: 0, speed: 0, thrust: 0, side: 0, bite: 0, held: null, R: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), t: new Float32Array(3) }; const [, cy, cz] = c.condyle, s = this.size, t = person.move; this.condyle = [cz * s + t[0], cy * s + t[1], t[2]]
    this.eyes = person.eyes.map((e, i) => ({ ...e, r: e.r * wide, at: [e.at[0] - (wide - 1) * e.r, e.at[1] + own.eye[i], e.at[2]], droop: own.lid[i], yaw: 0, pitch: 0, up: 0, low: 0, side: i ? -1 : 1 })) // left, right. up, low: share of the opening that each lid has shut
    this.gaze = null; this.look = [0, 0]; this.water = 0; this.contact = new Float32Array(9); this.time = 0
    // contact of the lips: gap of pair k by 1 N of contact j
    const pair = this.pair = Array.from(a.lipU, (u, k) => [u, a.lipL[k]]), field = this.press = [...Array(9).keys()].map(k => ({ ids: a['i_c' + k], u: a['u_c' + k] })), row = new Map(); field.forEach((f, j) => f.ids.forEach((id, r) => row.set(j * 65536 + id, f.u[3 * r + 1] * f.u.k)))
    this.A = [...Array(9).keys()].map(k => [...Array(9).keys()].map(j => { const [u, l] = pair[2 * k + 1]; return (row.get(j * 65536 + u) ?? 0) - (row.get(j * 65536 + l) ?? 0) }))
    // The back of the head never moves: its normals and folds stay from the first picture.
    const live = new Uint8Array(n); for (const p of this.pull) p.ids.forEach((id, r) => { const o = 3 * r; if ((Math.abs(p.u[o]) + Math.abs(p.u[o + 1]) + Math.abs(p.u[o + 2])) * p.u.k > .02) live[id] = live[a.mirror[id]] = 1 }); for (let i = 0; i < n; i++) if (this.W[i] > .004 || this.hold[i]) live[i] = 1
    const near = []; for (let t = 0; t < a.tri.length; t += 3) { const q = [0, 1, 2].map(k => a.tri[t + k] < n ? a.tri[t + k] : a.dup[a.tri[t + k] - n]); if (q.some(i => live[i])) near.push(3 * q[0], 3 * q[1], 3 * q[2]) } this.near = Uint32Array.from(near); const edge = new Uint8Array(n); for (const o of this.near) edge[o / 3] = 1; this.live = Uint32Array.from([...Array(n).keys()].filter(i => edge[i])); this.first = null
    for (const [q, e] of this.eyes.entries()) { const at = L => Array.from(L, i => q ? this.common.a.mirror[i] : i).map(i => Math.atan2(this.rest[3 * i + 1] - e.at[1], this.rest[3 * i] - e.at[0])); e.top = Math.max(...at(this.common.a.lashU)); e.base = Math.min(...at(this.common.a.lashL)) } // angles of the lid edges as the source has them
    this.L0 = [a.foldA, a.foldB].map(f => { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = this.gap(this.rest, f[2 * i], f[2 * i + 1]); return o }); this.shut0 = pair.map(([u, l]) => Math.min(0, this.rest[3 * u + 1] - this.rest[3 * l + 1]))
    this.pose()
  }
  /** Larger eyes: the lids grow with the eyeball about its front, so that the eye does not stand out; the change fades out between 16 and 30 mm. */
  widen(eyes, wide) { const { rest, n } = this; for (let i = 0, o = 0; i < n; i++, o += 3) for (const e of eyes) { const x = rest[o] - e.at[0] - e.r, y = rest[o + 1] - e.at[1], z = rest[o + 2] - e.at[2], t = clamp((Math.hypot(x + e.r, y, z) - .016) / .014), k = (wide - 1) * (1 - t * t * (3 - 2 * t)); if (k > 0) { rest[o] += k * x; rest[o + 1] += k * y; rest[o + 2] += k * z } } }
  /** The face of a woman of 33: a clear jaw line and cheek plane, less full cheeks and lips, a chin of full length, a flatter brow ridge, a narrower nose, a shallow fold from nose to mouth. Small changes: a narrow jaw with strong cheekbones makes a triangle; a short chin, full cheeks and large eyes make a child. soft: 0 to 1. Lengths in mm from the middle between the eyes. */
  soften(eyes, soft) {
    const { rest, n } = this, X = eyes[0].at[0], Y = (eyes[0].at[1] + eyes[1].at[1]) / 2, Z = (eyes[0].at[2] + eyes[1].at[2]) / 2, up = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }, hill = (v, w) => Math.exp(-v * v / (w * w)), S = this.pairY ?? (this.pairY = (() => { const u = this.common.a.lipU, m = u[u.length >> 1]; return (rest[3 * m + 1] - Y) * 1000 })())
    for (let i = 0, o = 0; i < n; i++, o += 3) {
      const x = (rest[o] - X) * 1000, y = (rest[o + 1] - Y) * 1000, z = (rest[o + 2] - Z) * 1000, w = Math.abs(z); let dx = 0, dy = 0, dz = 0
      const low = up(-20, -92, y) * up(-155, -112, y) * up(-110, -30, x); dz -= z * .018 * low
      const chin = up(S + 14, S - 34, y) * up(-155, -112, y) * up(-75, 0, x); dz -= z * .02 * chin; dy -= 2.2 * chin; dx += .8 * chin
      dx += (-.5 - .9 * hill(w, 12)) * hill(y - 19, 11) * hill(w, 40) * up(-20, 5, x) + 1.2 * hill(y - 18, 7) * hill(w - 34, 16) * up(-30, -5, x) - .8 * hill(y - 10.5, 3.5) * hill(w - 27, 14) * up(-30, -5, x) // brow bone, and the hollow between it and the upper lid
      const nose = Math.exp(-((w / 21) ** 4)) * up(-60, -44, y) * up(14, -6, y) * up(-10, 10, x); dz -= z * .13 * nose; const tip = nose * hill(y + 36, 16); dx -= .3 * tip; dy -= .9 * tip; dz += z * .05 * nose; const ridge = hill(y + 9, 13); dx += 1.5 * ridge * hill(w, 5) * up(-15, 5, x); dz -= Math.sign(z) * .7 * ridge * hill(w - 9, 5) * up(-15, 5, x)
      const t = (y - S) / 7, lips = Math.exp(-((w / 24) ** 4)) * up(0, 14, x); dy -= (t > 0 ? .25 : .3) * t * Math.exp(.5 * (1 - t * t)) * lips * Math.exp(-((w / 22) ** 4)); dx -= .4 * hill(t, 1.25) * lips
const bone = hill(y + 23, 11) * hill(w - 50, 17) * up(-60, -20, x), flat = hill(y + 56, 17) * hill(w - 46, 17) * up(-60, -20, x); dx += 1.3 * bone - 1.8 * flat; dz += Math.sign(z) * (.7 * bone - 1.5 * flat); dx -= 1.5 * hill(y + 40, 13) * hill(w - 34, 11) * up(-40, -10, x)
      const edge = -108 + 36 * Math.min(1.1, w / 58) ** 1.5, under = up(3, -9, y - edge) * up(-40, -14, y - edge) * up(-85, -55, x) * up(6, 18, w); dy += 1.8 * under; dz -= Math.sign(z) * .8 * under // skin under the jaw lies closer, so the jaw has an edge
      const corner = hill(y + 74, 13) * hill(x + 58, 17) * up(35, 50, w); dz += Math.sign(z) * 3 * corner
      const s = clamp((-38 - y) / (-38 - S), -.3, 1.3), fold = hill(w - 19 - 12 * s, 5.5) * up(-.15, .5, s) * up(1.05, .6, s) * up(-20, 5, x); dx -= 2.2 * fold - .8 * hill(w - 27 - 12 * s, 6) * up(-.1, .5, s) * up(1, .6, s) * up(-20, 5, x)
      const m = clamp((S + 3 - y) / 16, -.3, 1.3); dx -= .55 * hill(w - 27 - 2 * m, 5) * up(-.2, .15, m) * up(1.15, .6, m) * up(-30, -5, x) // below the corner of the mouth: shallow and wide; at 1.3 mm it was a dark pinch, and the mouth looked unhappy
      const dent = y - S + 1.4 + .32 * (w - 20); dx += 2.5 * hill(dent, dent > 0 ? 2.2 : 3.2) * hill(w - 23.8, 4) * up(17.6, 20, w) * up(-30, -5, x) // the fold that goes on outward from the corner: 3 mm deep and downward, it made a dark point there and a sad mouth
      const q = clamp((w - 13) / 22), trough = hill(Math.hypot(w - 13 - 22 * q, y + 10 + 11 * q ** 1.4), 4) * up(-30, -5, x); dx -= .9 * trough // from the lower lid to the cheek
      dx -= .5 * hill(y + 21, 6) * hill(w - 25, 10) * up(-20, 5, x); dz -= Math.sign(z) * .8 * hill(y - 24, 16) * hill(w - 64, 12)
      dz += Math.sign(z) * 2.2 * hill(w - 21, 11) * hill(y - S + 34, 15) * up(-60, -25, x) // a broader front of the chin
      dy -= 1.2 * up(-15, -42, y) * up(-155, -112, y) * up(-75, 0, x); dy -= 2.8 * up(-46, -78, y) * up(-155, -112, y) * up(-75, 0, x) * (1 - chin) // the lower third of the face is a little longer
      const skull = Math.min(80, 79.5 + .13 * y), ear = up(0, 11, w - skull) * up(-132, -122, x) * up(-52, -62, x) * up(-80, -70, y) * up(10, 0, y); dz -= Math.sign(z) * .36 * (w - skull) * ear; dy += .06 * (y + 34) * ear // the ears lie closer to the head
      // neck: a little fuller, with the two sternomastoids and the larynx
      const neck = up(-112, -134, y) * up(-158, -138, y); dz += z * .05 * neck; const k = clamp((-66 - y) / 104), cord = hill(w - 60 + 46 * k, 8 - 2 * k) * up(-62, -90, y) * up(-158, -138, y) * up(-95, -70, x); dx += 1.8 * cord; dz += Math.sign(z) * 1.2 * cord * (1 - k)
      dx -= 1.1 * hill(w - 38 + 40 * k, 7) * up(-105, -125, y) * up(-158, -138, y) * up(-75, -60, x); dx += 1.9 * hill(y + 132, 9) * hill(w, 9) * up(-70, -55, x)
      // no face is the same on both sides
      const own = up(-150, -100, y) * up(-60, -30, x); dz += (.9 * hill(y - S + 36, 22) + .5 * hill(y + 30, 14) * hill(w, 16)) * own; dy += (.7 * hill(y - 21, 6) * z / 40 - .25 * hill(y - S, 9) * z / 25) * hill(w, 60) * own; dx += .5 * (z / 45) * hill(y + 38, 11) * own
      rest[o] += dx * soft / 1000; rest[o + 1] += dy * soft / 1000; rest[o + 2] += dz * soft / 1000
    }
  }
  /** Left and right differ (uneven.js). Lumps move a point along its own direction out of the head. */
  bend(own, move, a) {
    const { rest, n } = this, nor = new Float32Array(3 * n), T = a.tri, at = i => 3 * (i < n ? i : a.dup[i - n]); for (let t = 0; t < T.length; t += 3) { const i = at(T[t]), j = at(T[t + 1]), k = at(T[t + 2]), e = [0, 1, 2].map(q => rest[j + q] - rest[i + q]), f = [0, 1, 2].map(q => rest[k + q] - rest[i + q]), c = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; for (const v of [i, j, k]) for (let q = 0; q < 3; q++) nor[v + q] += c[q] }
    for (let i = 0, o = 0; i < n; i++, o += 3) { const l = a.part[i] || this.person.a.hold[i] ? 0 : own.lump(rest[o], rest[o + 1], rest[o + 2]) / (Math.hypot(nor[o], nor[o + 1], nor[o + 2]) || 1); own.move(rest[o], rest[o + 1], rest[o + 2], move); for (let q = 0; q < 3; q++) rest[o + q] += move[q] + l * nor[o + q] }
  }
  gap(p, i, j) { return Math.hypot(p[3 * i] - p[3 * j], p[3 * i + 1] - p[3 * j + 1], p[3 * i + 2] - p[3 * j + 2]) }
  /** Drive of a muscle, 0 to 1. side: 0 left, 1 right, undefined both. */
  set(id, value, side) { const k = 2 * this.at[id]; if (side !== 1) this.drive[k] = clamp(value); if (side !== 0) this.drive[k + 1] = clamp(value) }
  get(id, side) { return this.act[2 * this.at[id] + side] }
  step(dt) {
    dt = Math.min(dt, .05); this.time += dt; const { act, drive, pull, q, short, force } = this, P = pull.length, C = this.common.a.link
    for (let i = 0; i < act.length; i++) act[i] = ease(act[i], drive[i], dt, drive[i] > act[i] ? RISE : FALL)
    for (const { m, i, k } of pull) for (const s of [0, 1]) { const f = act[2 * k + s] * m.F * clamp(1 - short[2 * i + s] / m.run, 0, 1.3); force[2 * k + s] = f; q[2 * i + s] = ease(q[2 * i + s], f, dt, SKIN) }
    for (let i = 0; i < P; i++) for (const s of [0, 1]) { let v = 0; for (let j = 0; j < P; j++) v += C[i * P + j] * q[2 * j + s] + C[P * P + i * P + j] * q[2 * j + 1 - s]; short[2 * i + s] = v }
    this.stepJaw(dt); this.stepEyes(dt)
  }
  stepJaw(dt) {
    const J = JAW, j = this.jaw, a = (k, s) => act[2 * this.at[k] + s], act = this.act, sum = k => a(k, 0) + a(k, 1), N = Math.max(1, Math.ceil(dt * 480)), h = dt / N
    const close = sum('masseter') * J.arm.masseter * J.force.masseter + sum('temporalis') * J.arm.temporalis * J.force.temporalis, open = sum('openers') * J.arm.openers * J.force.openers; for (const k of ['masseter', 'temporalis', 'openers']) for (const s of [0, 1]) this.force[2 * this.at[k] + s] = a(k, s) * J.force[k]
    if (j.held !== null) { const to = clamp(j.held, 0, J.most); j.speed = (to - j.open) / Math.max(dt, 1e-3); j.open = to; j.bite = 0 } // another model solves the jaw bone
    else for (let i = 0; i < N; i++) { const over = Math.max(0, j.open - J.most), stiff = J.stiff + 60 * (over > 0) // the resting tone of the closers carries the weight of the jaw
      const T = open - close - J.stiff * j.open - 60 * over; j.speed = (j.speed + h * T / J.inertia) / (1 + h * J.damp / J.inertia + h * h * stiff / J.inertia); j.open += h * j.speed; j.bite = 0; if (j.open < 0) { j.open = 0; j.speed = 0; j.bite = Math.max(0, close - open) / .07 } }
    const pl = a('pterygoid', 0), pr = a('pterygoid', 1); j.thrust = ease(j.thrust, J.thrust * (pl + pr) / 2, dt, .05); j.side = ease(j.side, J.side * (pr - pl), dt, .05) // the left muscle moves the chin to the right (side: metres to the left)
    const c = Math.cos(j.open), s = Math.sin(j.open), y = j.side / .1, share = j.open / J.most, R = j.R; R.set([c, s, y, -s, c, 0, -y * c, -y * s, 1]) // turn about the condyles, then a small yaw. x forward, y up, z right
    const k = this.condyle, off = [Math.min(.015, share * J.slide[0] + j.thrust), share * J.slide[1] - .25 * j.thrust, -.25 * j.side]; for (let r = 0; r < 3; r++) j.t[r] = k[r] + off[r] - R[3 * r] * k[0] - R[3 * r + 1] * k[1] - R[3 * r + 2] * k[2]
  }
  /** Yaw and pitch that turn an eye to the gaze point (rest frame of the head), or straight ahead. The line of sight goes through the fovea, not through the middle of the pupil: a pupil stands about 4 degrees
   * outward of the point that the eye looks at (angle kappa). Without this a person who looks at something near seems cross-eyed. */
  wanted(s) { const g = this.gaze, e = this.eyes[s], out = .07 * Math.sign(e.at[2] - this.eyes[1 - s].at[2]), a = this.wander[0] + out, b = this.wander[1]; if (!g) return [a, b]; const x = Math.max(.05, g[0] - e.at[0]), y = g[1] - e.at[1], z = g[2] - e.at[2]; return [clamp(Math.atan2(z, x) + a, -.75, .75), clamp(Math.atan2(y, Math.hypot(x, z)) + b, -.7, .5)] }
  /** What a muscle feels: activation, force (N), how much shorter it is and what is left (share of its range). side 0 left, 1 right. */
  sense(id, side) { const k = this.at[id], p = this.pull.find(p => p.k === k), x = p ? this.short[2 * p.i + side] / p.m.run : 0; return { active: this.act[2 * k + side], force: this.force[2 * k + side], shorter: x, left: Math.max(0, 1 - x) } }
  stepEyes(dt) {
    for (const [s, e] of this.eyes.entries()) {
      const [yaw, pitch] = this.wanted(s)
      const dy = yaw - e.yaw, dp = pitch - e.pitch, far = Math.hypot(dy, dp), go = far > 1e-6 ? Math.min(1, dt * Math.min(8.7, 25 * far + .3) / far) : 0; e.yaw += dy * go; e.pitch += dp * go // at most 500 degrees each second, as in rummage
      // The lid: a balance of the levator (tone 1 when awake), the ring muscle and the spring of the lid; the upper lid follows the eye up and down.
      const lift = this.act[2 * this.at.levatorPalpebrae + s], shut = this.act[2 * this.at.oculiLid + s], orb = this.act[2 * this.at.oculiOrbital + s], follow = -e.pitch * (e.pitch > 0 ? 1.05 : .85) / e.gap, rest = this.openLook ? .19 : clamp((e.top - .335) / e.gap, .1, .34) + e.droop, below = this.openLook ? .055 : clamp((-.43 - e.base) / e.gap, 0, .2), up = clamp(rest + (lift > .5 ? -.32 : .85) * Math.abs(lift / .5 - 1) + 1.6 * shut + .25 * orb + follow * (1 - Math.min(1, 1.6 * shut)), -.68, 1), low = clamp(below + .55 * shut + .28 * orb + e.pitch * (e.pitch > 0 ? .95 : .62) / e.gap, -.25, this.openLook ? .3 + .15 * shut : .42)
      e.up = ease(e.up, up, dt, up > e.up ? this.openLook ? .018 : .026 : .042); e.low = ease(e.low, low, dt, .03); const meet = this.openLook ? MEET : 1; e.closed = e.up + e.low >= meet; if (e.closed) { e.up = meet - e.low }
    }
  }
  /** Points, normals and folds from the present state. */
  pose() {
    const { d, pos, rest, W, n, size, common: { a } } = this, mir = a.mirror; d.fill(0)
    const add = (ids, u, q, s) => { const k = q * u.k; if (Math.abs(k) * 127 < 2e-4) return; if (s) for (let r = 0, o = 0; r < ids.length; r++, o += 3) { const i = 3 * mir[ids[r]]; d[i] -= k * u[o]; d[i + 1] += k * u[o + 1]; d[i + 2] += k * u[o + 2] } else for (let r = 0, o = 0; r < ids.length; r++, o += 3) { const i = 3 * ids[r]; d[i] += k * u[o]; d[i + 1] += k * u[o + 1]; d[i + 2] += k * u[o + 2] } }
    for (const { m, i, ids, u } of this.pull) for (const s of [0, 1]) add(ids, u, this.q[2 * i + s] / m.Fu, s)
    // Lips: the least pushes that keep each pair apart (Gauss-Seidel, only pushes).
    const J = this.jaw, R = J.R, T = J.t, y = i => { const o = 3 * i, X = rest[o] + size * d[o + 2], Y = rest[o + 1] + size * d[o + 1], Z = rest[o + 2] - size * d[o]; return Y + W[i] * (R[3] * X + R[4] * Y + R[5] * Z + T[1] - Y) }
    const gap = this.pair.map(([u, l], k) => y(u) - y(l) - this.shut0[k]), L = this.contact.fill(0); let touch = false
    for (let it = 0; it < 12; it++) for (let k = 0; k < 9; k++) { let g = gap[2 * k + 1] / size; for (let j = 0; j < 9; j++) g += this.A[k][j] * L[j]; if (this.A[k][k] > 1e-4) L[k] = Math.max(0, L[k] - g / this.A[k][k]) }
    for (let k = 0; k < 9; k++) if (L[k] > 0) { touch = true; add(this.press[k].ids, this.press[k].u, L[k], 0) } this.touch = touch
    for (let i = 0, o = 0; i < n; i++, o += 3) { const X = rest[o] + size * d[o + 2], Y = rest[o + 1] + size * d[o + 1], Z = rest[o + 2] - size * d[o], w = W[i]
      if (w < 1e-4) { pos[o] = X; pos[o + 1] = Y; pos[o + 2] = Z } else { pos[o] = X + w * (R[0] * X + R[1] * Y + R[2] * Z + T[0] - X); pos[o + 1] = Y + w * (R[3] * X + R[4] * Y + R[5] * Z + T[1] - Y); pos[o + 2] = Z + w * (R[6] * X + R[7] * Y + R[8] * Z + T[2] - Z) } }
    // Closed lips stay together: moist skin holds where less than 0.6 mm is between them, and lets go up to 1.4 mm. Without this a thin dark opening stayed near each corner.
    if (this.openLook) for (const [u, l] of this.pair) { const g = pos[3 * u + 1] - pos[3 * l + 1]; if (g <= 0 || g > .0014) continue; const t = clamp((.0014 - g) / .0008), h = .5 * g * t * t * (3 - 2 * t); pos[3 * u + 1] -= h; pos[3 * l + 1] += h }
    // Lids: a turn about the eyeball; no point of the lid goes nearer to the middle of the eye than at rest.
    const [E, F] = this.eyes, near = .5 * (E.at[2] + F.at[2]); for (const i of this.lidded) { const o = 3 * i, e = rest[o + 2] < near ? E : F, th = -e.up * this.lid[2 * i] * this.lid.k + e.low * this.lid[2 * i + 1] * this.lid.k, c = Math.cos(th), s = Math.sin(th), x0 = rest[o] - e.at[0], y0 = rest[o + 1] - e.at[1], z0 = rest[o + 2] - e.at[2], soft = 1 - this.hold[i] / 255
      let x = x0 * c - y0 * s + soft * (pos[o] - rest[o]), y = x0 * s + y0 * c + soft * (pos[o + 1] - rest[o + 1]), z = z0 + soft * (pos[o + 2] - rest[o + 2]); const r = Math.hypot(x, y, z), r0 = Math.hypot(x0, y0, z0); if (r < r0) { x *= r0 / r; y *= r0 / r; z *= r0 / r } pos[o] = e.at[0] + x; pos[o + 1] = e.at[1] + y; pos[o + 2] = e.at[2] + z }
    this.finish()
  }
  finish() {
    const { pos, nor, n, fold, L0, common: { a } } = this, dup = a.dup, first = !this.first, sum = (I, at) => { for (let t = 0; t < I.length; t += 3) { const i = at(I[t]), j = at(I[t + 1]), k = at(I[t + 2]), ax = pos[j] - pos[i], ay = pos[j + 1] - pos[i + 1], az = pos[j + 2] - pos[i + 2], bx = pos[k] - pos[i], by = pos[k + 1] - pos[i + 1], bz = pos[k + 2] - pos[i + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx
      nor[i] += x; nor[i + 1] += y; nor[i + 2] += z; nor[j] += x; nor[j + 1] += y; nor[j + 2] += z; nor[k] += x; nor[k + 1] += y; nor[k + 2] += z } }
    const list = this.live, near = this.near
    if (first) { nor.fill(0); sum(near, o => o); this.first = new Float32Array(3 * n); const part = nor.slice(0, 3 * n); nor.fill(0); sum(a.tri, i => 3 * (i < n ? i : dup[i - n])); for (let i = 0; i < 3 * n; i++) this.first[i] = nor[i] - part[i] } // what the still triangles give at the border
    else { for (let q = 0; q < list.length; q++) { const o = 3 * list[q]; nor[o] = this.first[o]; nor[o + 1] = this.first[o + 1]; nor[o + 2] = this.first[o + 2] }
      for (let t = 0; t < near.length; t += 3) { const i = near[t], j = near[t + 1], k = near[t + 2], ax = pos[j] - pos[i], ay = pos[j + 1] - pos[i + 1], az = pos[j + 2] - pos[i + 2], bx = pos[k] - pos[i], by = pos[k + 1] - pos[i + 1], bz = pos[k + 2] - pos[i + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx
        nor[i] += x; nor[i + 1] += y; nor[i + 2] += z; nor[j] += x; nor[j + 1] += y; nor[j + 2] += z; nor[k] += x; nor[k + 1] += y; nor[k + 2] += z } }
    const count = first ? n : list.length, fA = a.foldA, fB = a.foldB, A0 = L0[0], B0 = L0[1]
    for (let q = 0; q < count; q++) { const v = first ? q : list[q], o = 3 * v, x = nor[o], y = nor[o + 1], z = nor[o + 2], l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); nor[o] = x * l; nor[o + 1] = y * l; nor[o + 2] = z * l
      let i = 3 * fA[2 * v], j = 3 * fA[2 * v + 1], dx = pos[i] - pos[j], dy = pos[i + 1] - pos[j + 1], dz = pos[i + 2] - pos[j + 2]; fold[2 * v] = A0[v] > 1e-6 ? 1 - Math.sqrt(dx * dx + dy * dy + dz * dz) / A0[v] : 0
      i = 3 * fB[2 * v]; j = 3 * fB[2 * v + 1]; dx = pos[i] - pos[j]; dy = pos[i + 1] - pos[j + 1]; dz = pos[i + 2] - pos[j + 2]; fold[2 * v + 1] = B0[v] > 1e-6 ? 1 - Math.sqrt(dx * dx + dy * dy + dz * dz) / B0[v] : 0 }
    for (let k = 0; k < dup.length; k++) { const o = 3 * (n + k), i = 3 * dup[k]; pos[o] = pos[i]; pos[o + 1] = pos[i + 1]; pos[o + 2] = pos[i + 2]; nor[o] = nor[i]; nor[o + 1] = nor[i + 1]; nor[o + 2] = nor[i + 2]; fold[2 * (n + k)] = fold[2 * dup[k]]; fold[2 * (n + k) + 1] = fold[2 * dup[k] + 1] }
  }
}
