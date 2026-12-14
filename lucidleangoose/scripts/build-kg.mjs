#!/usr/bin/env node
// Build the knowledge graph files of #london and #moglob (JSON-LD, inline
// "@vocab" only), then read each back with @factoidal/core and check it:
//   public/kg/london.jsonld        the Docklands model (the London world): buildings
//                                  linked to the drawn map.json and context.json
//                                  footprints, named places, water, named roads
//   public/kg/london-gap.jsonld    the named model buildings of public/london/gap.json
//                                  (drawn in #moglob only; docs/moglob-gap-20261214.md)
//   public/kg/moglob-cells.jsonld  the named buildings of the Moglob cells within
//                                  40 km, linked to the drawn tiles (_FEATURE_ID_0 = row)
// Inputs (local checkouts, nothing is fetched): londat cwplans/docklands/data
// (area.js, building-keys.json), the Moglob cell repositories (features.json,
// data/roads), and this app's public/london (map.json, context.json).
// Only the fields named here are kept. Address and registry fields that londat
// holds under its cwplans exception are never read into the output.
// Run: node scripts/build-kg.mjs [--londat <dir>] [--moglob <dir>] [--check-only]
// Why, what is dropped and the Factoidal notes: docs/knowledge-graph-20261214.md
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { docklandsFrame } from '../src/engine/webmcp-world.js'
import { decodeRoads } from '../src/worlds/moglob-roads.js'
import { cellOf } from '../src/engine/geo-frame.js'
import { DOCKLANDS } from '../src/engine/geo-frame.js'
import { KG_VOCAB, KG_BASE, readGraph } from '../src/engine/knowledge-graph.js'
import { checkGraphRdf } from '../src/engine/kg-rdf.js'

const here = dirname(fileURLToPath(import.meta.url))
const app = resolve(here, '..')
const arg = (name, fallback) => {
  const i = process.argv.indexOf('--' + name)
  return i > 0 ? process.argv[i + 1] : fallback
}
const LONDAT = resolve(arg('londat', resolve(app, '../../londat')))
const MOGLOB = resolve(arg('moglob', resolve(app, '../../moglob')))
const CHECK_ONLY = process.argv.includes('--check-only')
const OUT = resolve(app, 'public/kg')

const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
const r6 = (v) => Math.round(v * 1e6) / 1e6
const r1 = (v) => Math.round(v * 10) / 10
const frame = docklandsFrame()
const lonLat = (x, z) => {
  const g = frame.toGeodetic([x, 0, z])
  return [r6(g.lon), r6(g.lat)]
}
const osmIri = (id) =>
  'https://www.openstreetmap.org/' +
  (id[0] === 'r' ? 'relation/' : id[0] === 'n' ? 'node/' : 'way/') +
  id.slice(1)
const wdIri = (q) => 'http://www.wikidata.org/entity/' + q
const slug = (s) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

// ---------- geometry helpers (decimetre integer rings as in area.js and map.json)
function decode(q, stride = 2) {
  const o = new Array(q.length),
    acc = new Array(stride).fill(0)
  for (let i = 0; i < q.length; i++) {
    acc[i % stride] += q[i]
    o[i] = acc[i % stride] / 10
  }
  return o
}
function inRing(f, n, x, z) {
  let c = false
  for (let k = 0, j = n - 1; k < n; j = k++) {
    const ax = f[2 * k],
      az = f[2 * k + 1],
      bx = f[2 * j],
      bz = f[2 * j + 1]
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c
  }
  return c
}
// A point inside a ring: the vertex mean if inside, else the middle of the
// longest horizontal chord through it.
function inside(f) {
  const n = f.length / 2
  let sx = 0,
    sz = 0
  for (let k = 0; k < n; k++) {
    sx += f[2 * k]
    sz += f[2 * k + 1]
  }
  const cx = sx / n,
    cz = sz / n
  if (inRing(f, n, cx, cz)) return [cx, cz]
  const xs = []
  for (let k = 0, j = n - 1; k < n; j = k++) {
    const az = f[2 * k + 1],
      bz = f[2 * j + 1]
    if (az > cz !== bz > cz) xs.push(f[2 * k] + ((cz - az) / (bz - az)) * (f[2 * j] - f[2 * k]))
  }
  xs.sort((a, b) => a - b)
  let best = null
  for (let i = 0; i + 1 < xs.length; i += 2)
    if (!best || xs[i + 1] - xs[i] > best[1] - best[0]) best = [xs[i], xs[i + 1]]
  return best ? [(best[0] + best[1]) / 2, cz] : [cx, cz]
}
// Douglas-Peucker on [x, z] points, tolerance in metres.
function simplify(pts, tol) {
  if (pts.length < 3) return pts
  const keep = new Uint8Array(pts.length)
  keep[0] = keep[pts.length - 1] = 1
  const stack = [[0, pts.length - 1]]
  while (stack.length) {
    const [a, b] = stack.pop()
    const [ax, az] = pts[a],
      [bx, bz] = pts[b]
    const L = Math.hypot(bx - ax, bz - az) || 1
    let far = -1,
      fd = tol
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((bx - ax) * (az - pts[i][1]) - (ax - pts[i][0]) * (bz - az)) / L
      if (d > fd) {
        fd = d
        far = i
      }
    }
    if (far > 0) {
      keep[far] = 1
      stack.push([a, far], [far, b])
    }
  }
  return pts.filter((_, i) => keep[i])
}

// one IRI a name: a second "St Leonard's Road" (another spelling, same slug) gets -2
const slugs = new Set()
function unique(s) {
  let k = s,
    n = 1
  while (slugs.has(k)) k = s + '-' + ++n
  slugs.add(k)
  return k
}

// ---------- the fields kept (an allowlist; every other field is dropped)
const PLACE_KIND = (cls) => {
  const s = (cls || []).join(' ').toLowerCase()
  if (/station|stop\b/.test(s)) return 'station'
  if (/park|garden|woodland|common|farm|green/.test(s)) return 'park'
  if (/dock|river|basin|lake|creek|canal|watercourse|body of water/.test(s)) return 'water'
  if (/skyscraper|building|tower|office|block|museum|hospital|stadium|church|school|hall|house/.test(s))
    return 'building'
  if (/bridge|tunnel|pier|landing|lock|stairs/.test(s)) return 'crossing or quay'
  if (/area|neighbo|district|town|estate|peninsula|island/.test(s)) return 'district'
  return 'place'
}
const typeName = (b) => (b ? b.replace(/^part:/, '').replace(/_/g, ' ') : null)
const DROPPED = [
  {
    source: 'londat cwplans/docklands/data/building-keys.json',
    fields: ['a (house number and street)', 'pc (postcode)', 'h (addr:housename)'],
    why: 'address fields; the cwplans personal-data exception does not apply in this repository',
  },
  {
    source: 'Moglob cells features.json',
    fields: ['address (buildings and points)'],
    why: 'address field',
  },
  {
    source:
      'londat cwplans/registry (buildings.json, companies-by-postcode.json, homes-by-postcode.json)',
    fields: ['occupants', 'occupant_names', 'companies', 'homes', 'owners'],
    why: 'organisation and personal records held under the cwplans exception; not read',
  },
  {
    source: 'londat cwplans/docklands/data/under.js',
    fields: ['basements (organisation names)'],
    why: 'organisation records; not read',
  },
]

const sources = {
  osm: {
    '@type': 'Source',
    key: 'osm',
    name: 'OpenStreetMap',
    licence: 'ODbL 1.0',
    credit: '© OpenStreetMap contributors (ODbL 1.0)',
    url: 'https://www.openstreetmap.org/copyright',
  },
  wikidata: {
    '@type': 'Source',
    key: 'wikidata',
    name: 'Wikidata',
    licence: 'CC0 1.0',
    credit: 'Wikidata (CC0)',
    url: 'https://www.wikidata.org/',
  },
  lidar: {
    '@type': 'Source',
    key: 'lidar',
    name: 'Environment Agency LiDAR (building heights of the Docklands model)',
    licence: 'OGL v3.0',
    credit: '© Environment Agency copyright and/or database right (OGL v3.0)',
    url: 'https://environment.data.gov.uk/dataset/13787b9a-26a4-4775-8523-806d13af58fc',
  },
  overture: {
    '@type': 'Source',
    key: 'overture',
    name: 'Overture Maps (buildings and roads of the Moglob cells, with OpenStreetMap and Microsoft data)',
    licence: 'ODbL 1.0',
    credit: '© OpenStreetMap contributors, Overture Maps Foundation, Microsoft (ODbL 1.0)',
    url: 'https://overturemaps.org/',
  },
  ghsl: {
    '@type': 'Source',
    key: 'ghsl',
    name: 'GHS-BUILT-H R2023A (heights where OSM has none)',
    licence: 'CC BY 4.0',
    credit: 'GHS-BUILT-H R2023A © European Union, 1995-2026, JRC (CC BY 4.0)',
    url: 'https://human-settlement.emergency.copernicus.eu/',
  },
}
const HEIGHT_KEY = { lidar: 'lidar', ghsl: 'ghsl', 'osm-tag-or-wikidata': 'osm' }
const HEIGHT_SRC = [
  'lidar',
  'osm-levels',
  'osm-tag-or-wikidata',
  'guess',
  'osm-levels-newer',
  'storeys-dated',
]

function graphDoc(id, name, about, used, features, extra = {}, typeSources = {}) {
  return {
    '@context': { '@vocab': KG_VOCAB },
    '@id': KG_BASE + id,
    '@type': 'KnowledgeGraph',
    format: 'lucid-goose-kg-1',
    name,
    about,
    built_by: 'lucidleangoose/scripts/build-kg.mjs',
    frame:
      'lon and lat are WGS 84 degrees; height_m is the building height above its ground; ground_m is metres above ODN where given (the top of a building is ground_m + height_m); wkt is a WKT literal in WGS 84 lon lat order',
    source: used.map((k) => sources[k]),
    dropped: DROPPED.map((d) => ({ '@type': 'Dropped', of: d.source, field: d.fields, why: d.why })),
    // the sources of a feature: those of its type, plus Wikidata where it has an id
    // and the height source (height_source) where that is a source of its own
    type_source: Object.entries(typeSources).map(([t, keys]) => ({
      '@type': 'TypeSource',
      for_type: t,
      source_key: keys,
    })),
    height_source_key: Object.entries(HEIGHT_KEY).map(([h, k]) => ({
      '@type': 'HeightSource',
      height_source: h,
      source_key: k,
    })),
    ...extra,
    feature: features,
  }
}

// ---------- London: the Docklands model (and the #moglob gap, set by buildLondon)
let londonGap = null
function buildLondon() {
  const areaText = readFileSync(resolve(LONDAT, 'cwplans/docklands/data/area.js'), 'utf8')
  const A = JSON.parse(areaText.split('globalThis.DOCKLANDS_AREA = ')[1].trim().replace(/;\s*$/, ''))
  const keysBytes = readFileSync(resolve(LONDAT, 'cwplans/docklands/data/building-keys.json'))
  const K = JSON.parse(keysBytes)
  const ids = K.ids.split(',')
  if (ids.length !== A.buildings.length) throw Error('building-keys.json is for another area.js')
  const map = JSON.parse(readFileSync(resolve(app, 'public/london/map.json')))
  const context = JSON.parse(readFileSync(resolve(app, 'public/london/context.json')))
  const gap = JSON.parse(readFileSync(resolve(app, 'public/london/gap.json')))
  if (gap.count !== A.buildings.length || gap.built !== A.meta.built)
    throw Error('gap.json is for another area.js')
  // area buildings: rings (metres), bbox grid
  const B = A.buildings.map((b) => {
    const f = decode(b.p)
    const n = b.holes?.length ? b.holes[0] : f.length / 2
    let x0 = 1e9,
      x1 = -1e9,
      z0 = 1e9,
      z1 = -1e9
    for (let k = 0; k < n; k++) {
      x0 = Math.min(x0, f[2 * k])
      x1 = Math.max(x1, f[2 * k])
      z0 = Math.min(z0, f[2 * k + 1])
      z1 = Math.max(z1, f[2 * k + 1])
    }
    return { f, n, bb: [x0, z0, x1, z1] }
  })
  const grid = new Map()
  B.forEach((b, i) => {
    for (let gx = Math.floor(b.bb[0] / 100); gx <= Math.floor(b.bb[2] / 100); gx++)
      for (let gz = Math.floor(b.bb[1] / 100); gz <= Math.floor(b.bb[3] / 100); gz++) {
        const k = gx + ',' + gz
        if (!grid.has(k)) grid.set(k, [])
        grid.get(k).push(i)
      }
  })
  const areaAt = (x, z, h) => {
    let best = -1,
      bd = Infinity
    for (const i of grid.get(Math.floor(x / 100) + ',' + Math.floor(z / 100)) ?? []) {
      const b = B[i]
      if (x < b.bb[0] || x > b.bb[2] || z < b.bb[1] || z > b.bb[3] || !inRing(b.f, b.n, x, z)) continue
      const d = h == null ? -(A.buildings[i].b + A.buildings[i].h) : Math.abs(A.buildings[i].h - h)
      if (d < bd) {
        bd = d
        best = i
      }
    }
    return { i: best, dh: bd }
  }
  // names of buildings from the model's own Wikidata places of kind building
  const placeName = new Map()
  for (const p of A.places) {
    if (!p.name || PLACE_KIND(p.cls) !== 'building') continue
    const { i } = areaAt(p.x, p.z, null)
    if (i >= 0 && !placeName.has(i)) placeName.set(i, p)
  }
  const facts = (id) => K.osm[id] ?? {}
  let lostHousename = 0
  const features = []
  const byArea = new Map()
  const byOsm = new Map()
  function buildingOf(i) {
    if (byArea.has(i)) return byArea.get(i)
    const id = ids[i]
    if (!id) return null
    // one OSM way can be several model buildings (parts at other heights): one feature, the tallest part's height
    const same = byOsm.get(id)
    if (same) {
      const a = A.buildings[i]
      if (a.h > same.height_m) Object.assign(same, { height_m: r1(a.h), ground_m: r1(a.b) })
      byArea.set(i, same)
      return same
    }
    const feat = featureOf(i, id)
    byArea.set(i, feat)
    byOsm.set(id, feat)
    features.push(feat)
    return feat
  }
  function featureOf(i, id) {
    const f = facts(id)
    const parent = f.p ? facts(f.p) : null
    const a = A.buildings[i]
    const pl = placeName.get(i)
    const name = f.n || parent?.n || a.n || pl?.name || null
    if (!name && (f.h || parent?.h)) lostHousename++
    const wd = f.wd || parent?.wd || a.wd || pl?.wd || null
    const c = inside(B[i].f.slice(0, 2 * B[i].n))
    const [lon, lat] = lonLat(c[0], c[1])
    const levels = f.l != null && Number.isFinite(+f.l) ? +f.l : null
    const src = HEIGHT_SRC[a.s] ?? 'unknown'
    const feat = {
      '@id': osmIri(id),
      '@type': 'Building',
      ...(name ? { name } : {}),
      kind: typeName(f.b) || (parent ? typeName(parent.b) : null) || 'building',
      osm: id,
      ...(f.p ? { part_of: osmIri(f.p) } : {}),
      ...(wd ? { wikidata: wd } : {}),
      height_m: r1(a.h),
      ground_m: r1(a.b),
      height_source: src,
      ...(levels != null ? { levels } : {}),
      lon,
      lat,
      drawn: [],
    }
    return feat
  }
  // Link the drawn footprints: map.json buildings (style, ring in dm) and context.json.
  let linked = 0,
    unlinked = 0
  const drawn = [
    ...map.buildings.map((b, j) => ({ key: 'london-map:' + j, h: b[0], ring: b[4] })),
    ...context.buildings.map((b, j) => ({ key: 'london-context:' + j, h: b[0], ring: b[2] })),
  ]
  for (const d of drawn) {
    const f = d.ring.map((v) => v / 10)
    const [x, z] = inside(f)
    let { i, dh } = areaAt(x, z, d.h)
    if (i < 0 || dh > 0.15) {
      // the simplified footprint's inside point may miss: try its vertices pulled inwards
      for (let k = 0; k < f.length / 2 && (i < 0 || dh > 0.15); k++) {
        const px = f[2 * k] * 0.8 + x * 0.2,
          pz = f[2 * k + 1] * 0.8 + z * 0.2
        ;({ i, dh } = areaAt(px, pz, d.h))
      }
    }
    if (i < 0 || dh > 0.15) {
      unlinked++
      continue
    }
    const feat = buildingOf(i)
    if (!feat) {
      unlinked++
      continue
    }
    feat.drawn.push(d.key)
    linked++
  }
  // The gap (#moglob only; docs/moglob-gap-20261214.md): the named model
  // buildings of public/london/gap.json, in their own graph file. A row is an
  // area.js row, so the link needs no geometry match.
  const gapFeatures = []
  const gapByOsm = new Map()
  let gapUnnamed = 0
  gap.buildings.forEach(([, , i], j) => {
    const id = ids[i]
    if (!id || byArea.has(i)) return
    let feat = gapByOsm.get(id)
    if (!feat) {
      if (byOsm.has(id)) return // a part of a building the London world draws: listed there
      feat = featureOf(i, id)
      if (!feat.name) {
        gapUnnamed++
        return
      }
      gapByOsm.set(id, feat)
      gapFeatures.push(feat)
    } else if (A.buildings[i].h > feat.height_m)
      Object.assign(feat, { height_m: r1(A.buildings[i].h), ground_m: r1(A.buildings[i].b) })
    feat.drawn.push('london-gap:' + j)
  })
  // Named model buildings that the London world does not draw are not listed:
  // the graph describes what is drawn. Places, water and roads follow.
  for (const p of A.places) {
    if (!p.name) continue
    const [lon, lat] = lonLat(p.x, p.z)
    const kind = PLACE_KIND(p.cls)
    const fl = p.facts?.['floors above ground']?.[0]
    const opened = p.facts?.opened?.[0] ?? p.facts?.inception?.[0]
    const h = p.facts?.height?.[0]
    features.push({
      '@id': p.wd ? wdIri(p.wd) : KG_BASE + 'london#place-' + slug(p.name),
      '@type': 'Place',
      name: p.name,
      kind,
      ...(p.desc ? { description: p.desc } : {}),
      ...(p.cls?.length ? { class: p.cls.slice(0, 4) } : {}),
      ...(p.wd ? { wikidata: p.wd } : {}),
      ...(fl ? { floors: Number.parseInt(fl, 10) } : {}),
      ...(h ? { height_wikidata: String(h) } : {}),
      ...(opened ? { opened: String(opened).slice(0, 10) } : {}),
      lon,
      lat,
      ...(p.g != null ? { ground_m: r1(p.g) } : {}),
    })
  }
  const water = new Map()
  for (const w of A.water) {
    if (!w.n || /Pond|Fountain|Times Square|Stairs/.test(w.n)) continue
    const f = decode(w.p)
    const n = w.holes?.length ? w.holes[0] : f.length / 2
    const c = inside(f.slice(0, 2 * n))
    const e = water.get(w.n) ?? { pts: [], tidal: !!w.tidal, level: w.level, area: 0 }
    let area = 0
    for (let k = 0, j = n - 1; k < n; j = k++) area += f[2 * j] * f[2 * k + 1] - f[2 * k] * f[2 * j + 1]
    if (Math.abs(area) > e.area) {
      e.area = Math.abs(area)
      e.c = c
    }
    water.set(w.n, e)
  }
  for (const [name, e] of water) {
    const [lon, lat] = lonLat(e.c[0], e.c[1])
    features.push({
      '@id': KG_BASE + 'london#water-' + slug(name),
      '@type': 'Water',
      name,
      kind: e.tidal ? 'tidal water' : 'water',
      ...(e.level != null ? { water_level_m: r1(e.level) } : {}),
      lon,
      lat,
    })
  }
  // Named roads: Moglob road files (cell-roads-1) over the London world's extract.
  const box = { x0: -5150, x1: 2350, z0: -2000, z1: 3600 }
  const cellsIndex = JSON.parse(readFileSync(resolve(app, 'public/moglob/cells.json')))
  const [lonA, latA] = lonLat(box.x0, box.z1),
    [lonB, latB] = lonLat(box.x1, box.z0)
  const [, xa, ya] = cellOf(11, lonA, latA),
    [, xb, yb] = cellOf(11, lonB, latB)
  const roads = new Map()
  let roadFiles = 0
  const roadShas = []
  for (let x = Math.min(xa, xb); x <= Math.max(xa, xb); x++)
    for (let y = Math.min(ya, yb); y <= Math.max(ya, yb); y++) {
      const key = '11-' + x + '-' + y
      const parent = '8-' + Math.floor(x / 8) + '-' + Math.floor(y / 8)
      const repo = cellsIndex.cells.find((c) => c[0] === parent)?.[1]
      const file = repo && resolve(MOGLOB, repo, 'data/roads', key + '.json')
      if (!file || !existsSync(file)) continue
      const bytes = readFileSync(file)
      roadShas.push(key + ' ' + sha(bytes).slice(0, 16))
      roadFiles++
      for (const r of decodeRoads(JSON.parse(bytes))) {
        if (!r.name) continue
        const pts = r.points.map(([lo, la]) => {
          const p = frame.toLocal(lo, la, DOCKLANDS.origin.h)
          return [p[0], p[2]]
        })
        // keep the parts inside the extract
        let part = []
        const parts = []
        for (const p of pts) {
          if (p[0] >= box.x0 && p[0] <= box.x1 && p[1] >= box.z0 && p[1] <= box.z1) part.push(p)
          else {
            if (part.length > 1) parts.push(part)
            part = []
          }
        }
        if (part.length > 1) parts.push(part)
        if (!parts.length) continue
        const e = roads.get(r.name) ?? { cls: r.cls, parts: [] }
        for (const p of parts) e.parts.push(simplify(p, 5))
        roads.set(r.name, e)
      }
    }
  for (const [name, e] of roads) {
    let longest = e.parts[0],
      ll = 0
    for (const p of e.parts) {
      let L = 0
      for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])
      if (L > ll) {
        ll = L
        longest = p
      }
    }
    const mid = longest[Math.floor(longest.length / 2)]
    const [lon, lat] = lonLat(mid[0], mid[1])
    const wkt =
      'MULTILINESTRING(' +
      e.parts
        .map(
          (p) =>
            '(' +
            p
              .map(([x, z]) =>
                lonLat(x, z)
                  .map((v) => v.toFixed(5))
                  .join(' '),
              )
              .join(', ') +
            ')',
        )
        .join(', ') +
      ')'
    features.push({
      '@id': KG_BASE + 'london#road-' + unique(slug(name)),
      '@type': 'Road',
      name,
      kind: e.cls || 'road',
      lon,
      lat,
      wkt,
    })
  }
  const doc = graphDoc(
    'london',
    'Docklands model (the London world): buildings, places, water and roads',
    'Buildings drawn by the London world of Lucid Goose (public/london/map.json and context.json, a derivative of londat ' +
      "cwplans/docklands/data/area.js) with their OpenStreetMap ids and facts from londat building-keys.json; the model's " +
      'named places (Wikidata); named water (OSM); named roads from the Moglob road files (Overture, OSM) inside the extract. ' +
      '"drawn" names the drawn footprint: london-map:<row of map.json buildings> or london-context:<row of context.json buildings>.',
    ['osm', 'wikidata', 'lidar', 'overture'],
    features,
    {
      inputs: [
        {
          '@type': 'Input',
          file: 'londat cwplans/docklands/data/area.js',
          sha256: sha(Buffer.from(areaText)),
        },
        {
          '@type': 'Input',
          file: 'londat cwplans/docklands/data/building-keys.json',
          sha256: sha(keysBytes),
        },
        { '@type': 'Input', file: 'Moglob data/roads (cell-roads-1)', files: roadFiles },
      ],
    },
    { Building: ['osm'], Place: ['wikidata'], Water: ['osm'], Road: ['overture', 'osm'] },
  )
  londonGap = {
    doc: graphDoc(
      'london-gap',
      'Docklands model buildings drawn in #moglob only (the gap): named buildings',
      'The named buildings of public/london/gap.json: the Docklands model (londat cwplans/docklands/data/area.js) ' +
        'buildings that neither the London world (map.json, context.json) nor the Moglob cells draw, drawn in #moglob ' +
        'as one mesh (docs/moglob-gap-20261214.md). OpenStreetMap ids and facts from londat building-keys.json. ' +
        '"drawn" is london-gap:<row of gap.json buildings>.',
      ['osm', 'wikidata', 'lidar'],
      gapFeatures,
      {
        inputs: [
          {
            '@type': 'Input',
            file: 'londat cwplans/docklands/data/area.js',
            sha256: sha(Buffer.from(areaText)),
          },
          {
            '@type': 'Input',
            file: 'londat cwplans/docklands/data/building-keys.json',
            sha256: sha(keysBytes),
          },
          { '@type': 'Input', file: 'public/london/gap.json', rows: gap.buildings.length },
        ],
      },
      { Building: ['osm'] },
    ),
    stats: { features: gapFeatures.length, gap_rows: gap.buildings.length, unnamed_skipped: gapUnnamed },
  }
  return {
    doc,
    stats: {
      features: features.length,
      buildings: byOsm.size,
      named_buildings: [...byOsm.values()].filter((b) => b.name).length,
      drawn_linked: linked,
      drawn_unlinked: unlinked,
      places: A.places.filter((p) => p.name).length,
      water: water.size,
      roads: roads.size,
      road_files: roadFiles,
      housename_only_names_dropped: lostHousename,
    },
  }
}

// ---------- Moglob cells: named buildings within 40 km
function buildCells() {
  const index = JSON.parse(readFileSync(resolve(app, 'public/moglob/cells.json')))
  const R = 40000
  const features = []
  const inputs = []
  const credits = new Set()
  for (const [key, repo] of index.cells) {
    const file = resolve(MOGLOB, repo, 'data/cells', key, 'features.json')
    if (!existsSync(file)) continue
    const bytes = readFileSync(file)
    const d = JSON.parse(bytes)
    const col = Object.fromEntries(d.buildings_fields.map((f, i) => [f, i]))
    let n = 0
    d.buildings.forEach((row, i) => {
      const v = (f) => (col[f] != null ? row[col[f]] : null)
      const lon = v('lon'),
        lat = v('lat')
      const p = frame.toLocal(lon, lat, DOCKLANDS.origin.h)
      if (Math.hypot(p[0], p[2]) > R) return
      const id = String(v('osm_id') ?? '')
      const name = v('name')
      if (!name) return
      const hs = v('height_source')
      features.push({
        '@id': /^[wrn]\d+$/.test(id) ? osmIri(id) : KG_BASE + 'moglob-cells#' + key + '-' + i,
        '@type': 'Building',
        name,
        ...(v('name_alt') ? { name_alt: String(v('name_alt')) } : {}),
        kind: v('kind') && v('kind') !== 'yes' ? String(v('kind')).replace(/_/g, ' ') : 'building',
        ...(/^[wrn]\d+$/.test(id) ? { osm: id } : {}),
        ...(v('parent') ? { part_of: String(v('parent')) } : {}),
        ...(v('wikidata') ? { wikidata: v('wikidata') } : {}),
        height_m: r1(v('height_m')),
        height_source: hs,
        ...(v('levels') != null ? { levels: v('levels') } : {}),
        ...(v('ground_m') != null ? { ground_geoid_m: r1(v('ground_m')) } : {}),
        lon: r6(lon),
        lat: r6(lat),
        drawn: ['cell:' + key + '#' + i],
        tile: v('tile'),
      })
      n++
    })
    if (n) {
      inputs.push({
        '@type': 'Input',
        file: repo + '/data/cells/' + key + '/features.json',
        sha256: sha(bytes),
        rows: n,
      })
      credits.add(d.credit)
    }
  }
  const doc = graphDoc(
    'moglob-cells',
    'Moglob cells: named buildings within 40 km of Canary Wharf',
    'The named buildings of the Moglob building cells (features.json, format place-features-1) within 40 km of One ' +
      'Canada Square, the reach of #moglob. "drawn" is cell:<cell key>#<row>: the row is the _FEATURE_ID_0 of the ' +
      'level-13 tile named in "tile". ground_geoid_m is the globe\'s ground (metres above the EGM96 geoid).',
    ['overture', 'osm', 'ghsl', 'wikidata'],
    features,
    { inputs, cell_credit: [...credits] },
    { Building: ['overture', 'osm'] },
  )
  return { doc, stats: { features: features.length, cells: inputs.length } }
}

// ---------- write, then read back with Factoidal and with the page reader
async function check(name, text) {
  const json = JSON.parse(text)
  const g = readGraph(json, KG_BASE + name)
  const r = await checkGraphRdf(text)
  const types = {}
  for (const f of g.features) types[f.type] = (types[f.type] ?? 0) + 1
  for (const [t, n] of Object.entries(types))
    if (r.types[t] !== n)
      throw Error(name + ': Factoidal counts ' + r.types[t] + ' ' + t + ', the page reader ' + n)
  return { types, factoidal: r }
}

const results = {}
for (const [name, build] of [
  ['london', buildLondon],
  ['london-gap', () => londonGap ?? (buildLondon(), londonGap)],
  ['moglob-cells', buildCells],
]) {
  const file = resolve(OUT, name + '.jsonld')
  let text
  if (CHECK_ONLY) text = readFileSync(file, 'utf8')
  else {
    const { doc, stats } = build()
    text = JSON.stringify(doc)
    mkdirSync(OUT, { recursive: true })
    writeFileSync(file, text + '\n')
    results[name] = { stats }
  }
  results[name] = { ...results[name], bytes: Buffer.byteLength(text), ...(await check(name, text)) }
}
console.log(JSON.stringify(results, null, 1))
