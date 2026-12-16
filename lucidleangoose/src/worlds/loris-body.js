// The slow loris (genus Nycticebus; the proportions of N. coucang): a small nocturnal primate, about 0.3 m head
// and body and 1 kg, built on the shared tetrapod (src/engine/characters/tetrapod.js). This file is the species
// table (proportions, joint limits, digits, palette, skin shapes, behaviour) and its driver: the per-animal
// routine (climb, pause and look, groom, freeze, the arms-over-head defence) turned into the inputs of the
// muscle-driven anatomy (anatomy.js). Metres, kilograms, radians; trunk frame +Y up, +Z forward.
// Docs: docs/slow-loris-20261215.md; skill: skills/tetrapods/SKILL.md.
import { createAnatomy } from '../engine/characters/anatomy.js'
import { tetrapodBody, tetrapodField, tetrapodChannels, tetrapodShapes, tetrapodSignals, individual, createRoutine, updateGrip } from '../engine/characters/tetrapod.js'

const { sin, PI, min, max } = Math
const smooth = (x, a, b) => {
  const u = max(0, min(1, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

// Digits of a hand and a foot: a wide-set opposable thumb (hallux), the reduced second digit (a stub on the hand;
// the short toe with the grooming claw on the foot), the fourth digit longest. x: lateral offset of the base
// (positive outward), spread: lateral offset of the tip, length and radii (m).
const fingers = [
  { x: -0.004, spread: -0.009, length: 0.016, r: [0.0036, 0.0029], thumb: true },
  { x: -0.0012, spread: 0, length: 0.005, r: [0.0027, 0.0024] },
  { x: 0.0018, spread: 0.0015, length: 0.017, r: [0.0029, 0.0023] },
  { x: 0.0048, spread: 0.004, length: 0.0185, r: [0.0029, 0.0023] },
  { x: 0.0076, spread: 0.0075, length: 0.0145, r: [0.0027, 0.0021] },
]
const toes = [
  { x: -0.005, spread: -0.011, length: 0.021, r: [0.0046, 0.0036], thumb: true },
  { x: -0.0015, spread: -0.0005, length: 0.008, r: [0.0028, 0.0024] },
  { x: 0.0018, spread: 0.0015, length: 0.018, r: [0.003, 0.0024] },
  { x: 0.0048, spread: 0.0045, length: 0.0195, r: [0.003, 0.0024] },
  { x: 0.0076, spread: 0.008, length: 0.016, r: [0.0028, 0.0022] },
]

/** The species table (see tetrapod.js for every field). */
export const SLOW_LORIS = Object.freeze({
  id: 'loris',
  name: 'Slow loris',
  description:
    'A slow loris (Nycticebus), about 0.3 m and 1 kg, built on the shared tetrapod: bones, Hill muscles, tendons and fat simulated every frame (src/worlds/loris-body.js, src/engine/characters/tetrapod.js); dense fur hides the muscles, so the skin is the coat over the bones. Metres, +Z forward.',
  camera: { distance: 0.75, theta: 0.6, phi: 1.4, target: [0, 0.14, 0.02] },
  mass: 1.0,
  trunk: { length: 0.13, radius: 0.042, shoulderWidth: 0.05, hipWidth: 0.046, girdleY: -0.005, neckY: 0.012, neckForward: 0.004, rear: 1.05 },
  // Limbs of near-equal length (intermembral index about 89). The elbow points back and the knee forward (a
  // segment's angle is from straight down, positive forward, summed along the chain). Segments: shoulder or hip, elbow or knee, wrist or
  // ankle; rest angle, soft limits lo..hi (rad), the walk's sweep (the first joint's: a factor on the stance
  // distance) and lift, raise (the defence), push sign.
  fore: {
    radius: 0.006,
    splay: 0.12,
    grip: 0.006,
    paint: 'coat',
    segments: [
      { length: 0.065, radius: [0.02, 0.014], rest: -0.25, lo: -1.5, hi: 3.1, sweep: 1, lift: 0.2, raise: 2.5, push: -1 },
      { length: 0.062, radius: [0.0115, 0.0095], rest: 0.6, lo: -0.1, hi: 2.7, lift: 0.7, extend: -0.45, raise: 1.2, push: -1 },
      { length: 0.022, radius: [0.009, 0.009], rest: 0.85, lo: -0.2, hi: 2.0, lift: 0.4, raise: 0.2 },
    ],
    pad: { t: 0.75, off: [0.001, 0, -0.0015], radii: [0.0105, 0.0115, 0.0052], paint: 'coat' },
    digits: fingers,
  },
  hind: {
    radius: 0.006,
    splay: 0.1,
    grip: 0.007,
    paint: 'coat',
    segments: [
      { length: 0.07, radius: [0.024, 0.016], rest: 0.7, lo: -0.9, hi: 2.5, sweep: 1, lift: 0.3, push: -1 },
      { length: 0.066, radius: [0.013, 0.0098], rest: -1.6, lo: -2.7, hi: -0.08, lift: -0.65, extend: 0.1, push: 1 },
      { length: 0.026, radius: [0.0098, 0.0098], rest: 1.95, lo: 0.7, hi: 2.7, lift: 0.2, push: -1 },
    ],
    pad: { t: 0.7, off: [0.0012, 0, -0.0015], radii: [0.0115, 0.0135, 0.0055], paint: 'coat' },
    digits: toes,
  },
  head: { radius: 0.028, neck: 0.03, pitch: { rest: 1.8, lo: 1.05, hi: 2.6 }, yaw: { lo: -1.6, hi: 1.6 } },
  muscle: { force: [5, 4, 2.5], neck: 0.25 },
  fat: [
    { name: 'belly', at: { frame: 'trunk', p: [0, -0.018, 0.004] }, radii: [0.03, 0.022, 0.045] },
    { name: 'rump', at: { frame: 'trunk', p: [0, 0.004, -0.058] }, radii: [0.031, 0.029, 0.03] },
    { name: 'cheekL', at: { frame: 'head', p: [0.017, -0.009, 0.008] }, radii: [0.011, 0.01, 0.011] },
    { name: 'cheekR', at: { frame: 'head', p: [-0.017, -0.009, 0.008] }, radii: [0.011, 0.01, 0.011] },
  ],
  gait: { stride: 0.14, duty: 0.8, walk: 0.03, offsets: { hindL: 0, foreL: 0.25, hindR: 0.5, foreR: 0.75 } },
  // control: Crumble's, scaled by dynamic similarity (tetrapod.js similar); only what differs is listed here
  control: {},
  // on a branch each hand and foot grips with up to 0.6 body weights, holding within 4 mm of the bark
  contact: { zeta: 0.8, mu: 1.2, grip: 0.6, gripReach: 0.004 },
  // 1/1440 s: the similarity value (1/6800 s) gives the same walk at five times the cost (measured)
  substeps: 1 / 1440,
  softSubsteps: 4,
  // linear colours: a buff grey-brown coat, the dark dorsal stripe and eye rings, the pale stripe between the
  // eyes and the pale underside, grey-pink palms and digits, the eye with its tapetum (eye finish, materials.js)
  palette: {
    coat: { color: [0.25, 0.2, 0.155], finish: 'hair', label: 'Coat' },
    dark: { color: [0.06, 0.028, 0.014], finish: 'hair', label: 'Dorsal stripe and eye rings' },
    pale: { color: [0.56, 0.52, 0.45], finish: 'hair', label: 'Pale stripe and underside' },
    skin: { color: [0.3, 0.2, 0.165], finish: 'belly', label: 'Palms and digits' },
    nose: { color: [0.045, 0.03, 0.03], finish: 'flesh', label: 'Nose' },
    eye: { color: [0.05, 0.026, 0.012], finish: 'eye', label: 'Eyes', emit: 'shine' },
  },
  // Visible shapes the species draws itself (trunk, head, face); the limbs, hands, feet and digits come from the
  // shared skeleton. Ellipsoids only for surfaces of the coat that are rounded volumes (reasons in the doc).
  skin: {
    muscles: false,
    blend: { trunk: 0.022, head: 0.009, limb: 0.011 },
    trunk: [
      { id: 'chest', kind: 'trunk', p: [0, 0.0, 0.05], radii: [0.041, 0.038, 0.066], paint: 'coat' },
      { id: 'loin', kind: 'trunk', p: [0, -0.002, -0.05], radii: [0.04, 0.037, 0.066], paint: 'coat' },
      { id: 'belly', kind: 'fat', paint: 'pale' },
      { id: 'rump', kind: 'fat', paint: 'coat' },
      { id: 'scruff', kind: 'trunk', p: [0, 0.016, 0.08], radii: [0.026, 0.028, 0.026], paint: 'coat' },
      { id: 'stripe', kind: 'trunk', a: [0, 0.036, 0.1], b: [0, 0.033, -0.095], r: [0.0085, 0.0115], paint: 'dark' },
      { id: 'tail', kind: 'trunk', a: [0, 0.006, -0.11], b: [0, -0.01, -0.127], r: [0.008, 0.0045], paint: 'coat' },
    ],
    head: [
      { id: 'skull', kind: 'head', p: [0, 0.002, -0.004], radii: [0.0295, 0.026, 0.028], paint: 'coat' },
      { id: 'crown', kind: 'head', a: [0, 0.023, 0.006], b: [0, 0.021, -0.028], r: [0.0055, 0.0085], paint: 'dark' },
      { id: 'cheekL', kind: 'fat', paint: 'coat' },
      { id: 'cheekR', kind: 'fat', paint: 'coat' },
      { id: 'muzzle', kind: 'head', p: [0, -0.009, 0.021], radii: [0.0105, 0.0085, 0.0115], paint: 'pale' },
      { id: 'blaze', kind: 'head', a: [0, 0.017, 0.024], b: [0, -0.002, 0.031], r: [0.0036, 0.003], paint: 'pale' },
      { id: 'ringL', kind: 'head', p: [0.0128, 0.0045, 0.0205], radii: [0.0142, 0.0152, 0.0075], paint: 'dark' },
      { id: 'ringR', kind: 'head', p: [-0.0128, 0.0045, 0.0205], radii: [0.0142, 0.0152, 0.0075], paint: 'dark' },
      { id: 'earL', kind: 'head', p: [0.024, 0.015, -0.006], radii: [0.0042, 0.0085, 0.0072], paint: 'dark' },
      { id: 'earR', kind: 'head', p: [-0.024, 0.015, -0.006], radii: [0.0042, 0.0085, 0.0072], paint: 'dark' },
    ],
    face: [
      { id: 'eyeL', kind: 'head', p: [0.0128, 0.005, 0.0245], radii: [0.0088], sphere: true, paint: 'eye' },
      { id: 'eyeR', kind: 'head', p: [-0.0128, 0.005, 0.0245], radii: [0.0088], sphere: true, paint: 'eye' },
      { id: 'nose', kind: 'head', p: [0, -0.004, 0.0328], radii: [0.0042], sphere: true, paint: 'nose' },
    ],
  },
  // the far level: the coat's volumes, the face (the eyes shine at night from far off), no digits
  far: ['chest', 'loin', 'belly', 'stripe', 'skull', 'muzzle', 'ringL', 'ringR', 'eyeL', 'eyeR', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'],
  // behaviour: weights and lengths (s) before the animal's tempo; 'defend' is followed by a freeze
  behaviour: [
    { id: 'climb', weight: 4, seconds: [9, 22] },
    { id: 'pause', weight: 2, seconds: [3, 7] },
    { id: 'groom', weight: 1.4, seconds: [6, 11] },
    { id: 'freeze', weight: 1, seconds: [3, 8] },
    { id: 'defend', weight: 0.6, seconds: [4, 7], after: 'freeze' },
  ],
  speed: 0.05,
  height: 0.22,
})

/** The behaviours a person or agent can cue, in the order of the controls. */
export const LORIS_CUES = Object.freeze(['freeze', 'defend', 'groom', 'climb'])
const LABELS = { climb: 'Climbing', walk: 'Walking', pause: 'Looking round', groom: 'Grooming', freeze: 'Frozen', defend: 'Arms over the head' }

const docs = new Map()
/** The near and far field documents of a substrate (built once: about 0.1 s in Node). */
export function lorisFields(substrate = 'branch') {
  if (!docs.has(substrate)) {
    const sim = createAnatomy(tetrapodBody(SLOW_LORIS, { substrate }))
    sim.settle(1)
    docs.set(substrate, { near: tetrapodField(SLOW_LORIS, sim), far: tetrapodField(SLOW_LORIS, sim, { far: true }) })
  }
  return docs.get(substrate)
}

/**
 * Not moved yet (2026-12-16: the solved stance measured 0.12 to 0.25 of the stride on the branch, docs/ground-contact-20261216.md).
 * The stance contact (anatomy.js body.contact.solve: a planted hand or foot holds on the branch, the limbs carry the
 * weight, the swing follows a planned path); false: the older penalty springs. Measured with
 * scripts/stance-contact.mjs loris (docs/ground-contact-20261216.md; skill whole-body, "Stance contact").
 */
export const LORIS_SOLVE = false
const withSolve = (body, solve) => (solve ? { ...body, contact: { ...body.contact, solve: solve === true ? {} : { ...solve, soft: solve.soft && { ...solve.soft } } } } : body)
/** A bare simulated loris (no routine), for measures: createAnatomy on the species table, settled. */
export function lorisSim({ seed = 1, substrate = 'branch', settle = 1.5, solve = LORIS_SOLVE } = {}) {
  const sim = createAnatomy(withSolve(tetrapodBody(SLOW_LORIS, { substrate, individual: individual(seed) }), solve))
  if (settle) sim.settle(settle)
  return sim
}

/**
 * One slow loris: its own body (per-animal stride, duty, speed, phase, tempo and handedness from seed), its
 * routine, and step(dt) that turns the behaviour into the anatomy's inputs. substrate: 'branch' or 'ground'.
 */
export function createLoris({ seed = 1, substrate = 'branch', settle = 1.5, start = null, solve = LORIS_SOLVE } = {}) {
  const ind = individual(seed)
  const body = withSolve(tetrapodBody(SLOW_LORIS, { substrate, individual: ind }), solve)
  const sim = createAnatomy(body)
  if (settle) sim.settle(settle)
  const routine = createRoutine(SLOW_LORIS.behaviour, ind, start)
  const shapes = tetrapodShapes(SLOW_LORIS)
  const state = { speed: 0, alert: 0, look: 0, label: LABELS.pause, behaviour: routine.current.id, distance: 0, pose: null, poseWeight: 0 }
  let held = null,
    heldFor = null,
    t = 0,
    look = 0
  const hand = ind.hand
  const neck = body.head.pitch
  function inputs(dt) {
    const b = routine.update(dt)
    t += dt
    const s = b.seed * 10
    const fadeIn = smooth(b.t, 0, 0.9),
      fadeOut = 1 - smooth(b.t, b.length - 0.9, b.length)
    let speed = 0,
      alert = 0,
      pose = null,
      weight = 0
    // the head wanders slowly; each animal has its own rhythm
    let wantLook = 0.3 * sin(0.37 * t * ind.tempo + s) + 0.12 * sin(1.21 * t + 2 * s)
    if (b.id === 'climb') {
      // slow and deliberate: the speed swells and ebbs, with short holds
      const swell = 0.7 + 0.3 * sin((2 * PI * b.t) / (7 * ind.tempo) + s)
      const hold = smooth(sin((2 * PI * b.t) / (11 * ind.tempo) + 3 * s), 0.82, 0.95)
      speed = SLOW_LORIS.speed * ind.speed * swell * (1 - hold) * fadeIn * fadeOut
    } else if (b.id === 'pause') {
      // a long slow look to one side and the other: the eyes catch the light as the head turns
      wantLook = 1.15 * sin((2 * PI * b.t) / (5.5 * ind.tempo) + s)
    } else if (b.id === 'groom') {
      // one hand to the face, the head down and turned to it, a slow licking rhythm
      const side = hand === 'L' ? 1 : -1
      weight = 0.9 * fadeIn * fadeOut
      pose = {
        ['fore' + hand + '0']: 1.85,
        ['fore' + hand + '1']: 1.9,
        ['fore' + hand + '2']: 0.5,
        neck: neck.rest - 0.45 + 0.06 * sin(t * 8.3 * ind.tempo),
      }
      wantLook = side * (0.75 + 0.1 * sin(t * 1.7))
    } else if (b.id === 'freeze') {
      // the angles it had when it froze, held by its reflexes: no gait, no look
      if (heldFor !== b) {
        held = Object.fromEntries(sim.joints.map((j) => [j.name, j.angle]))
        heldFor = b
      }
      pose = held
      weight = fadeOut
      wantLook = held.yaw
    } else if (b.id === 'defend') {
      // up on the hind feet, the arms raised over the head, the head pressed down between them
      alert = fadeIn * fadeOut
      pose = { neck: neck.lo + 0.1 }
      weight = alert
      wantLook = 0
    }
    look += (wantLook - look) * min(1, dt * 2)
    state.speed = speed
    state.alert = alert
    state.look = look
    state.pose = pose
    state.poseWeight = weight
    state.behaviour = b.id
    state.label = b.id === 'climb' && substrate === 'ground' ? LABELS.walk : LABELS[b.id]
    return state
  }
  return {
    seed,
    individual: ind,
    substrate,
    sim,
    routine,
    shapes,
    state,
    /** Advance the routine and the body by dt seconds. */
    step(dt) {
      if (!(dt > 0)) return state
      inputs(dt)
      state.distance += state.speed * dt
      sim.step(dt, state)
      updateGrip(sim, dt)
      return state
    },
    cue(id) {
      if (!SLOW_LORIS.behaviour.some((b) => b.id === id)) return false
      routine.cue(id)
      return true
    },
    channels: (out = {}) => tetrapodChannels(sim, out, shapes),
    signals: (out = {}) => tetrapodSignals(sim, out, { pelvis: [0, 0, -0.06], chest: [0, 0, 0.06] }),
  }
}
