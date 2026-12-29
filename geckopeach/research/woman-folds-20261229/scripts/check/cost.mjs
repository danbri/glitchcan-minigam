// The time of the page's work (networks and tracks, main thread) and of the audio thread, ms for one second of speech: least of 7 runs, the persons in turn.
//   node cost.mjs <root as same.mjs, made from the folder of page.mjs>
import { readFileSync } from 'node:fs'
const { renderer, tag } = await import(process.argv[2] + '/geckopeach/tools/new-voice-render.mjs')
const T = Object.values(JSON.parse(readFileSync(new URL('texts-2.json', import.meta.url))))
const r = await renderer('new')
const data = process.argv[2] + '/geckopeach/data/new-voice-away'
r.speaker.addRhythm('away', readFileSync(data + '.json', 'utf8'), readFileSync(data + '.bin').buffer.slice(0))
const text = T.slice(0, 5).join(' ')
const best = {}
for (let run = 0; run < 7; run++)
  for (const person of ['away', 'air', 'creak'])
    for (const folds of ['breath']) {
      const { ms } = r.say(text, { person, folds })
      const b = (best[person] ??= { network: 1e9, audio: 1e9, first: 1e9 })
      for (const k of ['network', 'audio', 'first']) b[k] = Math.min(b[k], k === 'first' ? ms[k] : (1000 * ms[k]) / ms.sound)
    }
for (const [k, v] of Object.entries(best)) console.log(k, Object.entries(v).map(([a, b]) => a + ' ' + b.toFixed(1)).join(', '))
