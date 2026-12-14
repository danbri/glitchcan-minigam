#!/usr/bin/env node
// Build public/moglob/greens.json: OpenStreetMap green areas round the
// Docklands (leisure=park, landuse=forest, landuse=grass, natural=wood,
// natural=scrub) for the #moglob SDF trees. Input: londat
// cwplans/docklands/data/trees.json (its "greens" from the OSM Greater London
// extract of 2026-10-01, by londat tools/build-trees.mjs). Only the OSM rings
// are kept: no tree inventory records, no other source.
// Run: node scripts/build-greens.mjs [path to londat trees.json]
// Why and how it is used: docs/sdf-nature-20261214.md
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const input = process.argv[2] ?? '/home/user/londat/cwplans/docklands/data/trees.json'
const output = fileURLToPath(new URL('../public/moglob/greens.json', import.meta.url))
export const KINDS = ['natural=wood', 'landuse=forest', 'natural=scrub', 'leisure=park', 'landuse=grass']

const bytes = readFileSync(input)
const data = JSON.parse(bytes)
const osm = data.sources.find((s) => s.key === 'osm')
const dm = (v) => Math.round(v * 10)
const greens = []
for (const g of data.greens) {
  if (g.source !== 'osm') continue
  const kind = KINDS.indexOf(g.kind)
  if (kind < 0) continue
  const row = [kind, g.id, g.ring.map(dm)]
  if (g.holes?.length) row.push(g.holes.map((h) => h.map(dm)))
  greens.push(row)
}
const out = {
  format: 'moglob-greens-1',
  about:
    'OpenStreetMap green areas in the Docklands model box, for illustrative SDF trees in #moglob. Coordinates: ' +
    'Docklands model frame in decimetres (x = E - 537550, z = -(N - 180300)), rings outer and not closed. ' +
    'Row: [kind index, OSM id (w = way, r = relation), ring, holes?]. Built by lucidleangoose/scripts/build-greens.mjs.',
  kinds: KINDS,
  source: {
    name: osm.name,
    licence: osm.licence,
    attribution: osm.attribution,
    url: osm.url,
    via: 'danbri/londat cwplans/docklands/data/trees.json (greens, source "osm"), built ' + data.built,
    sha256: createHash('sha256').update(bytes).digest('hex'),
  },
  credit: '© OpenStreetMap contributors (ODbL 1.0)',
  greens,
}
writeFileSync(output, JSON.stringify(out))
const counts = KINDS.map((k, i) => k + ' ' + greens.filter((g) => g[0] === i).length)
console.log('wrote ' + output + ': ' + greens.length + ' rings (' + counts.join(', ') + '), ' + JSON.stringify(out).length + ' bytes')
