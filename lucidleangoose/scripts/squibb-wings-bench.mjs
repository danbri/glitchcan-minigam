// Squibb's muscle-driven wings, physics cost per frame at 1 and 10 dragons (step + write) and the panel's read.
// node scripts/squibb-wings-bench.mjs [substeps per s, 120] [soft substeps, 4]. Docs: docs/squibb-anatomy-20261215.md.
import fs from 'node:fs'
import { createSquibbWings } from '../src/worlds/squibb-body.js'
const doc = JSON.parse(fs.readFileSync(new URL('../public/dragon/squibb.json', import.meta.url)))
const sub = +(process.argv[2] ?? 240), soft = +(process.argv[3] ?? 6)
for (const N of [1, 10]) {
  const sqs = Array.from({length:N}, () => { const sq = createSquibbWings(doc); sq.spec.wing.substeps = sub; sq.sim.model.substeps = soft; return sq })
  for (let f=0; f<120; f++) for (const sq of sqs) sq.step(1/60, {power:0.6,speed:22,bank:0,airborne:1}, {})
  const t0 = performance.now(); let read = 0
  const F = 600
  for (let f=0; f<F; f++) for (const sq of sqs) { sq.step(1/60, {power:0.6,speed:22,bank:0,airborne:1}, {}); sq.write({}) }
  const ms = (performance.now()-t0)/F
  const t1 = performance.now(); for (let f=0; f<60; f++) sqs[0].read({}); read = (performance.now()-t1)/60
  const W = sqs[0].spec.mass*9.81; let L=0; for (let f=0; f<240; f++){ sqs[0].step(1/60,{power:0.6,speed:22,bank:0,airborne:1},{}); L+=sqs[0].sim.wings[0].lift+sqs[0].sim.wings[1].lift }
  console.log(JSON.stringify({substeps:sub, soft, dragons:N, ms_per_frame:+ms.toFixed(2), read_ms:+read.toFixed(2), LW:+(L/240/W).toFixed(2)}))
}
