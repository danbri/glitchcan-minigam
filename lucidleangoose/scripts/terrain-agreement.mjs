// Measure how well the terrain layer agrees with the ground the Moglob cells
// carry (the 17 x 17 ground grid of each tile's compact boxes), in the
// Docklands model frame. Local data only (read-only clones):
//   node scripts/terrain-agreement.mjs [--dem /home/user/londat/cwplans/docklands/data/world-base]
//        [--tiles /home/user/moglob] [--km 30] [--max 400]
// Prints offsets (cell ground minus terrain ground) per level and in total.
// Method and results: docs/terrain-20261214.md, "Agreement with the cells".
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DOCKLANDS, Y_UP_TO_Z_UP, apply4, cellBox, localFrame, mul4 } from '../src/engine/geo-frame.js'
import { geoidSampler, worldBaseSource } from '../src/engine/terrain-dem.js'
import { createTerrain, localToGeodetic } from '../src/engine/terrain.js'
import { decodeCompact } from '../src/worlds/moglob-compact.js'

const arg = (k, d) => {
  const i = process.argv.indexOf('--' + k)
  return i < 0 ? d : process.argv[i + 1]
}

export function readGlb(path) {
  const b = readFileSync(path)
  const L = b.readUInt32LE(12)
  const json = JSON.parse(b.subarray(20, 20 + L).toString())
  const binStart = 20 + L + 8
  const view = (i) => {
    const v = json.bufferViews[i]
    return b.subarray(binStart + (v.byteOffset ?? 0), binStart + (v.byteOffset ?? 0) + v.byteLength)
  }
  return { json, view }
}

export async function localTerrain(demRoot) {
  const manifest = JSON.parse(readFileSync(join(demRoot, 'base.json'), 'utf8'))
  const readTile = async (L, x, y) => {
    const b = readFileSync(
      join(demRoot, manifest.dem.url.replace('{z}', L).replace('{x}', x).replace('{y}', y)),
    )
    return new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))
  }
  const source = worldBaseSource({ manifest, readTile, maxTiles: 100000 })
  const geoid = geoidSampler(
    readFileSync(new URL('../public/terrain/geoid-egm96-1deg.bin', import.meta.url)),
  )
  return { source, geoid, manifest }
}

/** Offsets between each tile's ground grid and the terrain, over cells within `km` of the frame origin. */
export async function agreement({
  dem,
  tiles,
  km = 30,
  max = 400,
  levels = [13],
  frame = localFrame(DOCKLANDS),
}) {
  const { source, geoid } = await localTerrain(dem)
  const terrain = createTerrain({ frame, source, geoid })
  const index = JSON.parse(readFileSync(new URL('../public/moglob/cells.json', import.meta.url), 'utf8'))
  const out = []
  let tilesRead = 0
  for (const [key, repo] of index.cells) {
    const [z, x, y] = key.split('-').map(Number)
    const [w, s, e, n] = cellBox(z, x, y)
    const c = frame.toLocal((w + e) / 2, (s + n) / 2)
    if (Math.hypot(c[0], c[2]) > km * 1000 + 60000) continue
    const dir = join(tiles, repo, 'data/cells', key)
    if (!existsSync(join(dir, 'tileset.json'))) continue
    const ts = JSON.parse(readFileSync(join(dir, 'tileset.json'), 'utf8'))
    const toLocal = frame.matrix()
    const walk = async (t, W) => {
      if (tilesRead >= max) return
      const W2 = t.transform ? mul4(W, t.transform) : W
      const uri = t.content?.uri
      const lvl = uri ? Number(/(\d+)-\d+-\d+\.glb$/.exec(uri)?.[1]) : null
      if (uri && levels.includes(lvl)) {
        const [rw, rs, re, rn] = t.boundingVolume.region
        const p = frame.toLocal(((rw + re) / 2) * 57.29577951308232, ((rs + rn) / 2) * 57.29577951308232)
        if (Math.hypot(p[0], p[2]) < km * 1000) {
          const { json, view } = readGlb(join(dir, uri))
          const meta = json.extras?.blocks?.compact
          if (meta?.count) {
            tilesRead++
            const dec = decodeCompact(meta, view(meta.bufferView), view(meta.grid.bufferView))
            const M = mul4(toLocal, mul4(W2, Y_UP_TO_Z_UP))
            const G = dec.grid
            for (let j = 1; j < G.n - 1; j += 3)
              for (let i = 1; i < G.n - 1; i += 3) {
                const E = G.e0 + i * G.de,
                  N = G.n0 + j * G.dn
                const q = apply4(M, [E, dec.groundAt(E, N), -N])
                const [lon, lat] = localToGeodetic(frame, q)
                await source.ensure(lon, lat)
                const t0 = terrain.groundAt(q[0], q[2])
                out.push({
                  level: lvl,
                  key,
                  uri,
                  x: q[0],
                  z: q[2],
                  cell: q[1],
                  terrain: t0,
                  d: q[1] - t0,
                  L: source.levelAt(lon, lat),
                })
              }
          }
        }
      }
      for (const k of t.children ?? []) await walk(k, W2)
    }
    await walk(ts.root, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])
  }
  return { samples: out, tiles: tilesRead }
}

export function summary(samples) {
  const a = samples.map((s) => s.d).sort((p, q) => p - q)
  const abs = samples.map((s) => Math.abs(s.d)).sort((p, q) => p - q)
  const pct = (arr, p) => arr[Math.min(arr.length - 1, Math.floor(p * arr.length))]
  const mean = a.reduce((s, v) => s + v, 0) / (a.length || 1)
  return {
    n: a.length,
    mean: +mean.toFixed(3),
    min: +a[0]?.toFixed(3),
    max: +a[a.length - 1]?.toFixed(3),
    p50abs: +pct(abs, 0.5)?.toFixed(3),
    p95abs: +pct(abs, 0.95)?.toFixed(3),
    maxAbs: +abs[abs.length - 1]?.toFixed(3),
  }
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const dem = arg('dem', '/home/user/londat/cwplans/docklands/data/world-base')
  const tiles = arg('tiles', '/home/user/moglob')
  const km = Number(arg('km', 30)),
    max = Number(arg('max', 400))
  for (const levels of [[10], [11], [12], [13]]) {
    const { samples, tiles: n } = await agreement({ dem, tiles, km, max, levels })
    console.log('level', levels[0], 'tiles', n, JSON.stringify(summary(samples)))
    const worst = [...samples].sort((p, q) => Math.abs(q.d) - Math.abs(p.d)).slice(0, 3)
    for (const w of worst)
      console.log(
        '   worst',
        w.key,
        w.uri,
        'x',
        w.x.toFixed(0),
        'z',
        w.z.toFixed(0),
        'cell',
        w.cell.toFixed(2),
        'terrain',
        w.terrain.toFixed(2),
        'DEM level',
        w.L,
      )
  }
}
