// Level at other pitches against the same person without a correction, dB.   node steady.mjs <page> <texts.json>
import { readFileSync } from 'node:fs'
import { load } from '../../../text-side-20261231/scripts/lib.mjs'
const e = await load(process.argv[2])
const T = Object.values(JSON.parse(readFileSync(process.argv[3]))).slice(0, 4)
const level = (x) => 10 * Math.log10(x.reduce((a, v) => a + v * v, 0))
for (const name of ['mansharp', 'manboth', 'womanboth', 'womanclear']) for (const pitch of [0.7, 1, 1.3, 1.5]) {
  const { correct, clear, ...without } = e.PEOPLE[name]
  const d = T.map((t) => { const [a, b] = [e.PEOPLE[name], without].map((person) => e.sayAll(t, { person, pitch }, [9])[0]); return level(a) - level(b) })
  console.log(name, 'pitch', pitch, 'level against no correction', (d.reduce((a, b) => a + b) / d.length).toFixed(1), 'dB; peak', Math.max(...T.map((t) => e.sayAll(t, { person: e.PEOPLE[name], pitch }, [9])[0].reduce((a, v) => Math.max(a, Math.abs(v)), 0))).toFixed(2))
}
