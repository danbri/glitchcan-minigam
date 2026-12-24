// Any text through the trial voice, without a page: no crash, no unknown phone, no value that is not a number, times in order.
//   node geckopeach/tools/net-text-test.mjs [file.json with more texts]      odd texts, Harvard sentences and long texts; the tracks of the network, not the sound
import { readFileSync } from 'node:fs'
import { loadLexicon, textToPhrases, wordVariants } from '../src/g2p.js'
import { spoken } from '../src/spoken.js'
import { VOICES, vowelsFor } from '../src/voices.js'
import { NetModel, NetScore } from '../src/net-voice.js'
import { Prosody } from '../src/prosody.js'
import { timedSentences } from '../src/net-timing.js'
const rd = (p) => readFileSync(new URL('../data/' + p, import.meta.url))
loadLexicon(rd('cmudict.txt').toString())
const V = VOICES.man, T = vowelsFor(JSON.parse(rd('vowels.json')), V), timing = {}, prosodyOf = (M) => { const f = M.head.timing || 'prosody-man.json'; return (timing[f] ||= new Prosody(JSON.parse(rd(f)))) }, MODELS = ['net-man2.bin', 'net-voices.bin'].flatMap((f) => {
  const b = rd(f), F = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), head = JSON.parse(new TextDecoder().decode(new Uint8Array(F, 4, new DataView(F).getUint32(0, true))))
  return (head.voices ? Object.keys(head.voices) : [undefined]).map((v) => Object.assign(new NetModel(F, v), { voiceName: v, file: 'data/' + f })) // every voice of the file
})
const H = JSON.parse(readFileSync(new URL('../research/largeset-20261216/sentences.json', import.meta.url))).map((s) => s.text)
const odd = ['', ' ', '?', '...', '!!!', '👋', 'Oh.', 'I', 'a', 'A?', 'Mmm.', 'Shh!', 'Zzyzx rhythm psst brr', 'WHAT IS THIS?', 'x', '7', '0', '007', '1,000,000', '3.14159', '-5 °C', '12/25/2024', 'https://example.org/a?b=c', 'me@example.com', 'C++ and C#', "'quoted' \"text\" (in brackets) [and more] {here}", 'Yes,no,maybe', 'and a and a and a', 'He had a cat and a dog and a azure garage.',
  'Antidisestablishmentarianism', 'Llanfairpwllgwyngyll', 'Привет, мир', '你好', 'naïve café Zürich', 'one\ntwo\n\nthree', 'Is it?? Really?! Yes...', 'a b c d e f g h i j k l m n o p q r s t u v w x y z', Array(80).fill('the dog ran and').join(' '), Array(60).fill('word').join(' '), Array(30).fill('Short one.').join(' '), H.slice(0, 30).join(' '), 'Can you? Or, can you not? And who, or what, are you?', '10:30, 10.30, $1.05, £3, 50%, 1st, 22nd, 1900, 2000, 2010, 1066.']
const more = process.argv[2] ? Object.values(JSON.parse(readFileSync(process.argv[2]))).map((v) => v.text || v) : []
let bad = 0, n = 0, slow = 0
// the page (FILES of net-player.js) and the weights file must name the same timing file
const { FILES } = await import('../src/net-player.js')
for (const [k, [bin, name, file]] of Object.entries(FILES)) { const M = MODELS.find((m) => m.voiceName === name && m.file === bin); if (!M || 'data/' + (M.head.timing || 'prosody-man.json') !== file) { bad++; console.log('FAIL', k, 'timing file of the page is not that of the weights') } }
for (const M of MODELS) for (const [ti, text] of [...odd, ...H, ...more].entries()) for (const opt of ti < odd.length ? [{}, { rate: 1.6, pitch: 1.4 }, { rate: 0.6, pitch: 0.7, seed: 5 }] : [{}]) {
  n++
  try {
    const ph = textToPhrases(spoken(text, (w) => wordVariants(w).length > 0))
    if (!ph.length) continue
    const t = performance.now(), s = timedSentences(prosodyOf(M), ph, V, T, M.reading(opt)); slow = Math.max(slow, (performance.now() - t) / s.duration)
    const no = s.segments.filter((p) => !(p.p in M.phone)), S = new NetScore(M, s.sentences, s.total, s.gci), fin = (a) => a.every(Number.isFinite)
    if (no.length) throw new Error('unknown phones ' + no.map((p) => p.p))
    if (!s.segments.every((p, i) => p.t1 > p.t0 && (!i || p.t0 >= s.segments[i - 1].t1 - 1e-9)) || !s.gci.every((g, i) => !i || (g > s.gci[i - 1] + 0.002 && g < s.gci[i - 1] + 0.03))) throw new Error('times are not in order')
    let q, k = 0
    while ((q = S.next(50))) { k += q.Rd.length; if (!fin(q.tracks) || !fin(q.Rd) || !fin(q.logA) || !fin(q.W)) throw new Error('not a number') }
    if (k !== s.gci.length) throw new Error('pulses without a value')
  } catch (e) { bad++; console.log('FAIL', JSON.stringify(text.slice(0, 60)), JSON.stringify(opt), e.message) }
}
console.log(MODELS.length, 'voices,', n, 'runs,', bad, 'failed; times and planner at most', slow.toFixed(0), 'ms for each second of speech')
process.exit(bad ? 1 : 0)
