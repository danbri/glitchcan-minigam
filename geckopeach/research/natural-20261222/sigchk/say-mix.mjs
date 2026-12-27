// The trial voice from text, offline, by the page's own code: src/spoken.js, g2p.js, net-timing.js, net-voice.js, control-voice.js.
//   node say.mjs <weights.bin> <texts.json {id: text or {text, say}}> <out dir> [key=value ...]     keys: seed, rate, pitch, voice=<name in the weights file>, say=1 (speak the field `say`), wander (1 = as on the page), src=<other src folder>, pros=<other timing file>, set='{"spread":[0,0.6,1,1]}' (values of its `choice`), level=0, dips=0, shuffle=1 (the deviations of the syllables of a sentence change places: a control)
//   Writes <id>.wav (48 kHz) and info.json: {id: {spoken, unknown, phones [[p, t0, t1]], breaks, words, gci, dur}}
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { writeWav } from '../../../tools/analysis.mjs'
const [bin, texts, out, ...o] = process.argv.slice(2), opt = Object.fromEntries(o.map((x) => x.split('=')).map(([a, b]) => [a, isNaN(b) ? b : +b])), src = opt.src ? new URL(opt.src) : new URL('../../../src/', import.meta.url), rd = (p) => readFileSync(new URL('../data/' + p, src))
const { loadLexicon, textToPhrases, wordVariants } = await import(new URL('g2p.js', src)), { spoken } = await import(new URL('spoken.js', src)), { VOICES, vowelsFor } = await import(new URL('voices.js', src)), { NetModel, NetScore, fill } = await import(new URL('net-voice.js', src)), { Prosody } = await import(new URL('prosody.js', src)), { timedSentences } = await import(new URL('net-timing.js', src)), { ControlVoice } = await import(new URL('control-voice.js', src))
// the man's own values of the shared tables (as ../tract/values.mjs), in the modules of `src`
const { withValues } = await import(new URL('voice-values.js', src)), K = await import(new URL('tract-core.js', src)), { CONS_KNOBS } = await import(new URL('phonemes.js', src)), { OMEGA, PLACE } = await import(new URL('articulators.js', src)), { VOICE_KNOBS } = await import(new URL('voices.js', src))
const withVoice = (fn) => withValues(VOICES.man, { CONS_KNOBS, VOICE_KNOBS, SOURCE_KNOBS: K.SOURCE_KNOBS, ACOUSTIC: K.ACOUSTIC, LATERAL_KNOBS: K.LATERAL_KNOBS, OMEGA, PLACE }, fn)
loadLexicon(rd('cmudict.txt').toString()); const V = VOICES.man, T = vowelsFor(JSON.parse(rd('vowels.json')), V), Q = JSON.parse(opt.pros ? readFileSync(opt.pros) : rd('prosody-man.json')), P = new Prosody(Object.assign(Q, { choice: { ...Q.choice, ...JSON.parse(opt.set || '{}') } }, opt.level === 0 && { level: undefined }, opt.dips === 0 && { dips: undefined })), b = readFileSync(bin), M = new NetModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), opt.voice); mkdirSync(out, { recursive: true })
if (opt.wander != null) { const q = P.q.irr; P.q.irr = { ...q, walk: q.walk * opt.wander, white: q.white * opt.wander } } // size of the irregularity of the periods, 1 = data/prosody-man.json
if (opt.shuffle) {
  // the same amount of variation at the wrong syllables: the real deviations and the levels of the vowels change places inside the sentence
  const { rng } = await import(new URL('prosody.js', src)), mix = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }, don = P.donors.bind(P), lv = P.levelOf?.bind(P)
  P.donors = (...a) => mix(don(...a), rng(a[0].length + 1))
  P.levelOf = (...a) => { const e = lv(...a), v = mix(e.v.filter((_, i) => i % 2), rng(e.v.length + 7)); return { t: e.t, v: v.flatMap((x) => [x, x]) } }
}
const M2 = opt.noise && (() => { const b = readFileSync(opt.noise); return new NetModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) })()
const info = {}, r4 = (v) => +v.toFixed(4); let sec = 0, plan = 0
for (const [id, q] of Object.entries(JSON.parse(readFileSync(texts)))) {
  const text = spoken((opt.say && q.say) || q.text || q, (w) => wordVariants(w).length > 0), ph = textToPhrases(text), t = performance.now(), s = timedSentences(P, ph, V, T, M.reading ? M.reading(opt) : opt); plan += performance.now() - t
  const S = new NetScore(M, s.sentences, s.total, s.gci, 48000), c = S.empty(); let k; while ((k = S.next(50))) fill(c, S.names, k)
  if (opt.noise) { const S2 = new NetScore(M2, s.sentences, s.total, s.gci, 48000), e = S2.empty(); while ((k = S2.next(50))) fill(e, S2.names, k);  for (const n of ['asp', 'hf', 'n0', 'n1', 'n2', 'n3', 'n4']) { if (!c.tracks[n]) throw new Error('no ' + n); c.tracks[n] = e.tracks[n] } c.filters = { ...c.filters, breath: e.filters.breath } }
  const y = withVoice(() => { const v = new ControlVoice(48000, c), y = new Float32Array(Math.floor(v.end * 48000)); v.render(y); return y })
  for (const x of y) if (!Number.isFinite(x)) throw new Error('not finite ' + id)
  const w = ph.flatMap((p) => p.words), names = Object.keys(M.phone); sec += y.length / 48000
  info[id] = { spoken: text, unknown: s.segments.filter((p) => !names.includes(p.p)).map((p) => p.p), byRules: w.filter((x) => x.source === 'rules').map((x) => x.text), phones: s.segments.map((p) => [p.p, r4(p.t0), r4(p.t1)]), words: w.map((x) => [x.text, x.phones.length]), ends: ph.map((p) => [p.words.length, p.end]), breaks: s.sentences.flatMap((x) => [...x.breaks.slice(0, -1), 1]), peak: r4(y.reduce((a, x) => Math.max(a, Math.abs(x)), 0)), gci: s.gci.map((v) => +v.toFixed(5)), dur: r4(s.duration) }
  writeWav(`${out}/${id}.wav`, y, 48000)
}
writeFileSync(out + '/info.json', JSON.stringify(info)); console.log(Object.keys(info).length, 'texts', sec.toFixed(1), 's; times and planner', (plan / sec).toFixed(1), 'ms for each second of speech')
