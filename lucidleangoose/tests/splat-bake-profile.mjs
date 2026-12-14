// Explicit benchmark: node tests/splat-bake-profile.mjs
// Times are informational. Correctness and distance-evaluation counts are
// checked independently of wall-clock time or renderer frame rate.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { implicit } from '../src/engine/implicit.js'
import { bakeSplats, createSplatBakeCache } from '../src/engine/splat-bake.js'

const actor = implicit(
  JSON.parse(readFileSync(new URL('../public/dragon/squibb.json', import.meta.url))),
)
const bounds = actor.boundingBox.clone().expandByScalar(0.01)
const resolution = 64
const cache = createSplatBakeCache()
async function timed(cache) {
  const start = performance.now()
  const asset = await bakeSplats(actor, { cache, resolution, bounds })
  return { asset, stats: cache.stats, ms: Math.round(performance.now() - start) }
}
await timed(cache)
const rows = []
for (const visible of [false, true, false, true, false]) {
  actor.program.setLayerVisible('/Carapace/Tail/Stinger', visible)
  const edited = await timed(cache)
  const full = await timed(createSplatBakeCache())
  assert.deepEqual(edited.asset, full.asset)
  assert.ok(edited.stats.samples < full.stats.samples)
  rows.push({
    visible,
    splats: edited.asset.data.length / 14,
    reused: edited.stats.reused,
    total: edited.stats.bricks,
    typedBytes: edited.stats.bytes,
    editSamples: edited.stats.samples,
    fullSamples: full.stats.samples,
    editMs: edited.ms,
    fullMs: full.ms,
  })
}
console.table(rows)
