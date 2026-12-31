// Cost of the persons in part of real time, middle of 5 runs in turn, processor time.   node cost.mjs <folder> <person,person>
import { readFileSync as read } from 'node:fs'
import { load } from '../../correction-woman-20261230/scripts/lib.mjs'
const [page, who] = process.argv.slice(2)
const e = await load(page)
const D = page + '/engine/data/new-voice-'
for (const n of ['man', 'woman']) e.speaker.addStops(n, read(`${D}stops-${n}.json`, 'utf8'))
e.speaker.addCorrection(read(D + 'correction-sharp.json', 'utf8'), read(D + 'correction-sharp.bin').slice().buffer, 'sharp')
const T = 'My neighbour has a small garden behind the house, and every morning she waters the beans.'
const all = {}
for (let k = 0; k < 6; k++) for (const p of who.split(',')) { const t = process.cpuUsage(); for (const j in e.ms) e.ms[j] = 0; e.say(T, { person: p, noise: 1 }); const u = process.cpuUsage(t); if (k) (all[p] ||= []).push([(u.user + u.system) / 1000 / e.ms.sound, e.ms.audio / e.ms.sound, e.ms.network / e.ms.sound]) }
const mid = (v) => v.sort((a, b) => a - b)[v.length >> 1].toFixed(3)
for (const [p, v] of Object.entries(all)) console.log(p, 'processor', mid(v.map((x) => x[0])), 'audio thread', mid(v.map((x) => x[1])), 'networks', mid(v.map((x) => x[2])))
