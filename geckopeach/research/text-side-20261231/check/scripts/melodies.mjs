// Our lengths, levels and melody for texts, the older melody and other draws of our own network for the same lengths.   node melodies.mjs <page folder with given.py and the line of globalThis.__luck> <texts.json> <out.json>
import { readFileSync, writeFileSync } from 'node:fs'
import { load, PERSONS, ownParts, timeOf } from '../../scripts/lib.mjs'
const [page, input, out] = process.argv.slice(2)
const e = await load(page)
const line = (p, t) => { let j = 0; while (j < p.length - 2 && p[j + 1][0] < t) j++; const [a, b] = [p[j], p[j + 1] ?? p[j]]; const u = Math.min(1, Math.max(0, (t - a[0]) / Math.max(1e-9, b[0] - a[0]))); return 100 * 2 ** ((a[1] + (b[1] - a[1]) * u) / 12) }
const hz = (s) => Array.from({ length: Math.floor(s.duration / 0.0125) + 2 }, (_, i) => +line(s.points, timeOf(i)).toFixed(3))
const J = {}
for (const [id, text] of Object.entries(JSON.parse(readFileSync(input)))) {
  try {
    globalThis.__luck = ''
    const o = ownParts(e, PERSONS.woman.person, text)
    const given = { phones: o.phones, pauses: o.pauses }
    const r = { text, o: { phones: o.phones, duration: o.duration, pauses: o.pauses, voiced: o.voiced, levels: o.levels, closings: o.closings, hz: hz(o) }, h: hz(ownParts(e, PERSONS.womanolder.person, text, given)), c: [] }
    for (const luck of ['second ', 'third ', 'fourth ']) { globalThis.__luck = luck; r.c.push(hz(ownParts(e, PERSONS.woman.person, text, given))) }
    J[id] = r
  } catch (err) { console.log('left out', id, err.message) }
}
writeFileSync(out, JSON.stringify(J)); console.log(Object.keys(J).length, 'texts')
