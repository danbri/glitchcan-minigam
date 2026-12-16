// Run all pack cases, or pass --case SEED TURN SIM_SPEED PLANT for one trace.
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { observeSteps } from './observe-steps.mjs'
import { CASES, stanceSlip } from './fox-slip.mjs'

const size = 4
const dt = 1 / 60
const warm = 2
const seconds = 6

function support(limb) {
  return {
    phase: limb.phase,
    clearanceM: limb.end[1] - limb.radius - limb.support,
    contact: !!limb.contact,
    stanceOn: !!limb.stanceOn,
    candidates: limb.touchdowns ?? 0,
    normalImpulseNs: limb.contact ? limb.lam[1] : 0,
    normalForceN: limb.contact ? limb.force[1] : 0,
  }
}

export function foxLanding({ seed, turn, simSpeed, plant }, trace = true) {
  const repeats = []
  const frames = []
  const metrics = stanceSlip({
    size, seed, turn, simSpeed, dt, warm, seconds, opts: { plant },
    observe: {
      repeat: event => repeats.push(event),
      setup: trace ? fb => {
        let substeps = []
        observeSteps(fb.sim, () => substeps.push(fb.sim.limbs.map(support)))
        return frame => {
          frames[frame] = { duty: fb.body.gait.duty, substeps }
          substeps = []
        }
      } : undefined,
    },
  })
  return {
    seed, turnRadS: turn, simSpeedMS: simSpeed, worldSpeedMS: metrics.speed, plant,
    stances: metrics.stances,
    repeats: repeats.map(event => {
      if (!trace) return event
      const first = event.entries[0].frame
      const last = event.entries.at(-1).frame
      const supportFrames = frames.slice(first - 1, last + 1).map(({ duty, substeps }, i) => ({
        frame: first - 1 + i,
        duty,
        substeps: substeps.map((limbs, index) => ({ substep: index + 1, ...limbs[event.limb] })),
      }))
      return { ...event, supportFrames }
    }),
  }
}

function scan() {
  const runs = []
  for (const seed of [1, 2, 3, 4, 5, 6])
    for (const turn of [0, -0.8, 0.8])
      for (const { simSpeed } of CASES.filter(row => row.size === size))
        for (const plant of [false, true])
          runs.push(foxLanding({ seed, turn, simSpeed, plant }, false))
  return {
    runs: runs.length,
    stances: runs.reduce((n, run) => n + run.stances, 0),
    repeats: runs.reduce((n, run) => n + run.repeats.length, 0),
    cases: runs.filter(run => run.repeats.length),
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  let result
  if (args.length === 0) result = scan()
  else {
    const [flag, seed, turn, simSpeed, plant] = args
    if (flag !== '--case' || args.length !== 5 || ![seed, turn, simSpeed].every(v => Number.isFinite(Number(v))) ||
        !['true', 'false'].includes(plant)) {
      throw new Error('Use --case SEED TURN SIM_SPEED true|false')
    }
    result = foxLanding({ seed: Number(seed), turn: Number(turn), simSpeed: Number(simSpeed), plant: plant === 'true' })
  }
  console.log(JSON.stringify({ size, fps: 1 / dt, warmS: warm, sampleS: seconds, ...result }, null, 2))
}
