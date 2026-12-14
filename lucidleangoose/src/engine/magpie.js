// One motion graph per committed composition. Only animated spans change.
// The render pass keeps a single global depth order across the result.
import { composeSplats, poseSplatInstance } from './splat-library.js'
import { createSplatPhysics } from './splat-physics.js'
import { Critter, SPLATS_PER_CRITTER, throwCritters } from './magpie/critters.js'
import { sampleTalkBurst } from './magpie/lam-visemes.js'
import { GhostStylizer } from './magpie/lam-ghost-stylize.js'
import { PoseBuffer } from './magpie/pose-buffer.js'
import { decodePose, encodePose, BLENDSHAPES } from './magpie/telemetry-codec.js'
import { qFromEuler } from './magpie/pose-math.js'
import { featherPortrait } from './magpie-scenes.js'
import { rigPerformer } from './magpie-rig.js'

export {
  magpieViews,
  magpieLibrary,
  createMagpieScene,
  jellyAsset,
  plantCrown,
} from './magpie-scenes.js'
export { importMagpieModel, CLIP_NAMES } from './magpie-rig.js'
export { makePose, encodePose, decodePose, BLENDSHAPES } from './magpie/telemetry-codec.js'

export const effects = ['ghost', 'dissolve', 'lag', 'particle', 'roundness', 'twinkle']
const step = 1 / 90
const tau = 2 * Math.PI
const clamp = (n) => Math.max(0, Math.min(1, n))
function studioCritter(instance) {
  const { asset, t, copy } = instance
  const c = new Critter(asset.seed, Math.max(1.93, Math.hypot(t.offset.x, t.offset.z)))
  const anchor = t.offset.toArray()
  c.r *= t.scale
  c.pos = anchor.slice()
  c.facing = -anchor[0] * 0.26 + 0.06
  c.env = { floorY: anchor[1] - c.r, gravity: 7.2 }
  c.local = [0, 0, 0]
  c.hopT = 0.1 + ((c.hopT + copy * 0.38) % 1.7)
  c.write = (out, jaw) => {
    const world = c.pos
    for (let i = 0; i < 3; i++) c.local[i] = (world[i] - anchor[i]) / t.scale
    c.pos = c.local
    c.r /= t.scale
    c.jaw = jaw
    c.build(out, 0)
    c.r *= t.scale
    c.pos = world
  }
  return c
}

function facePose(rig, out, t, rx, talk) {
  const blink = clamp(1 - Math.abs((t % 3.63) - 2.72) * 11)
  const morph = rx
    ? {}
    : { eyeBlinkLeft: blink, eyeBlinkRight: blink, browInnerUp: 0.14 + 0.11 * Math.cos(t * 3), ...talk }
  if (rx) BLENDSHAPES.forEach((name, i) => (morph[name] = rx.blend[i]))
  const head =
    rx?.quat ??
    qFromEuler(0.26 * Math.sin(t * 0.94), -0.075 * Math.sin(t * 1.52), 0.053 * Math.cos(t * 1.7))
  rig.pose({ bones: { head }, morph, at: rx?.pos }, out)
  featherPortrait(out, rig.heightM)
}
function flame(data, local, t) {
  for (let j = 0; j < data.length; j += 14) {
    const f = (data[j + 1] + t * (0.38 + 0.11 * data[j])) % 1
    const a = t * 1.68 + f * 1.6,
      r = 1 - f * 0.74
    const c = Math.cos(a) * r,
      s = Math.sin(a) * r
    local[j] = data[j] * c - data[j + 2] * s + 0.21 * Math.sin(t * 2 + f * 3) * f
    local[j + 1] = f * 1.9
    local[j + 2] = data[j] * s + data[j + 2] * c
    local[j + 13] = data[j + 13] * (1 - f) ** 2
  }
}

export function createMagpieMotion(doc, { instances, rest, library } = {}) {
  if (!rest || !instances) {
    instances = []
    rest = composeSplats(doc, instances)
  }
  const critters = [],
    channels = new Map(),
    animated = []
  let elapsed = 0,
    accumulator = 0,
    turns = 0,
    angle = 0,
    simulation,
    dropTime,
    pose = rest,
    output = rest
  const spoken = new Map()
  const chorus = instances.filter((i) => i.obj.motion === 'chorus').map((i) => i.index)
  // Bound the cost of pairwise contacts and ghost noise when a user scatters
  // thousands of copies. Detail over budget remains at its authored pose.
  let rigBudget = 95000
  for (const inst of instances) {
    const { asset, obj, t, copy, start, index } = inst
    if (obj.motion === 'still') continue
    const count = asset.data.length / 14
    const params = {}
    for (const key of effects) {
      const value = obj[key] ?? 0
      if (!Number.isFinite(value) || value < 0 || value > 1)
        throw new Error('Invalid ' + key + ' effect')
      params[key] = value
    }
    if (count > rigBudget || animated.length >= 512) continue
    const jelly =
      asset.rig === 'jelly' &&
      Number.isInteger(asset.seed) &&
      asset.seed >= 0 &&
      count === SPLATS_PER_CRITTER &&
      critters.length < 64
        ? studioCritter(inst)
        : null
    if (jelly) critters.push(jelly)
    const face = asset.rig === 'lam' ? library?.rigs.get(asset.face) : null
    const avatar = asset.rig === 'vrm' ? rigPerformer(asset, obj.clip) : null
    const ghost = effects.some((key) => params[key] > 0) ? new GhostStylizer(count) : null
    if (!jelly && !face && !avatar && !ghost && !['drift', 'flame'].includes(obj.motion)) continue
    rigBudget -= count
    const local = new Float32Array(asset.data)
    const scratch = inst.edits.length ? new Float32Array(local.length) : null
    const seed = obj.seed + copy * 1.42
    const phase = seed * 2.84
    const facet = chorus.indexOf(index)
    let wasActive = false
    animated.push((dt, active) => {
      const t0 = elapsed
      if (facet !== -1 && !active) {
        if (wasActive) pose.set(rest.subarray(start, start + local.length), start)
        wasActive = false
        return
      }
      wasActive = true
      const channel = channels.get(index)
      const rx = channel?.pose
      const speaking = spoken.get(index)
      const duration = speaking == null ? ((t0 + phase) % 8) - 4 : t0 - speaking
      const talk = sampleTalkBurst(duration, { seed })
      const jaw = rx?.blend[0] ?? talk.jawOpen ?? 0
      if (jelly) jelly.write(local, jaw)
      else if (face && face.lastCount === count) facePose(face, local, t0 + phase, rx, talk)
      else if (avatar) avatar(local, dt, rx, jaw)
      else local.set(asset.data)
      if (obj.motion === 'flame') flame(asset.data, local, t0)
      if (ghost) ghost.update(local, local, t0, params)
      poseSplatInstance(inst, local, pose, scratch)
      if (obj.motion === 'drift') {
        const x = 0.2 * Math.sin(t0 * 1.2 + phase),
          y = 0.17 * Math.sin(t0 * 2.3 + 3 * phase),
          z = 0.28 * Math.cos(t0 + phase)
        for (let j = start; j < start + local.length; j += 14) {
          pose[j] += x
          pose[j + 1] += y
          pose[j + 2] += z
          pose[j + 13] *= 0.77 + 0.23 * Math.cos(t0 * 3.1 + phase)
        }
      }
    })
    animated.at(-1).index = index
  }
  if (animated.length) pose = rest.slice()
  return {
    get data() {
      return output
    },
    get angle() {
      return angle
    },
    get moving() {
      return !!(simulation || animated.length)
    },
    get simulating() {
      return !!simulation
    },
    get critters() {
      return critters
    },
    get speaker() {
      return chorus[turns % chorus.length]
    },
    next() {
      if (chorus.length) turns++
    },
    talk(index = this.speaker ?? 0) {
      spoken.set(index, elapsed)
    },
    toss(power = 3.4) {
      if (!Number.isFinite(power) || power < 0 || power > 10) throw Error('Invalid gust power')
      throwCritters(critters, power)
      for (const c of critters) c.vel[1] = Math.min(5.8, c.vel[1] + 1.8)
    },
    pushPose(index, packet) {
      if (!doc.objects[index]) throw Error('Unknown actor')
      const bytes = packet instanceof ArrayBuffer ? packet : encodePose(packet)
      if (![32, 40, 52].includes(bytes.byteLength)) throw Error('Expected a Magpie pose packet')
      if (!channels.has(index)) channels.set(index, { buffer: new PoseBuffer() })
      const channel = channels.get(index)
      channel.buffer.push(decodePose(bytes))
      channel.last = elapsed
    },
    drop() {
      const next = createSplatPhysics(doc, rest)
      simulation?.dispose()
      simulation = next
      dropTime = elapsed
    },
    kick(index = 0) {
      simulation?.impulse([0.6, 4, 0.25], index)
    },
    stop() {
      simulation?.dispose()
      simulation = undefined
      output = pose
    },
    update(seconds) {
      if (!Number.isFinite(seconds) || seconds < 0) throw Error('Expected a positive time step')
      const dt = Math.min(seconds, 0.15)
      elapsed += dt
      if (chorus.length) angle += ((-turns * tau) / chorus.length - angle) * (1 - Math.exp(-6 * dt))
      for (const [index, channel] of channels) {
        if (elapsed - channel.last > 0.65) channels.delete(index)
        else channel.pose = channel.buffer.sample(dt * 1000)
      }
      accumulator += dt
      while (accumulator >= step) {
        for (const c of critters) {
          c.tick(step, critters, c.env)
          if (Math.abs(c.vel[1]) < 0.2) {
            const target = 0.16 - c.pos[0] * 0.34,
              delta = target - c.facing
            c.facing += Math.atan2(Math.sin(delta), Math.cos(delta)) * step * 3.7
          }
        }
        accumulator -= step
      }
      for (const fn of animated) fn(dt, fn.index === this.speaker)
      output = simulation ? simulation(elapsed - dropTime, pose) : pose
      return output
    },
    dispose() {
      simulation?.dispose()
      channels.clear()
    },
  }
}
