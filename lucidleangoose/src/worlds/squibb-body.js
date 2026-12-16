// Squibb's body as anatomy: the hexapod on the shared definitions (four legs in the tetrapod species table, two
// wings as an extra limb pair of the bat kind on src/engine/characters/wing.js), the wing's rig read from the skin
// itself (the field document's Wings, WingArm and WingFan transforms), the channels the muscle-driven wing writes
// into the existing skin (Stroke, WingLag, airfoil), and the anatomy panel's state (bones, joints, muscles,
// tendons, membrane fibres, fat). No DOM, no three.js. Docs: docs/squibb-anatomy-20261215.md.
import { createWings, eulerYXZ, mulM, demandOf } from '../engine/characters/wing.js'
import { similar, limbIK } from '../engine/characters/tetrapod.js'
import { boneOf, hingeOf, rigState, sub, unit, lerp3, len, cross, add, scale } from '../engine/characters/anatomy-rig.js'
import { heat } from '../engine/characters/anatomy-view.js'

const { PI, sin, cos, max, min, hypot, sqrt, atan2 } = Math
const G = 9.81
const D = PI / 180
const clamp = (x, a, b) => max(a, min(b, x))

// ---- the field document's expressions, evaluated on the CPU (the wing's skeleton is the skin's own) -----------

// binary and ternary ops with broadcasting (a number meets an array element by element)
function bin(f, x, y) {
  const ax = Array.isArray(x),
    ay = Array.isArray(y)
  if (!ax && !ay) return f(x, y)
  const n = ax ? x.length : y.length
  const out = new Array(n)
  for (let i = 0; i < n; i++) out[i] = f(ax ? x[i] : x, ay ? y[i] : y)
  return out
}
function tri(f, x, y, z) {
  const ax = Array.isArray(x),
    ay = Array.isArray(y),
    az = Array.isArray(z)
  if (!ax && !ay && !az) return f(x, y, z)
  const n = ax ? x.length : ay ? y.length : z.length
  const out = new Array(n)
  for (let i = 0; i < n; i++) out[i] = f(ax ? x[i] : x, ay ? y[i] : y, az ? z[i] : z)
  return out
}
const ADD = (p, q) => p + q,
  SUB = (p, q) => p - q,
  MUL = (p, q) => p * q,
  MIX = (p, q, t) => p + (q - p) * t
const one = (f) => (x) => (Array.isArray(x) ? x.map(f) : f(x))
const compiled = new WeakMap()
/** Compile a field expression (numbers, arrays, { var }, { expr: add | sub | mul | mix | sin | cos, args }) to a
 * function of the variables; compiled once per expression object (the wing evaluates its rig every frame). */
export function compileExpr(e) {
  if (typeof e === 'number') return () => e
  if (compiled.has(e)) return compiled.get(e)
  let f
  if (Array.isArray(e)) {
    const parts = e.map(compileExpr)
    f = (v) => parts.map((p) => p(v))
  } else if (e.var != null) {
    const name = e.var
    f = (v) => {
      const x = v[name]
      if (x == null) throw Error('No value for ' + name)
      return x
    }
  } else {
    const a = e.args.map(compileExpr)
    switch (e.expr) {
      case 'add':
        f = (v) => a.reduce((s, p, i) => (i ? bin(ADD, s, p(v)) : p(v)), 0)
        break
      case 'sub':
        f = (v) => bin(SUB, a[0](v), a[1](v))
        break
      case 'mul':
        f = (v) => a.reduce((s, p, i) => (i ? bin(MUL, s, p(v)) : p(v)), 0)
        break
      case 'mix':
        f = (v) => tri(MIX, a[0](v), a[1](v), a[2](v))
        break
      case 'sin': {
        const g = one(sin)
        f = (v) => g(a[0](v))
        break
      }
      case 'cos': {
        const g = one(cos)
        f = (v) => g(a[0](v))
        break
      }
      default:
        throw Error('Unsupported expression ' + e.expr)
    }
  }
  compiled.set(e, f)
  return f
}
/** Evaluate a field expression (see compileExpr). */
export function evalExpr(e, vars) {
  return compileExpr(e)(vars)
}
function find(node, test) {
  if (!node || typeof node !== 'object') return null
  if (test(node)) return node
  for (const v of Object.values(node)) {
    const r = find(v, test)
    if (r) return r
  }
  return null
}

/**
 * The wing's rig from the skin (the dragon's field document): shoulder transform, the elbow's turn, the digit
 * stations of the five rays (four digits and the inner edge along the forearm and flank) and the fold and lag
 * channels. place(side, q, lag, signals, shared) turns the muscle model's joint angles into the skin's channel
 * values (Stroke with the airfoil blend undone, airfoil from the fold) and the stations they give.
 */
export function squibbWingRig(doc) {
  const wings = doc.defs.Wings.child.transform
  const elbowNode = find(doc.defs.WingArm, (n) => n.type === 'transform' && Array.isArray(n.transform?.translate) && n.transform.translate.join() === '1.34,1.1,-1.73' && n.child?.child?.id === 'WingForearm')
  const forearm = elbowNode.child.child
  const fan = find(doc.defs.WingForearm, (n) => n.type === 'ref' && n.id === 'WingFan')
  const rays = [0, 1, 2, 3, 4].map((r) => [1, 2, 3, 4, 5, 6, 7].map((j) => fan.params['ray' + r + '_' + j]))
  const param = (k) => doc.params[k]?.value
  // the wing's shoulder (the second girdle) as the skin places it (scripts/fields/wings.mjs, SQUIBB_SHOULDER)
  const SH = evalExpr(wings.translate, { breath: 0, sideX: 1, leftShoulder: [0, 0, 0], rightShoulder: [0, 0, 0] })
  const ELBOW = [1.34, 1.1, -1.73],
    WRIST = [2.45, 4.07, -0.3],
    THUMB = [2.45 + 0.05, 4.07 + 0.55, -0.3 + 0.12]
  // the shoulder's neutral in flight (flight-pose.js Stroke at mid stroke): elevation, sweep and pronation add to it
  const NEUTRAL = [-5.5, -8, -48]
  const foldToAirfoil = (fold) => clamp(1 - 0.24 * fold, 0.62, 1)
  function vars(signals, side, airfoil, lag) {
    const s = side > 0 ? 'left' : 'right'
    return {
      ...doc.channels,
      ...signals,
      sideX: side,
      airfoil,
      arcSin: sin(1.6227105694452968 * airfoil),
      arcBend: 1 - cos(1.6227105694452968 * airfoil),
      tipLag: lag,
      [s + 'WingLag']: lag,
      wingSpan: signals.wingSpan ?? param('wingSpan') ?? 1,
      strokeAngle: signals.strokeAngle ?? param('strokeAngle') ?? 8,
      wingFlutter: signals.wingFlutter ?? param('wingFlutter') ?? 3,
      time: signals.time ?? 0,
    }
  }
  /** The skin's channel values for one wing at these joint angles (degrees for Stroke). */
  function channels(side, q, shared) {
    const a = foldToAirfoil(shared?.fold ?? q.fold)
    const target = [NEUTRAL[0] + q.pron / D, NEUTRAL[1] - q.sweep / D, NEUTRAL[2] + q.elev / D]
    return { airfoil: a, target }
  }
  // the fan's stations are linear in the tip lag (the skin adds c x tipLag): evaluate them at no lag and at a unit
  // lag, on a grid of the airfoil blend (steps of 0.01, interpolated), once for each spread and fold; then each
  // frame is a multiply-add (the full evaluation cost about 1 ms a wing a frame)
  const fanCache = new Map()
  const STEP = 0.01
  function fanAt(side, fv, airfoil) {
    const key = side + ':' + airfoil.toFixed(3) + ':' + (+fv.spread).toFixed(4) + ':' + (+fv.foldWings).toFixed(4)
    let c = fanCache.get(key)
    if (!c) {
      if (fanCache.size > 256) fanCache.clear()
      const g = { ...fv, airfoil, arcSin: sin(1.6227105694452968 * airfoil), arcBend: 1 - cos(1.6227105694452968 * airfoil) }
      const at = (lag) => rays.map((ray) => ray.map((e) => evalExpr(e, { ...g, tipLag: lag })))
      const base = at([0, 0, 0])
      const unit = at([1, 1, 1])
      c = { base, gain: unit.map((ray, r) => ray.map((p, j) => p.map((x, i) => x - base[r][j][i]))) }
      fanCache.set(key, c)
    }
    return c
  }
  function fanStations(side, fv) {
    const x = fv.airfoil / STEP
    const i0 = Math.floor(x)
    const t = x - i0
    const a = fanAt(side, fv, i0 * STEP),
      b = t > 1e-6 ? fanAt(side, fv, (i0 + 1) * STEP) : a
    const L = fv.tipLag
    return a.base.map((ray, r) =>
      ray.map((p, j) => {
        const out = [0, 0, 0]
        for (let k = 0; k < 3; k++) {
          const base = p[k] + (b.base[r][j][k] - p[k]) * t
          const gain = a.gain[r][j][k] + (b.gain[r][j][k] - a.gain[r][j][k]) * t
          out[k] = base + gain * L[k]
        }
        return out
      })
    )
  }
  function place(side, q, lag, signals = {}, shared = null) {
    const s = side > 0 ? 'left' : 'right'
    const { airfoil, target } = channels(side, q, shared)
    const base = { breath: 0, beat: 0, wind: 0, spread: 0.6, foldWings: 0, wingRock: 0, time: 0, ...signals }
    const v = vars(base, side, airfoil, lag)
    // the rotation the skin applies: mix(rest, Stroke, airfoil); Stroke is chosen so the mix is the target
    const restRot = evalExpr(wings.rotate.args[0], v)
    const stroke = target.map((t, i) => (airfoil > 1e-3 ? (t - (1 - airfoil) * restRot[i]) / airfoil : t))
    const shoulder = [SH[0], SH[1] + 0.061 * v.breath, SH[2]].map((x, i) => x + (v[s + 'Shoulder']?.[i] ?? 0))
    const k = v.wingSpan
    const R = eulerYXZ(target[0] * D, target[1] * D, target[2] * D)
    const turn = evalExpr(elbowNode.transform.rotate, v)
    const E = eulerYXZ(turn[0] * D, turn[1] * D, turn[2] * D)
    const fv = { ...v, ...Object.fromEntries(Object.entries(forearm.params).map(([key, e]) => [key, evalExpr(e, v)])) }
    const hand = (p) => {
      const d = [p[0] - ELBOW[0], p[1] - ELBOW[1], p[2] - ELBOW[2]]
      const r = mulM(E, d)
      return [k * (ELBOW[0] + r[0]), k * (ELBOW[1] + r[1]), k * (ELBOW[2] + r[2])]
    }
    const wrist = hand(WRIST)
    const local = {
      points: { shoulder: [0, 0, 0], elbow: ELBOW.map((x) => k * x), wrist, thumb: hand(THUMB) },
      rays: fanStations(side, fv).map((ray) => [wrist, ...ray.map(hand)]),
    }
    return { S: shoulder, R, local, euler: { rx: target[0] * D, ry: target[1] * D, rz: target[2] * D }, stroke, airfoil }
  }
  /** The shoulder's place and turn only (the stations' local positions change slowly: once a frame is enough). */
  function frame(side, q, signals = {}) {
    const s = side > 0 ? 'left' : 'right'
    const target = [NEUTRAL[0] + q.pron / D, NEUTRAL[1] - q.sweep / D, NEUTRAL[2] + q.elev / D]
    const breath = signals.breath ?? 0
    const S = [SH[0], SH[1] + 0.061 * breath, SH[2]].map((x, i) => x + (signals[s + 'Shoulder']?.[i] ?? 0))
    return { S, R: eulerYXZ(target[0] * D, target[1] * D, target[2] * D), euler: { rx: target[0] * D, ry: target[1] * D, rz: target[2] * D } }
  }
  return {
    shoulder: SH,
    place,
    frame,
    channels,
    foldToAirfoil,
    rest: () => {
      const p = place(1, { elev: 0, sweep: 0, pron: 0, fold: 0.05 }, [0, 0, 0], {})
      return p.local.rays.map((ray) => ray.map((x) => [p.S[0] + mulM(p.R, x)[0], p.S[1] + mulM(p.R, x)[1], p.S[2] + mulM(p.R, x)[2]]))
    },
  }
}

// ---- the species ---------------------------------------------------------------------------------------------

/** The flying mass we accept (kg): the rooftop flyer's (src/engine/characters/flyer.js SQUIBB_WING) and the
 * reason it is fiction: the body's volume (about 40 m^3) at a flier's density (0.7 to 0.8 t/m^3) is 28 to 32 t. */
export const SQUIBB_MASS = 1800

/** The wing's shoulder (the second girdle's glenoid) in the body (metres; z forward). The skin's wing hangs from
 * it (scripts/fields/wings.mjs) and the flight girdle's bones and muscle origins are placed from it. Moved 0.2 m
 * back from z 0.35 on 2026-12-16 so the centre of mass sits ahead of the wing's centre of lift (docs section 9). */
export const SQUIBB_SHOULDER = Object.freeze([1.07, 3.1, 0.15])
/** A point of the flight girdle given by its fore-aft offset from the shoulder (dz) */
const girdle = (x, y, dz, shoulder = SQUIBB_SHOULDER) => [x, y, +(shoulder[2] + dz).toFixed(3)]

/**
 * Squibb's species table. legs: the tetrapod format (tetrapod.js tetrapodBody), lengths measured on the skin's
 * Foreleg and Hindleg (scripts/fields/body.mjs). wing: the muscle-driven wing (wing.js createWings), the
 * bat-like manus of the skin (scripts/fields/wings.mjs: four digits and the inner edge along the forearm and the
 * flank). Masses in kg, lengths in m, angles in radians.
 */
export function squibbSpec({ mass = SQUIBB_MASS } = {}) {
  const M = mass,
    W = M * G
  // muscle peak force from its mass and fibre length: stress x PCSA (PCSA = mass / (density x fibre))
  const sigma = 3e5 // Pa, vertebrate skeletal muscle (0.2 to 0.3 MPa)
  const fmaxOf = (share, fibre) => (sigma * share * M) / (1060 * fibre)
  // Froude similarity from Crumble's tuned constants (tetrapod.js REFERENCE) by the leg length (about 3.1 m)
  const C = similar({ fore: { segments: [{ length: 1.46 }, { length: 2.1 }, { length: 0.56 }] }, hind: { segments: [{ length: 1.58 }, { length: 1.96 }, { length: 1.01 }] } })
  const T = (p) => ({ frame: 'trunk', p })
  const Wg = (station, toward = null, t = 0, off = null) => ({ frame: 'wing', station, toward, t, off })
  // muscle: name, arms { joint: metres (+: shortening raises that joint's angle) }, share of body mass, fibre, slack
  // fraction, origin, insertion, drawn radius, pattern (the CPG's burst: on/off phase, gain, tone)
  const m = (name, label, arms, share, fibre, origin, insertion, radius, pattern, extra = {}) => ({
    name,
    label,
    arms,
    share,
    fmax: +fmaxOf(share, fibre).toFixed(0),
    optimal: fibre,
    slack: 0.18 * fibre,
    vmax: C.vmax,
    origin,
    insertion,
    radius,
    pattern,
    ...extra,
  })
  // the CPG phase: 0 at the top of the stroke, 0.5 at the bottom. Bursts after the timing of bird and bat flight
  // muscles (Dial 1992; Hedrick 2004; Cheney 2015): the pectoralis fires from the late upstroke into the downstroke.
  // Burst timings and the elevation reflex from scripts/squibb-beat-search.mjs (docs section 10.5): the
  // supracoracoideus starts near the bottom (0.62), the pectoralis before the top, the reflex is soft.
  // pectoralis 10 % of the body a side (birds 15 to 25 % for both), supracoracoideus 6 % (birds 1/10 to 1/2 of the
  // pectoralis, hummingbirds the most): at 3 % the upstroke could not lift the wing at 0.9 Hz with a 62 % downstroke
  const muscles = [
    m('pect', 'Pectoralis', { elev: -0.42, pron: 0.02 }, 0.1, 1.9, T(girdle(0.22, 1.35, 0.4)), Wg('shoulder', 'elbow', 0.3, [0.05, -0.2, 0.12]), 0.36, { on: 0.791, off: 0.428, gain: 0.761, ramp: 0.165, tone: 0.04 }, { outward: { frame: 'trunk', v: [0.3, -0.5, 0.2] } }),
    m('supra', 'Supracoracoideus', { elev: 0.3, pron: -0.05 }, 0.06, 1.2, T(girdle(0.16, 1.3, 0.75)), Wg('shoulder', 'elbow', 0.07, [0.0, 0.18, 0.05]), 0.2, { on: 0.586, off: 0.88, gain: 0.744, ramp: 0.177, tone: 0.03 }, { via: T(girdle(0.72, 3.3, 0.25)) }),
    m('delt', 'Deltoid', { sweep: 0.3, elev: 0.1 }, 0.03, 0.9, T(girdle(0.55, 3.7, -0.25)), Wg('shoulder', 'elbow', 0.22, [0, 0.12, 0.12]), 0.16, { on: 0.0, off: 0.4, gain: 0, tone: 0.06 }),
    m('lat', 'Latissimus dorsi', { sweep: -0.3, elev: 0.05 }, 0.03, 1.0, T(girdle(0.45, 3.55, -1.6)), Wg('shoulder', 'elbow', 0.26, [0, 0.1, -0.12]), 0.16, { on: 0.5, off: 0.92, gain: 0, tone: 0.06 }),
    m('pron', 'Pronator', { pron: 0.2 }, 0.008, 0.55, Wg('elbow', 'shoulder', 0.12, [0, -0.08, 0.05]), Wg('elbow', 'wrist', 0.22, [0, -0.06, 0.04]), 0.09, { on: 0.92, off: 0.4, gain: 0, tone: 0.05 }),
    m('supin', 'Supinator', { pron: -0.24 }, 0.012, 0.55, Wg('elbow', 'shoulder', 0.12, [0, 0.08, -0.05]), Wg('elbow', 'wrist', 0.22, [0, 0.06, -0.04]), 0.09, { on: 0.42, off: 0.86, gain: 0, tone: 0.05 }),
    m('bic', 'Biceps', { fold: 0.16 }, 0.004, 0.8, Wg('shoulder', 'elbow', 0.12, [0, -0.1, 0.1]), Wg('elbow', 'wrist', 0.1, [0, -0.06, 0.08]), 0.11, { on: 0.55, off: 0.82, gain: 0.5, tone: 0.05 }),
    m('tri', 'Triceps', { fold: -0.18 }, 0.006, 0.9, Wg('shoulder', 'elbow', 0.1, [0, 0.1, -0.1]), Wg('elbow', 'wrist', 0.02, [0, 0.05, -0.08]), 0.13, { on: 0.84, off: 0.5, gain: 0.55, tone: 0.06, hold: 0.1 }),
    m('ecr', 'Extensor carpi radialis', { fold: -0.11 }, 0.002, 0.7, Wg('elbow', 'shoulder', 0.08, [0, 0.07, 0.07]), Wg('wrist', 'elbow', 0.04, [0, 0.03, 0.05]), 0.07, { on: 0.86, off: 0.45, gain: 0.5, tone: 0.06 }),
    m('fcu', 'Flexor carpi ulnaris', { fold: 0.09 }, 0.002, 0.7, Wg('elbow', 'shoulder', 0.08, [0, -0.07, -0.07]), Wg('wrist', 'elbow', 0.04, [0, -0.03, -0.05]), 0.07, { on: 0.55, off: 0.8, gain: 0.45, tone: 0.04 }),
    // the bat's membrane tensors: small muscles in the plagiopatagium that make the sail taut on the downstroke
    m('plagio', 'Plagiopatagiales', {}, 0.0006, 0.6, Wg('elbow', 'wrist', 0.6, [0, 0, -0.9]), Wg('wrist', 'elbow', 0.15, [0, -0.2, -1.5]), 0.05, { on: 0.95, off: 0.4, gain: 0.9, tone: 0.1 }, { tensor: true }),
  ]
  return {
    id: 'squibb',
    name: 'Squibb',
    // six limbs: four legs in the tetrapod format (tetrapod.js) and the wings as an extra pair (wing.js)
    plan: 'hexapod',
    mass: M,
    height: 4.6,
    // the wing: a bat-like hand on a three-axis shoulder; the skin's own skeleton
    wing: {
      bodyMass: M,
      // the shoulder (the skin's wing root): the girdle's points above are placed from it
      shoulder: [...SQUIBB_SHOULDER],
      joints: {
        elev: { rest: 0.05, lo: -58 * D, hi: 62 * D },
        sweep: { rest: 0, lo: -28 * D, hi: 24 * D },
        pron: { rest: 0.25, lo: -18 * D, hi: 48 * D },
        fold: { rest: 0.05, lo: 0, hi: 1.6 },
      },
      // soft limits per unit inertia (1/s^2, 1/s) and joint damping (1/s)
      limits: { k: 400, c: 30 },
      damping: { default: 1.2, fold: 8, sweep: 30 },
      // stretch reflex gains (activation per unit of normalised fibre length past the threshold) by joint, and
      // the rate terms; the posture they hold: elevation, sweep, pronation (and its rise as the air slows), fold
      reflex: { elev: 5.93, sweep: 80, pron: 30, fold: 6 },
      reflexRate: { elev: 0.39, sweep: 5, pron: 1.5, fold: 1 },
      posture: { elev: 0, sweep: 0.02, pron: 0.1, incidence: 0.12, speed: 22, fold: 0.05 },
      // the set point the pattern generator moves (radians at power 0 and 1)
      // down: the downstroke's share of the cycle (wing.js warps the set point's phase); the larger amplitude at low
      // power and the heavier sweep and fold damping make one committed stroke a beat (docs section 10)
      stroke: { elev: [0.45, 0.8], pron: [0.25, 0.35], lead: 0.1, sweep: 0, fold: 0.25, down: 0.62 },
      muscles,
      // masses on the wing's bones (kg): bone and the forearm's own muscles; the membrane's nodes carry the rest
      masses: { arm: 0.045 * M, forearm: 0.02 * M, digits: 0.012 * M },
      membrane: { areal: 0.9, pretension: 0.985, tensor: 0.03, lagGain: 0.9, lagMax: 0.7, lagRate: 2, tissue: { density: 1100, compliance: 1.2e-4, damping: 6 } },
      aero: { rho: 1.2, cd0: 0.03, k: 0.045, slope: 2 * PI, camber: 0.08, clMax: 1.6, stall: 0.3, stallDrag: 1.2, cmax: 1.8 },
      // the beat: 0.9 Hz at full power, 0.5 at none. The rooftop flyer beats at 1.4 Hz; these muscles cannot swing
      // a wing this heavy that fast (the amplitude collapses), which is Pennycuick's point: his estimate for 1.8 t on a
      // 17 m span is 0.82 Hz; Froude scaling of a large flying fox (3.3 Hz on 1.5 m) gives 0.98 Hz
      cpg: { beat: 0.9, coupling: 6, feedback: 0.2 },
      activation: [C.activation * 2, C.deactivation * 2],
      substeps: 120,
      softSubsteps: 4,
      tissueRate: +(1 / sqrt(C.lambda)).toFixed(3),
      // the muscle stress the flight needs over real muscle (0.3 MPa): measured, docs section 4
      fiction: { stress: 30 },
    },
    // fat: the furcular pad in front of the keel (birds store flight fuel there), flank pads, the tail's base
    // (lizards store fat in the tail); left halves (the right ones are mirrored)
    fat: [
      { name: 'furcula', at: girdle(0.35, 1.55, 1.5), radii: [0.32, 0.26, 0.3] },
      { name: 'flank', at: [1.05, 2.15, -0.9], radii: [0.3, 0.42, 0.6] },
      { name: 'tailfat', at: [0.32, 2.0, -2.95], radii: [0.3, 0.3, 0.5] },
    ],
    // the four legs in the tetrapod format (segments: length, radius pair, rest, lo, hi): planar lengths in the
    // sagittal plane of the skin's legs; their muscles come from tetrapod.js limbMuscles when they are simulated
    legs: {
      fore: [
        { name: 'humerus', length: 1.46, radius: [0.32, 0.26], lo: -1.4, hi: 1.2 },
        { name: 'radius and ulna', length: 2.1, radius: [0.26, 0.2], lo: -2.4, hi: 0.2 },
        { name: 'manus', length: 0.56, radius: [0.2, 0.18], lo: -0.6, hi: 1.4 },
      ],
      hind: [
        { name: 'femur', length: 1.58, radius: [0.42, 0.3], lo: -1.2, hi: 1.4 },
        { name: 'tibia and fibula', length: 1.96, radius: [0.3, 0.2], lo: -0.2, hi: 2.4 },
        { name: 'pes', length: 1.01, radius: [0.2, 0.18], lo: -1.4, hi: 0.6 },
      ],
    },
  }
}

// The skin mirrors the whole right chain. Its offsets and the targets below are both in the left frame.
// Use the same landmarks for the pose writer and the anatomy panel.
const FORE = [[1.19, 3.017, 0.814], [1.934, 1.862, 0.324], [1.907, 0.542, 1.952], [1.91, 0.12, 2.07]]
const HIND = [[1.251, 2.617, -2.235], [1.861, 1.514, -1.282], [1.961, 0.958, -3.273], [1.643, 0.12, -2.389]]

/** Paw goals relative to the moving shoulder and hip (m), with an end attitude in the limb plane (rad).
 * The driver supplies the trunk. In the air there is no support polygon or stance force. Solve the two
 * load cases once and interpolate angles to keep the lengths and limits through changes of air speed. */
function flightLegs(spec) {
  function pair(table, rest, names, slow, fast) {
    // The field records rotations about +X. Anatomy flexes toward +Z from -Y, about -X.
    const segments = table.map(g => ({ length: g.length, lo: -g.hi, hi: -g.lo, rest: 0 }))
    const limb = { name: 'leg', side: 1, attach: [0, 0, 0], abduct: { lo: 0, hi: 0.8 }, segments }
    const solve = ([goal, end]) => {
      const q = limbIK(limb, goal, end, { wide: false }).angles
      return [q.leg0, q.leg1, q.leg2, q.lega]
    }
    const a = solve(slow), b = solve(fast)
    const sides = ['left', 'right'].map(side => ({
      keys: names.map(name => side + name), offsets: segments.map(() => [0, 0, 0]), source: [],
    }))
    return { rest, segments, a, b, sides }
  }
  const pairs = [
    pair(spec.legs.fore, FORE, ['Shoulder', 'Elbow', 'Wrist', 'ForePaw'],
      [[0.95, -1.95, 0.85], -0.04], [[0.9, -1.74, 0.72], 0]),
    pair(spec.legs.hind, HIND, ['Hip', 'Knee', 'Hock', 'HindPaw'],
      [[0.6, -1.45, -1.97], -0.8], [[0.52, -1, -2.18], -0.96]),
  ]
  return (s, air, speed) => {
    if (!(air > 0)) return
    const w = air * air * (3 - 2 * air)
    // Tuck progressively with dynamic pressure from slow flight to a dive.
    const t = clamp((speed * speed - 12 ** 2) / (27 ** 2 - 12 ** 2), 0, 1)
    for (const { rest, segments, a, b, sides } of pairs) {
      const ab = a[3] + (b[3] - a[3]) * t
      const sa = sin(ab), ca = cos(ab)
      let angle = 0, down = 0, forward = 0
      for (let i = 0; i < 3; i++) {
        angle += a[i] + (b[i] - a[i]) * t
        down += segments[i].length * cos(angle)
        forward += segments[i].length * sin(angle)
        const base = rest[i + 1]
        for (const { keys, offsets, source } of sides) {
          const root = s[keys[0]], p = s[keys[i + 1]]
          if (!root || !p) continue
          const x = rest[0][0] + root[0] + down * sa - base[0]
          const y = rest[0][1] + root[1] - down * ca - base[1]
          const z = rest[0][2] + root[2] + forward - base[2]
          const out = offsets[i]
          if (out !== p) source[i] = p
          out[0] = x * w + source[i][0] * (1 - w)
          out[1] = y * w + source[i][1] * (1 - w)
          out[2] = z * w + source[i][2] * (1 - w)
          s[keys[i + 1]] = out
        }
      }
    }
  }
}

/** The joint names of the panel and their plain names. */
const JOINT_NAMES = { elev: 'shoulder, elevation', sweep: 'shoulder, sweep', pron: 'shoulder, pronation', fold: 'elbow and wrist (fold)' }

/**
 * Squibb's wings as a simulation on his skin's rig. doc: the field document (public/dragon/squibb.json).
 * Returns { sim, rig, spec, step(dt, flight, signals), write(signals), read(signals) }.
 */
export function createSquibbWings(doc, { mass = SQUIBB_MASS } = {}) {
  // the document's physics section (scripts/fields/build.mjs writes squibbSpec there); an edited mass rebuilds it
  const spec = doc.physics?.anatomy && mass === SQUIBB_MASS ? structuredClone(doc.physics.anatomy) : squibbSpec({ mass })
  const rig = squibbWingRig(doc)
  const shared = { fold: spec.wing.joints.fold.rest }
  const geometry = {
    rest: rig.rest,
    place: (side, q, lag, signals, sideSign = 1) => rig.place(sideSign, q, lag, signals, shared),
    frame: (side, q, signals, sideSign = 1) => rig.frame(sideSign, q, signals),
  }
  const sim = createWings(spec.wing, geometry, { fat: spec.fat })
  const poseLegs = flightLegs(spec)
  let demand = demandOf(null)
  return {
    sim,
    rig,
    spec,
    get demand() {
      return demand
    },
    /** One frame. flight: the rooftop flyer, a route sample, or a demand { power, speed, bank, airborne }. */
    step(dt, flight, signals = {}) {
      if (dt > 0) demand = flight && flight.speed != null && flight.airborne != null ? flight : demandOf(flight)
      shared.fold = (sim.wings[0].q.fold + sim.wings[1].q.fold) / 2
      sim.step(dt, demand, signals)
    },
    /** Write the wings and apply the airborne leg goals over the driver's pose. */
    write(signals) {
      shared.fold = (sim.wings[0].q.fold + sim.wings[1].q.fold) / 2
      for (const w of sim.wings) {
        const s = w.side > 0 ? 'left' : 'right'
        // the simulation placed the wing at the end of its frame; place it here only before the first step
        const p = w.place?.stroke ? w.place : rig.place(w.side, w.q, w.lag, signals, shared)
        signals[s + 'Stroke'] = p.stroke.map((x) => +x.toFixed(3))
        signals[s + 'WingLag'] = w.lag.map((x) => +x.toFixed(4))
        signals.airfoil = p.airfoil
      }
      poseLegs(signals, demand.airborne, demand.speed)
      signals.foldWings = 0
      return signals
    },
    read: (signals, opts) => squibbState(sim, rig, spec, signals, opts),
  }
}

const WING_CHANNELS = ['leftStroke', 'rightStroke', 'leftWingLag', 'rightWingLag', 'airfoil', 'foldWings']

/**
 * The muscle wing for a dragon that a driver flies (the patrol, the rooftop stand; dragon.js): after the driver's
 * flight pose (flight-pose.js: legs, neck, tail, and the folded wings on the ground), step the wing model by the
 * flight's demand and write its Stroke, WingLag, airfoil and foldWings into the skin, blended by `air` (0 on the
 * ground: the skin's folded wings; 1 in the air: the model's; between: take-off and landing). On the ground the model
 * is not stepped (no cost). flight: { air 0..1, power, bank, speed? (m/s) }. Returns { wings, step(dt, signals,
 * flight, distance in model metres) -> the trunk's heave (m, times air), ms (the last step's CPU time) }. Docs: squibb-anatomy-20261215.md 11.
 */
export function squibbDrivenWings(doc, opts) {
  const wings = createSquibbWings(doc, opts)
  const keep = {}
  const { model, xp } = wings.sim
  const full = model.substeps
  const distant = Math.min(full, 2)
  let previousStep = 0
  function detail(dt, distance, speed, air) {
    // At cruise, reduce the soft layer beyond ten wing spans and restore it inside eight.
    // The muscle integrator, flight controls and beat clock keep their full rate.
    const far = model.substeps < full
    const cruise = air === 1 && speed < (far ? 27 : 25)
    const count = cruise && distance > (far ? 192 : 240) ? distant : full
    const h = Math.min(dt, 1 / 20) / count
    if (count !== model.substeps && previousStep > 0) {
      // Verlet stores velocity as a displacement per substep. Preserve it as the interval changes.
      const scale = h / previousStep
      const { P, Q } = xp
      for (let i = 0; i < P.length; i += 4) {
        if (!P[i + 3]) continue
        for (let j = i; j < i + 3; j++) Q[j] = P[j] - (P[j] - Q[j]) * scale
      }
    }
    model.substeps = count
    previousStep = h
  }
  const api = {
    wings,
    ms: 0,
    step(dt, signals, flight, distance = 0) {
      const air = clamp(flight?.air ?? 0, 0, 1)
      if (!(air > 0)) return 0
      const t0 = globalThis.performance?.now() ?? 0
      if (dt > 0) detail(dt, distance, flight.speed ?? 22, air)
      if (air < 1) for (const k of WING_CHANNELS) keep[k] = signals[k]
      wings.step(dt, { power: clamp(flight.power ?? 0.5, 0, 1), speed: flight.speed ?? 22, bank: flight.bank ?? 0, airborne: air }, signals)
      wings.write(signals)
      if (air < 1)
        for (const k of WING_CHANNELS) {
          const a = keep[k],
            b = signals[k]
          if (a == null) continue
          signals[k] = Array.isArray(b) ? b.map((x, i) => a[i] + (x - a[i]) * air) : a + (b - a) * air
        }
      api.ms = (globalThis.performance?.now() ?? 0) - t0
      return wings.sim.heave * air
    },
  }
  return api
}

// ---- the anatomy panel's state -------------------------------------------------------------------------------

const mirror = (p, side) => (side > 0 ? p : [-p[0], p[1], p[2]])
const r4 = (v) => v.map((x) => +x.toFixed(4))

/**
 * The state for the anatomy panel (anatomy-rig.js rigState): the wings from the simulation (bones on the skin's
 * stations, the four wing joints with their limits, Hill muscles with activation and force, tendons, the
 * membrane's fibres by tension, fat), the trunk's keel, coracoids and scapulae, and the legs, spine, neck and tail
 * from the skin's pose channels (kinematic: they are not simulated yet).
 */
export function squibbState(sim, rig, spec, signals = {}, { time = sim.time } = {}) {
  const bones = [],
    joints = [],
    muscles = [],
    tendons = [],
    fat = []
  const h = sim.heave
  const up = (p) => [p[0], p[1] + h, p[2]]
  const chest = add([0, 2.39, 0.4], signals.chestShift ?? [0, 0, 0]),
    pelvis = add([0, 2.19, -2.06], signals.pelvisShift ?? [0, 0, 0])
  // the trunk's skeleton: spine, keel, coracoids (the wing's girdle braced on the keel), scapulae, furcula
  bones.push(boneOf('spine', 'Spine (thoracic and lumbar)', up(add(pelvis, [0, 0.55, 0])), up(add(chest, [0, 0.75, 0])), 0.2, 0.18))
  const sh = spec.wing.shoulder ?? SQUIBB_SHOULDER
  const gp = (x, y, dz) => up(girdle(x, y, dz, sh))
  bones.push(boneOf('keel', 'Sternum and keel', gp(0, 1.25, 1.4), gp(0, 1.35, -0.9), 0.14, 0.1))
  for (const side of [1, -1]) {
    const s = side > 0 ? 'L' : 'R'
    const w = sim.wings[side > 0 ? 0 : 1]
    const S = mirror(w.stations.shoulder, side)
    bones.push(boneOf('coracoid' + s, (side > 0 ? 'Left' : 'Right') + ' coracoid', up(S), gp(side * 0.22, 1.4, 0.7), 0.12, 0.1))
    bones.push(boneOf('scapula' + s, (side > 0 ? 'Left' : 'Right') + ' scapula', up(S), gp(side * 0.55, 3.55, -1.25), 0.1, 0.07))
  }
  bones.push(boneOf('furcula', 'Furcula (clavicles)', gp(0.62, 2.9, 0.55), gp(-0.62, 2.9, 0.55), 0.07, 0.07))
  // the wings
  const names = ['Digit II', 'Digit III', 'Digit IV', 'Digit V', 'Inner edge (forearm and flank)']
  for (const w of sim.wings) {
    const side = w.side
    const S = side > 0 ? 'L' : 'R'
    const word = side > 0 ? 'Left' : 'Right'
    const st = Object.fromEntries(Object.entries(w.stations).map(([k, p]) => [k, up(mirror(p, side))]))
    const rays = w.rays.map((ray) => ray.map((p) => up(mirror(p, side))))
    bones.push(boneOf('humerus' + S, word + ' humerus', st.shoulder, st.elbow, 0.2, 0.15))
    // radius and ulna side by side along the forearm
    const across = scale(unit(cross(sub(st.wrist, st.elbow), [0, 0, 1])), 0.07)
    bones.push(boneOf('radius' + S, word + ' radius', add(st.elbow, across), add(st.wrist, across), 0.09, 0.08))
    bones.push(boneOf('ulna' + S, word + ' ulna', sub(st.elbow, across), sub(st.wrist, across), 0.08, 0.06))
    bones.push(boneOf('thumb' + S, word + ' thumb (digit I)', st.wrist, st.thumb, 0.08, 0.05))
    for (let r = 0; r < 4; r++) {
      const ray = rays[r]
      // metacarpal (wrist to the first station), then three phalanges
      const segs = [
        [0, 1],
        [1, 3],
        [3, 5],
        [5, 7],
      ]
      segs.forEach(([a, b], i) => bones.push(boneOf('d' + (r + 2) + '.' + i + S, word + ' ' + names[r].toLowerCase() + (i === 0 ? ', metacarpal' : ', phalanx ' + i), ray[a], ray[b], 0.07 * (1 - 0.18 * i), 0.06 * (1 - 0.2 * i))))
    }
    const reach = 0.9
    const jointAt = (j, at) => {
      const lim = spec.wing.joints[j]
      const axis = mirror(j === 'fold' ? w.axes.fold : w.axes[j], side)
      const parent = j === 'fold' ? sub(st.elbow, st.shoulder) : [side, 0, 0]
      const child = j === 'fold' ? sub(st.wrist, st.elbow) : sub(st.elbow, st.shoulder)
      const out = hingeOf({ id: j + S, name: word + ' ' + JOINT_NAMES[j], at, parent, child, axis, lo: lim.lo / D, hi: lim.hi / D, rest: lim.rest / D, reach, socket: j === 'fold' ? 'hinge' : 'ball', rate: w.w[j], torque: w.torque[j] })
      // the readout's angle is the joint's own coordinate (the hinge plane gives the needle's direction)
      out.angle = +w.q[j].toFixed(4)
      return out
    }
    joints.push(jointAt('elev', st.shoulder), jointAt('sweep', st.shoulder), jointAt('pron', st.shoulder), jointAt('fold', st.elbow))
    // muscles: Hill state; drawn from origin to insertion (the supracoracoideus over its pulley)
    const kk = side > 0 ? 0 : 1
    for (const s of w.muscles) {
      const mu = s.m
      const o = up(mirror(sim.pointOn(mu.origin, w), side))
      const via = mu.via ? up(mirror(sim.pointOn(mu.via, w), side)) : null
      const ins = up(mirror(sim.pointOn(mu.insertion, w), side))
      const end = via ?? ins
      const belly = mu.belly != null ? r4(mirror(sim.soft(mu.belly, kk), side)) : lerp3(o, end, 0.5)
      const id = mu.name + S
      const span = len(sub(end, o))
      muscles.push({
        id,
        kind: 'muscle',
        name: word + ' ' + mu.label.toLowerCase(),
        joint: Object.keys(mu.arms).map((j) => j + S).join(' ') || 'membrane',
        drawn: true,
        activation: +s.a.toFixed(4),
        command: +s.u.toFixed(4),
        force: +s.force.toPrecision(5),
        fmax: +(mu.fmax * (spec.wing.fiction?.stress ?? 1)).toFixed(0),
        force_share: +(s.force / (mu.fmax * (spec.wing.fiction?.stress ?? 1))).toFixed(4),
        length: +s.length.toFixed(4),
        rest_length: +s.rest.toFixed(4),
        length_ratio: +(s.length / s.rest).toFixed(4),
        fibre_ratio: +s.l.toFixed(4),
        density: 1060,
        origin: r4(o),
        insertion: r4(end),
        belly: r4(belly),
        direction: r4(unit(sub(o, end))),
        span: +span.toFixed(3),
        radius: mu.radius,
        thick: +(s.thick ?? mu.radius).toFixed(4),
        mass: +(mu.share * spec.mass).toFixed(1),
        pattern: mu.pattern,
      })
      const share = s.force / (mu.fmax * (spec.wing.fiction?.stress ?? 1))
      const t = (k, a, b, label) => tendons.push({ id: id + '.t' + k, kind: 'tendon', name: word + ' ' + mu.label.toLowerCase() + ', ' + label, muscle: id, a: r4(a), b: r4(b), length: +len(sub(b, a)).toFixed(4), rest_length: +(span / 2).toFixed(4), tension: +s.force.toPrecision(5), tension_share: +share.toFixed(4), density: 1120 })
      t(1, o, belly, 'origin tendon')
      t(2, belly, end, via ? 'tendon to the pulley' : 'insertion tendon')
      if (via) t(3, via, ins, 'tendon over the pulley (triosseal canal) to the humerus')
    }
    // the membrane's fibres: along each bay's middle, and from the trailing node to the digit tips, by tension
    const P = (i) => (sim.membrane.isFree.has(i) ? up(mirror(sim.soft(i, kk), side)) : null)
    sim.membrane.nodes.forEach((row, b) => {
      row.forEach((i, j) => {
        const a = j === 0 ? rays[b][0] : P(row[j - 1])
        const c = P(i)
        const rest = len(sub(lerp3(rays[b][j], rays[b + 1][j], 0.5), lerp3(rays[b][j + 1], rays[b + 1][j + 1], 0.5)))
        const L = len(sub(c, a))
        const strain = L / max(1e-6, rest * spec.wing.membrane.pretension) - 1
        tendons.push({ id: 'pat' + b + '.' + j + S, kind: 'tendon', name: word + ' wing membrane, bay ' + (b + 1) + ', fibre ' + (j + 1), muscle: null, a: r4(a), b: r4(c), length: +L.toFixed(4), rest_length: +rest.toFixed(4), tension: +(max(0, strain) / spec.wing.membrane.tissue.compliance * 1e-3).toPrecision(4), tension_share: +clamp(strain * 25, 0, 1).toFixed(4), density: 1100 })
      })
    })
    for (const f of sim.fat) {
      const p = up(mirror(sim.soft(f.particle, kk), side))
      const home = up(mirror(f.home, side))
      const d = sub(p, home)
      const size = (f.radii[0] + f.radii[1] + f.radii[2]) / 3
      fat.push({ id: f.name + S, kind: 'fat', name: word + ' ' + ({ furcula: 'furcular fat', flank: 'flank fat', tailfat: 'tail-base fat' }[f.name] ?? f.name), home: r4(home), at: r4(p), radii: f.radii, displacement: r4(d), lag: +len(d).toFixed(4), lag_share: +(len(d) / size).toFixed(4), mass: +f.mass.toFixed(1), density: 920 })
    }
  }
  // legs, neck and tail from the skin's pose (kinematic)
  legs(signals, bones, joints, up)
  axial(signals, bones, joints, up, chest)
  const L = sim.wings[0].lift + sim.wings[1].lift
  return rigState({
    id: 'dragon',
    name: 'Squibb',
    height: spec.height,
    time,
    bones,
    joints,
    muscles,
    tendons,
    fat,
    labels: { sinew: 'Sinew and membrane' },
    extra: {
      beat_hz: +(sim.wings[0].freq ?? 0).toFixed(3),
      phase: [+sim.wings[0].phase.toFixed(3), +sim.wings[1].phase.toFixed(3)],
      lift_n: +L.toFixed(0),
      lift_per_weight: +(L / (spec.mass * G)).toFixed(3),
      thrust_n: +(sim.wings[0].thrust + sim.wings[1].thrust).toFixed(0),
      heave_m: +h.toFixed(3),
      wing_area_m2: +(sim.area(0) + sim.area(1)).toFixed(1),
      fiction_stress: spec.wing.fiction?.stress ?? 1,
    },
    note: 'The wings use muscles. Airborne legs follow paw goals with joint limits. The spine and tail follow the skin pose.',
  })
}

function legs(s, bones, joints, up) {
  const v = (k) => s[k] ?? [0, 0, 0]
  for (const side of [1, -1]) {
    const n = side > 0 ? 'left' : 'right'
    const S = side > 0 ? 'L' : 'R'
    const word = side > 0 ? 'Left' : 'Right'
    const P = (base, key) => up(mirror(add(base, v(n + key)), side))
    const sh = P(FORE[0], 'Shoulder'), el = P(FORE[1], 'Elbow')
    const wr = P(FORE[2], 'Wrist'), fp = P(FORE[3], 'ForePaw')
    const hip = P(HIND[0], 'Hip'), kn = P(HIND[1], 'Knee')
    const ho = P(HIND[2], 'Hock'), hp = P(HIND[3], 'HindPaw')
    const chain = (id, label, pts, names, radii, limits) => {
      const axis = [pts[0][1] - pts[3][1], pts[3][0] - pts[0][0], 0]
      pts.slice(1).forEach((b, i) => bones.push(boneOf(id + i + S, word + ' ' + names[i], pts[i], b, radii[i][0], radii[i][1])))
      for (let i = 1; i < pts.length - 1; i++) {
        const [lo, hi] = limits[i - 1]
        joints.push(hingeOf({ id: id + 'j' + i + S, name: word + ' ' + label[i - 1], at: pts[i], parent: sub(pts[i], pts[i - 1]), child: sub(pts[i + 1], pts[i]), axis, lo, hi, reach: 0.6, socket: 'hinge' }))
      }
    }
    chain('fore', ['elbow', 'wrist'], [sh, el, wr, fp], ['fore humerus', 'fore radius and ulna', 'fore manus'], [[0.2, 0.16], [0.16, 0.12], [0.12, 0.1]], [[-150, 10], [-60, 80]])
    chain('hind', ['knee', 'ankle'], [hip, kn, ho, hp], ['femur', 'tibia and fibula', 'pes'], [[0.24, 0.18], [0.18, 0.12], [0.12, 0.1]], [[-10, 150], [-80, 40]])
  }
  const girdle = (id, name, rest, key, radius) => bones.push(boneOf(id, name,
    up(add(rest[0], v('left' + key))), up(mirror(add(rest[0], v('right' + key)), -1)), radius, radius))
  girdle('pelvis', 'Pelvis', HIND, 'Hip', 0.16)
  girdle('pectoral', 'Shoulder girdle (fore legs)', FORE, 'Shoulder', 0.12)
}

function axial(s, bones, joints, up, chest) {
  const neck = s.neck ?? [0, 4, 3.65],
    head = s.head ?? [0, 4, 4.12]
  const base = add(chest, [0, 1.1, 1.3])
  bones.push(boneOf('neck0', 'Cervical vertebrae, lower', up(add(chest, [0, 0.75, 0])), up(base), 0.17, 0.15))
  bones.push(boneOf('neck1', 'Cervical vertebrae, upper', up(base), up(neck), 0.15, 0.12))
  bones.push(boneOf('skull', 'Skull', up(neck), up(add(head, sub(head, neck))), 0.3, 0.18))
  joints.push(hingeOf({ id: 'neckj', name: 'Neck', at: up(base), parent: sub(base, chest), child: sub(neck, base), lo: -70, hi: 70, reach: 0.5, socket: 'ball' }))
  // the tail: the skin's fourteen links, an intervertebral joint between each pair
  const tail = []
  for (let i = 0; i < 14; i++) if (s['tail' + i]) tail.push(up(s['tail' + i]))
  for (let i = 0; i + 1 < tail.length; i++) bones.push(boneOf('caudal' + i, 'Caudal vertebrae ' + (i + 1), tail[i], tail[i + 1], 0.16 * (1 - i / 16), 0.15 * (1 - (i + 1) / 16)))
  for (let i = 1; i + 1 < tail.length; i++) joints.push(hingeOf({ id: 'tailj' + i, name: 'Tail joint ' + i, at: tail[i], parent: sub(tail[i], tail[i - 1]), child: sub(tail[i + 1], tail[i]), lo: -25, hi: 25, reach: 0.3, socket: 'ball' }))
}

export { heat }
