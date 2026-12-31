// Older persons: people-live-20 of master against the new engine, other texts, speeds, pitches, folds, noises and sample rates than same.mjs.   node same2.mjs <folder of people-live-20> <new folder>
import { createHash } from 'node:crypto'
import { load } from '../../../reader-melody-20261231/scripts/open.mjs'
const sha = (x) => createHash('sha256').update(Buffer.from(x.buffer)).digest('hex')
let [n, other] = [0, 0]; const who = new Set()
for (const [fs, set] of [[48000, [['Was it raining when the parcel came? Nobody can say, but the box was wet.', 1.1, 0.9, 'none', 3], ['Two thin cats.', 0.7, 1.2, 'breath', 9]]], [44100, [['Buy the red one.', 1.3, 1, 'none', 5]]]]) {
  const [a, b] = [await load(process.argv[2], fs), await load(process.argv[3], fs)]
  for (const person of Object.keys(a.PEOPLE)) for (const [text, rate, pitch, folds, noise] of set) {
    const [x, y] = [a, b].map((e) => { try { return sha(e.sayAll(text, { person, rate, pitch, folds }, [noise])[0]) } catch (f) { return 'error ' + f.message } })
    who.add(person); n++; if (x !== y || /error/.test(x)) { other++; console.log('OTHER', person, fs, text, x.slice(0, 60), y.slice(0, 60)) }
  }
}
console.log(who.size, 'older persons,', n, 'comparisons,', other, 'other')
