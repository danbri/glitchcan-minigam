// Check of the method: the man's excitation INSIDE our tube, in place of the exchange of envelopes at the output.
//   node intract.mjs <dir> <ids>     reads <dir>/X/<id>.wav (48 kHz, from intract.py), writes <dir>/I/<id>.wav. Frication and bursts stay the engine's.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { planB } from '../../../../tools/ceiling.mjs'
import { Engine } from '../../../../src/engine.js'
import { VOICES } from '../../../../src/voices.js'
import { writeWav } from '../../../../tools/analysis.mjs'
const [dir, ids] = process.argv.slice(2); const FS = 48000
const f32 = (p) => { const b = readFileSync(p); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
mkdirSync(dir + '/I', { recursive: true })
for (const r of JSON.parse(readFileSync(dir + '/lref.json', 'utf8')).filter((r) => ids.split(',').includes(r.id))) {
  const sc = planB(r), out = new Float32Array(Math.ceil((sc.duration + 0.1) * FS)), X = f32(`${dir}/X/${r.id}.f32`)
  const e = new Engine(FS, VOICES.man, 7), g = e.core.glottis, st = g.step.bind(g); let n = 0; e.play(sc)
  g.step = () => { const v = st(), a = Math.min(1, g.target.voicing); const x = n < X.length ? X[n] : 0; n++; return x * a + v * (1 - a) * (a < 0.02 ? 1 : 0) }
  e.render(out); let pk = 1e-9; for (const x of out) pk = Math.max(pk, Math.abs(x)); writeWav(`${dir}/I/${r.id}.wav`, Float32Array.from(out, (x) => (x * 0.7) / pk), FS)
}
