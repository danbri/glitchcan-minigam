// The click where a stop goes into another stop (CONS_KNOBS.relOwn).   node junctions.mjs [relOwn values, comma-separated] [voice]
// 48 word pairs with a stop into a voiced stop or an affricate or a stop at another place, "We <a> <b> it now.", four noise seeds. Measure: the raw peak from 15 ms before to 40 ms after the
// junction, in dB against the RMS of the vowels of the sentence. Prints the median, the 90 % point, the largest value, and how many are over +9 dB.
import { setKnobs, score, renderScore, VOICES, FS, median } from './probe.mjs'
const A = ['met', 'sat', 'hot', 'first', 'put', 'let', 'kept', 'past'], B = ['by', 'both', 'back', 'good', 'gave', 'beneath']
const A2 = ['bad', 'said', 'look', 'back', 'stop', 'big', 'job', 'top'], B2 = ['boys', 'did', 'go', 'girls', 'days', 'just', 'took', 'came', 'pay']
const pairs = A.flatMap((a) => B.map((b) => [a, b]))
const pairs2 = A2.flatMap((a) => B2.map((b) => [a, b]))
const [vals = '0,0.006,0.009,0.012,0.016', voice = 'man'] = process.argv.slice(2)
for (const v of vals.split(',').map(Number)) {
  const undo = setKnobs(voice, { 'CONS_KNOBS.relOwn': v })
  for (const [name, P] of [['/t/ into /b g/', pairs], ['other stops', pairs2]]) {
    const X = [], worst = []
    let n = 0
    for (const [a, b] of P) {
      const sc = score(`We ${a} ${b} it now.`, voice)
      const S = sc.segments
      const k = S.findIndex((s, i) => i > 0 && s.word === b && S[i - 1].word === a)
      if (S[k - 1].p === S[k].p || !/^[PTKBDG]$/.test(S[k - 1].p) || !/^[PTKBDG]$|CH|JH/.test(S[k].p)) continue
      n++
      for (const seed of [1, 2, 3, 7]) {
        const y = renderScore(sc, VOICES[voice], FS, seed)
        let e = 0, c = 0, p = 0
        for (const s of S) if (/^[AEIOU]/.test(s.p)) for (let i = Math.floor(s.t0 * FS); i < s.t1 * FS; i++) (e += y[i] ** 2), c++
        for (let i = Math.floor((S[k].t0 - 0.015) * FS); i < (S[k].t0 + 0.04) * FS; i++) p = Math.max(p, Math.abs(y[i]))
        const d = 20 * Math.log10(p / Math.sqrt(e / c))
        X.push(d); worst.push([d, a + ' ' + b, seed, p])
      }
    }
    worst.sort((x, y) => y[0] - x[0])
    X.sort((x, y) => x - y)
    console.log(`relOwn ${v} ${name}: ${n} junctions x 4 seeds; median ${median(X).toFixed(1)} dB, 90 % ${X[Math.floor(0.9 * X.length)].toFixed(1)}, largest ${X.at(-1).toFixed(1)} (raw ${worst[0][3].toFixed(2)}, "${worst[0][1]}", seed ${worst[0][2]}), over 9 dB: ${X.filter((x) => x > 9).length} of ${X.length}`)
  }
  undo()
}
