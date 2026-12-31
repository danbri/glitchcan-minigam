// The melody of the persons of an engine folder for the questions of a table of real readers (their words and their times).   node columns.mjs <page folder> <in.json of columns.py> <out.json> <womans person,mans person> [option of ask, JSON]
// -> for each sentence { w: { r, p, ask }, m: ... }: four values for each syllable, semitones round the middle of the person. r: only from readers, p: with the older network, ask: with the end of `ask`. No other sort of sentence changes.
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const [page, input, out, persons, ask] = process.argv.slice(2)
const E = pathToFileURL(page + '/engine/').href, D = page + '/engine/data/'
const bin = (f) => { const b = readFileSync(D + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }, text = (f) => readFileSync(D + f, 'utf8')
const { NewSpeaker, PEOPLE, Style, readBothWays } = await import(E + 'new-voice.js')
const speaker = new NewSpeaker(text('new-voice.json'), bin('new-voice.bin'), text('words.txt'))
speaker.addRhythm('away', text('new-voice-away.json'), bin('new-voice-away.bin')); speaker.addReadings(text('new-voice-readers.json'), bin('new-voice-readers.bin')); speaker.addLengths(text('new-voice-lengths.json'), bin('new-voice-lengths.bin'))
const J = JSON.parse(readFileSync(input))
const R = J.map((q) => Object.fromEntries(persons.split(',').map((name, k) => {
  const person = PEOPLE[name], timer = speaker.timerOf(person)
  const s = { words: q.words.map((t, i) => ({ text: t, end: q.ends[i], func: q.func[i] })), syllables: q.accent.map((a, i) => ({ accent: a, word: q.of[i] })), pauses: q.pauses }
  const style = new Style(timer.reading, s, { index: q.index, before: q.before ?? undefined, chance: person.chance, ask: ask ? JSON.parse(ask) : person.ask })
  const plain = new Style(timer.reading, s, { index: q.index, before: q.before ?? undefined, chance: person.chance })
  const own = plain.melody(q.x).map((y) => Array.from(y)), old = readBothWays(timer.pitch, q.x), up = (timer.higher - timer.reading.middle) / 3
  const end = own.map((y) => [...y]); let p = own
  const rising = plain.rise
  if (!rising) p = own.map((y, i) => y.map((v, j) => v + 0.5 * (old[i][j] + up - v)))
  let z = style.rise ? end : p.map((y) => [...y])
  if (style.rise) style.goUp(z)
  else if (style.settle) z = style.settle(z) // the second form: questions with a question word
  const own2 = q.own && q.own.map((y) => y.map((v) => v / 3)); if (own2 && (style.rise || q.force)) { style.asks = null; const again = new Style(timer.reading, s, { index: q.index, before: q.before ?? undefined, chance: person.chance, ask: ask ? JSON.parse(ask) : person.ask }); again.goUp(own2) }
  const S = (m) => m.map((y) => Array.from(y, (v) => +(3 * v).toFixed(3)))
  return [k ? 'm' : 'w', { r: S(own), p: S(p), ask: S(z), own: own2 ? S(own2) : null, rise: style.rise ? 1 : 0 }]
})))
writeFileSync(out, JSON.stringify(R)); console.log(R.length, 'questions,', R.filter((r) => r.w.rise).length, 'with a rise')
