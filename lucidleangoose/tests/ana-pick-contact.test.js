import test from 'node:test'
import assert from 'node:assert/strict'
import { root, who } from '../scripts/garments/figure-node.mjs'
const { pick } = await import(new URL('src/engine/ana/pick.js', root))

// Keep the old release criterion visible while training catches up with
// the articulated grasp. No drawing code may repair a missed grasp.
test('Orchard grip can release and the detached fruit falls under gravity', { todo: 'Retrain Orchard for 68 tendons' }, async () => {
  const task = await pick(who)
  task.start(0)
  let held = false, released = false, lowest = Infinity, freeFall = false
  const heights = [], initialSeed = task.trial.seed
  for (let i = 0; i < 300; i++) {
    task.advance(1/30)
    const { seed, state, tree } = task.trial
    if (seed !== initialSeed) break
    if (tree[1]) continue
    if (state[3]) { held = true; heights.length = 0; continue }
    if (!held) continue
    released = true
    lowest = Math.min(lowest, state[291])
    heights.push(state[291])
    if (heights.length >= 3) {
      const [a,b,c] = heights.slice(-3)
      const acceleration = (c - 2*b + a) * 30**2
      if (c < b && Math.abs(acceleration + 9.81) < .1) freeFall = true
    }
  }
  assert.ok(held && released && freeFall && lowest < .05, JSON.stringify({ held, released, freeFall, lowest }))
})
