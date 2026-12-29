// Run with a private directory containing the pinned Leap samples and lz-string.
// Only timing and aggregate bend statistics leave that directory.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const folder = resolve(process.argv[2])
const lz = createRequire(resolve(folder, 'package.json'))('lz-string')
const files = {
  'Waiting-110fps': '094627b30e13560b17d3e7a583b8936936ce479b07ff7442f90015307e0d5477',
  grab: 'f6ed1a4df7787bbcae66751baf6eb2cb8f1edd4a9b6e26f6d6fc7023cd198a9f',
  'pinch-57fps': '3637393119fbd3e525c9c4aa634171d5f804ccf46273e1981b1a97ea22ef484e',
}
const sub = (a, b) => a.map((x, i) => x - b[i])
function bend({ mcpPosition: m, pipPosition: p, dipPosition: d }) {
  const a = sub(p, m),
    b = sub(d, p)
  const cos = a.reduce((s, x, i) => s + x * b[i], 0) / (Math.hypot(...a) * Math.hypot(...b))
  return (180 / Math.PI) * Math.acos(Math.max(-1, Math.min(1, cos)))
}
const unpack = (keys, row) => Object.fromEntries(keys.map((k, i) => [k, row[i]]))
const percentile = (a, p) =>
  Number([...a].sort((a, b) => a - b)[Math.floor((a.length - 1) * p)].toFixed(2))
for (const [name, digest] of Object.entries(files)) {
  const raw = readFileSync(resolve(folder, name + '.json.lz'))
  assert.equal(createHash('sha256').update(raw).digest('hex'), digest)
  let { frames } = JSON.parse(lz.decompressFromBase64(raw.toString()))
  if (Array.isArray(frames[0])) {
    const keys = frames.shift()
    frames = frames.map(([, timestamp, h, p]) => ({
      timestamp,
      hands: h.map((x) => unpack(keys[2].hands[0], x)),
      pointables: p.map((x) => ({ type: x[0] % 10, ...unpack(keys[3].pointables[0], x) })),
    }))
  }
  const rows = frames.map(({ timestamp, hands, pointables }) => {
    const hand = hands.find((h) => h.type === 'right')
    const f = pointables
      .filter((p) => hand && p.handId === hand.id && p.type > 0 && p.type <= 4)
      .sort((a, b) => a.type - b.type)
    return {
      t: (timestamp - frames[0].timestamp) * 1e-6,
      q: f.length === 4 ? f.map(bend) : null,
      id: hand?.id,
    }
  })
  // Compare at the solver's control rate, without crossing tracking gaps.
  let i = 1,
    last = null
  const speed = [],
    spread = [],
    angles = []
  for (let j = 1; j / 30 <= rows.at(-1).t; j++) {
    const t = j / 30
    while (rows[i].t < t) i++
    const a = rows[i - 1],
      b = rows[i]
    if (!a.q || !b.q || a.id !== b.id || b.t - a.t > 0.04) {
      last = null
      continue
    }
    const q = a.q.map((v, k) => v + ((b.q[k] - v) * (t - a.t)) / (b.t - a.t))
    if (last?.id === a.id) speed.push(...sub(q, last.q).map((x) => 30 * Math.abs(x)))
    last = { q, id: a.id }
    spread.push(Math.max(...q) - Math.min(...q))
    angles.push(...q)
  }
  assert.ok(speed.length > 100 && speed.every(Number.isFinite))
  console.log(name, {
    frames: spread.length,
    medianBend: percentile(angles, 0.5),
    p95Bend: percentile(angles, 0.95),
    p95Speed: percentile(speed, 0.95),
    p95Spread: percentile(spread, 0.95),
  })
}
