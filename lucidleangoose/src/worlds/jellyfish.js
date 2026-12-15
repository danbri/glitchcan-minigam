// A jellyfish: a boneless hydrostat that moves only by its ring muscle. The body is the physics section of
// its scene (public/wildlife/jellyfish.json, built by scripts/fields/jellyfish.mjs from jellyfishPhysics
// here): a bell of mesoglea (two surfaces kept at their volume, elastic recoil by shape matching), a
// coronal muscle that contracts in pulses, the cavity under the bell that ejects water as a jet, tentacles and
// oral arms that trail in the water. The field draws the bell as one smooth surface of revolution fitted to the
// solved points, the tentacles as curved sweeps and the arms as thick frilled ribbons (a spine of sweeps and a
// ruffled curtain of membranes: the skin); the gel finishes
// (materials.js jelly, gel, frill) are translucent and the actor is lit as a body in water (field-water.js).
// Solved on the GPU (xpbd-gpu.js) when a WebGPU field pass draws it, else on the CPU (SoftXpbd) at a lower
// resolution. Metres, kilograms, seconds; +Y up, the water's surface at y = 0. Design:
// docs/gpu-soft-physics-20261215.md, sections 6 and 12.
import { compileSoft, inspectSoft, signedVolume, CON_U, CON_F, SKIN, SOFT } from '../../../lucid/core/physics/soft-model.js'
import { boneOf, hingeOf, rigState, sub, len, lerp3 } from '../engine/characters/anatomy-rig.js'
import { SoftXpbd } from '../engine/characters/xpbd.js'
import { softRunner } from '../engine/characters/soft-runner.js'
import { implicit } from '../engine/implicit.js'
import jellyDoc from '../../public/wildlife/jellyfish.json' with { type: 'json' }

/**
 * The model section (physics.soft) of the jellyfish. Reference species: the compass jellyfish (Chrysaora
 * hysoscella, UK coasts): a saucer bell with 32 lappets, 24 tentacles in 8 groups of 3, four long frilled oral
 * arms. Scaled up: this bell is 2.4 m across (a real one is 0.15 to 0.3 m), so it reads at 12 m in the dock.
 */
export function jellyfishPhysics() {
  const bell = {
    type: 'bell',
    id: 'bell',
    radius: 1.2,
    height: 0.75,
    thickness: 0.16,
    ringCompliance: 40,
    recoil: 2e-5,
    // GPU tier: 16 meridians, 4 rings, 8 links per trailing part; CPU tier 16, 2 and 4. The skin names points by
    // fractions and reads only every second point of a trailing part (0.25, 0.5, 0.75, 1), so it fits both; the
    // bell is drawn smooth (a fitted surface of revolution), so its resolution only changes the physics.
    resolution: { segments: 16, rings: 4, links: 8 },
    cpu: { segments: 16, rings: 2, links: 4 },
    muscle: { fmax: 36000, pulse: { hz: 0.6, duty: 0.4, phase: 0 }, steer: 0 },
    tentacles: { groups: 8, perGroup: 3, length: 3, spread: 0.4, mass: 0.2, area: 0.012, curl: 0.3 },
    arms: { count: 4, length: 2.2, width: [0.1, 0.34], frill: 1.3, mass: 1.5, area: 0.12, spread: 0.3 },
    leash: 6,
    aperture: 0.15, // the velum narrows the jet to 15 % of the bell's disc
    deflect: 1, // full steer bends the jet 45 degrees
    origin: [0, -1.1, 0], // the crown 0.35 m under the surface
  }
  return {
    // tentacles and arms near neutral buoyancy (as real ones are), so they curl and drift and do not hang
    tissues: { mesoglea: { density: 1006 }, tentacle: { density: 1014 } },
    // Water to y = 0 (the dock's surface): the buoyant bell rises until its crown meets the surface.
    medium: { gravity: [0, -9.81, 0], fluid: { density: 1010 }, surface: -0.08 },
    substeps: 4,
    activation: [0.08, 0.25],
    bodies: [bell],
    skin: jellySkin(),
  }
}

const S = 16,
  L = 8,
  f4 = (x) => x.toFixed(4)
const margin = (s) => `bell.o1.0000.${f4((((s % S) + S) % S) / S)}`
/**
 * Skin: the bell as one surface of revolution fitted to its apex and three margin points; each tentacle as three
 * quadratic sweeps (a B-spline over every second of its nine points); each oral arm as a spine of three sweeps and a
 * ruffled curtain of membranes between its two edges.
 */
export function jellySkin() {
  const skin = [{ shape: 'bell', kind: 'bell', a: 'bell.o0', b: margin(0), c: margin(S / 4), d: margin(S / 2) }]
  for (let j = 0; j < 24; j++) {
    const g = Math.floor(j / 3)
    const at = (i) => (i === 0 ? margin((g * S) / 8) : `bell.t${j}.${f4(i / L)}`)
    // a quadratic B-spline over every second point: three pieces with one tangent where they join
    for (let k = 0; k < 3; k++)
      skin.push({ shape: `t${j}.${k}`, kind: 'sweep', a: at(2 * k), b: at(2 * k + 2), c: at(2 * k + 4), ends: [k ? 0.5 : 0, k < 2 ? 0.5 : 0] })
  }
  for (let j = 0; j < 4; j++) {
    const A = (i) => (i === 0 ? 'bell.i0' : `bell.a${j}.${f4(i / L)}`),
      F = (i) => (i === 0 ? 'bell.i0' : `bell.f${j}.${f4(i / L)}`)
    // the arm's thick spine: a quadratic B-spline over its axis (every second point, as the tentacles)
    for (let k = 0; k < 3; k++)
      skin.push({ shape: `arm${j}.s${k}`, kind: 'sweep', a: A(2 * k), b: A(2 * k + 2), c: A(2 * k + 4), ends: [k ? 0.5 : 0, k < 2 ? 0.5 : 0] })
    // the curtain: two ruffled panels a quarter of the arm long (the field script gives them their ruffle). Each
    // panel's a-b edge lies on the spine (a) or on the frill edge (b), so the ruffle (zero on the spine, full on
    // the edge, zero at every rung A(i)-F(i)) is continuous across the strip.
    for (let i = 2; i <= L; i += 2) {
      skin.push({ shape: `arm${j}.${i}a`, kind: 'membrane', a: A(i - 2), b: A(i), c: F(i), r: [ARM_SHEET] })
      if (i > 2) skin.push({ shape: `arm${j}.${i}b`, kind: 'membrane', a: F(i - 2), b: F(i), c: A(i - 2), r: [ARM_SHEET] })
    }
  }
  return skin
}
/** Half thickness of an oral arm's curtain (m), and its ruffle: amplitude (m) and folds a quarter of the arm. */
export const ARM_SHEET = 0.012
export const ARM_RUFFLE = Object.freeze({ amplitude: 0.08, folds: 5 })

/** Channels of every skinned primitive from a solver's points (the CPU path; the GPU writes the records). */
export function jellyChannels(cpu, out = {}) {
  const m = cpu.model
  const p = [0, 0, 0]
  const at = (i) => cpu.get(i, p).slice()
  const mix = (x, y, w) => x.map((v, k) => v + (y[k] - v) * w)
  for (const e of m.skin) {
    const b = at(e.b)
    out[e.shape + '_b'] = b
    // a sweep's ends pulled toward its control (as the GPU skinner does, xpbd-gpu.js)
    const sweep = e.kind === SKIN.sweep
    out[e.shape + '_a'] = sweep ? mix(at(e.a), b, e.r[0]) : at(e.a)
    if (e.c != null) out[e.shape + '_c'] = sweep ? mix(at(e.c), b, e.r[1]) : at(e.c)
    if (e.d != null) out[e.shape + '_d'] = at(e.d)
  }
  return out
}

// GPU path: how often (s) the points come back to move the channels, and the reach that then covers the
// travel and swing between two readbacks (a share of the field's REACH, 10 m: 1.5 m).
const FOLLOW_S = 0.5,
  FOLLOW_REACH = 0.15

/**
 * A jellyfish Object3D (a field actor) with step(dt). It starts with its crown at the ceiling. On the WebGPU
 * field pass the solver moves to the GPU; each primitive's bounds then grow by the full reach (the leash and the
 * body) until the first readback; after it, twice a second the points come back (one readback in flight), the
 * channels move to them and the reach shrinks to FOLLOW_REACH, so the proxies stay tight round the body.
 */
export function createJellyfish(doc = jellyDoc) {
  const cpu = new SoftXpbd(compileSoft(doc.physics.soft, { tier: 'cpu' }))
  const gpuModel = compileSoft(doc.physics.soft, { tier: 'gpu' })
  const field = implicit(doc)
  const channels = { softReach: 0 }
  let mode = 'cpu'
  const runner = softRunner(cpu, {
    gpuModel,
    onMode(m) {
      mode = m
      channels.softReach = 1
      field.setChannels(channels)
    },
  })
  runner.attach(field.program)
  field.name = 'Jellyfish'
  field.userData.soft = runner
  let since = 0,
    reading = false,
    last = null,
    time = 0
  const follow = () => {
    reading = true
    since = 0
    runner.solver
      .read()
      .then((state) => {
        last = state
        const { P } = state
        const points = { model: gpuModel, get: (i, p) => ((p[0] = P[i * 4]), (p[1] = P[i * 4 + 1]), (p[2] = P[i * 4 + 2]), p) }
        jellyChannels(points, channels)
        channels.softReach = FOLLOW_REACH
        field.setChannels(channels)
      })
      .catch(() => {})
      .finally(() => (reading = false))
  }
  field.step = (dt) => {
    time += dt
    if (mode === 'cpu') {
      cpu.step(dt)
      field.setChannels(jellyChannels(cpu, channels))
      return
    }
    runner.advance(dt)
    since += dt
    if (!reading && since >= FOLLOW_S && runner.solver) follow()
  }
  field.sense = () => ({ mode, time_s: Math.round(cpu.time * 10) / 10 })
  field.disposeSoft = () => runner.dispose()
  /** The solved body for inspection (inspectSoft in soft-model.js); on the GPU path one readback, so async. */
  field.inspect = async () => inspectSoft(mode === 'gpu' ? gpuModel : cpu.model, mode === 'gpu' ? await runner.solver.read() : cpu)
  /** The anatomy panel's state (jellyAnatomy), now: on the GPU path from the last readback (no stall), read once
   * a readback (the GPU tier's 386 points cost a few ms to read; the readback changes twice a second). */
  let held = null,
    heldFrom = null
  field.anatomy = () => {
    if (mode !== 'gpu') return jellyAnatomy(cpu.model, cpu, { soft: 'cpu', time })
    const from = last ?? cpu
    if (from !== heldFrom) {
      held = last ? jellyAnatomy(gpuModel, last, { soft: 'gpu', time }) : jellyAnatomy(cpu.model, cpu, { soft: 'gpu', time })
      heldFrom = from
    }
    return held
  }
  jellyChannels(cpu, channels)
  field.setChannels(channels)
  return field
}

// ---- anatomy (the anatomy panel and get_anatomy; docs/anatomy-panel-20261215.md, "More characters")

/** The panel's names of the layers for a jellyfish: it has no bones and no tendons. */
export const JELLY_LABELS = Object.freeze({ bones: 'Chains', fat: 'Mesoglea', muscles: 'Ring muscle', joints: 'Sockets' })
const ringName = (id) => {
  const m = /^bell\.m(\d+)\.(\d+)$/.exec(id)
  return m ? `Ring muscle, ring ${m[1]}, segment ${m[2]}` : id
}
/**
 * The jellyfish's anatomy as data, from its soft model and a solver state { P, M, B } (the CPU solver, or a GPU
 * readback): the coronal ring muscle (each segment's activation, force, length and direction of contraction),
 * the mesoglea (its shape-matching sectors: how far each is bent from its rest shape), the volume constraints
 * (the mesoglea's volume and the water in the cavity, rest and now), the chains of the tentacles and the oral
 * arms (links), and the sockets of the tentacle roots (bend against the cone limit). Metres, the jellyfish's frame.
 */
export function jellyAnatomy(model, state, { soft = 'cpu', time = 0, name = 'Jellyfish', id = 'jellyfish' } = {}) {
  const P = state.P
  const pt = (i) => [P[i * 4], P[i * 4 + 1], P[i * 4 + 2]]
  const rest = (i) => [model.pos[i * 4], model.pos[i * 4 + 1], model.pos[i * 4 + 2]]
  const idx = (pid) => model.index.get(pid)
  const live = inspectSoft(model, state)
  const W = CON_U + CON_F
  const meso = model.tissues?.mesoglea?.density ?? 1006,
    tissue = model.tissues?.tentacle?.density ?? 1014
  // ring muscle segments: origin a, insertion b; contraction pulls b toward a along the ring
  const fmaxOf = new Map()
  const volumes = [],
    fat = []
  for (let c = 0; c < model.count; c++) {
    const u = model.conU.subarray(c * W, c * W + CON_U),
      f = model.conF.subarray(c * W + CON_U, (c + 1) * W)
    if (u[0] === SOFT.MUSCLE) fmaxOf.set(model.muscles[u[6]].name, f[0])
    else if (u[0] === SOFT.VOLUME) {
      const tris = model.tris.slice(u[6], u[6] + u[7])
      const now = signedVolume(tris, pt)
      let centre = [0, 0, 0]
      for (let i = u[1]; i < u[1] + u[2]; i++) centre = lerp3(centre, pt(i), 1 / (i - u[1] + 1))
      volumes.push({ id: 'volume.mesoglea', kind: 'volume', name: 'Mesoglea volume', at: centre.map((x) => +x.toFixed(4)), rest_volume: +f[0].toFixed(4), volume: +now.toFixed(4), ratio: +(now / f[0]).toFixed(4), compliance: f[1], density: meso })
    } else if (u[0] === SOFT.CLUSTER) {
      // a shape-matching sector of the bell: its points now, against their rest offsets round the centre
      const list = model.members.slice(u[6], u[6] + u[7])
      let com = [0, 0, 0]
      list.forEach((m, k) => (com = lerp3(com, pt(m[3]), 1 / (k + 1))))
      let strain = 0,
        size = 0
      const spread = [0, 0, 0]
      for (const m of list) {
        const d = sub(pt(m[3]), com)
        strain += Math.abs(len(d) - len(m)) / list.length
        size += len(m) / list.length
        for (let k = 0; k < 3; k++) spread[k] += (d[k] * d[k]) / list.length
      }
      const radii = spread.map((v) => +Math.max(0.05, Math.sqrt(v)).toFixed(3))
      const mass = list.reduce((s, m) => s + model.mass[m[3]], 0)
      const k = fat.length
      fat.push({ id: 'mesoglea.' + k, kind: 'fat', name: `Mesoglea, sector ${k + 1} of ${model.clusters.length}`, home: com.map((x) => +x.toFixed(4)), at: com.map((x) => +x.toFixed(4)), radii, displacement: null, lag: +strain.toFixed(4), lag_share: +(strain / Math.max(size, 1e-6)).toFixed(4), mass: +mass.toFixed(1), density: meso })
    }
  }
  for (const b of live.bodies)
    volumes.push({ id: 'volume.cavity', kind: 'volume', name: 'Cavity water (the jet)', at: b.centroid.map((x) => +x.toFixed(4)), rest_volume: +b.rest.toFixed(4), volume: +b.volume.toFixed(4), ratio: +(b.volume / b.rest).toFixed(4), compliance: null, density: model.medium?.fluid?.density ?? 1010 })
  const muscles = live.muscles.map((m) => {
    const fmax = fmaxOf.get(m.id) ?? 1
    const belly = lerp3(m.a, m.b, 0.5)
    return {
      id: m.id,
      kind: 'muscle',
      name: ringName(m.id),
      joint: 'bell',
      drawn: true,
      activation: +m.activation.toFixed(4),
      command: +m.activation.toFixed(4),
      force: +(+m.force).toPrecision(5),
      fmax,
      force_share: +(m.force / fmax).toFixed(4),
      length: +m.length.toFixed(4),
      rest_length: +m.rest.toFixed(4),
      length_ratio: +(m.length / m.rest).toFixed(4),
      fibre_ratio: +(m.length / m.rest).toFixed(4),
      density: 1060,
      origin: m.a.map((x) => +x.toFixed(4)),
      insertion: m.b.map((x) => +x.toFixed(4)),
      belly: belly.map((x) => +x.toFixed(4)),
      direction: m.direction.map((x) => +x.toFixed(4)),
      span: +m.length.toFixed(4),
      radius: 0.05,
      thick: 0.05,
      mass: +(1060 * Math.PI * 0.05 * 0.05 * m.length * 0.25).toFixed(2),
      drive: m.drive,
    }
  })
  // chains: each tentacle and each oral arm's axis as links between every second point (both tiers have them)
  const bones = []
  const S = 16
  const margin = (s) => `bell.o1.0000.${(s / S).toFixed(4)}`
  const chain = (prefix, label, root, r0, r1, count) => {
    for (let j = 0; j < count; j++) {
      let a = root(j)
      for (let q = 1; q <= 4; q++) {
        const b = `bell.${prefix}${j}.${(q / 4).toFixed(4)}`
        if (idx(a) == null || idx(b) == null) break
        const bone = boneOf(`${prefix}${j}.${q}`, `${label} ${j + 1}, link ${q}`, pt(idx(a)), pt(idx(b)), r0 + ((r1 - r0) * (q - 1)) / 4, r0 + ((r1 - r0) * q) / 4, prefix === 'a' ? meso : tissue)
        bone.rest_length = +len(sub(rest(idx(b)), rest(idx(a)))).toFixed(4)
        bones.push(bone)
        a = b
      }
    }
  }
  chain('t', 'Tentacle', (j) => margin((Math.floor(j / 3) * S) / 8), 0.016, 0.006, 24)
  chain('a', 'Oral arm', () => 'bell.i0', 0.03, 0.012, 4)
  // sockets of the tentacle roots: the bend of the first link from the margin's line, against its cone
  const joints = live.sockets.map((s) => {
    const [a, b, c] = s.bones.map((pid) => pt(idx(pid)))
    const [ra, rb, rc] = s.bones.map((pid) => rest(idx(pid)))
    const parent = sub(b, a),
      child = sub(c, b)
    const cone = (s.limits.cone ?? Math.PI) * (180 / Math.PI)
    const j = hingeOf({ id: s.id, name: 'Tentacle root ' + (+/^bell\.t(\d+)/.exec(s.id)?.[1] + 1), at: b, parent, child, lo: -cone, hi: cone, reach: 0.5 * len(child), socket: s.joint })
    // the rest bend about the same axis
    const r = hingeOf({ id: s.id, name: '', at: rb, parent: sub(rb, ra), child: sub(rc, rb), axis: j.axis, lo: 0, hi: 0 })
    j.rest = r.angle
    j.flex = +s.flex.toFixed(4)
    j.out = +s.out.toFixed(4)
    return j
  })
  return rigState({
    id,
    name,
    height: 2.4,
    time,
    soft,
    bones,
    joints,
    muscles,
    fat,
    volumes,
    labels: JELLY_LABELS,
    layers: ['bones', 'fat', 'muscles', 'joints'],
    frame: 'the jellyfish: metres, +Y up, the water surface at y = 0 of the anchor',
    note: soft === 'gpu' ? 'Solved on the GPU: these values are from the last readback (twice a second), up to 0.5 s old.' : null,
    extra: { pulse_hz: model.muscles[0]?.hz ?? null, duty: model.muscles[0]?.duty ?? null, volumes: volumes.map(({ id, rest_volume, volume, ratio }) => ({ id, rest_volume, volume, ratio })) },
  })
}
