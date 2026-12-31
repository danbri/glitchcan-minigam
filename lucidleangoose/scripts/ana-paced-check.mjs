// A continuous flow per condition in the shipping solver. Compare cue cuts
// using the same episode seeds, including timing misses and early falls.
import { who } from './garments/figure-node.mjs'
const { push } = await import('../src/engine/ana/push.js')

const sets = Number(process.argv[2] || 6)
const first = Number(process.argv[3] || 88000)
const quick = process.argv.includes('--quick')
for (let i = 0; i < sets; i++) {
  const seed = first + i
  for (const [load, cut] of [[0, 0], [0.35, 0], [1, 0], [0.35, 3], [0.35, 4], [0.35, 8], [0.35, 16]]) {
    const actor = await push(who, { walk: true, drill: 'paced', quick, seed, level: 4 })
    try {
      actor.settings.find(s => s.id === 'sleeves').set(load)
      actor.settings.find(s => s.id === 'cue').set(String(cut))
      const lifts = [], fromSecondCue = []
      let liftTicks = 0, crossed = false
      let passed = 0, reps = 0, missed = 0, minimum = Infinity, peak = 0
      for (let tick = 0; tick < 5400 && reps < 3; tick += 8) {
        const { name, phase, rise } = actor.lesson
        actor.advance(8 * Math.sqrt(who.len) / 240)
        if (actor.fallen) break
        const state = actor.lesson
        const a = actor.links
        if (!a.every(Number.isFinite)) throw Error('Non-finite body')
        const star = name === 'Star stretch', axis = star ? 2 : 0
        const reach = (wrist, shoulder) => a[12 * wrist + axis] - a[12 * shoulder + axis]
        const shorter = Math.min(reach(4, 2), reach(33, 8) * (star ? -1 : 1))
        peak = Math.max(peak, shorter)
        if (phase === 'Lift') {
          liftTicks += 8
          if (!crossed && shorter >= 0.35) {
            crossed = true
            lifts.push({ name, rise, timeTo35cm: liftTicks / 240 })
          }
        }
        if (state.reps > reps) {
          fromSecondCue.push({ name, travel5cm: state.lastResponse, reach35cm: state.lastReach })
          minimum = Math.min(minimum, peak)
          crossed = false
          liftTicks = 0
          peak = 0
          reps = state.reps
          passed = state.passed
          if (state.lastTimingError > 0.05) missed++
        }
      }
      console.log(JSON.stringify({ seed, load, quick, cut, passed, reps, missed, minimum, lifts, fromSecondCue, fell: actor.fallen }))
    } finally {
      actor.close()
    }
  }
}
