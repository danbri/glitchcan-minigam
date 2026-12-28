// Replay the first 24 consecutive bins from the live Unselected bins control.
// One solver, policy and scorer, including the automatically timed gust.
import { who } from './garments/figure-node.mjs'

const { controller, connect } = await import('../src/engine/ana/controller.js')
const { bin } = await import('../src/engine/ana/bin.js')
const runtime = await controller()
const t = connect(runtime, 'bin', await bin(who, { runtime, picnic: true }))
t.settings.find(s => s.id === 'challenge').set(true)
const next = t.actions.find(a => a.id === 'next')
const results = []
for (let i = 0; i < 24; ++i) {
  if (i) next.run()
  let gripped = false, cleared = false, fell = false
  const dt = Math.sqrt(who.len) / 30
  while (t.cleanup.tick < 210) {
    t.advance(dt)
    const state = t.cleanup
    if (!t.links.every(Number.isFinite)) throw Error('Invalid body in bin ' + (i + 1))
    gripped ||= state.held
    cleared ||= t.things.find(o => o.kind === 'stalk').at[1] > .67
    fell ||= t.fallen
  }
  const { carry, release, settled } = t.cleanup
  results.push({ bin: i + 1, gripped, cleared, carry, release, landed: settled >= 12 && !fell, fell })
}
console.table(results)
for (const k of ['gripped', 'cleared', 'carry', 'landed', 'fell']) {
  console.log(k, results.filter(row => row[k]).length, 'of', results.length)
}
