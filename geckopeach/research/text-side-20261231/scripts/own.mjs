// What our networks say for the texts, and our melody for the times of others.   node own.mjs <page> <texts.json> <woman|man> <out.json> [times.json of parts.py: { id: { t: { phones, pauses }, x: .., r: .. } }]
// out: { id: { text, o: { phones, duration, pauses, hz, voiced, levels, closings }, h: (woman), and for each other source of the times `o@t`, ... : our melody for these times } }
import { readFileSync, writeFileSync } from 'node:fs'
import { load, PERSONS, ownParts, timeOf, byRule } from './lib.mjs'
const [page, input, who, out, times] = process.argv.slice(2)
const e = await load(page)
const T = times ? JSON.parse(readFileSync(times)) : {}
const J = {}
const short = (v) => +v.toFixed(5)
const line = (p, t) => { // the melody in steps of 12.5 ms, Hz, in all places
  let j = 0
  while (j < p.length - 2 && p[j + 1][0] < t) j++
  const [a, b] = [p[j], p[j + 1] ?? p[j]]
  const u = Math.min(1, Math.max(0, (t - a[0]) / Math.max(1e-9, b[0] - a[0])))
  return 100 * 2 ** ((a[1] + (b[1] - a[1]) * u) / 12)
}
const tidy = (s) => ({ phones: s.phones.map(({ p, t0, t1 }) => ({ p, t0: short(t0), t1: short(t1) })), duration: short(s.duration), pauses: s.pauses,
  hz: Array.from({ length: Math.floor(s.duration / 0.0125) + 2 }, (_, i) => +line(s.points, timeOf(i)).toFixed(2)), voiced: s.voiced, levels: s.levels.map((v) => v.map(short)), closings: s.closings.map(short) })
for (const [id, text] of Object.entries(JSON.parse(readFileSync(input)))) {
  try {
    J[id] = { text, o: tidy(ownParts(e, PERSONS[who].person, text)) }
    if (who === 'woman') J[id].h = tidy(ownParts(e, PERSONS.womanolder.person, text))
    if (who === 'woman') J[id]['h@o'] = tidy(ownParts(e, PERSONS.womanolder.person, text, { phones: J[id].o.phones, pauses: J[id].o.pauses })) // the older melody for our lengths
    // our melody, wider round its own middle: WIDER = 1.26
    const { o } = J[id]
    const on = o.hz.filter((_, i) => o.voiced[i]).map(Math.log2)
    const middle = on.reduce((a, b) => a + b, 0) / on.length
    const hz = o.hz.map((v) => +(2 ** (middle + (process.env.WIDER ?? 1.26) * (Math.log2(v) - middle))).toFixed(2))
    J[id]['w@o'] = { ...o, hz, closings: byRule(hz, o.duration).closings.map(short) }
    for (const [k, given] of Object.entries(T[id] ?? {})) J[id]['o@' + k] = tidy(ownParts(e, PERSONS[who].person, text, given))
  } catch (err) { delete J[id]; console.log('left out', id, err.message) }
}
writeFileSync(out, JSON.stringify(J))
console.log(who, Object.keys(J).length, 'texts')
