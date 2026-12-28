// node scripts/ana-transfer.mjs [bin|pick|dance] [train]
// POLICY=file.pi evaluates a candidate from PPO. Use the same cases for
// both solvers. Instantiate per episode because d_new retains the last style.
import { readFileSync } from 'node:fs'
import { beatMotion } from './ana-beat.mjs'
import { CROP } from '../src/engine/ana/crop.js'
import { gains } from '../src/engine/ana/transfer.js'

// REVIEW=1 emits a JSON record per 12-second trial. OFFSET selects fresh scene seeds.
const retain = process.argv[3] === 'train' && !!process.env.RETAIN
const sustain = retain && !!process.env.SUSTAIN
const review = !!process.env.REVIEW
const sceneOffset = Number(process.env.OFFSET ?? 0)
const train = process.argv[3] === 'train'
let rng = Number(process.env.SEED ?? 722)
const random = () => (rng = (Math.imul(1664525, rng) + 1013904223) >>> 0) / 4294967296

// Ana, standard hand (paths without the hands feature). Read the same
// grip site as Sim::grip instead of estimating it from wrist distance.
const gripSite = JSON.parse(readFileSync(new URL('../rummage/src/d3/body.rs', import.meta.url), 'utf8')
  .match(/pub const GRIP: V3 = (\[[^;]+\]);/)[1])

for (const task of ['bin', 'pick', 'dance']) {
  const dance = task === 'dance', pick = task === 'pick'
  if (process.argv[2] && process.argv[2] !== task) continue
  const dir = 'docs/studies/' + (dance ? 'dance' : 'rummage')
  const original = (dance ? 'dance' : pick ? 'orchard' : 'people') + '-policy.bin'
  for (const paths of train || process.env.POLICY ? [true] : [false, true]) {
    const url = dir + (dance ? '/dance' : '/ana') + (paths ? '-paths' : '') + '.wasm'
    const module = new WebAssembly.Module(readFileSync(url))
    const policy = readFileSync(process.env.POLICY || dir + '/' + (paths ? task + '-paths.bin' : original))
    // TOUCH searches endpoint gains on contact, leaving unloaded reach intact.
    // The Bin policy and its baseline gains must match in training and replay.
    const touch = task === 'bin' && paths && process.env.TOUCH === '1'
    // The short search missed a fall at tick 300. Recheck the whole window
    // for each contact candidate, including after a win or failed lift.
    const fullContact = touch && sustain && process.env.FULL_CONTACT === '1'
    const fluid = train && dance && !!process.env.FLUID
    const rhythmWeight = Number(process.env.RHYTHM ?? 0)
    const rangeGoal = Number(process.env.RANGE_GOAL ?? 0)
    function trial(seed, gain, offset = sceneOffset, noise = Number(process.env.NOISE ?? 1), family = Number(process.env.FAMILY ?? 0)) {
      const w = new WebAssembly.Instance(module, {}).exports
      const prefix = dance ? 'd_' : 'bin_'
      const ptr = w[prefix+'room'](policy.length)
      new Uint8Array(w.memory.buffer, ptr, policy.length).set(policy)
      if (w[prefix+'learned']() === 0) throw Error('Policy incompatible')
      w[prefix+'who'](0)
      if (dance) {
        w.d_new(seed + offset)
        w.d_ears(24000)
        w.b_new(24000, family, seed + offset)
      } else if (pick) {
        w.bin_inner(1, 0, 0)
        w.bin_noise(noise)
        w.bin_tree(0, CROP[seed-1].seed + offset, CROP[seed-1].set, 1, 0)
      } else {
        w.bin_inner(0, -1, 0)
        w.bin_new(0, seed + offset, Number(process.env.RIM ?? 0.67), 1, Number(process.env.JUNK ?? 1), 0)
        w.bin_place(-2)
      }
      let pressure = 0
      if (paths) (touch ? gains.bin : gain).forEach((v, i) => w.path_gain(i, v))
      const rhythm = dance && paths && (review || rhythmWeight) ? beatMotion() : null
      const centre = [0,0,0]
      let spread = 0, frames = 0, steps = 0
      let jerk2 = 0, samples = 0, older, oldest
      let peakBend = 0, bentTicks = 0
      let initialY, lift = 0, nearTicks = 0, streak = 0, longest = 0, wonAt = null, retained = false, motion = null
      let grip = 0, win = 0, fall = 0, travel = 0, prev, min = Infinity
      for (let t = 0; t < (train && !dance && !fullContact ? (retain ? (sustain ? 310 : 250) : 190) : 360); t++) {
        if (dance) {
          const x = w.b_play(800), y = w.d_in(800)
          new Float32Array(w.memory.buffer, y, 800).set(new Float32Array(w.memory.buffer, x, 800))
          w.d_hear(800)
          w.d_step(0)
        } else w.bin_step()
        const from = w[prefix+'state']()
        const s = new Float32Array(w.memory.buffer, from, dance ? 460 : 1040)
        if (!s[dance ? 3 : 7]) throw Error('Nonfinite body')
        if (paths) {
          const data = w.path_state()
          const values = new Float64Array(w.memory.buffer, data, 336)
          if (!values.every((v, i) => Number.isFinite(v) && (i >= 252 || v >= 0) && (i >= 84 || v <= 1))) throw Error('Invalid path state')
        }
        const wrist = s.slice(72, 75)
        if (review && t < 90) {
          // Longitudinal axes are the Y columns of the forearm and palm
          // rotation matrices. Axial twist alone should give zero bend.
          const dot = s[64]*s[76] + s[67]*s[79] + s[70]*s[82]
          const bend = Math.acos(Math.max(-1, Math.min(1, dot))) * 180 / Math.PI
          peakBend = Math.max(peakBend, bend)
          if (bend > 45) bentTicks++
        }
        if (dance) {
          // RMS displacement around the episode mean, relative to chest
          // position so translating the whole body cannot buy arm range.
          if (rhythm && t >= 90) rhythm.sample(w.b_truth(0), [0,1,2].map(j => wrist[j] - s[36+j]), !!w.b_truth(3))
          steps = s[14]
          frames++
          for (let j = 0; j < 3; j++) {
            const x = wrist[j] - s[36+j]
            const delta = x - centre[j]
            centre[j] += delta / frames
            spread += delta * (x - centre[j])
          }
        }
        if (prev) travel += Math.hypot(...wrist.map((v,j) => v-prev[j]))
        if (oldest) {
          for (let j = 0; j < 3; j++) jerk2 += ((wrist[j] - 3*prev[j] + 3*older[j] - oldest[j])*30**3)**2
          samples++
        }
        oldest = older; older = prev; prev = wrist
        if (t === 89) motion = { metres: travel, jerk: Math.sqrt(jerk2/samples),
          ...(review ? { peakBend, secondsOver45: bentTicks / 30 } : {}) }
        if (!dance) {
          if (touch) {
            // Same seven cutaneous inputs as task.rs. Filter over several
            // frames and modulate elbow through thumb on the next step.
            const load = Math.min(1, Math.max(...s.subarray(818,825)))
            pressure += (load - pressure) * (load > pressure ? 0.35 : 0.12)
            for (let i = 2; i <= 6; i++) {
              const base = gains.bin[i]
              w.path_gain(i, base + pressure * (gain[i] - base))
            }
          }
          initialY ??= s[291]
          if (s[3]) lift = Math.max(lift, s[291] - initialY)
          const palm = wrist.map((v,j) => v + gripSite.reduce((a,x,i) => a+x*s[75+3*j+i],0))
          const distance = Math.hypot(...palm.map((v,j) => v-s[290+j]))
          min = Math.min(min, distance)
          if (distance < 0.12) nearTicks++
          grip += s[3]
          streak = s[3] ? streak + 1 : 0
          longest = Math.max(longest, streak)
          if (s[1] && wonAt === null) wonAt = t
          if (wonAt !== null && t === wonAt + 60) retained = streak >= 61
          win ||= s[1]
        }
        if (s[dance ? 1 : 2]) { fall = t+1; break }
        if (!fullContact && sustain && !win && t === 249) break
        if (!fullContact && win && !review && (!retain || t >= wonAt + 60)) break
      }
      // Search from standing. A transient touch cannot outrank sustained closure.
      if (train && (process.env.GRASP || retain) && !dance) {
        if (fullContact && fall) return -20
        const holding = Math.min(longest,60)/60
        const quality = motion ? Math.min(1, motion.metres/0.8) - Math.min(2,motion.jerk/400) : -1
        if (sustain) {
          // Allow 60 ticks to verify even a late win. Cap proximity credit
          // after half a second so hovering cannot substitute for gripping.
          const reach = pick ? 0 : 0.25*Math.min(1,nearTicks/15) + Math.min(1,lift/0.1)
          // Keep a real grip more valuable than many near misses.
          const closure = touch && longest ? 1 + 3*holding : 0
          return 10*Number(retained) + win + 2*holding + reach + closure + 0.12*quality - 2*min - (fall ? 5 : 0)
        }
        return 6*win + 4*Number(retained) + 2*holding + 0.08*quality - 3*min - (fall ? 3 : 0)
      }
      const radius = dance ? Math.sqrt(spread / frames) : 0
      if (fluid) {
        if (fall) return -2 + fall/360
        // Saturate near app extent. Penalize jerk per metre so freezing cannot win.
        const extent = Math.min(1, travel/8.9) + Math.min(1, motion.metres/1.82)
        const roughness = Math.sqrt(jerk2/samples) / Math.max(1, travel)
        const timing = rhythm ? Math.tanh(rhythm.result().excess / .6) : 0
        return extent + rhythmWeight * timing + (rangeGoal > 0 ? Math.min(1,radius/rangeGoal) : 0) - 0.5*Math.min(2, roughness/17)
      }
      if (train) return dance ? (fall ? fall/360 : 2) + 0.03*Math.min(9,travel)
        : 5*win + Math.min(grip,30)*0.08 - 4*min - (fall ? 2 : 0)
      if (review) {
        console.log(JSON.stringify({task,offset,seed,win,fall,...(dance ? {radius,steps,...rhythm?.result()} : {min,nearTicks,lift}),longest,wonAt,retained,motion,travel,jerk:Math.sqrt(jerk2/samples)}))
        return
      }
      console.log(task, paths ? 'paths' : 'pairs', seed, { win, grip, fall, jerkRms: samples ? +Math.sqrt(jerk2/samples).toFixed(1) : null, wristMetres: +travel.toFixed(2) })
    }
    if (!train) {
      for (let seed = 1; seed <= (pick ? 6 : Number(process.env.CASES ?? 6)); seed++) trial(seed, process.env.INIT ? JSON.parse(process.env.INIT) : gains[task])
      continue
    }
    // Episodic search on the controller's ten output groups, separate from PPO.
    let best = process.env.INIT ? JSON.parse(process.env.INIT) : touch ? gains.bin : Array(10).fill(1)
    let score = -Infinity
    const firstGroup = !touch && process.env.REACH && task === 'bin' ? 0 : 2
    const fixed = i => fluid ? i === 8 : (process.env.GRASP || retain) && (i < firstGroup || i > 6)
    for (let n = 0; n < Number(process.env.ROUNDS || 100); n++) {
      const candidate = n ? best.map((v,i) => fixed(i) ? v : +Math.max(0.15, Math.min(1.9, v+(random()-0.5)*Number(process.env.WIDTH ?? (n<40 ? 0.5 : 0.2)))).toFixed(3)) : best
      const rewards = (retain ? [1,2,3,4,5,6] : [1,2,3]).map(seed => trial(seed,candidate))
      // Keep practice scenes fixed across candidates and separate from review offsets.
      if (fluid || retain && process.env.MIXED) {
        for (const seed of [1, 3, 6]) rewards.push(trial(seed, candidate, 405, 311, 1))
      }
      const total = rewards.reduce((a,b) => a+b)
      if (total > score) {
        score = total
        best = candidate
        console.log(n, total, JSON.stringify(rewards), JSON.stringify(best))
        if (dance && !fluid && total > 6.65) break
      }
    }
  }
}
