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

// Compare the six standard apples with fixed sensory noise. Count the
// index-only posture as a diagnostic, never a task reward or a pose target.
if (process.argv.includes('--crop')) {
  const { CROP } = await import('../src/engine/ana/crop.js')
  const { pick } = await import('../src/engine/ana/pick.js')
  const script = process.argv.includes('--script')
  const t = await pick(who)
  if (script) t.settings.find(s => s.id === 'mode').set('1')
  for (let i = 0; i < CROP.length; i++) {
    t.start(i)
    const before = t.trial.picked
    let reached = 0, held = 0, released = false, firstWin = 0
    const hands = [0, 1].map(() => ({ indexAlone: 0, peakPadN: 0 }))
    for (let frame = 1; frame <= 390; frame++) {
      t.advance(1 / 30)
      const { picked, phase, state } = t.trial
      if (phase === 'lost' || t.fallen) break
      if (picked > before && !firstWin) firstWin = frame
      if (firstWin) {
        if (!state[3]) released = true
        if (!released) held++
        if (frame - firstWin === 30) break
        continue
      }
      if (frame > 360) break
      reached++
      const sample = t.handSample
      for (const [side, hand] of hands.entries()) {
        const mcp = digit => sample[956 + 23 * side + 3 + 4 * digit]
        if (mcp(0) < 10 && Math.min(mcp(1), mcp(2), mcp(3)) > 20) hand.indexAlone++
        for (let j = 0; j < 16; j++) {
          hand.peakPadN = Math.max(hand.peakPadN, sample[588 + 48 * side + 3 * j])
        }
      }
    }
    console.log(JSON.stringify({
      controller: script ? 'script' : 'practised', crop: i, reached, firstWin, retained1s: held >= 31, fallen: t.fallen,
      right: hands[0], left: hands[1],
    }))
  }
}
