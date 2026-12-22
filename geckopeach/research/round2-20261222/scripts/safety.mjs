// Does a knob make anything explode?   node safety.mjs <settings.json> [names] [seeds, 7,3]
// 14 sentences (the ten of tools/check.mjs "hiss" and four with many /l r w y/ and vowels in a row), the man. Per setting: raw peak, crest (dB re the vowels of the
// sentence), median levels of /s sh ch t k/ re the vowel with the limits of check.mjs, and jumps: the largest sample step in a 5 ms window against the median window of the
// same vowel or /l r w y/ (dB; a click in a voiced sound gives a larger value than the live voice has).
import { readFileSync } from 'node:fs'
import { setKnobs, score, renderScore, VOICES, FS, median } from './probe.mjs'
import { levels } from '../../../tools/hiss-levels.mjs'
export const texts = ['She chose the cheap ship to Chelsea.', 'Catch the last train to the coast at six.', 'Tell Tom to take a taxi to town.', 'Fresh fish and chips cost too much.',
  'Such a short speech should start soon.', 'Keep the black coat in the closet.', 'Ten tall men talk about the tower.', 'Which watch did Jack fetch from the shop?', 'We try to cross the street at the station.', 'A machine can reach the kitchen shelf.',
  'A yellow lorry will roll slowly westward all year.', 'We were away a year ago, you will all remember.', 'I owe you a yo-yo, Eve and Oona are irate.', 'Really, our library rarely lowers a loyal royal rule.']
const LIM = { S: [-18, 1.5], SH: [-14.9, 0.1], CH: [-13.6, 1.6], T: [-15.9, -4.9], K: [-20.9, -8.8] }
const [file, names, seeds = '7,3'] = process.argv.slice(2)
const all = JSON.parse(readFileSync(file, 'utf8'))
for (const name of names ? names.split(',') : Object.keys(all)) {
  const undo = setKnobs('man', all[name])
  let peak = 0, crest = 0, jump = 0, where = ''
  const D = {}
  const dur = []
  for (const [i, text] of texts.entries()) for (const seed of seeds.split(',').map(Number)) {
    const sc = score(text)
    const y = renderScore(sc, VOICES.man, FS, seed)
    if (seed === 7 && i < 10) for (const t of levels(y, FS, sc.segments)) (D[t.p] ||= []).push(t.level)
    let p = 0, e = 0, c = 0
    for (const x of y) p = Math.max(p, Math.abs(x))
    sc.segments.forEach((s, k) => {
      if (!/^([AEIOU]|[LRWY]$)/.test(s.p)) return
      const v = /^[AEIOU]/.test(s.p)
      const w = []
      const soft = !sc.segments[k - 1] || /^([AEIOU]|[LRWYMN]$)/.test(sc.segments[k - 1].p) // the start of a sound after an obstruent holds its release
      for (let i = Math.floor(s.t0 * FS); i < s.t1 * FS; i++) {
        if (v) (e += y[i] ** 2), c++
        const j = Math.floor((i / FS - s.t0) / 0.01)
        w[j] = Math.max(w[j] || 0, Math.abs(y[i] - y[i - 1] || 0))
      }
      const W = w.slice(soft ? 0 : 4)
      if (W.length < 4) return
      const r = 20 * Math.log10(Math.max(...W) / median(W))
      if (r > jump) (jump = r), (where = `${s.p} in "${s.word}"`)
    })
    dur.push(sc.duration)
    peak = Math.max(peak, p)
    crest = Math.max(crest, 20 * Math.log10(p / Math.sqrt(e / c)))
  }
  undo()
  const lv = Object.entries(LIM).map(([p, [lo, hi]]) => { const m = median(D[p]); return `${p} ${m.toFixed(1)}${m < hi && m > lo ? '' : ' OUT'}` })
  console.log(`${name.padEnd(18)} peak ${peak.toFixed(2)} crest ${crest.toFixed(1)}${peak < 0.95 && crest < 19 ? '' : ' OVER'} | ${lv.join(' ')} | largest step ${jump.toFixed(1)} dB (${where})`)
}
