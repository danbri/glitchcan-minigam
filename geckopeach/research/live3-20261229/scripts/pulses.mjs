// For equal.py: the texts in the voice of the page, with the numbers of each pulse.
//   node pulses.mjs <ref.json of ../../newlive-20261229/scripts/ref.py> <folder>  -> <folder>/js/<folds>-<id>.wav (16 kHz), <folder>/pulses.json
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { renderer, wav } from '../../../tools/new-voice-render.mjs'
const [ref, folder] = process.argv.slice(2)
const texts = Object.entries(JSON.parse(readFileSync(ref)))
const r = await renderer('new', 16000)
mkdirSync(folder + '/js', { recursive: true })
const O = {}
for (const [id, { text }] of texts) {
  O[id] = {}
  for (const folds of ['none', 'breath', 'soft', 'full']) {
    const { sound, score, tracks } = r.say(text, { folds })
    writeFileSync(`${folder}/js/${folds}-${id}.wav`, wav(sound, 16000))
    const o = (O[id][folds] = { before: score.closings, moved: tracks.closings, stronger: tracks.stronger })
    if (!tracks.uneven) continue
    // The random numbers and the levels again, for Python.
    const again = r.tracksOf(r.speaker.score(text, 1, 1, folds))
    const { normal, next } = again.uneven
    o.random = []
    o.level = []
    o.voiced = []
    again.uneven.normal = () => (o.random.push(normal()), o.random.at(-1))
    again.uneven.next = function (before, level, voiced) {
      o.level.push(level)
      o.voiced.push(voiced)
      return next.call(this, before, level, voiced)
    }
    again.moveUntil(Infinity)
  }
}
writeFileSync(folder + '/pulses.json', JSON.stringify(O))
