// The man with the learned stops, our lengths and our levels; only the melody changes.
//   node melody.mjs say <page folder> <texts.json> <melodies.json>              ours (o), the older Kokoro network (h) and their middle (a) for the same lengths, Hz in steps of 12.5 ms
//   node melody.mjs arms <page folder> <melodies.json of melody.py> <out> <noises> <letters>
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { load, ownParts, setParts, byRule, timeOf, third, wav } from '../../../text-side-20261231/scripts/lib.mjs'
const [what, page, input, out, list, letters] = process.argv.slice(2)
const e = await load(page)
const S = { ...e.PEOPLE.mansharp, stops: 'man', steady: true }
const LATE = 82 + 683
if (what === 'say') {
  const line = (p, t) => { let j = 0; while (j < p.length - 2 && p[j + 1][0] < t) j++; const [a, b] = [p[j], p[j + 1] ?? p[j]]; const u = Math.min(1, Math.max(0, (t - a[0]) / Math.max(1e-9, b[0] - a[0]))); return 100 * 2 ** ((a[1] + (b[1] - a[1]) * u) / 12) }
  const hz = (s) => Array.from({ length: Math.floor(s.duration / 0.0125) + 2 }, (_, i) => +line(s.points, timeOf(i)).toFixed(3))
  const J = {}
  for (const [id, text] of Object.entries(JSON.parse(readFileSync(input)))) {
    const [o, h, a] = [0, 1, 0.5].map((melody) => ownParts(e, melody ? { ...S, melody } : S, text))
    if (o.phones.some((q, i) => q.t0 !== h.phones[i].t0 || q.t0 !== a.phones[i].t0)) throw new Error('other lengths')
    J[id] = { text, o: { phones: o.phones, duration: o.duration, pauses: o.pauses, voiced: o.voiced, levels: o.levels, closings: o.closings, hz: hz(o) }, hz: { o: hz(o), h: hz(h), a: hz(a) } }
  }
  writeFileSync(out, JSON.stringify(J))
  process.exit()
}
const J = JSON.parse(readFileSync(input))
const noises = list.split(',').map(Number)
const set = setParts(e, S, Object.values(J)[0].text)
for (const k of letters.split(',')) {
  for (const [id, { o, text, hz }] of Object.entries(J)) {
    if (existsSync(`${out}/${k}/${noises.at(-1)}/${id}.wav`)) continue
    const { phones, duration, voiced, levels } = o
    set({ phones, duration, voiced, levels, closings: byRule(hz[k], duration).closings, picture: null })
    const all = e.sayAll(text, { person: S }, noises)
    set(null)
    all.forEach((x, n) => { mkdirSync(`${out}/${k}/${noises[n]}`, { recursive: true }); writeFileSync(`${out}/${k}/${noises[n]}/${id}.wav`, wav(third(x).slice(LATE), 16000)) })
  }
  console.log(k)
}
