// node scripts/crumble-cues.mjs [other lucidleangoose checkout]
// Start on eight parts of a stride. Use the street actor's real challenge cue.
// Count ticks at the solver, including ticks with no support. Use the initial
// 60 Hz actor even when resuming from a held pose below eight screen pixels.
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {observeSteps, surfaceSpeed} from './crumble-contact.mjs'

const root = process.argv[2] ? pathToFileURL(resolve(process.argv[2]) + '/') : new URL('../', import.meta.url)
const {World} = await import(new URL('src/engine/world.js', root))
const {startCrumble} = await import(new URL('src/worlds/crumble.js', root))

function run(cueFrame, hiddenFrames, repeat) {
  const world = new World()
  try {
    startCrumble(world, undefined, undefined, {companion: false})
    const a = world.crumble, s = a.sim
    for (let i = 0; i < cueFrame; i++) world.step(1 / 60)
    if (!a.cue()) throw Error('First cue declined')
    const limbs = ['hindL', 'hindR', 'foreL', 'foreR'].map(name => s.limb(name))
    const [l, r, u, v] = limbs
    const loaded = limb => limb.contact && limb.force[1] > 0
    const m = {cueFrame, hiddenFrames, repeat, leftPhase: +l.phase.toFixed(3), ticks: 0,
      noSupport: 0, oneFoot: 0, bothFeet: 0, handPeakN: 0, footPeakN: 0, handMm: 0, footMm: 0, strikes: []}
    observeSteps(s, () => {
      m.ticks++
      if (!loaded(u) && !loaded(v)) {
        if (loaded(l) && loaded(r)) m.bothFeet++
        else if (loaded(l) || loaded(r)) m.oneFoot++
        else m.noSupport++
      }
      m.handPeakN = Math.max(m.handPeakN, u.force[1], v.force[1])
      m.footPeakN = Math.max(m.footPeakN, l.force[1], r.force[1])
      for (const limb of limbs) if (limb.sliding && limb.contact)
        m[limb.fore ? 'handMm' : 'footMm'] += 1000 * surfaceSpeed(limb, s.trunk, a.speed) / 720
    })
    const frames = repeat ? 480 : 360
    for (let i = 0; i < frames; i++) {
      a.pixels = i < hiddenFrames ? 5 : 500
      if (repeat && i === 117 && !a.cue()) throw Error('Second cue declined')
      const age = a.landing.age
      world.step(1 / 60)
      if (a.landing.heavy && a.landing.age < age) m.strikes.push({frame: i + 1, hand: a.landing.hand})
    }
    if (m.ticks !== (frames - hiddenFrames) * 12) throw Error('Unexpected number of body ticks')
    for (const k of ['handPeakN', 'footPeakN', 'handMm', 'footMm']) m[k] = Math.round(m[k])
    return m
  } finally {
    world.dispose()
  }
}

const rows = []
for (let frame = 0; frame < 120; frame += 15)
  for (const [hidden, repeat] of [[0, false], [0, true], [97, false]]) rows.push(run(frame, hidden, repeat))
console.log(JSON.stringify({hz: 60, solverHz: 720, rows}, null, 2))
