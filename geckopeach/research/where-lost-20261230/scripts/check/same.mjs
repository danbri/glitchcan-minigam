// Does each person of a page sound the same with two states of the engine?   node same.mjs <folder geckopeach> <folder of the page>   -> a hash for each person
import { pathToFileURL } from 'node:url'; import { createHash } from 'node:crypto'; import { readFileSync } from 'node:fs'
const [root, page] = process.argv.slice(2)
const { renderer } = await import(pathToFileURL(root + '/tools/new-voice-render.mjs')); const { PEOPLE } = await import(pathToFileURL(page + '/engine/new-voice.js'))
const r = await renderer('new'); const data = (f) => { const b = readFileSync(`${page}/engine/data/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; const text = (f) => readFileSync(`${page}/engine/data/${f}`, 'utf8')
r.speaker.addRhythm('away', text('new-voice-away.json'), data('new-voice-away.bin')); r.speaker.addReadings(text('new-voice-readers.json'), data('new-voice-readers.bin'))
for (const [n, person] of Object.entries(PEOPLE)) { try { const { sound } = r.say('She heard the old dog at the gate.', { folds: 'breath', person }); console.log(n, createHash('sha256').update(new Uint8Array(sound.buffer, sound.byteOffset, sound.byteLength)).digest('hex').slice(0, 16)) } catch (e) { console.log(n, 'error', String(e).slice(0, 80)) } }
