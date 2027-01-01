// Same samples? 1. All older persons, all texts. 2. womanask2 and manask2, texts with no changed word.   node same.mjs <folder of people-live-23> <new folder> <texts.json> <how many>
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { load } from './open.mjs'
const [before, after, texts, most] = process.argv.slice(2)
const sha = (x) => createHash('sha256').update(Buffer.from(x.buffer)).digest('hex')
const [a, b] = [await load(before), await load(after)]
const NEW = ['womanask2', 'manask2']
const older = Object.keys(a.PEOPLE).filter((p) => !NEW.includes(p))
let [n, other] = [0, 0]
for (const person of older) for (const [text, rate, pitch, folds] of [['He read 2 updates, re-entered the room, and lives in Worcester.', 1, 1, 'none'], ['Is the UN here?', 1.2, 0.9, 'breath']]) {
  const [x, y] = [a, b].map((e) => sha(e.sayAll(text, { person, folds, rate, pitch }, [1])[0]))
  n++
  if (x !== y) other++ && console.log('OTHER', person)
}
console.log(older.length, 'older persons,', n, 'comparisons,', other, 'with other samples')
// The words first: a text whose words are the same gives the same score, because nothing else changed.
const { readText } = await import(before + '/engine/geckospeach.js?v=20261231ask2')
const { readWords } = await import(after + '/engine/words.js?v=20270101words3')
const same = JSON.parse(readFileSync(texts)).filter((t) => JSON.stringify(readText(t, a.speaker.dictionary)) === JSON.stringify(readWords(t, b.speaker.words)))
console.log(same.length, 'texts with exactly the same words, sounds and marks')
;[n, other] = [0, 0]
for (const [i, text] of same.filter((t) => t.length < 90).slice(0, +most).entries()) {
  const person = NEW[i % 2]
  const [x, y] = [a, b].map((e) => sha(e.sayAll(text, { person }, [1])[0]))
  n++
  if (x !== y) { other++; console.log('OTHER', person, text) }
}
console.log(n, 'of them as sound:', other, 'with other samples')
