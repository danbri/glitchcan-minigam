// The four values of `folds` and the voice of today, as loud as at the loudspeaker: node render.mjs <folder> <text | ends>
//   text: the 30 texts of ../../newlive-20261229/texts.json    ends: the first 12 of them at the ends of the two sliders of the page
// -> <folder>/wav/<name>-<id>.wav (48 kHz) and <folder>/said.json for words.py of ../../text-20261229
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { renderer, wav } from '../../../tools/new-voice-render.mjs'
const [folder, what] = process.argv.slice(2)
const texts = Object.entries(JSON.parse(readFileSync(new URL('../../newlive-20261229/texts.json', import.meta.url))))
mkdirSync(folder + '/wav', { recursive: true })
writeFileSync(folder + '/said.json', JSON.stringify(Object.fromEntries(texts.map(([id, [, said]]) => [id, said]))))
const settings = what === 'ends' ? { slow: { rate: 0.7 }, fast: { rate: 1.3 }, low: { pitch: 0.8 }, high: { pitch: 1.3 } } : { '': {} }
const VOICES = { none: 0.62, breath: 0.62, soft: 0.62, full: 0.62, today: 1.12 } // the gain in the page
for (const kind of ['new', 'today']) {
  const r = await renderer(kind)
  for (const [name, gain] of Object.entries(VOICES)) {
    if ((name === 'today') !== (kind === 'today') || (what === 'ends' && kind === 'today')) continue
    for (const [end, options] of Object.entries(settings)) for (const [id, [text]] of what === 'ends' ? texts.slice(0, 12) : texts) {
      const { sound } = r.say(text, { ...options, ...(kind === 'new' && { folds: name }) })
      if (!sound.every(Number.isFinite)) console.log('NOT FINITE', name, end, id)
      writeFileSync(`${folder}/wav/${name}${end}-${id}.wav`, wav(sound.map((v) => v * gain), 48000))
    }
  }
}
