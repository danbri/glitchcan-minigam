// The knowledge graph of the Earth worlds (#london, #moglob): buildings,
// places, water and roads with names, kinds, heights, OpenStreetMap and
// Wikidata ids, each linked to the geometry the world draws ("drawn":
// london-map:<row>, london-context:<row>, london-gap:<row> (#moglob only),
// cell:<cell key>#<_FEATURE_ID_0>).
// Files: public/kg/*.jsonld, JSON-LD with an inline "@vocab" and nothing else
// (repo rule: no remote @context), made by scripts/build-kg.mjs. The page
// reads them as plain JSON: with only "@vocab" the compact keys are the
// vocabulary terms. The same files parse as RDF with @factoidal/core in Node
// (kg-rdf.js); Factoidal is not loaded in the page (its engine is 32 MB of
// WebAssembly). Loaded lazily (on the first tool call that needs it) and only
// from the page's own origin. No three.js here.
// Design, sources, licences, dropped fields: docs/knowledge-graph-20261214.md
import { sameOrigin } from './place-layers.js'

export const KG_VOCAB = 'https://danbri.github.io/glitchcan-minigam/lucidleangoose/vocab/kg#'
export const KG_BASE = 'https://danbri.github.io/glitchcan-minigam/lucidleangoose/kg/'
export const KG_FORMAT = 'lucid-goose-kg-1'
/** Graph files of each world, relative to the app's base URL. */
export const KG_FILES = Object.freeze({
  london: ['kg/london.jsonld'],
  moglob: ['kg/london.jsonld', 'kg/london-gap.jsonld', 'kg/moglob-cells.jsonld'],
})

// The fields a feature keeps (an allowlist), and a second check on names of
// fields: CLAUDE.md data ethics (no personal, memorial, sponsorship or
// address fields; the cwplans exception does not apply in this repository).
const KEEP = [
  'name',
  'name_alt',
  'kind',
  'description',
  'class',
  'osm',
  'part_of',
  'wikidata',
  'height_m',
  'top_m',
  'ground_m',
  'ground_geoid_m',
  'height_source',
  'height_wikidata',
  'levels',
  'floors',
  'opened',
  'water_level_m',
  'lon',
  'lat',
  'tile',
]
export const FORBIDDEN_FIELD =
  /sponsor|memorial|dedicat|funder|in.?memory|obituar|owner|resident|occupant|address|addr|postcode|housename|compan|homes|person|people/i
const TYPES = ['Building', 'Place', 'Water', 'Road']

export class GraphError extends Error {}

/** WKT MULTILINESTRING or LINESTRING (lon lat order) -> [[[lon, lat], ...], ...] */
export function readWkt(wkt) {
  const s = String(wkt ?? '').trim()
  const m = /^(MULTI)?LINESTRING\s*\((.*)\)$/i.exec(s)
  if (!m) return []
  const body = m[1] ? m[2] : '(' + m[2] + ')'
  const parts = []
  for (const p of body.matchAll(/\(([^()]*)\)/g)) {
    const pts = p[1]
      .split(',')
      .map((xy) => xy.trim().split(/\s+/).map(Number))
      .filter((xy) => xy.length === 2 && xy.every(Number.isFinite))
    if (pts.length > 1) parts.push(pts)
  }
  return parts
}

const iri = (v) => (typeof v === 'string' ? v : (v?.['@id'] ?? null))
/**
 * Read one graph document. Refuses any @context other than {"@vocab": KG_VOCAB}.
 * Returns { id, name, about, sources, dropped, features }.
 */
export function readGraph(json, url = '') {
  const ctx = json?.['@context']
  if (!ctx || typeof ctx !== 'object' || Array.isArray(ctx) || Object.keys(ctx).join() !== '@vocab')
    throw new GraphError(url + ': the @context must be {"@vocab": "' + KG_VOCAB + '"} and nothing else')
  if (ctx['@vocab'] !== KG_VOCAB) throw new GraphError(url + ': unknown vocabulary ' + ctx['@vocab'])
  if (json.format !== KG_FORMAT) throw new GraphError(url + ': expected format ' + KG_FORMAT)
  const sources = new Map()
  for (const s of [json.source ?? []].flat())
    if (s?.key)
      sources.set(s.key, { key: s.key, name: s.name, licence: s.licence, credit: s.credit, url: s.url })
  const typeSource = new Map(
    [json.type_source ?? []].flat().map((t) => [t.for_type, [t.source_key ?? []].flat()]),
  )
  const heightKey = new Map(
    [json.height_source_key ?? []].flat().map((t) => [t.height_source, t.source_key]),
  )
  const features = []
  for (const f of [json.feature ?? []].flat()) {
    const type = [f['@type']].flat().find((t) => TYPES.includes(t))
    if (!type) continue
    const out = { id: iri(f), type }
    for (const k of KEEP) if (f[k] != null && !FORBIDDEN_FIELD.test(k)) out[k] = f[k]
    out.drawn = [f.drawn ?? []].flat().map(String)
    const keys = new Set(typeSource.get(type) ?? [])
    if (out.wikidata) keys.add('wikidata')
    if (heightKey.has(out.height_source)) keys.add(heightKey.get(out.height_source))
    out.sources = [...keys].filter((k) => sources.has(k))
    if (out.top_m == null && Number.isFinite(out.ground_m) && Number.isFinite(out.height_m))
      out.top_m = Math.round((out.ground_m + out.height_m) * 10) / 10
    if (f.wkt) out.path = readWkt(f.wkt)
    if (!Number.isFinite(out.lon) || !Number.isFinite(out.lat)) continue
    features.push(out)
  }
  return {
    id: json['@id'] ?? url,
    name: json.name ?? null,
    about: json.about ?? null,
    sources,
    dropped: [json.dropped ?? []]
      .flat()
      .map((d) => ({ of: d.of, field: [d.field ?? []].flat(), why: d.why })),
    features,
  }
}

const words = (s) => String(s ?? '').toLowerCase()
/** Search score as Moglob's findPlaces: exact 0, prefix 1, word 2, contains 3, else 9. */
export function score(name, q) {
  const n = words(name)
  return n === q ? 0 : n.startsWith(q) ? 1 : n.includes(' ' + q) ? 2 : n.includes(q) ? 3 : 9
}

/**
 * An index over graphs. toLocal(lon, lat) -> [x, y, z] in the scene frame
 * (metres, x east, z south). Roads get sample points every `step` metres.
 */
export function createGraphIndex(graphs, toLocal, { cell = 250, step = 20 } = {}) {
  const features = []
  const sources = new Map()
  const seen = new Set()
  for (const g of graphs) {
    for (const [k, s] of g.sources) sources.set(k, s)
    for (const f of g.features) {
      const key = f.id + '|' + f.type
      if (seen.has(key)) continue
      seen.add(key)
      const [x, , z] = toLocal(f.lon, f.lat)
      const out = { ...f, x, z }
      if (f.path) {
        out.samples = []
        for (const part of f.path) {
          const pts = part.map(([lon, lat]) => toLocal(lon, lat))
          for (let i = 0; i + 1 < pts.length; i++) {
            const a = pts[i],
              b = pts[i + 1]
            const L = Math.hypot(b[0] - a[0], b[2] - a[2])
            const n = Math.max(1, Math.ceil(L / step))
            for (let k = 0; k < n; k++)
              out.samples.push([a[0] + ((b[0] - a[0]) * k) / n, a[2] + ((b[2] - a[2]) * k) / n])
          }
          const e = pts.at(-1)
          out.samples.push([e[0], e[2]])
        }
      }
      features.push(out)
    }
  }
  const grid = new Map()
  const put = (x, z, f) => {
    const k = Math.floor(x / cell) + ',' + Math.floor(z / cell)
    let list = grid.get(k)
    if (!list) grid.set(k, (list = new Set()))
    list.add(f)
  }
  const byDrawn = new Map()
  const byId = new Map()
  for (const f of features) {
    if (f.samples) for (const [x, z] of f.samples) put(x, z, f)
    else put(f.x, f.z, f)
    for (const d of f.drawn ?? []) byDrawn.set(d, f)
    if (!byId.has(f.id)) byId.set(f.id, f)
  }
  /** Features with a point (or a road sample) within r metres of x, z. */
  function near(x, z, r, filter = () => true) {
    const out = new Set()
    for (let gx = Math.floor((x - r) / cell); gx <= Math.floor((x + r) / cell); gx++)
      for (let gz = Math.floor((z - r) / cell); gz <= Math.floor((z + r) / cell); gz++)
        for (const f of grid.get(gx + ',' + gz) ?? []) if (filter(f)) out.add(f)
    return [...out].filter((f) => distanceTo(f, x, z) <= r)
  }
  function distanceTo(f, x, z) {
    if (!f.samples) return Math.hypot(f.x - x, f.z - z)
    let d = Infinity
    for (const [sx, sz] of f.samples) d = Math.min(d, Math.hypot(sx - x, sz - z))
    return d
  }
  /** Name search: exact, prefix, word start, contains; ties by name length. Names repeat once. */
  function search(query, limit = 10, filter = () => true) {
    const q = words(query).trim()
    if (q.length < 2) return []
    const hits = []
    for (const f of features) {
      if (!f.name || !filter(f)) continue
      const s = Math.min(score(f.name, q), f.name_alt ? score(f.name_alt, q) : 9)
      if (s < 9) hits.push([f, s])
    }
    hits.sort(
      (a, b) => a[1] - b[1] || a[0].name.length - b[0].name.length || typeRank(a[0]) - typeRank(b[0]),
    )
    const names = new Set()
    const out = []
    for (const [f] of hits) {
      const k = words(f.name)
      if (names.has(k)) continue
      names.add(k)
      out.push(f)
      if (out.length >= limit) break
    }
    return out
  }
  /** Credit lines of the sources these features use. */
  function credits(list) {
    const keys = new Set(list.flatMap((f) => f.sources ?? []))
    return [...keys].map((k) => sources.get(k)).filter(Boolean)
  }
  return {
    features,
    sources,
    near,
    search,
    credits,
    distanceTo,
    drawn: (key) => byDrawn.get(key) ?? null,
    byId: (id) => byId.get(id) ?? null,
    counts: () => Object.fromEntries(TYPES.map((t) => [t, features.filter((f) => f.type === t).length])),
  }
}
const typeRank = (f) => ({ Place: 0, Building: 1, Water: 2, Road: 3 })[f.type] ?? 4

/**
 * Load the graph files of a world from the page's own origin (once per URL).
 * fetchJSON(url) is injectable for tests. Files on another origin are not
 * fetched; they are reported in `errors`.
 */
const cache = new Map()
export async function loadGraphs(
  files,
  { base = '/', page = globalThis.location?.href ?? 'http://localhost/', fetchJSON } = {},
) {
  const get =
    fetchJSON ??
    ((url) =>
      fetch(url).then((r) => (r.ok ? r.json() : Promise.reject(new GraphError(url + ' ' + r.status)))))
  const graphs = [],
    errors = []
  for (const f of files) {
    const url = new URL(base + f, page).href
    if (!sameOrigin(url, page)) {
      errors.push({ url, error: 'not on the page origin; not fetched' })
      continue
    }
    try {
      if (!cache.has(url) || fetchJSON)
        cache.set(
          url,
          Promise.resolve(get(url)).then((j) => readGraph(j, url)),
        )
      graphs.push(await cache.get(url))
    } catch (e) {
      cache.delete(url)
      errors.push({ url, error: String(e?.message ?? e) })
    }
  }
  return { graphs, errors }
}

/** Point in a ring given as flat [x0, z0, x1, z1, ...] (any unit). */
export function inRing(f, x, z) {
  let c = false
  const n = f.length / 2
  for (let k = 0, j = n - 1; k < n; j = k++) {
    const ax = f[2 * k],
      az = f[2 * k + 1],
      bx = f[2 * j],
      bz = f[2 * j + 1]
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c
  }
  return c
}
