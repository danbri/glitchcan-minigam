// Run with Node. Optional argument is a second lucidleangoose checkout for a before/after comparison.
// The cases rotate each frame. CPU times include both wings and the skin channels.
import { deepStrictEqual } from 'node:assert'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { squibbDrivenWings } from '../src/worlds/squibb-body.js'
import doc from '../public/dragon/squibb.json' with { type: 'json' }

const base = process.argv[2]
const previous = base && (await import(pathToFileURL(resolve(base, 'src/worlds/squibb-body.js')))).squibbDrivenWings
const flight = { air: 1, power: 0.6, speed: 22, bank: 0 }
function sample(name, create, distance) {
  const figure = create(doc)
  const signals = {}
  const cpu = []
  return {
    signals,
    step(dt, count) {
      const start = process.cpuUsage()
      figure.step(dt, signals, flight, distance)
      const { user, system } = process.cpuUsage(start)
      if (count) cpu.push((user + system) / 1000)
    },
    summary() {
      cpu.sort((a, b) => a - b)
      return { name, soft: figure.wings.sim.model.substeps, frames: cpu.length, medianMs: cpu[240], p90Ms: cpu[432] }
    },
  }
}
for (const hz of [72, 90]) {
  const near = sample('near', squibbDrivenWings, 50)
  const far = sample('far', squibbDrivenWings, 300)
  const cases = [near, far]
  const before = previous && sample('before', previous, 50)
  if (before) cases.push(before)
  let maxStrokeDeg = 0
  for (let i = 0; i < 600; i++) {
    for (let j = 0; j < cases.length; j++) cases[(i + j) % cases.length].step(1 / hz, i >= 120)
    if (before) deepStrictEqual(near.signals, before.signals)
    for (const side of ['leftStroke', 'rightStroke'])
      maxStrokeDeg = Math.max(maxStrokeDeg, Math.abs(near.signals[side][2] - far.signals[side][2]))
  }
  console.log(JSON.stringify({ hz, maxStrokeDeg: +maxStrokeDeg.toFixed(3), cases: cases.map((c) => c.summary()) }))
}
