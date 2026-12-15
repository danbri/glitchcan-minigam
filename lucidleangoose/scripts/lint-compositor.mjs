#!/usr/bin/env node
// Lint compositor graphs: every preset, and any graph given as a JSON file or a short form (the comp= value).
//   node scripts/lint-compositor.mjs                      # all presets, desktop tier
//   node scripts/lint-compositor.mjs --tier quest g.json 'main@person.pixel~m:minimap@person.top'
// Exit 1 on any error. Design: docs/compositor-20261215.md
import { readFileSync } from 'node:fs'
import { PRESETS, fromShort, lint, presetGraph } from '../src/engine/compositor.js'

const args = process.argv.slice(2)
let tier = 'desktop'
const items = []
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--tier') tier = args[++i]
  else items.push(args[i])
}
const graphs = items.length
  ? items.map((x) => [x, x.endsWith('.json') ? JSON.parse(readFileSync(x, 'utf8')) : fromShort(x)])
  : Object.keys(PRESETS).map((id) => ['preset ' + id, presetGraph(id)])
let errors = 0
for (const [name, g] of graphs) {
  const found = lint(g, { tier })
  errors += found.filter((f) => f.level === 'error').length
  console.log((found.some((f) => f.level === 'error') ? 'FAIL ' : found.length ? 'WARN ' : 'OK   ') + name)
  for (const f of found) console.log('     ' + f.level + (f.node ? ' ' + f.node : '') + ': ' + f.message)
}
process.exit(errors ? 1 : 0)
