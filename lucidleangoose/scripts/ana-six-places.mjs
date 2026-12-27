// How often does a network win at each of the six apples of the page? No browser: the page's own solver, in the rhythm of pick.js, new noise in each trial.
// node scripts/ana-six-places.mjs <network file> [rows of six, 50]. Record: docs/people-body/orchard-pick.md
import { readFileSync } from 'node:fs'
import { CROP } from '../src/engine/ana/crop.js'
const [file, rows = '50'] = process.argv.slice(2), here = (p) => new URL(p, import.meta.url)
const w = (await WebAssembly.instantiate(readFileSync(here('../docs/studies/rummage/ana.wasm')), {})).instance.exports, net = readFileSync(file ?? here('../docs/studies/rummage/orchard-policy.bin'))
const room = w.bin_room(net.byteLength); new Uint8Array(w.memory.buffer, room, net.byteLength).set(net); w.bin_learned(); w.bin_who(0)
const state = () => new Float32Array(w.memory.buffer, w.bin_state(), 1040), tree = () => new Float32Array(w.memory.buffer, w.bin_tree_state(), 52), run = (s) => { for (let i = 0; i < s * 30; i++) w.bin_step() }
const wins = CROP.map(() => 0); let falls = 0, noise = 1000
for (let r = 0; r < +rows; r++) for (let k = 0; k < CROP.length; k++) {
  const { seed, set } = CROP[k]
  if (k === 0) { w.bin_inner(1, 0, 0); w.bin_noise(++noise); w.bin_tree(0, seed, set, 1, 0) } else { w.bin_mode(3); w.bin_tree_coming(seed, set); run(2.6); w.bin_noise(++noise); w.bin_tree_next(0, seed, set) }
  let won = false
  for (let i = 0; i < 30 * 11.9 && !won; i++) { w.bin_step(); const s = state(); won = s[1] > 0; if (s[2] > 0 || (!won && !tree()[1] && s[291] < 0.25)) break }
  if (won) { wins[k]++; run(3.4) } else run(0.7)
  if (state()[2] > 0) { falls++; break }
}
console.log(`${file ?? 'network of the page'}: wins of ${rows} at each apple ${wins.join(', ')}; all ${(100 * wins.reduce((a, b) => a + b) / rows / CROP.length).toFixed(1)} %; falls ${falls}`)
