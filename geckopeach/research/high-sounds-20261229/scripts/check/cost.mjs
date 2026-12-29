// Work of the audio thread with the final engine: ms for one second of sound. Least of 9 runs, the forms in turn.
//   node cost.mjs <folder with new-voice-away.json and .bin> [forms.json]
import { readFileSync } from 'node:fs'
import { renderer } from '../../../../tools/new-voice-render.mjs'
const [data, file = new URL('../forms.json', import.meta.url)] = process.argv.slice(2)
const F = JSON.parse(readFileSync(file))
const T = Object.values(JSON.parse(readFileSync(new URL('texts.json', import.meta.url)))).slice(0, 5).join(' ')
const r = await renderer('new')
r.speaker.addRhythm('away', readFileSync(data + '/new-voice-away.json', 'utf8'), readFileSync(data + '/new-voice-away.bin').buffer.slice(0))
const best = {}
for (let run = 0; run < 9; run++) for (const name in F) {
  const { ms } = r.say(T, { folds: 'breath', person: F[name] })
  const b = (best[name] ??= { audio: 1e9, network: 1e9 })
  b.audio = Math.min(b.audio, (1000 * ms.audio) / ms.sound)
  b.network = Math.min(b.network, (1000 * ms.network) / ms.sound)
}
for (const [k, v] of Object.entries(best)) console.log(k, 'audio thread', v.audio.toFixed(0), 'page', v.network.toFixed(0), 'ms for 1 s of sound')
