// The stops of the page for texts: by rule and learned, with all that stops.js used.   node stops.mjs <page folder> <texts.json> <out.json>
import { readFileSync, writeFileSync } from 'node:fs'
import { load } from '../../scripts/lib.mjs'
const [page, input, out] = process.argv.slice(2)
const e = await load(page)
e.speaker.addStops('woman', readFileSync(page + '/engine/data/new-voice-stops-woman.json', 'utf8'))
const O = {}
for (const [id, text] of Object.entries(JSON.parse(readFileSync(input)))) {
  const r = {}
  for (const [k, person] of [['rule', e.PEOPLE.womanplain], ['learned', { ...e.PEOPLE.womanplain, stops: 'woman' }]]) {
    const score = e.speaker.score(text, 1, 1, 'none', person)
    const tracks = e.tracksOf(score)
    while (tracks.next(10));
    const m = tracks.mouths[0]
    r[k] = m.stops
    if (k === 'learned') { r.sounds = m.sounds.map(({ p, t0, t1, stress, first }) => ({ p, t0, t1, stress, first })); r.picture = Array.from({ length: m.steps }, (_, i) => Array.from(m.picture.at(i), (v) => +v.toFixed(5))) }
  }
  O[id] = r
}
writeFileSync(out, JSON.stringify(O)); console.log(Object.keys(O).length, Object.values(O).map((r) => r.rule.length + '/' + r.learned.length).join(' '))
