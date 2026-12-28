// Sample both physical hands through the shared actor, including ground impacts.
// A raised guard may intentionally close. Report each activity separately.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { who } from './garments/figure-node.mjs'

const degrees = 180 / Math.PI
for (const name of ['bin', 'pick', 'dance', 'run', 'box', 'fall']) {
  const drill = ['run', 'box', 'fall'].includes(name)
  const task = drill ? 'push' : name
  const fingerTrial =
    task === 'bin' && process.env.FINGER_POLICY
      ? {
          wasm: readFileSync(process.env.HAND_WASM),
          policy: readFileSync(process.env.FINGER_POLICY),
        }
      : undefined
  const t = await (
    await import('../src/engine/ana/' + task + '.js')
  )[task](who, { walk: drill, drill: name, fingerTrial })
  if (name === 'pick') t.start(0) // Fixed crop and sensory noise for paired checks.
  assert.ok(t.real && t.rest.length === 49)
  const hands = [0, 1].map(() => ({ maxBend: 0, nearStop: 0, fastPip: 0, thumbExtension: 0, effort: 0 }))
  let prev = null,
    down = 0
  const n = 180
  for (let i = 0; i < n; i++) {
    if (name === 'box' && i === 60) t.push(135, [1, 0])
    t.advance(1 / 30)
    if (t.fallen) down++
    const { joints, muscles } = t.handAnatomy((b) => t.links.slice(12 * b, 12 * b + 3))
    assert.equal(joints.length, 46)
    assert.equal(muscles.length, 68)
    const q = joints.map((j) => j.angle * degrees)
    assert.ok(q.every(Number.isFinite) && muscles.every((m) => Number.isFinite(m.activation)))
    hands.forEach((h, k) => {
      const off = k * 23
      h.maxBend = Math.max(h.maxBend, Math.abs(q[off + 1]))
      if (
        joints
          .slice(off + 1, off + 3)
          .some(({ angle, lo, hi }) => Math.abs(angle) > 0.85 * Math.abs(angle < 0 ? lo : hi))
      )
        h.nearStop += 1 / n
      if (q[off + 22] < -10) h.thumbExtension += 1 / n
      if (prev)
        for (const j of [5, 9, 13, 17])
          if (30 * Math.abs(Math.abs(q[off + j]) - Math.abs(prev[off + j])) > 193.5)
            h.fastPip += 1 / (4 * (n - 1))
      for (const m of muscles.slice(34 * k, 34 * k + 28)) h.effort += m.activation ** 2 / (28 * n)
    })
    prev = q
  }
  // Forearm guard and impact can intentionally load the fingers. Check
  // sustained high strain in each hand separately from these transients.
  for (const hand of hands) {
    assert.ok(hand.nearStop < 0.2, name + ' wrist spent at least 20% of the trial near a stop')
    if (name === 'dance' || name === 'run')
      assert.ok(hand.thumbExtension < 0.1, name + ' sustained thumb extension')
  }
  console.log(
    JSON.stringify({ name, frames: n, fallenFrames: down, right: hands[0], left: hands[1] }, (_, v) =>
      typeof v === 'number' ? +v.toFixed(4) : v,
    ),
  )
  t.close?.()
}
