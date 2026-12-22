// Compare the Rust port (src/sound.rs) with geckopeach/src/transfer.js on random tubes.
// cargo run --release --bin tubes | node tools/check-sound.mjs
import { formantsCPU } from '../../../geckopeach/src/transfer.js'
import { readFileSync } from 'node:fs'
let worst = 0, sum = 0, n = 0, odd = 0
for (const line of readFileSync(0, 'utf8').trim().split('\n')) {
  const t = JSON.parse(line), fs = 35000 / (2 * t.cm / t.a.length), js = formantsCPU(t.a, fs, 3)
  for (let i = 0; i < 3; i++) { if (t.f[i] >= 3900 || js[i] >= 3900) continue; const e = Math.abs(t.f[i] - js[i]); if (e > 25) { odd++; console.log(t.f.map(Math.round), js.map(Math.round)); break } worst = Math.max(worst, e); sum += e; n++ }
}
console.log(`${n} formants: mean difference ${(sum / n).toFixed(2)} Hz, largest ${worst.toFixed(1)} Hz; ${odd} tubes with a different peak list`)
