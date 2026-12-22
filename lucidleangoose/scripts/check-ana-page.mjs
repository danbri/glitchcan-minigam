// Wins, falls and "still up after 3 s" on the page's own WebAssembly, each person, with the sliders at random places.
// node check-ana-page.mjs <policy.bin> <first bin> <bins> <persons, for example 0,3> [dull] [tired]   Guide: docs/people-body/rummage-ana.md
import { readFileSync } from 'node:fs'
const [file, first, bins, who, dull = 0, tired = 0] = process.argv.slice(2), here = new URL('../docs/studies/rummage/', import.meta.url)
const w = (await WebAssembly.instantiate(readFileSync(new URL('ana.wasm', here)), {})).instance.exports, net = readFileSync(file)
const at = w.bin_room(net.length); new Uint8Array(w.memory.buffer, at, net.length).set(net); w.bin_learned()
const state = () => new Float32Array(w.memory.buffer, w.bin_state(), 1040), part = (a, b) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x) }
for (const p of who.split(',').map(Number)) { let won = 0, fell = 0, held = 0, late = 0; w.bin_who(p)
  for (let i = 0; i < bins; i++) { const seed = +first + i, rim = .55 + .25 * part(seed, 1), power = .7 + .6 * part(seed, 2), junk = Math.floor(3 * part(seed, 3)); w.bin_inner(+dull, +tired || -1, 0); w.bin_new(0, seed, rim, power, junk, 0)
    let s, n = 0; do { w.bin_step(); s = state(); n++ } while (!s[1] && !s[2] && n < 360); if (s[2]) fell++; if (!s[1]) continue; won++; let up = true
    for (let k = 0; k < 90 && up; k++) { w.bin_step(); s = state(); if (s[2]) late++; up = !s[2] && s[291] >= s[13] } held += up }
  console.log(JSON.stringify({ person: p, bins: +bins, won, fell, held, fellAfterWin: late })) }
