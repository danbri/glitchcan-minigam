// node scripts/ana-transfer.mjs [bin|pick|dance] [train]
// POLICY=file.pi evaluates a candidate from PPO. Use the same cases for
// both solvers. Instantiate per episode because d_new retains the last style.
import { readFileSync } from 'node:fs'
import { CROP } from '../src/engine/ana/crop.js'
import { gains } from '../src/engine/ana/transfer.js'

// REVIEW=1 emits a JSON record per 12-second trial. OFFSET selects fresh scene seeds.
const retain = process.argv[3] === 'train' && !!process.env.RETAIN
const review = !!process.env.REVIEW
const offset = Number(process.env.OFFSET ?? 0)
const train = process.argv[3] === 'train'
let rng = Number(process.env.SEED ?? 722)
const random = () => (rng = (Math.imul(1664525, rng) + 1013904223) >>> 0) / 4294967296

for (const task of ['bin', 'pick', 'dance']) {
  const dance = task === 'dance', pick = task === 'pick'
  if (process.argv[2] && process.argv[2] !== task) continue
  const dir = 'docs/studies/' + (dance ? 'dance' : 'rummage')
  const original = (dance ? 'dance' : pick ? 'orchard' : 'people') + '-policy.bin'
  for (const paths of train || process.env.POLICY ? [true] : [false, true]) {
    const url = dir + (dance ? '/dance' : '/ana') + (paths ? '-paths' : '') + '.wasm'
    const module = new WebAssembly.Module(readFileSync(url))
    const policy = readFileSync(process.env.POLICY || dir + '/' + (paths ? task + '-paths.bin' : original))
    function trial(seed, gain) {
      const w = new WebAssembly.Instance(module, {}).exports
      const prefix = dance ? 'd_' : 'bin_'
      const ptr = w[prefix+'room'](policy.length)
      new Uint8Array(w.memory.buffer, ptr, policy.length).set(policy)
      if (w[prefix+'learned']() === 0) throw Error('Policy incompatible')
      w[prefix+'who'](0)
      if (dance) {
        w.d_new(seed + offset)
        w.d_ears(24000)
        w.b_new(24000, Number(process.env.FAMILY ?? 0), seed + offset)
      } else if (pick) {
        w.bin_inner(1, 0, 0)
        w.bin_noise(Number(process.env.NOISE ?? 1))
        w.bin_tree(0, CROP[seed-1].seed + offset, CROP[seed-1].set, 1, 0)
      } else {
        w.bin_inner(0, -1, 0)
        w.bin_new(0, seed + offset, Number(process.env.RIM ?? 0.67), 1, Number(process.env.JUNK ?? 1), 0)
        w.bin_place(-2)
      }
      if (paths) gain.forEach((v, i) => w.path_gain(i, v))
      let jerk2 = 0, samples = 0, older, oldest
      let streak = 0, longest = 0, wonAt = null, retained = false, motion = null
      let grip = 0, win = 0, fall = 0, travel = 0, prev, min = Infinity
      for (let t = 0; t < (train && !dance ? (retain ? 250 : 190) : 360); t++) {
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
        if (prev) travel += Math.hypot(...wrist.map((v,j) => v-prev[j]))
        if (oldest) {
          for (let j = 0; j < 3; j++) jerk2 += ((wrist[j] - 3*prev[j] + 3*older[j] - oldest[j])*30**3)**2
          samples++
        }
        oldest = older; older = prev; prev = wrist
        if (t === 89) motion = { metres: travel, jerk: Math.sqrt(jerk2/samples) }
        if (!dance) {
          const palm = wrist.map((v,j) => v - 0.105*s[76+3*j])
          min = Math.min(min, Math.hypot(...palm.map((v,j) => v-s[290+j])))
          grip += s[3]
          streak = s[3] ? streak + 1 : 0
          longest = Math.max(longest, streak)
          if (s[1] && wonAt === null) wonAt = t
          if (wonAt !== null && t === wonAt + 60) retained = streak >= 61
          win ||= s[1]
        }
        if (s[dance ? 1 : 2]) { fall = t+1; break }
        if (win && !review && (!retain || t >= wonAt + 60)) break
      }
      // Search from standing. A transient touch cannot outrank sustained closure.
      if (train && (process.env.GRASP || retain) && !dance) {
        const holding = Math.min(longest,60)/60
        const quality = motion ? Math.min(1, motion.metres/0.8) - Math.min(2,motion.jerk/400) : -1
        return 6*win + 4*Number(retained) + 2*holding + 0.08*quality - 3*min - (fall ? 3 : 0)
      }
      if (train) return dance ? (fall ? fall/360 : 2) + 0.03*Math.min(9,travel)
        : 5*win + Math.min(grip,30)*0.08 - 4*min - (fall ? 2 : 0)
      if (review) {
        console.log(JSON.stringify({task,offset,seed,win,fall,longest,wonAt,retained,motion,travel,jerk:Math.sqrt(jerk2/samples)}))
        return
      }
      console.log(task, paths ? 'paths' : 'pairs', seed, { win, grip, fall, jerkRms: samples ? +Math.sqrt(jerk2/samples).toFixed(1) : null, wristMetres: +travel.toFixed(2) })
    }
    if (!train) {
      for (let seed = 1; seed <= (pick ? 6 : Number(process.env.CASES ?? 6)); seed++) trial(seed, process.env.INIT ? JSON.parse(process.env.INIT) : gains[task])
      continue
    }
    // Episodic search on the controller's ten output groups, separate from PPO.
    let best = process.env.INIT ? JSON.parse(process.env.INIT) : Array(10).fill(1)
    let score = -Infinity
    for (let n = 0; n < Number(process.env.ROUNDS || 100); n++) {
      const candidate = n ? best.map((v,i) => (process.env.GRASP || retain) && (i < 2 || i > 6) ? v : +Math.max(0.15, Math.min(1.9, v+(random()-0.5)*Number(process.env.WIDTH ?? (n<40 ? 0.5 : 0.2)))).toFixed(3)) : best
      const rewards = (retain ? [1,2,3,4,5,6] : [1,2,3]).map(seed => trial(seed,candidate))
      const total = rewards.reduce((a,b) => a+b)
      if (total > score) {
        score = total
        best = candidate
        console.log(n, total, JSON.stringify(rewards), JSON.stringify(best))
        if (dance && total > 6.65) break
      }
    }
  }
}
