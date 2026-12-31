// The four rooms as files of numbers: 48 kHz, left then right, float32, energy 1 for each ear.   node response.mjs <out folder>      Prints how they fade and how left and right agree.
import { writeFileSync, mkdirSync } from 'node:fs'
import { roomResponse } from '../../../src/polish.js'
const out = process.argv[2]
mkdirSync(out, { recursive: true })
const db = (v) => (10 * Math.log10(v)).toFixed(1)
for (const [name, size] of [['a', 0.1], ['b', 0.35]]) {
  const [l, r] = roomResponse(48000, size)
  writeFileSync(`${out}/${name}.f32`, Buffer.concat([l, r].map((x) => Buffer.from(x.buffer))))
  const e = (x, a, b) => x.slice(a * 48, b * 48).reduce((s, v) => s + v * v, 0)
  const mono = l.map((v, i) => (v + r[i]) / 2)
  console.log(name, 'length', (l.length / 48).toFixed(0), 'ms; energy, dB: 0-20 ms', db(e(l, 0, 20)), '20-50', db(e(l, 20, 50)), '50-100', db(e(l, 50, 100)), 'after 100', db(e(l, 100, 400)), '; mono sum against one ear', db(e(mono, 0, 400)), 'dB')
}
