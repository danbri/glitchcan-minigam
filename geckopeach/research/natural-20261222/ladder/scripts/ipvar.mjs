// "ship" heard as "shit": the score of the live man changed by hand round word-final /p/ (and /t/) after IH.   node ipvar.mjs <work>
// v0 live; v1 IH shape moved towards the schwa (F2 nearer to real men); v2 the lips (or tip) start to close 15 ms earlier; v3 = v1 + v2;
// v4 the tongue of the next consonant starts 25 ms later, so the release of the stop is free; v5 the noise of the next consonant at 0.4 of its level; v6 = v1 + v2 + v4.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { loadLexicon, textToPhrases } from '../../../../src/g2p.js'
import { plan } from '../../../../src/planner.js'
import { renderScore } from '../../../../src/engine.js'
import { VOICES, vowelsFor } from '../../../../src/voices.js'
import { writeWav } from '../../../../tools/analysis.mjs'
const W = process.argv[2], H = new URL('../../../../data/', import.meta.url); loadLexicon(readFileSync(new URL('cmudict.txt', H), 'utf8'))
const V = VOICES.man, T = vowelsFor(JSON.parse(readFileSync(new URL('vowels.json', H), 'utf8')), V), FS = 48000, MIX = +(process.argv[3] || 0.5)
const items = JSON.parse(readFileSync(W + '/pairs/items.json', 'utf8')).filter((x) => /^(ship|lip|sip)\//.test(x.pair)), out = []
mkdirSync(W + '/ipvar', { recursive: true })
for (const it of items) {
  const base = plan(textToPhrases(it.text), V, T), S = base.segments
  const i = S.findIndex((s, k) => s.p === 'IH' && s.word !== undefined ? s.word.toLowerCase?.() === it.word : s.p === 'IH' && 'PT'.includes(S[k + 1].p) && (it.pair !== 'ship/shit' || S[k - 1].p === 'SH'))
  const v = S[i], c = S[i + 1], x = S[i + 2]; if (!'PT'.includes(c.p)) throw new Error(it.id)
  // shape of the schwa in this sentence ("the")
  const u = S.find((s) => s.p === 'AX' || s.p === 'AH'), aq = {}; for (const e of base.events) if (e.a && e.a.q0 !== undefined && e.t >= u.t0 - 0.08 && e.t < u.t1 - 0.02) for (const m of ['q0', 'q1', 'q2', 'q3']) aq[m] = e.a[m]
  if (it === items[0]) console.log('schwa', JSON.stringify(aq), S[i - 1].p, v.p, c.p, x.p, JSON.stringify(base.events.filter((e) => e.a && e.a.q0 !== undefined && e.t >= v.t0 - 0.08 && e.t < c.t0).map((e) => [e.t - v.t0, e.a.q0, e.a.q1, e.a.q2, e.a.q3])))
  for (let k = 0; k < 7; k++) {
    const ev = base.events.map((e) => ({ ...e, a: e.a && { ...e.a }, s: e.s && { ...e.s } }))
    const q = [1, 3, 6].includes(k), l = [2, 3, 6].includes(k), t = [4, 6].includes(k)
    for (const e of ev) {
      if (q && e.a && e.a.q0 !== undefined && e.t >= v.t0 - 0.08 && e.t < c.t0 - 0.001) for (const m of ['q0', 'q1', 'q2', 'q3']) e.a[m] = e.a[m] + MIX * (aq[m] - e.a[m])
      if (l && e.a && e.t > v.t0 + 0.02 && e.t < c.t0 && ((c.p === 'P' && e.a.lipAp < 0) || (c.p === 'T' && e.a.tipDeg > 1.2))) e.t -= 0.015
      if (t && e.a && e.t > c.t0 + 0.02 && e.t < x.t0 && e.a.tipDeg !== undefined) { if (c.p === 'P') { const late = { ...e, a: { tipPlace: e.a.tipPlace, tipDeg: e.a.tipDeg }, t: e.t + 0.025 }; delete e.a.tipDeg; delete e.a.tipPlace; ev.late = late } }
      if (k === 5 && e.s && e.t >= c.t1 - 0.02 && e.t < x.t1 && e.s.fricGain) e.s.fricGain *= 0.4
    }
    if (ev.late) { ev.push(ev.late); delete ev.late }
    ev.sort((a, b) => a.t - b.t || (a.pri || 0) - (b.pri || 0))
    const y = renderScore({ ...base, events: ev }, V, FS); let pk = 1e-9; for (const z of y) pk = Math.max(pk, Math.abs(z))
    writeWav(`${W}/ipvar/${it.id}-v${k}.wav`, Float32Array.from(y, (z) => (z * 0.7) / pk), FS); out.push({ id: `${it.id}-v${k}`, v: k, ctx: it.ctx, true: it.true, text: it.text, word: it.word, pair: it.pair, t: [v.t0, v.t1, c.t1] })
  }
}
writeFileSync(W + '/ipvar/items.json', JSON.stringify(out)); console.log(out.length)
