// Highest sample over all texts, and how many texts go over 1.   node peak.mjs <page> <texts.json> <person,person> <pitch,pitch>
import { readFileSync } from 'node:fs'
import { load } from '../../../text-side-20261231/scripts/lib.mjs'
const [page, input, who, list] = process.argv.slice(2)
const e = await load(page)
for (const person of who.split(',')) for (const pitch of list.split(',').map(Number)) {
  const P = Object.values(JSON.parse(readFileSync(input))).map((t) => { const x = e.sayAll(t, { person, pitch }, [9])[0]; let [m, n] = [0, 0]; for (const v of x) { m = Math.max(m, Math.abs(v)); if (Math.abs(v) > 1) n++ } return [m, n] })
  console.log(person, 'pitch', pitch, 'highest', Math.max(...P.map(([m]) => m)).toFixed(2), 'texts over 1:', P.filter(([m]) => m > 1).length, 'of', P.length, 'samples over 1:', P.reduce((a, [, n]) => a + n, 0))
}
