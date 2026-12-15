#!/usr/bin/env node
// Height tiles of one region for the globe's terrain (#moglob), in the world-base format of danbri/londat
// (cwplans/tools/build-world-base.mjs): the same source (Copernicus DEM GLO-90 Cloud Optimized GeoTIFFs on the AWS
// Registry of Open Data, bucket copernicus-dem-90m, read by HTTP range requests: overview 2, about 360 m, for
// levels 7 to 10, the full 90 m grid for 11 and 12), the same method (box means over one sample spacing into
// 35 x 35 Int16 samples a quadtree tile, metres above the EGM2008 geoid, 0 over open sea) and the same base.json.
// Heights only: londat's tool also fetches worldwide imagery and writes into londat; this one writes a small
// region that Lucid Goose serves itself (engine/terrain-dem.js REGION_BASES merges it with londat's world base).
//
//   node scripts/build-dem-region.mjs stromboli            fetch (cached in data/raw/dem-region/, not committed)
//                                                          and write public/terrain/stromboli/
//   GEOTIFF=<path to geotiff's dist-module/geotiff.js>     where the geotiff package is, if not installed here
//
// Licence (londat cwplans/DATA-REGISTER.md, copernicus-glo90): free of charge, worldwide, for any purpose,
// including redistribution of derived products, with the attribution in base.json. Why and what was measured:
// the placed-scenes skill (Stromboli) and docs/multiverse-20261215.md.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
// Regions: a centre and the radius (km) of each level's tiles round it.
export const REGIONS = Object.freeze({
  // Stromboli, Aeolian Islands (Italy): the island centre; 12.6 km2, about 4 km across.
  // cover (terrain.js coverColour): the summit is bare scoria and ash above about 400 m (lower down: cane, broom and
  // farmed terraces); approximate, from descriptions and photographs of the island, not a land-cover dataset.
  stromboli: {
    lon: 15.2135,
    lat: 38.7915,
    radius_km: { 7: 40, 8: 25, 9: 15, 10: 10, 11: 7, 12: 5 },
    cover: { bounds: [15.17, 38.77, 15.26, 38.82], ground: 'volcanic', bare_above_m: 400, source: 'approximate: descriptions and photographs of the island, not a land-cover dataset' },
  },
})
const GRID = 35
const GLO = (name) => `https://copernicus-dem-90m.s3.amazonaws.com/${name}/${name}.tif`
const gloName = (lon, lat) =>
  `Copernicus_DSM_COG_30_${lat >= 0 ? 'N' : 'S'}${String(Math.abs(lat)).padStart(2, '0')}_00_${lon >= 0 ? 'E' : 'W'}${String(Math.abs(lon)).padStart(3, '0')}_00_DEM`
const sha = (b) => createHash('sha256').update(b).digest('hex')
const bounds = (L, x, y) => {
  const s = 180 / 2 ** L
  return [-180 + x * s, 90 - (y + 1) * s, -180 + (x + 1) * s, 90 - y * s]
}
function distKm(lon1, lat1, lon2, lat2) {
  const r = Math.PI / 180,
    a = Math.sin(((lat2 - lat1) * r) / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lon2 - lon1) * r) / 2) ** 2
  return 12742 * Math.asin(Math.min(1, Math.sqrt(a)))
}
const rectDist = ([w, s, e, n], p) => distKm(p.lon, p.lat, Math.min(e, Math.max(w, p.lon)), Math.min(n, Math.max(s, p.lat)))

/** The tiles (L/x/y, y from the north) whose nearest point is within the level's radius of the centre. */
export function regionTiles(region) {
  const out = []
  for (const [Ls, km] of Object.entries(region.radius_km)) {
    const L = +Ls,
      s = 180 / 2 ** L
    const dl = km / 111 + s,
      dlon = dl / Math.max(0.1, Math.cos((region.lat * Math.PI) / 180))
    for (let x = Math.floor((region.lon - dlon + 180) / s); x <= Math.floor((region.lon + dlon + 180) / s); x++)
      for (let y = Math.floor((90 - region.lat - dl) / s); y <= Math.floor((90 - region.lat + dl) / s); y++)
        if (rectDist(bounds(L, x, y), region) <= km) out.push(`${L}/${x}/${y}`)
  }
  return out
}

async function main() {
  const id = process.argv[2]
  const region = REGIONS[id]
  if (!region) throw Error('usage: build-dem-region.mjs <' + Object.keys(REGIONS).join('|') + '>')
  const RAW = join(ROOT, 'data/raw/dem-region'),
    OUT = join(ROOT, 'public/terrain', id)
  mkdirSync(RAW, { recursive: true })
  const keys = regionTiles(region)
  // GLO-90 cells (1 x 1 degree, by the south-west corner) under the tiles, full grid for levels 11 and 12.
  const cells = new Map()
  for (const k of keys) {
    const [L, x, y] = k.split('/').map(Number),
      [w, s, e, n] = bounds(L, x, y),
      pad = (e - w) / 32
    for (let lo = Math.floor(w - pad); lo < e + pad; lo++)
      for (let la = Math.floor(s - pad); la < n + pad; la++) {
        const c = `${lo},${la}`
        if (L >= 11) cells.set(c, 'full')
        else if (!cells.has(c)) cells.set(c, 'ov')
      }
  }
  const { fromUrl } = await import(process.env.GEOTIFF ?? 'geotiff')
  const fetched = []
  const fileOf = (c, kind) => join(RAW, `${c.replace(',', '_')}-${kind}.f32`)
  for (const [c, need] of cells)
    for (const kind of need === 'full' ? ['full', 'ov'] : ['ov']) {
      const f = fileOf(c, kind)
      const [lo, la] = c.split(',').map(Number),
        url = GLO(gloName(lo, la))
      if (!existsSync(f) && !existsSync(f + '.none')) {
        const head = await fetch(url, { method: 'HEAD' })
        if (head.status === 403 || head.status === 404) {
          writeFileSync(f + '.none', '')
          continue
        }
        const tiff = await fromUrl(url)
        const im = await tiff.getImage(kind === 'full' ? 0 : 2)
        const r = (await im.readRasters())[0]
        writeFileSync(f, Buffer.concat([Buffer.from(new Uint32Array([im.getWidth(), im.getHeight()]).buffer), Buffer.from(Float32Array.from(r).buffer)]))
        console.log('read', url, kind, im.getWidth() + ' x ' + im.getHeight())
      }
      if (existsSync(f)) fetched.push({ url: url + (kind === 'full' ? '' : ' (overview 2, read by range)'), sha256: sha(readFileSync(f)) })
    }
  // Summed-area tables per cell, then box means (as londat's boxMean).
  const sats = new Map()
  function satOf(c, kind) {
    const k = c + kind
    if (sats.has(k)) return sats.get(k)
    let v = null
    const f = fileOf(c, kind)
    if (existsSync(f)) {
      const b = readFileSync(f),
        [w, h] = new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + 8)),
        d = new Float32Array(b.buffer.slice(b.byteOffset + 8, b.byteOffset + 8 + w * h * 4))
      const S = new Float64Array((w + 1) * (h + 1))
      for (let j = 0; j < h; j++) {
        let row = 0
        for (let i = 0; i < w; i++) {
          const z = d[j * w + i]
          row += z > -1000 && z < 9000 ? z : 0
          S[(j + 1) * (w + 1) + i + 1] = S[j * (w + 1) + i + 1] + row
        }
      }
      v = { w, h, S }
    }
    sats.set(k, v)
    return v
  }
  function boxMean(w, s, e, n, kind) {
    let sum = 0,
      area = 0
    for (let lo = Math.floor(w); lo < e; lo++)
      for (let la = Math.floor(s); la < n; la++) {
        const cw = Math.max(w, lo),
          ce = Math.min(e, lo + 1),
          cs = Math.max(s, la),
          cn = Math.min(n, la + 1)
        if (ce <= cw || cn <= cs) continue
        const a = (ce - cw) * (cn - cs),
          T = satOf(`${lo},${la}`, kind)
        area += a
        if (!T) continue
        let i0 = Math.floor((cw - lo) * T.w),
          i1 = Math.ceil((ce - lo) * T.w),
          j0 = Math.floor((la + 1 - cn) * T.h),
          j1 = Math.ceil((la + 1 - cs) * T.h)
        i0 = Math.max(0, Math.min(T.w - 1, i0))
        j0 = Math.max(0, Math.min(T.h - 1, j0))
        i1 = Math.max(i0 + 1, Math.min(T.w, i1))
        j1 = Math.max(j0 + 1, Math.min(T.h, j1))
        const W1 = T.w + 1,
          S = T.S,
          tot = S[j1 * W1 + i1] - S[j0 * W1 + i1] - S[j1 * W1 + i0] + S[j0 * W1 + i0]
        sum += (tot / ((i1 - i0) * (j1 - j0))) * a
      }
    return area ? sum / area : 0
  }
  rmSync(OUT, { recursive: true, force: true })
  const tiles = {},
    outputs = []
  let bytes = 0,
    top = { h: -Infinity }
  for (const k of keys.sort()) {
    const [L, x, y] = k.split('/').map(Number),
      [w, , e, n] = bounds(L, x, y),
      d = (e - w) / 32,
      kind = L >= 11 ? 'full' : 'ov'
    const a = new Int16Array(GRID * GRID)
    let land = false
    for (let j = 0; j < GRID; j++)
      for (let i = 0; i < GRID; i++) {
        const lon = w + (i - 1) * d,
          lat = n - (j - 1) * d,
          v = boxMean(lon - d / 2, lat - d / 2, lon + d / 2, lat + d / 2, kind)
        a[j * GRID + i] = Math.round(v)
        if (Math.abs(v) > 0.5) land = true
        if (L === 12 && v > top.h) top = { h: Math.round(v), lon: +lon.toFixed(5), lat: +lat.toFixed(5) }
      }
    if (!land) continue
    const b = Buffer.from(a.buffer),
      f = join(OUT, 'dem', k + '.bin')
    mkdirSync(dirname(f), { recursive: true })
    writeFileSync(f, b)
    bytes += b.length
    outputs.push({ path: 'dem/' + k + '.bin', sha256: sha(b) })
    ;(tiles[L] ||= []).push(x, y)
  }
  const manifest = {
    v: 1,
    id: 'world-base-' + id,
    name: 'Height tiles of ' + id + ' (world-base format, heights only)',
    built: new Date().toISOString().slice(0, 10),
    tool: 'lucidleangoose/scripts/build-dem-region.mjs (method of danbri/londat cwplans/tools/build-world-base.mjs)',
    scheme:
      'geodetic quadtree (WorldCRS84Quad): level L tiles of 180 / 2^L degrees; x = floor((lon + 180) / size); y = floor((90 - lat) / size), counted from the NORTH',
    regions: [id],
    ...(region.cover ? { cover: region.cover } : {}),
    centre: { lon: region.lon, lat: region.lat },
    dem: {
      url: 'dem/{z}/{x}/{y}.bin',
      grid: GRID,
      format:
        'Int16 little-endian, 35 x 35 samples, row 0 at the north; sample (i, j) at lon = w + (i - 1) (e - w) / 32, lat = n - (j - 1) (n - s) / 32; metres above the EGM2008 geoid (box mean over one sample spacing); 0 over open sea',
      tiles,
      radius_km: region.radius_km,
      credit:
        'Copernicus DEM GLO-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA',
      credit_url: 'https://registry.opendata.aws/copernicus-dem/',
    },
    inputs: fetched,
    highest_level_12_sample: top,
    sizes: { dem_bytes: bytes, dem_tiles: outputs.length },
    outputs_sha256: sha(JSON.stringify(outputs.map((o) => o.path + ' ' + o.sha256))),
  }
  writeFileSync(join(OUT, 'base.json'), JSON.stringify(manifest, null, 1))
  console.log(id + ': ' + outputs.length + ' tiles, ' + bytes + ' bytes; highest level-12 sample', top)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main()
