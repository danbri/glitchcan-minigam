// Compare the skinned mesh, not just the collision proxy, to object 0.
import test from 'node:test'
import assert from 'node:assert/strict'
import { root, who } from '../scripts/garments/figure-node.mjs'
const { pick } = await import(new URL('src/engine/ana/pick.js', root))
const { clothesArrays } = await import(new URL('src/engine/ana/clothes-mesh.js', root))
const { matrices, frames, digits } = await import(new URL('docs/studies/rummage/figure.js', root))
const { BONES } = await import(new URL('docs/studies/rummage/twist.js?v=3', root))
const { handContact } = await import(new URL('src/engine/ana/hand-contact.js', root))

function clearance({ pos, bone, wt, n }, M, sphere) {
  const gap = [Infinity, Infinity]
  for (let i = 0; i < n; i++) {
    const b = bone[6*i] - BONES
    if (b < 1 || b >= 32 || b === 16) continue
    const side = b % 16 >= 13 ? 1 : 0
    let d = 0
    for (let k = 0; k < 3; k++) {
      let v = -sphere[k]
      for (let j = 6*i; j < 6*i+6 && wt[j]; j++) {
        const m = 12*bone[j] + 4*k
        v += wt[j] * (M[m]*pos[3*i] + M[m+1]*pos[3*i+1] + M[m+2]*pos[3*i+2] + M[m+3])
      }
      d += v*v
    }
    gap[side] = Math.min(gap[side], Math.sqrt(d) - sphere[12])
  }
  return gap
}

test('Orchard transfers a held apple to the visible grip without changing the solved motion', async () => {
  await frames()
  const task = await pick(who, { anatomical: true })
  task.start(0)
  const mesh = await clothesArrays(who, task.rest, false)
  assert.deepEqual(handContact(task.links, task.rest, [5,5,5], .04), digits(task.links, task.rest))
  let samples = 0
  for (let i = 0; i < 180; i++) {
    // At an exact tick the interpolated picture shows the previous sample.
    const { phase, state, tree } = task.trial
    task.advance(1/30)
    if (phase !== 'won' || !state[3] || tree[1]) continue
    const apple = state.slice(290,303), links = task.links.slice()
    const hands = task.fingers
    assert.deepEqual(task.links, links)
    assert.deepEqual(hands[1], digits(links, task.rest)[1])
    const before = clearance(mesh, matrices(links, task.rest, null, false, 0), apple)
    const after = clearance(mesh, matrices(links, task.rest, hands), apple)
    assert.ok(Math.abs(after[1]) < .003, 'thumb gap in metres ' + after[1])
    assert.ok(Math.abs(after[0]) < Math.abs(before[0]), 'finger overlap should decrease')
    if (++samples >= 30) break
  }
  assert.equal(samples, 30)
})

test('Orchard grip can release and the detached fruit falls under gravity', async () => {
  const task = await pick(who, { anatomical: true })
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
