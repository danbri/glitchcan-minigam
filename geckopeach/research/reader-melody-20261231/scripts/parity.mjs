// Does the browser code draw the melody of the Python network? Without chance both must be the same, to the rounding of the weights.
//   python3 parity.py <net.pkl> <table prefix> <out.json> 40 && node parity.mjs <page with the engine of engine.py> <out.json>
import { readFileSync as read } from 'node:fs'
const [page, file] = process.argv.slice(2)
const url = (f) => 'file://' + page + '/engine/' + f
const { readBothWays } = await import(url('new-voice.js'))
const { ReaderMelody } = await import(url('reader-melody.js'))
const { withMatrices } = await import(url('geckospeach.js'))
const D = page + '/engine/data/new-voice-tune.'
const net = new ReaderMelody(withMatrices(read(D + 'json', 'utf8'), read(D + 'bin').slice().buffer), readBothWays)
net.chance = net.chanceInside = 1e-3
let worst = 0, all = 0, n = 0
for (const { rows, y } of JSON.parse(read(file, 'utf8'))) {
  const { out } = net.draw(net.readBothWays(net.enc, rows), () => 0.75) // cosine of 0.75 turns = 0: no chance
  out.forEach((v, i) => v.forEach((a, k) => { const d = Math.abs(a - y[i][k]) * 3; worst = Math.max(worst, d); all += d * d; n++ }))
}
console.log(n, 'pitch values, root mean square difference', Math.sqrt(all / n).toFixed(3), 'semitones, largest', worst.toFixed(3))
