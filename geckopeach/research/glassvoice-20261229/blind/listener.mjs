// A listener by program: a hidden value for each kind, chance for each clip. How often does the page give the right line?   node listener.mjs
import { CLIPS, lines, tally } from '../../../glass/code.js'
let s = 20261229
const random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const chance = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())
const cases = {
  'all physical voices are robots': { H: 4.6, K: 4.6, P: 1.4, F: 1.4, O: 1.4, S: 1.4, B: 1.4 },
  'Glassvoice in between, ours a robot': { H: 4.6, K: 4.6, P: 3, F: 3, O: 1.4, S: 1.4, B: 1.4 },
  'Glassvoice a person, ours a robot': { H: 4.6, K: 4.6, P: 4.6, F: 4.6, O: 1.4, S: 1.4, B: 1.4 },
  'training helps by 1 step (both)': { H: 4.6, K: 4.6, P: 2, F: 2, O: 1.4, S: 2.4, B: 2.4 },
  'training helps by 2 steps (both)': { H: 4.6, K: 4.6, P: 2, F: 2, O: 1.4, S: 3.4, B: 3.4 },
  'only the new rhythm helps, 2 steps': { H: 4.6, K: 4.6, P: 2, F: 2, O: 1.4, S: 1.4, B: 3.4 },
  'readers heard as bdl was (4.0)': { H: 4, K: 4.6, P: 1.4, F: 1.4, O: 1.4, S: 1.4, B: 1.4 },
}
for (const sd of [0.7, 1.2]) for (const [name, v] of Object.entries(cases)) {
  const n = {}
  for (let i = 0; i < 4000; i++) for (const x of lines(tally(CLIPS.map((c) => Math.min(5, Math.max(1, Math.round(v[c.kind] + sd * chance()))))))) n[x.rule] = (n[x.rule] || 0) + 1
  console.log(`SD ${sd}  ${name.padEnd(38)}`, Object.entries(n).sort().map(([k, x]) => `${k} ${Math.round(x / 40)}`).join('  '))
}
