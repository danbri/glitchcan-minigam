// Persons without the new options must give the same samples as before; clips must come from the code in the repository.
//   node same.mjs hash <root with geckopeach/> <folder of people-live-8>     -> sha256 for 5 persons of people-live-8 and all persons of new-voice.js; compare two lists with cmp
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
const [, root, page] = process.argv.slice(2)
const { renderer } = await import(root + '/geckopeach/tools/new-voice-render.mjs')
const old = (await import(page + '/engine/new-voice.js')).PEOPLE
const now = (await import(root + '/geckopeach/new-voice.js?v=20261230rhythm')).PEOPLE
const r = await renderer('new')
const file = (f) => { const b = readFileSync(`${page}/engine/data/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
const text = (f) => readFileSync(`${page}/engine/data/${f}`, 'utf8')
r.speaker.addRhythm('away', text('new-voice-away.json'), file('new-voice-away.bin'))
r.speaker.addReadings(text('new-voice-readers.json'), file('new-voice-readers.bin'))
const P = { ...now, ...Object.fromEntries(['woman8', 'man8', 'folds8', 'lower8', 'higher8'].map((n) => [n, old[n]])) }
for (const [n, person] of Object.entries(P))
  for (const [i, o] of [{ folds: 'breath' }, { folds: 'full', rate: 1.2, pitch: 0.9 }, { folds: 'none' }].entries()) {
    try { console.log(n, i, createHash('sha256').update(new Uint8Array(r.say('Nobody saw the small boat, because the fog was thick.', { ...o, person }).sound.buffer.slice(0))).digest('hex')) } catch (e) { console.log(n, i, 'error', e.message) }
  }
