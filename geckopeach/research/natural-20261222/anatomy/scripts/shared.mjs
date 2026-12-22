// Smallest test of one shared body state: the 100 Hz record that made the breath and the voice (lungs.mjs) drives the face reflexes of Lucid Goose
// (lucidleangoose/docs/studies/faces/drive.js, not changed) in Node.   node shared.mjs <x.body.json>
import { readFileSync } from 'node:fs'
import { Reflexes } from '../../../../../lucidleangoose/docs/studies/faces/drive.js'
const B = JSON.parse(readFileSync(process.argv[2], 'utf8')), got = {}
const face = { eyes: [{ yaw: 0, pitch: 0 }, { yaw: 0, pitch: 0 }], jaw: {}, drive: new Float64Array(64), set: (k, v) => { got[k] = v } }, R = new Reflexes(face, 3)
const row = []; const t0 = performance.now()
for (const b of B.body) {
  // the only new code that a page needs: body state -> signal
  R.signal.breath = Math.max(-1, Math.min(1, -b.U / 1.5)); R.signal.vent = 0.1 + 0.25 * b.inhale; R.signal.mouth = { jaw: 0.02 + 0.10 * b.inhale, shut: 0, open: 0.3 * b.inhale, round: 0 }; R.signal.effort = Math.max(0, (b.ps - 6) / 20)
  for (const k in got) got[k] = 0; R.step(0.01); row.push([b.t, b.inhale, got.levatorAlaeque || 0, face.jaw.held, b.V, b.ps])
}
const ms = (performance.now() - t0) / row.length
for (const [a, b] of B.inhale) { const w = row.filter((r) => r[0] >= a - 0.1 && r[0] <= b + 0.1), on = (i, th) => w.find((r) => r[i] > th)?.[0], pk = (i) => w.reduce((m, r) => (r[i] > m[i] ? r : m), w[0]); console.log('inhalation', a.toFixed(2), 'to', b.toFixed(2), 's: air starts', on(1, 0.05)?.toFixed(2), 'nostril muscle starts', on(2, 0.005)?.toFixed(2), 'peaks', pk(1)[0].toFixed(2), pk(2)[0].toFixed(2), 'drive', pk(2)[2].toFixed(3), 'jaw', pk(3)[3].toFixed(3), 'rad; lung', w[0][4].toFixed(2), '->', w[w.length - 1][4].toFixed(2), 'l') }
console.log('reflex step', ms.toFixed(4), 'ms for each 10 ms')
