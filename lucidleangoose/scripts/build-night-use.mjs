#!/usr/bin/env node
// Build public/london/night-use.json: per building of the Docklands model
// (londat cwplans/docklands/data/area.js, the model the London world and the
// #moglob gap layer draw) its use for the night windows, a shop ground floor,
// its floor count and the source of each, from OpenStreetMap data only:
//   building-keys.json  OSM building=* (b) and building:levels (l) by area.js row
//   area.js             fl: OSM building:levels minus building:min_level, else
//                       Wikidata P1101 (Canary Wharf box only)
//   materials.json      evidence bits 32 (shop or amenity tag on the building)
//                       and 64 (an OSM shop or amenity point in or at the outline)
// Not used: materials.json u (it mixes in the registry use, which is not open
// data) and every other registry file. Also the area.js row of each map.json
// building (a point-in-outline join), so the London world can look its rows up.
//
//   node scripts/build-night-use.mjs --londat /home/user/londat/cwplans/docklands/data
//
// Format and coverage: docs/night-windows-data-20261215.md.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { USE, USE_NAMES, floorsOf, parseLevels, useOfType } from '../src/engine/night-windows.js'

const here = dirname(fileURLToPath(import.meta.url))
const arg = (k, d) => {
  const i = process.argv.indexOf(k)
  return i > 0 ? process.argv[i + 1] : d
}
const DATA = arg('--londat', '/home/user/londat/cwplans/docklands/data')
const OUT = arg('--out', join(here, '..', 'public', 'london', 'night-use.json'))
const MAP = join(here, '..', 'public', 'london', 'map.json')

const area = JSON.parse(readFileSync(join(DATA, 'area.js'), 'utf8').split('globalThis.DOCKLANDS_AREA = ')[1].trim().replace(/;\s*$/, ''))
const keys = JSON.parse(readFileSync(join(DATA, 'building-keys.json'), 'utf8'))
const mats = JSON.parse(readFileSync(join(DATA, 'materials.json'), 'utf8'))
const map = JSON.parse(readFileSync(MAP, 'utf8'))
const B = area.buildings
const fp = `${B.length}:${Array.from(B[0].p.slice(0, 6)).join('.')}:${Array.from(B.at(-1).p.slice(0, 6)).join('.')}`
if (keys.model.fp !== fp) throw new Error('building-keys.json is for another area.js')
if (mats.model.fp !== fp) throw new Error('materials.json is for another area.js')
if (map.built !== area.meta.built) throw new Error('map.json was built from area.js of ' + map.built + ', not ' + area.meta.built)
const ids = keys.ids.split(',')

// Outlines in decimetres (area.js p: running sums of x, z; holes: point indices).
function rings(b) {
  const pts = []
  let x = 0,
    z = 0
  for (let k = 0; k < b.p.length; k += 2) {
    x += b.p[k]
    z += b.p[k + 1]
    pts.push([x, z])
  }
  const ends = [0, ...(b.holes ?? []), pts.length]
  const out = []
  for (let r = 0; r + 1 < ends.length; r++) out.push(pts.slice(ends[r], ends[r + 1]))
  return out
}
const inRing = (x, z, r) => {
  let c = false
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const a = r[i],
      b = r[j]
    if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c
  }
  return c
}

// ---------- per area.js row
const types = ['']
const typeIx = new Map([['', 0]])
const shopBits = mats.e // 3 base-36 digits a row
const counts = { rows: B.length, use: {}, use_from_tag: 0, use_from_parent: 0, podium: 0, levels: { 'area-fl': 0, 'osm-levels': 0, rejected: 0 } }
let use = '',
  levels = '',
  lsrc = '',
  type = ''
B.forEach((b, i) => {
  const o = keys.osm[ids[i]] ?? {}
  const par = o.p ? keys.osm[o.p] ?? {} : {}
  // a part's own type, else (part:yes, no type) its parent's
  const own = o.b && o.b !== 'part:yes' ? o.b : null
  const t = own ?? (par.b && par.b !== 'part:yes' ? par.b : null)
  let u = useOfType(t)
  if (t && u !== USE.unknown) own ? counts.use_from_tag++ : counts.use_from_parent++
  const e = parseInt(shopBits.slice(3 * i, 3 * i + 3), 36)
  const podium = (e & (32 | 64)) !== 0 && u !== USE.none && u !== USE.parking && b.h >= 4
  if (podium) counts.podium++
  counts.use[USE_NAMES[u]] = (counts.use[USE_NAMES[u]] ?? 0) + 1
  use += (u + (podium ? 10 : 0)).toString(36)
  // floors: area.js fl (OSM levels minus min_level, or Wikidata P1101), else OSM building:levels; believed only
  // when the floor height they give is in STOREY_RANGE (floorsOf)
  const walls = b.h - (b.mh ?? 0)
  let n = 0,
    src = 0
  if (b.fl > 0 && floorsOf({ height: walls, levels: b.fl, use: u }).from === 'data') {
    n = b.fl
    src = 1
  } else {
    const l = parseLevels(o.l)
    if (l) {
      if (floorsOf({ height: walls, levels: l, use: u }).from === 'data') {
        n = Math.round(l)
        src = 2
      } else counts.levels.rejected++
    }
  }
  if (src === 1) counts.levels['area-fl']++
  if (src === 2) counts.levels['osm-levels']++
  levels += Math.min(1295, n).toString(36).padStart(2, '0')
  lsrc += src
  const tk = t ?? ''
  if (!typeIx.has(tk)) {
    typeIx.set(tk, types.length)
    types.push(tk)
  }
  type += typeIx.get(tk).toString(36).padStart(2, '0')
})

// ---------- map.json rows -> area.js rows (centroid of the drawn footprint inside the outline, same height)
const cell = 500 // dm
const grid = new Map()
const R = B.map(rings)
R.forEach((rs, i) => {
  let x0 = Infinity,
    x1 = -Infinity,
    z0 = Infinity,
    z1 = -Infinity
  for (const [x, z] of rs[0]) {
    x0 = Math.min(x0, x)
    x1 = Math.max(x1, x)
    z0 = Math.min(z0, z)
    z1 = Math.max(z1, z)
  }
  for (let a = Math.floor(x0 / cell); a <= Math.floor(x1 / cell); a++)
    for (let c = Math.floor(z0 / cell); c <= Math.floor(z1 / cell); c++) {
      const k = a + ',' + c
      if (!grid.has(k)) grid.set(k, [])
      grid.get(k).push(i)
    }
})
const inside = (x, z, i) => inRing(x, z, R[i][0]) && !R[i].slice(1).some((h) => inRing(x, z, h))
let matched = 0
const mapRows = map.buildings.map(([h, mh, , , ring]) => {
  let x = 0,
    z = 0
  for (let k = 0; k < ring.length; k += 2) {
    x += ring[k]
    z += ring[k + 1]
  }
  x /= ring.length / 2
  z /= ring.length / 2
  const cand = (grid.get(Math.floor(x / cell) + ',' + Math.floor(z / cell)) ?? []).filter(
    (i) => Math.abs(B[i].h - h) < 0.06 && Math.abs((B[i].mh ?? 0) - mh) < 0.06,
  )
  let hit = cand.find((i) => inside(x, z, i))
  // a concave footprint's centroid can fall outside it: the first vertex then
  if (hit == null) hit = cand.find((i) => inside(ring[0], ring[1], i) || R[i][0].some(([px, pz]) => Math.hypot(px - ring[0], pz - ring[1]) < 30))
  if (hit != null) matched++
  return hit ?? -1
})
counts.map = { rows: map.buildings.length, matched }

// ---------- coverage near Canary Wharf (the model origin, One Canada Square)
for (const r of [1000, 3000]) {
  let n = 0,
    u = 0,
    l = 0,
    both = 0
  B.forEach((b, i) => {
    if (Math.hypot(b.p[0], b.p[1]) / 10 > r) return
    n++
    const ku = parseInt(use[i], 36) % 10 !== USE.unknown
    const kl = lsrc[i] !== '0'
    u += ku
    l += kl
    both += ku && kl
  })
  counts['within_' + r + '_m'] = { buildings: n, use: u, levels: l, both }
}

const doc = {
  format: 'lucid-goose-night-use-1',
  about:
    'Night windows from data, per building of the Docklands model (londat cwplans/docklands/data/area.js rows): use (one base-36 digit: ' +
    USE_NAMES.map((n, k) => k + ' ' + n).join(', ') +
    '; plus 10 when OSM puts a shop or amenity on or in the outline: a shop ground floor), levels (two base-36 digits: the floor count, 00 none), lsrc (one digit: levels_from), type (two base-36 digits into types: the OSM building=* value of the building or its parent), map (the area.js row of each map.json building, -1 none). Made by scripts/build-night-use.mjs; docs/night-windows-data-20261215.md.',
  licence: 'https://opendatacommons.org/licenses/odbl/1-0/',
  credits: 'credits.txt',
  attribution: '© OpenStreetMap contributors (ODbL 1.0); floors of a few Canary Wharf towers from Wikidata (CC0) via londat',
  built: area.meta.built,
  model: { fp, area_sha256: keys.model.sha256 },
  inputs: ['area.js', 'building-keys.json', 'materials.json (evidence bits 32 and 64 only)'],
  levels_from: [null, 'OSM building:levels (less building:min_level) or Wikidata P1101, via londat area.js fl', 'OSM building:levels via londat building-keys.json'],
  counts,
  types,
  use,
  levels,
  lsrc,
  type,
  map: mapRows,
}
writeFileSync(OUT, JSON.stringify(doc))
console.log(JSON.stringify(counts, null, 1))
console.log('wrote', OUT, (JSON.stringify(doc).length / 1024).toFixed(0), 'kB')
