// A jellyfish: a boneless hydrostat that moves only by its ring muscle. The body is the physics section of
// its scene (public/wildlife/jellyfish.json, built by scripts/fields/jellyfish.mjs from jellyfishPhysics
// here): a bell of mesoglea (two surfaces kept at their volume, elastic recoil by shape matching), a
// coronal muscle that contracts in pulses, the cavity under the bell that ejects water as a jet, tentacles and
// oral arms that trail in the water. The field draws the bell as one smooth surface of revolution fitted to the
// solved points, the tentacles as curved sweeps and the arms as membrane ribbons (the skin); the gel finishes
// (materials.js jelly, gel, frill) are translucent and the actor is lit as a body in water (field-water.js).
// Solved on the GPU (xpbd-gpu.js) when a WebGPU field pass draws it, else on the CPU (SoftXpbd) at a lower
// resolution. Metres, kilograms, seconds; +Y up, the water's surface at y = 0. Design:
// docs/gpu-soft-physics-20261215.md, sections 6 and 12.
import { compileSoft, inspectSoft, SKIN } from '../../../lucid/core/physics/soft-model.js'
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
 * quadratic sweeps (a B-spline over every second of its nine points); each oral arm as a ribbon of membranes between its two edges.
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
    // two links per pair of triangles (7 membranes an arm), so two arms fit in one region of the field
    for (let i = 2; i <= L; i += 2) {
      skin.push({ shape: `arm${j}.${i}a`, kind: 'membrane', a: A(i - 2), b: A(i), c: F(i), r: [0.012] })
      if (i > 2) skin.push({ shape: `arm${j}.${i}b`, kind: 'membrane', a: A(i - 2), b: F(i), c: F(i - 2), r: [0.012] })
    }
  }
  return skin
}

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
    reading = false
  const follow = () => {
    reading = true
    since = 0
    runner.solver
      .read()
      .then(({ P }) => {
        const points = { model: gpuModel, get: (i, p) => ((p[0] = P[i * 4]), (p[1] = P[i * 4 + 1]), (p[2] = P[i * 4 + 2]), p) }
        jellyChannels(points, channels)
        channels.softReach = FOLLOW_REACH
        field.setChannels(channels)
      })
      .catch(() => {})
      .finally(() => (reading = false))
  }
  field.step = (dt) => {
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
  jellyChannels(cpu, channels)
  field.setChannels(channels)
  return field
}
