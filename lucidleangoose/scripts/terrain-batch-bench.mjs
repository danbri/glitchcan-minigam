// Barriers of the terrain's draw batch (src/engine/mesh-batch.js) on a flight,
// in Node, no browser: the real terrain of #moglob (world-base heights from a
// local londat clone, the EGM96 geoid, the world relief, globe on, the London
// hole), its batch with the 2 ms budget, and a fixed flight (20 km east and
// back, 300-3,000 m up, as scripts/batch-bench.mjs). A barrier is an update in
// which the coarse chunk (patches above CHUNK_LEVEL) changed.
//
//   node scripts/terrain-batch-bench.mjs [covers|all] [frames, default 600]
//
// covers (default): coarse patches name the chunks under them (batchCovers);
// all: they do not, so a barrier updates every changed chunk (the rule before
// 2026-12-14, section 9). Prints barriers, chunks taken along, and the update
// time of barrier frames and of all frames. Env: LONDAT_DIR (default
// /home/user/londat). Times on this machine only. Docs: docs/draw-calls-20261214.md, section 9.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createTerrain } from '../src/engine/terrain.js'
import { geoidSampler, openWorldBase, worldBaseSource } from '../src/engine/terrain-dem.js'
import { reliefSampler, WORLD_RELIEF } from '../src/engine/world-relief.js'
import { createMeshBatcher } from '../src/engine/mesh-batch.js'
import { createGovernor } from '../src/engine/governor.js'
import { DOCKLANDS, localFrame } from '../src/engine/geo-frame.js'
import { LONDON_HOLE } from '../src/worlds/moglob.js'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const londat = process.env.LONDAT_DIR || '/home/user/londat'
const mode = process.argv[2] ?? 'covers'
const frames = Number(process.argv[3] ?? 600)
const base = path.join(londat, 'cwplans/docklands/data/world-base/')
const fetchLocal = async (url) => {
  const file = url.startsWith(base) ? url : path.join(base, url)
  if (!fs.existsSync(file)) return { ok: false, status: 404 }
  const b = fs.readFileSync(file)
  return {
    ok: true,
    json: async () => JSON.parse(b.toString('utf8')),
    arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength),
  }
}
const governor = createGovernor({ tier: 'desktop', mem: Infinity })
const { manifest, readTile } = await openWorldBase(base, fetchLocal)
const frame = localFrame(DOCKLANDS)
const terrain = createTerrain({
  frame,
  source: worldBaseSource({ manifest, readTile, governor }),
  geoid: geoidSampler(new Uint8Array(fs.readFileSync(path.join(ROOT, 'public/terrain/geoid-egm96-1deg.bin')))),
  maxSSE: 3,
  governor,
  hole: { ...LONDON_HOLE, band: 2000 },
  globe: true,
  fallback: reliefSampler(new Uint8Array(fs.readFileSync(path.join(ROOT, 'public', WORLD_RELIEF)))),
})
const batch = createMeshBatcher({ source: terrain.root, name: 'Terrain', budgetMs: 2 })
const all = [],
  barrierTimes = [],
  forcedPer = []
let barriers = 0,
  forced = 0
for (let f = 0; f < frames; f++) {
  const t = f / (frames - 1)
  terrain.update(
    [20000 * Math.sin(t * Math.PI * 2), 300 + 2700 * Math.abs(Math.cos(t * Math.PI * 3)), 8000 * Math.sin(t * Math.PI)],
    600,
  )
  if (mode === 'all') for (const m of terrain.root.children) delete m.userData.batchCovers
  const t0 = performance.now()
  batch.update()
  const dt = performance.now() - t0
  all.push(dt)
  if (batch.stats.barriers !== barriers) {
    barrierTimes.push(dt)
    forcedPer.push(batch.stats.forced - forced)
  }
  barriers = batch.stats.barriers
  forced = batch.stats.forced
  await new Promise((r) => setTimeout(r, 5))
}
const q = (list, p) => (list.length ? [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(p * list.length))].toFixed(1) : '-')
console.log(
  JSON.stringify({
    mode,
    frames,
    barriers,
    chunksPerBarrier: { p50: q(forcedPer, 0.5), max: q(forcedPer, 1) },
    barrierMs: { p50: q(barrierTimes, 0.5), max: q(barrierTimes, 1) },
    allMs: { p50: q(all, 0.5), p95: q(all, 0.95), max: q(all, 1) },
    updates: batch.stats.rebuilds,
    chunks: batch.stats.chunks,
    drawn: terrain.stats.drawn,
  }),
)
process.exit(0)
