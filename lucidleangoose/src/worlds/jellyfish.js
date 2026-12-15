// A jellyfish: a boneless hydrostat that moves only by its ring muscle. The body is the physics section of
// its scene (public/wildlife/jellyfish.json, built by scripts/fields/jellyfish.mjs from jellyfishPhysics
// here): a bell of mesoglea (two surfaces kept at their volume, elastic recoil by shape matching), a
// coronal muscle that contracts in pulses, the cavity under the bell that ejects water as a jet, tentacles and
// oral arms that trail in the water. The field draws the bell as membranes and the trailing parts as tapers,
// each primitive placed by the solved points (the skin). Solved on the GPU (xpbd-gpu.js) when a WebGPU field
// pass draws it, else on the CPU (SoftXpbd) at a lower resolution. Metres, kilograms, seconds; +Y up, the
// water's surface at y = 0. Design: docs/gpu-soft-physics-20261215.md, section 6.
import { compileSoft, inspectSoft } from '../../../lucid/core/physics/soft-model.js'
import { SoftXpbd } from '../engine/characters/xpbd.js'
import { softRunner } from '../engine/characters/soft-runner.js'
import { implicit } from '../engine/implicit.js'
import jellyDoc from '../../public/wildlife/jellyfish.json' with { type: 'json' }

/** The model section (physics.soft) of the jellyfish: a lion's-mane-sized bell, 2.4 m across. */
export function jellyfishPhysics() {
  const bell = {
    type: 'bell',
    id: 'bell',
    radius: 1.2,
    height: 0.9,
    thickness: 0.16,
    ringCompliance: 40,
    recoil: 2e-5,
    // GPU tier: 16 meridians, 4 rings, 8 links per trailing part; CPU tier: 8, 2 and 4. The skin uses
    // points that exist at both (the ids are fractions).
    resolution: { segments: 16, rings: 4, links: 8 },
    cpu: { segments: 8, rings: 2, links: 4 },
    muscle: { fmax: 30000, pulse: { hz: 0.6, duty: 0.4, phase: 0 }, steer: 0 },
    tentacles: { count: 8, length: 3, mass: 0.6, area: 0.03 },
    arms: { count: 4, length: 1.4, mass: 1.5, area: 0.08 },
    leash: 6,
    aperture: 0.15, // the velum narrows the jet to 15 % of the bell's disc
    deflect: 1, // full steer bends the jet 45 degrees
    origin: [0, -0.62, 0], // the crown just under the ceiling
  }
  return {
    tissues: { mesoglea: { density: 1006 } },
    // The engine's water is opaque, so the ceiling is 0.3 m above the surface: the buoyant bell pushes its
    // crown out of the water where it can be seen (a real one would stay just under it).
    medium: { gravity: [0, -9.81, 0], fluid: { density: 1010 }, surface: 0.3 },
    substeps: 4,
    activation: [0.08, 0.25],
    bodies: [bell],
    skin: jellySkin(),
  }
}

const S = 8,
  f4 = (x) => x.toFixed(4)
const ring = (layer, k, s) => `bell.${layer}${f4(k)}.${f4((((s % S) + S) % S) / S)}`
/** Skin: the exumbrella as 24 membranes, 8 tentacles and 4 oral arms as 4 tapers each. */
export function jellySkin() {
  const skin = []
  for (let s = 0; s < S; s++) {
    skin.push({ shape: `bellT${s}`, kind: 'membrane', a: 'bell.o0', b: ring('o', 0.5, s + 1), c: ring('o', 0.5, s), r: [0.07] })
    skin.push({ shape: `bellU${s}`, kind: 'membrane', a: ring('o', 0.5, s), b: ring('o', 0.5, s + 1), c: ring('o', 1, s + 1), r: [0.07] })
    skin.push({ shape: `bellV${s}`, kind: 'membrane', a: ring('o', 0.5, s), b: ring('o', 1, s + 1), c: ring('o', 1, s), r: [0.07] })
  }
  const chain = (label, root, count, r0, r1) => {
    for (let j = 0; j < count; j++) {
      let prev = root(j)
      for (let i = 1; i <= 4; i++) {
        const id = `bell.${label}${j}.${f4(i / 4)}`
        const t = (i - 1) / 4
        skin.push({ shape: `${label}${j}.${i}`, kind: 'taper', a: prev, b: id, r: [r0 + (r1 - r0) * t, r0 + (r1 - r0) * (t + 0.25)] })
        prev = id
      }
    }
  }
  chain('t', (j) => ring('o', 1, j), 8, 0.035, 0.01)
  chain('a', () => 'bell.i0', 4, 0.16, 0.05)
  return skin
}

/** Channels of every skinned primitive from a solver's points (the CPU path; the GPU writes the records). */
export function jellyChannels(cpu, out = {}) {
  const m = cpu.model
  const p = [0, 0, 0]
  const at = (i) => cpu.get(i, p).slice()
  for (const e of m.skin) {
    out[e.shape + '_a'] = at(e.a)
    out[e.shape + '_b'] = at(e.b)
    if (e.c != null) out[e.shape + '_c'] = at(e.c)
  }
  return out
}

/**
 * A jellyfish Object3D (a field actor) with step(dt). It starts with its crown at the ceiling. On the WebGPU
 * field pass the solver moves to the GPU; channels then stay where the CPU left them, and each primitive's
 * bounds grow by its reach (the leash and the body), so the proxies still cover it.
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
  field.step = (dt) => {
    if (mode === 'cpu') {
      cpu.step(dt)
      field.setChannels(jellyChannels(cpu, channels))
    } else runner.advance(dt)
  }
  field.sense = () => ({ mode, time_s: Math.round(cpu.time * 10) / 10 })
  field.disposeSoft = () => runner.dispose()
  /** The solved body for inspection (inspectSoft in soft-model.js); on the GPU path one readback, so async. */
  field.inspect = async () => inspectSoft(mode === 'gpu' ? gpuModel : cpu.model, mode === 'gpu' ? await runner.solver.read() : cpu)
  jellyChannels(cpu, channels)
  field.setChannels(channels)
  return field
}
