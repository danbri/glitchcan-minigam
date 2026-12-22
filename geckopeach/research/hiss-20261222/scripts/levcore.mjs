// Levels, raw peak and crest factor of a list of sentences (used by lev.mjs and solve.mjs).
import { levels } from '../../../tools/hiss-levels.mjs'
const NM = { S: 's', Z: 'z', SH: 'sh', ZH: 'zh', CH: 'ch', JH: 'jh', F: 'f', V: 'v', TH: 'th', DH: 'dh', HH: 'h' }
export function runLev(renderText, voice, S) {
  const D = { _raw: [] }
  for (const it of S) {
    const { audio, score } = renderText(it.text, voice, 48000, { seed: 7 })
    for (const t of levels(audio, 48000, score.segments)) {
      (D[NM[t.p] || t.p] ||= []).push([it.id, +t.level.toFixed(2)])
      if ('asp' in t) (D[t.p + 'a'] ||= []).push([it.id, +t.asp.toFixed(2)])
    }
    let pk = 0, at = 0, e = 0, c = 0
    for (let i = 0; i < audio.length; i++) if (Math.abs(audio[i]) > pk) (pk = Math.abs(audio[i])), (at = i / 48000)
    for (const s of score.segments) if (/^[AEIOU]/.test(s.p)) for (let i = Math.floor(s.t0 * 48000); i < s.t1 * 48000; i++) (e += audio[i] ** 2), c++
    const i = score.segments.findIndex((s) => at >= s.t0 && at < s.t1)
    D._raw.push([it.id, +pk.toFixed(3), +(20 * Math.log10(pk / Math.sqrt(e / c))).toFixed(2), [i - 1, i, i + 1].map((k) => score.segments[k]?.p || '-').join(' ')])
  }
  return D
}
