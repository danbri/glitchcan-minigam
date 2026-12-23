// Which part of the live tube makes the difference to the training copy?  node branches.mjs <control dir> <out dir> <ids> <variant>
// variants: base | ns6 | nl10 | at7 (pocket one section nearer to the lips) | vel17 | all (branches of the training tube of 43 sections) | n43..n47
import { readFileSync, mkdirSync } from 'node:fs'
import { ControlVoice } from '../../../src/control-voice.js'
import { writeWav } from '../../../tools/analysis.mjs'
import { withVoice } from '../tract/values.mjs'
const [dir, out, ids, v] = process.argv.slice(2); mkdirSync(`${out}/${v}`, { recursive: true })
for (const id of ids.split(',')) withVoice(() => {
  const c = JSON.parse(readFileSync(`${dir}/${id}.json`)); if (/^n\d/.test(v)) c.n = +v.slice(1)
  const V = new ControlVoice(48000, c), t = V.tract; if (id === ids.split(',')[0]) console.log(v, 'n', t.n, 'pocket', t.ns, 'at', t.sideAt, 'lateral', t.nl, 'at', t.latAt, 'nose', t.nn, 'at', t.velumAt, 'walls', [...t.wj].join(' '))
  if (v === 'ns6' || v === 'all') { t.ns = 6; t.SR = new Float64Array(6); t.SL = new Float64Array(6) }
  if (v === 'nl10' || v === 'all') { t.nl = 10; t.LR = new Float64Array(10); t.LL = new Float64Array(10) }
  if (v === 'at7') t.sideAt = 7
  if (v === 'vel17') t.velumAt = 17
  const y = new Float32Array(Math.round(c.dur * 48000)); V.render(y); writeWav(`${out}/${v}/${id}.wav`, y, 48000)
})
