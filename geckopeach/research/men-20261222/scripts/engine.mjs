// Engine side: words and phones of texts, and renders with a chosen engine source tree.
//   node engine.mjs phones <texts.json>                       -> stdout: for each text the phrases, words, phones, stress
//   node engine.mjs render <repo> <voice> <items.json> <out> [rate]   items: [{id, text}]; 48 kHz WAV + planned.json
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { pathToFileURL, fileURLToPath } from 'node:url'
const [cmd, ...a] = process.argv.slice(2)
if (cmd === 'phones') {
  const g = await import('../../../src/g2p.js')
  g.loadLexicon(readFileSync(fileURLToPath(new URL('../../../data/cmudict.txt', import.meta.url)), 'utf8'))
  const T = JSON.parse(readFileSync(a[0], 'utf8'))
  console.log(JSON.stringify(T.map((t) => g.textToPhrases(t).map((ph) => ({ end: ph.end, words: ph.words.map((w) => ({ text: w.text, source: w.source, func: !!w.func, phones: w.phones.map((p) => p.p), stress: w.phones.map((p) => p.stress ?? null) })) })))))
} else {
  const [repo, voice, items, out, rate = 1] = a
  const { renderText } = await import(pathToFileURL(repo + '/geckopeach/tools/render.mjs').href)
  const { writeWav } = await import(pathToFileURL(repo + '/geckopeach/tools/analysis.mjs').href)
  mkdirSync(out, { recursive: true })
  const res = {}
  for (const it of JSON.parse(readFileSync(items, 'utf8'))) {
    const r = renderText(it.text, voice, 48000, { seed: 1, rate: +rate })
    let pk = 1e-9
    for (const x of r.audio) pk = Math.max(pk, Math.abs(x))
    const y = new Float32Array(r.audio.length)
    for (let i = 0; i < y.length; i++) y[i] = (r.audio[i] * 0.7) / pk
    writeWav(out + '/' + it.id + '.wav', y, 48000)
    res[it.id] = r.score.segments.map((s) => ({ p: s.p, t0: +s.t0.toFixed(4), t1: +s.t1.toFixed(4) }))
  }
  writeFileSync(out + '/planned.json', JSON.stringify(res))
  console.log(voice, Object.keys(res).length)
}
