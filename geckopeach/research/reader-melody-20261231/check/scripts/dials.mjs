// The new persons beside the present ones at the ends of the dials: peak, level, clicks (steps of 12 dB in 1 ms over 7 kHz), samples that are not finite.   node dials.mjs <page folder> <texts.json> <noise>
import { readFileSync } from 'node:fs'
import { load } from '../../scripts/open.mjs'
const [page, input, noise] = process.argv.slice(2)
const e = await load(page)
const T = Object.values(JSON.parse(readFileSync(input))).filter((_, i) => i % 3 === 0)
const b = [1, -2, 1] // second difference: over 7 kHz mostly
for (const [rate, pitch] of [[1, 1], [0.7, 1], [1.3, 1], [1, 0.8], [1, 1.3], [1.3, 1.3], [0.7, 0.8]]) for (const person of ['manboth', 'mantune', 'womanclear', 'womantune']) {
  let [peak, bad, energy, n, clicks, over] = [0, 0, 0, 0, 0, 0]
  for (const text of T) {
    const x = e.sayAll(text, { person, rate, pitch }, [+noise])[0]
    const step = 48
    const p = []
    for (let i = 2; i < x.length; i++) {
      const v = Math.abs(x[i]); peak = Math.max(peak, v); if (!Number.isFinite(x[i])) bad++; energy += v * v; if (v > 1) over++
      const d = b[0] * x[i] + b[1] * x[i - 1] + b[2] * x[i - 2]; p[Math.floor(i / step)] = (p[Math.floor(i / step)] ?? 0) + d * d
    }
    const high = [...p].sort((a, c) => a - c)[Math.floor(p.length * 0.9)]
    for (let k = 2; k < p.length - 1; k++) if (p[k] > 16 * p[k - 1] && p[k] > 16 * p[k - 2] && p[k] > 4 * high) clicks++
    n += x.length
  }
  console.log(`speed ${rate} pitch ${pitch} ${person.padEnd(10)} peak ${peak.toFixed(2)} samples over 1: ${over}, level ${(10 * Math.log10(energy / n)).toFixed(1)} dB, sharp steps ${(clicks / (n / 48000)).toFixed(2)}/s, not finite ${bad}`)
}
