// JavaScript against Python: the network and the filter at 16,000 samples in a second.   node equal.mjs <root of make.mjs> <kind> <ids> <out folder>   -> <out>/<id>.f32: the numbers of all pulses, then the corrected sound (noise 1). Then python3 hers.py equal.py
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { CorrectionNet, Corrector, PulseFilter } from '../../../correction.js'
const [root, kind, ids, out] = process.argv.slice(2)
const D = new URL('../../../data/', import.meta.url)
const bin = readFileSync(new URL('new-voice-correction-woman.bin', D))
const net = new CorrectionNet(JSON.parse(readFileSync(new URL('new-voice-correction-woman.json', D), 'utf8')), new Int8Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length)))
const floats = (f, T) => { const b = readFileSync(f); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
mkdirSync(out, { recursive: true })
for (const id of ids.split(',')) {
  const J = JSON.parse(readFileSync(`${root}/${kind}/${id}.json`, 'utf8'))
  const ctl = floats(`${root}/${kind}/${id}.ctl`, Float32Array)
  const x = floats(`${root}/${kind}/${id}.bin`, Int16Array)
  const c = new Corrector(net)
  const all = []
  let k = 0
  const began = performance.now()
  // In small pieces, as on the page.
  for (let from = 0; from < J.steps; from += 10) {
    const to = Math.min(J.steps, from + 10)
    for (let i = from; i < to; i++) { const p = 40 * Math.min(i, J.rows - 1); c.addStep(ctl.subarray(p, p + 40), (name) => ctl[40 * J.rows + J.names.indexOf(name) * J.steps + i]) }
    const last = to === J.steps
    for (; k < J.times.length && (last || J.times[k] <= (to - 1) * 0.01); k++) c.addPulse(J.times[k], J.slack[k], J.level[k])
    all.push(c.next(last))
  }
  const ms = performance.now() - began
  const values = new Float32Array(144 * k)
  for (const { first, values: v } of all) values.set(v, 144 * first)
  // Ours comes 86 samples after the teacher's: the pieces round the closings are cut from the sound 86 samples later.
  const f = new PulseFilter(16000)
  f.add({ first: 0, values })
  const y = new Float32Array(J.n)
  for (let i = 0; i < J.n + f.late; i++) {
    const at = i + 86
    f.run(at < J.n ? x[at] / 8192 : 0, at < J.n ? x[J.n + at] / 8192 : 0, 0, J.times)
    if (i >= f.late) y[i - f.late] = f.pulse + f.breath
  }
  writeFileSync(`${out}/${id}.f32`, Buffer.concat([Buffer.from(values.buffer), Buffer.from(y.buffer)]))
  console.log(id, k, 'pulses', all.map((a) => a.values.length / 144).reduce((a, b) => a + b), 'with numbers; network', (ms / J.steps / 10).toFixed(4), 'of real time')
}
