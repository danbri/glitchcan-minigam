// Cost of the draw batch (src/engine/mesh-batch.js) in Node, no browser: the
// real cell streamer over the local Moglob tiles, a fixed flight (20 km east
// and back, 300-3,000 m up), and the time of batch.update() in each frame.
//
//   node scripts/batch-bench.mjs [chunk metres, default the CHUNK of moglob-cells.js] [budgetMs, default 2]
//
// Prints p50, p95, p99 and max of the update time, the same without the
// transform of new items ("rest"), the chunks and meshes at the end, and the
// bytes a renderer would upload again (estimate). Env: MOGLOB_DIR (default
// /home/user/moglob). Times on this machine only. Docs: docs/draw-calls-20261214.md, section 8.
import fs from 'node:fs'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { CHUNK, cellStreamer } from '../src/worlds/moglob-cells.js'
import { createMeshBatcher } from '../src/engine/mesh-batch.js'
import { withCompact } from '../src/worlds/moglob-compact.js'
import { createGovernor } from '../src/engine/governor.js'
import { DOCKLANDS, localFrame } from '../src/engine/geo-frame.js'

const dir = process.env.MOGLOB_DIR || '/home/user/moglob'
const cells = JSON.parse(
  fs.readFileSync(new URL('../public/moglob/cells.json', import.meta.url), 'utf8'),
).cells
const local = (url) => url.replace('https://moglob.github.io/', dir + '/')
const chunk = Number(process.argv[2] ?? CHUNK)
const budgetMs = Number(process.argv[3] ?? 2)
const loader = new GLTFLoader()
const s = cellStreamer({
  cells: cells.map(([key, repo]) => ({ key, repo })),
  frame: localFrame(DOCKLANDS),
  maxSSE: 24,
  maxFetch: 16,
  chunk,
  governor: createGovernor({ tier: 'desktop', mem: Infinity, vertices: 3_000_000 }),
  fetchJSON: async (u) => JSON.parse(fs.readFileSync(local(u), 'utf8')),
  fetchBuffer: async (u) => {
    const b = fs.readFileSync(local(u))
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)
  },
  parse: (buffer) => loader.parseAsync(buffer, '').then((g) => withCompact(g)),
})
const batch = createMeshBatcher({ source: s.root, name: 'Cells', budgetMs })
const times = [],
  rest = []
for (let f = 0; f < 600; f++) {
  const t = f / 599
  s.update(
    [
      20000 * Math.sin(t * Math.PI * 2),
      300 + 2700 * Math.abs(Math.cos(t * Math.PI * 3)),
      8000 * Math.sin(t * Math.PI),
    ],
    600,
  )
  const t0 = performance.now()
  batch.update()
  const dt = performance.now() - t0
  if (f > 30) {
    times.push(dt)
    rest.push(dt - batch.stats.partsMs)
  }
  await new Promise((r) => setTimeout(r, 5))
}
const q = (list, p) =>
  [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(p * list.length))].toFixed(2)
console.log(
  JSON.stringify({
    chunk: String(chunk),
    budgetMs: String(budgetMs),
    p50: q(times, 0.5),
    p95: q(times, 0.95),
    p99: q(times, 0.99),
    max: q(times, 1),
    restP95: q(rest, 0.95),
    chunks: batch.stats.chunks,
    meshes: batch.stats.meshes,
    items: batch.stats.items,
    updates: batch.stats.rebuilds,
    pending: batch.stats.pending,
    uploadMB: (batch.stats.writtenTotal / 1e6).toFixed(1),
    loaded: s.stats.loaded,
  }),
)
process.exit(0)
