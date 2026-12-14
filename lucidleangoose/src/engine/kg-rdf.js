// The knowledge graph files (public/kg/*.jsonld) read as RDF with
// @factoidal/core, for the build check (scripts/build-kg.mjs) and the tests.
// Node only: the page never imports this file (Factoidal's engine is 32 MB of
// WebAssembly; the page reads the same files as plain JSON, knowledge-graph.js).
// Factoidal notes and limits met: docs/knowledge-graph-20261214.md
import { parse, query, fromQuads } from '@factoidal/core'
import { KG_VOCAB } from './knowledge-graph.js'

const PREFIX = 'PREFIX kg: <' + KG_VOCAB + '>\n'
const value = (t) => (t ? t.value : null)
const rows = (r) => [...r].map((b) => Object.fromEntries([...b].map(([k, v]) => [k, value(v)])))

/**
 * Parse one graph document (JSON-LD text) into Factoidal Datasets, one a chunk
 * of `chunk` features (each chunk a document with the same @id and context).
 * Why chunks: with Factoidal 0.33.0 at Node's default stack, parse of a document
 * over about 1.2 MB (8,000 features) and a query over the merged dataset (about
 * 110,000 quads, made with fromQuads) both stop with "Maximum call stack size
 * exceeded"; parse works with node --stack-size=20000. Features never span
 * chunks, so counts add up and search results merge.
 */
export async function parseGraph(text, chunk = 2000) {
  const json = typeof text === 'string' ? JSON.parse(text) : text
  const list = [json.feature ?? []].flat()
  const out = []
  for (let i = 0; i < Math.max(1, list.length); i += chunk) {
    const part =
      i === 0
        ? { ...json, feature: list.slice(0, chunk) }
        : { '@context': json['@context'], '@id': json['@id'], feature: list.slice(i, i + chunk) }
    out.push(await parse(JSON.stringify(part), { format: 'jsonld' }))
  }
  return out
}
const queryAll = async (chunks, q) =>
  (await Promise.all(chunks.map(async (ds) => rows(await query(ds, q))))).flat()

/** Count features by type with SPARQL; also the timing of parse and query. */
export async function checkGraphRdf(text) {
  const t0 = performance.now()
  const chunks = await parseGraph(text)
  const t1 = performance.now()
  const r = (
    await queryAll(
      chunks,
      PREFIX +
        'SELECT ?type (COUNT(DISTINCT ?f) AS ?n) WHERE { ?g kg:feature ?f . ?f a ?t . BIND(STRAFTER(STR(?t), "#") AS ?type) } GROUP BY ?type',
    )
  ).reduce((m, x) => ((m[x.type] = (m[x.type] ?? 0) + Number(x.n)), m), {})
  const t2 = performance.now()
  return {
    quads: chunks.reduce((n, ds) => n + ds.size, 0),
    chunks: chunks.length,
    types: r,
    parse_ms: Math.round(t1 - t0),
    query_ms: Math.round(t2 - t1),
  }
}

const esc = (s) => String(s).replace(/["\\]/g, '\\$&')
/**
 * find_places in SPARQL: named features whose name contains the query (case
 * folded), with the same ranking as knowledge-graph.js score(), names once.
 */
export async function sparqlSearch(chunks, q, limit = 10) {
  const needle = esc(q.trim().toLowerCase())
  const r = (
    await queryAll(
      chunks,
      PREFIX +
        `SELECT ?f ?name ?type ?score ?rank WHERE {
          ?g kg:feature ?f . ?f a ?t ; kg:name ?name .
          BIND(LCASE(STR(?name)) AS ?n)
          FILTER(CONTAINS(?n, "${needle}"))
          BIND(STRAFTER(STR(?t), "#") AS ?type)
          BIND(IF(?n = "${needle}", 0, IF(STRSTARTS(?n, "${needle}"), 1, IF(CONTAINS(?n, " ${needle}"), 2, 3))) AS ?score)
          BIND(IF(?type = "Place", 0, IF(?type = "Building", 1, IF(?type = "Water", 2, 3))) AS ?rank)
        }`,
    )
  ).sort(
    (a, b) =>
      Number(a.score) - Number(b.score) ||
      a.name.length - b.name.length ||
      Number(a.rank) - Number(b.rank),
  )
  const names = new Set(),
    out = []
  for (const x of r) {
    const k = x.name.toLowerCase()
    if (names.has(k)) continue
    names.add(k)
    out.push(x)
    if (out.length >= limit) break
  }
  return out.map(({ f, name, type }) => ({ f, name, type }))
}

/** Buildings with a Wikidata id and their height, tallest first (SPARQL). */
export async function sparqlTallest(chunks, limit = 5) {
  const r = await queryAll(
    chunks,
    PREFIX +
      `SELECT ?f ?name ?wikidata ?h WHERE { ?f a kg:Building ; kg:name ?name ; kg:wikidata ?wikidata ; kg:height_m ?h }
       ORDER BY DESC(?h) LIMIT ${Number(limit)}`,
  )
  return r.sort((a, b) => Number(b.h) - Number(a.h)).slice(0, limit)
}
