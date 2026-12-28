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

test('Orchard keeps the palm rooted at the wrist and lets the wrist settle between apples', async () => {
  await frames()
  const task = await pick(who, { anatomical: true })
  for (let k = 0; k < 6; k++) {
    task.start(k)
    const seed = task.trial.seed
    let count = 0, peak = 0, jump = 0, previous
    for (let i = 0; i < 520; i++) {
      task.advance(1 / 30)
      if (task.trial.seed !== seed) break
      assert.ok(!task.fallen)
      const links = task.links
      if (i % 15 === 0) {
        const palm = task.fingers[0][0].elements
        for (let j = 0; j < 3; j++) assert.equal(palm[12+j], links[48+j])
      }
      if (task.trial.phase !== 'rest' || ++count <= 48) continue
      // The dot product of the two long axes measures combined bend and deviation.
      const dot = [0,1,2].reduce((d, j) => d + links[40 + 3*j] * links[52 + 3*j], 0)
      const bend = Math.acos(Math.min(1, Math.max(-1, dot))) * 180 / Math.PI
      peak = Math.max(peak, bend)
      if (previous !== undefined) jump = Math.max(jump, Math.abs(bend - previous))
      previous = bend
    }
    assert.ok(count >= 75 && peak < 15 && jump < 3, JSON.stringify({ seed, count, peak, jump }))
  }
})
