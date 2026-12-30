// The numbers of the network and the white source in JavaScript, for equal.py.   node equal.mjs <folder with new-voice-pulses.*> <out.json>
import { readFileSync, writeFileSync } from 'node:fs'
import { pulseNetwork, WholePulses, RATE, LONG } from '../../../whole-pulses.js?v=20261230rhythm'
const [folder, out] = process.argv.slice(2)
const b = readFileSync(folder + '/new-voice-pulses.bin')
const net = pulseNetwork(readFileSync(folder + '/new-voice-pulses.json', 'utf8'), b.buffer.slice(b.byteOffset, b.byteOffset + b.length))
const flat = Float64Array.from({ length: 257 }, (_, i) => Math.cos((2 * Math.PI * i) / 256))
const w = new WholePulses(net, { person: [0.6, 0.3, 0.4, -0.6] }, { curves: [flat, flat, flat, flat, flat], returnPhase: 0.2 }, 'equal')
const chance = []
const normal = w.normal
w.normal = () => { const v = normal(); chance.push(v); return v }
const rows = []
let t = 0.05
const P = []
for (let k = 0; k < 60; k++) {
  const T = 0.008 + 0.002 * Math.sin(k / 9)
  const c = [-0.4 * Math.cos(k / 7) - 0.4, 0.2, -0.2, 0, -0.1, -1, -1.6, -2.4, Math.log2(1 / T / 150), Math.min(3, (k * T) / 0.05), 3]
  const p = w.next(c, k === 0)
  const time = Math.round((t + p.late * T) * RATE) / RATE // whole samples only here: the audio thread moves each pulse to its exact time
  P.push({ ...p, T, t, move: time - t, time, at: w.place(time) })
  rows.push(c)
  t += T
}
const sound = new Float64Array(Math.ceil((t + 0.05) * RATE))
P.forEach((p, k) => {
  const at = Math.round(p.time * RATE)
  const x = w.white({ ...p }, P[k - 1]?.noise, P[k + 1]?.noise)
  for (let i = -300; i <= 300; i++) if (at + i >= 0) sound[at + i] += x[(i + 1024) % 1024]
})
writeFileSync(out, JSON.stringify({ rate: RATE, person: w.own.person, rows, chance, T: P.map((p) => p.T), t: P.map((p) => p.t), a: P.map((p) => [...p.a]), late: P.map((p) => p.late), at: P.map((p) => p.time), gain: P.map((p) => p.gain), noise: P.map((p) => [...p.noise]), sound: [...sound], ring: w.noise.map((v) => Array.from({ length: sound.length }, (_, i) => v[w.place(i / RATE)])) }))
