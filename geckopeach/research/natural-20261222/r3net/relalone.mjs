// Which release costs? One sentence by the page's code with each release away in turn (and all away).  node relalone.mjs <weights.bin> <texts.json> <id> <out dir>
import { readFileSync, mkdirSync } from 'node:fs'
import { withVoice } from '../tract/values.mjs'
import { writeWav } from '../../../tools/analysis.mjs'
import { loadLexicon, textToPhrases, wordVariants } from '../../../src/g2p.js'
import { spoken } from '../../../src/spoken.js'
import { VOICES, vowelsFor } from '../../../src/voices.js'
import { NetModel, NetScore, fill, releases } from '../../../src/net-voice.js'
import { Prosody } from '../../../src/prosody.js'
import { timedSentences } from '../../../src/net-timing.js'
import { ControlVoice } from '../../../src/control-voice.js'
const [bin, texts, id, out] = process.argv.slice(2), rd = (p) => readFileSync(new URL('../../../data/' + p, import.meta.url)); mkdirSync(out, { recursive: true })
loadLexicon(rd('cmudict.txt').toString()); const V = VOICES.man, T = vowelsFor(JSON.parse(rd('vowels.json')), V), P = new Prosody(JSON.parse(rd('prosody-man.json'))), b = readFileSync(bin), M = new NetModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))
const q = JSON.parse(readFileSync(texts))[id], text = spoken(q.text || q, (w) => wordVariants(w).length > 0)
const make = (f, name) => {
  const s = timedSentences(P, textToPhrases(text), V, T, {}); let n = 0; const all = []
  for (const x of s.sentences) { x.rel = releases(x.al, x.al.map((a) => (a[3] >= 0 ? x.words[a[3]] : { st: 0, ini: 0 })), M.head.release).filter((r) => { all.push(r); return f(n++) }) }
  const S = new NetScore(M, s.sentences, s.total, s.gci, 48000), c = S.empty(); let k; while ((k = S.next(50))) fill(c, S.names, k)
  const y = withVoice(() => { const v = new ControlVoice(48000, c), y = new Float32Array(Math.floor(v.end * 48000)); v.render(y); return y }); writeWav(`${out}/${name}.wav`, y, 48000)
  return [all, s.sentences.flatMap((x) => x.al)]
}
const [all, al] = make(() => true, 'all'); make(() => false, 'none'); all.forEach((r, i) => { const p = al.findIndex((a) => a[1] === r.from); console.log(i, al.slice(p - 1, p + 2).map((a) => a[0]).join(' '), 'from', r.from.toFixed(3), 'open', r.open.toFixed(3), 'end', al[p][2].toFixed(3)); make((n) => n !== i, 'no' + String(i).padStart(2, '0')) })
