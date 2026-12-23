// The network voice from text, offline, as the page makes it (our front end, planner times and pitch).
//   node say.mjs <weights.bin> <texts.json {id: text}> <out dir> [wav rate 48000] [option=value of planSentences or plan ...]
import { readFileSync, mkdirSync } from 'node:fs'
import { loadLexicon, textToPhrases } from '../../../src/g2p.js'
import { plan } from '../../../src/planner.js'
import { VOICES, vowelsFor } from '../../../src/voices.js'
import { NetModel, NetScore, fill, planSentences } from '../../../src/net-voice.js'
import { ControlVoice } from '../../../src/control-voice.js'
import { withVoice } from '../tract/values.mjs'
import { writeWav } from '../../../tools/analysis.mjs'
const here = (p) => new URL('../../../' + p, import.meta.url)
loadLexicon(readFileSync(here('data/cmudict.txt'), 'utf8'))
const T = JSON.parse(readFileSync(here('data/vowels.json'))), [bin, texts, out, ...o] = process.argv.slice(2), fs = +(o[0] || 48000), opt = Object.fromEntries(o.slice(1).map((x) => x.split('=')).map(([a, b]) => [a, +b]))
const b = readFileSync(bin), M = new NetModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), V = VOICES.man; mkdirSync(out, { recursive: true }); const cpu = [0, 0, 0]; let sec = 0
const time = (i, f) => { const t = process.cpuUsage(), r = f(), c = process.cpuUsage(t); cpu[i] += (c.user + c.system) / 1000; return r }
for (const [id, text] of Object.entries(JSON.parse(readFileSync(texts)))) {
  const p = textToPhrases(text), q = time(0, () => planSentences(p, plan(p, V, vowelsFor(T, V), opt), V, opt)), S = new NetScore(M, q.sentences, q.total, q.gci, fs), c = S.empty()
  time(1, () => { let k; while ((k = S.next(50))) fill(c, S.names, k) })
  const y = time(2, () => withVoice(() => { const v = new ControlVoice(fs, c), y = new Float32Array(Math.floor(v.end * fs)); v.render(y); return y }))
  let pk = 0, e = 0; for (const x of y) { if (!Number.isFinite(x)) throw new Error('not finite ' + id); pk = Math.max(pk, Math.abs(x)); e += x * x }
  sec += y.length / fs; writeWav(`${out}/${id}.wav`, y, fs); console.log(id, (y.length / fs).toFixed(2), 's, sentences', q.sentences.length, 'peak', pk.toFixed(2), 'rms', Math.sqrt(e / y.length).toFixed(3))
}
console.log(`${sec.toFixed(1)} s; x real time: planner and features ${(sec * 1000 / cpu[0]).toFixed(0)}, network ${(sec * 1000 / cpu[1]).toFixed(0)}, sound ${(sec * 1000 / cpu[2]).toFixed(1)}`)
