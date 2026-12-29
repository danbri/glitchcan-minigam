// Proof that the compact engine (geckospeach.js, geckospeach-core.js, data/man3.*, data/words.txt) says the same as src/ with
// man 3: the same sounds, times, control tracks and samples. Run it after each change of either.
//
//   node geckopeach/tools/compact-check.mjs             all texts, 1 to 3 minutes
//   node geckopeach/tools/compact-check.mjs --fast      words and times only
//   node geckopeach/tools/compact-check.mjs "A text."   only this text
//
// Limits: words and sounds equal; times within 1e-9 s; samples under -90 dB against the signal.
import { readFileSync } from 'node:fs'

// Both audio threads run here without a browser.
const FS = 48000
const processors = {}
let port = null
globalThis.sampleRate = FS
globalThis.currentTime = 0
globalThis.AudioWorkletProcessor = class { constructor() { this.port = port } }
globalThis.registerProcessor = (name, Class) => (processors[name] = Class)

const src = (f) => import(`../src/${f}.js`)
const [{ textToPhrases, loadLexicon, wordVariants }, { spoken }, { VOICES, vowelsFor }, { NetModel, NetScore }] =
  await Promise.all(['g2p', 'spoken', 'voices', 'net-voice'].map(src))
const [{ Prosody }, { timedSentences }] = await Promise.all(['prosody', 'net-timing', 'net-worklet'].map(src))
const { Speaker, Tracks, readText } = await import('../geckospeach.js')
await import('../geckospeach-core.js')

const read = (f) => readFileSync(new URL('../data/' + f, import.meta.url))
const buffer = (f) => { const b = read(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
loadLexicon(read('cmudict.txt').toString())
const man = VOICES.man
const table = vowelsFor(JSON.parse(read('vowels.json')), man)
const prosody = new Prosody(JSON.parse(read('prosody-man.json')))
const model = new NetModel(buffer('net-man3.bin'), 'man')
const speaker = new Speaker(read('man3.json').toString(), buffer('man3.bin'), read('words.txt').toString())

// The samples of one text through an audio thread, with its fades. messages: all that the page sends.
function samples(name, options, messages, play) {
  port = { postMessage: (m) => (ended ||= m.type === 'ended') }
  let ended = false
  let ms = 0
  const thread = new processors[name](options)
  for (const data of [play, ...messages]) thread.port.onmessage({ data })
  const out = []
  while (!ended) {
    const block = new Float32Array(128)
    const t = performance.now()
    thread.process([], [[block]])
    ms += performance.now() - t
    out.push(block)
    if (out.length > 400 * 300) throw new Error('no end')
  }
  return { sound: out, load: ms / ((out.length * 128) / FS) }
}
function oldSound(net) {
  const score = new NetScore(model, net.sentences, net.total, net.gci, FS, undefined, net.folds)
  const pieces = []
  for (let q; (q = score.next(50)); ) pieces.push({ type: 'piece', id: 1, q })
  const options = { processorOptions: { voice: { values: man.values } } }
  return samples('geckopeach-net', options, pieces, { type: 'play', id: 1, c: score.empty(), names: score.names, total: net.total })
}
function newSound(score) {
  const tracks = new Tracks(speaker, score, FS)
  const pieces = []
  for (let q; (q = tracks.next(50)); ) pieces.push({ type: 'piece', id: 1, ...q })
  return samples('geckospeach', {}, pieces, { type: 'play', id: 1, score: tracks.empty(), names: tracks.names, steps: score.steps })
}

const TEXTS = `Hello there. How are you today?
Hi.
No!
A
I am.
The quick brown fox jumps over the lazy dog.
Is it raining?
Would you like tea, or coffee?
What time is it?
You went home, didn't you?
When it rained, did you go out?
You are leaving?
In which house do they live?
Apples, pears, plums, and cherries.
Please close the door, and then read the record.
I read it. I have read it. I will record a record.
They live near the live music.
She sells sea shells by the sea shore.
Peter Piper picked a peck of pickled peppers.
Big black bugs bled blue blood.
George judged the large orange garage, a treasure and a pleasure.
Three thin thieves thought a thousand thoughts, though the others did not.
The young onion was in an unusual yellow union.
Hang on, king. The singer sang a long song in the evening.
Who would win, a whale or a weasel?
His house has a huge hall. Ahead, behind, who, he, her.
Why do we worry? We were away all year.
Your boy enjoys toys. Now how about a cow outside?
Pull the wool. All will fall well, little bell.
Rare, red, rural rivers ran around our farm.
Stop! Look, listen; then go: slowly.
Milk, film, help, wolves, twelfth, sixths, strengths, glimpsed.
Cats and dogs and a horse; and an apple, and a pear.
Good food. Look, Luke. Bit, beat, bet, bait, bat, but, boat, bought, boot.
Tap, tab, tack, tag, tat, tad. Cap, cab. Kick, gig. Church, judge.
It cost $2.50 at 7:05 p.m. on 3 May 1998.
In 1908 there were 1,234,567 people, 3/4 of them under 21.
Call 020 7946 0018, or 555-1234, before 10-11 am.
The 2nd, 3rd and 21st, 1990s, 20 °C, -5 degrees, 12.5%, 6 x 7 = 42.
£5m, €1, $0.99, a $20 note, 50p, 10 000 km, 5'10", 80 km/h.
2026-12-24, 24/7, 3:1, 1939-45, July 4, 007, 3.14159, 1½.
Dr. Smith and Mrs. Jones live at 12 St. James St. in the U.S., e.g. in N.Y.
NASA, the BBC and IBM met J. R. Tolkien, Prof. Lee & Co. at 9 A.M.
"Quoted" text (with brackets) - and dashes – and more…
Zxqvb grommet frobnicated the blorple quizzically.
Geckospeach is a word that no dictionary has. Kubernetes, Llanfair, bagging, chic.
constructor toString hasOwnProperty valueOf
Café naïve Straße Ærø.
Don't, can't, won't, I'll, we've, it's, James's, the dogs' bowls, o'clock, 'tis.
WHAT? It WAS the best of times, it was the worst of times!
Can you can a can as a canner can can a can?
To be, or not to be, that is the question.
There is a house that he had seen, but some of the men have been there, and some have not.
A content man is content with the content.
The committee that had been appointed by the president to study the effects of the new law on small farms in the northern counties of the state has not yet been able to agree on a report and will meet again
Once upon a time, in a small village at the edge of the forest, there lived an old woman who had three cats, two goats, and a very large blue parrot. Every morning she walked to the well. Nobody knew why. But one day, when the first snow fell, the parrot said a word that it had never said before!
However, unfortunately, the electricity company unexpectedly discontinued immediately.
Mm. Hmm. Shh. Zzz.
One. Two. Three. Four. Five. Six. Seven. Eight. Nine. Ten.
A big dog, a mad cow, had a bed and a bath, in a cab, on a boat, with a man, and a gun.
hello hello hello hello
Wait, wait, wait, wait
the
and a
I live, I love, I laugh, he huffs, she coughs
Vivid zebras, very fuzzy vases, those bathers breathe this air.
Extra texts exist. Next, sixth, asks, desks, tests, sphere, splash, scratch, squash.
Yes, you use yellow yarn; cute, few, music, beauty, view, huge, queue.

...
?!
42
#`.split('\n')
const SETTINGS = [[1.3, 0.8], [1, 1], [0.6, 1.4], [2, 0.6]] // rate and pitch: each text with the first, every fourth with one more
const REPAIRED = [[1.3, 0.8, 1], [1.3, 0.8, 2], [1, 1, 2], [1, 1.4, 2], [1.3, 0.6, 2], [1, 0.7, 1]] // rate, pitch, repair of the folds (src/folds.js): some texts

const fast = process.argv.includes('--fast')
const own = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const texts = own.length ? own : TEXTS
const said = (phrases) => JSON.stringify(phrases.map((p) =>
  [p.end, p.words.map((w) => [w.text, w.func, w.phones.map((q) => q.p + (q.stress ?? '')).join(' ')])]))
const total = { cases: 0, faults: 0, equal: 0, time: 0, worst: -Infinity, seconds: 0, oldLoad: 0, newLoad: 0 }
const show = (x) => (x === -Infinity ? 'no difference' : x.toFixed(1) + ' dB')
let last = ''
function check(text, rate, pitch, repair = 0) {
  const faults = []
  const phrases = textToPhrases(spoken(text, (w) => wordVariants(w).length > 0))
  if (said(phrases) !== said(readText(text, speaker.dictionary))) faults.push('words differ')
  const now = speaker.score(text, rate, pitch, repair)
  total.cases++
  if (!phrases.length) return now.segments.length || now.duration || now.steps ? ['not empty'] : faults
  const old = timedSentences(prosody, phrases, man, table, model.reading({ rate, pitch }))
  old.folds = { repair, pitch }
  const pairs = [[old.duration, now.duration], ...old.gci.map((t, i) => [t, now.closings[i]])]
  if (old.gci.length !== now.closings.length || old.total !== now.steps) faults.push('number of pulses or steps differs')
  if (old.segments.map((s) => s.p).join() !== now.segments.map((s) => s.p).join()) faults.push('sounds differ')
  old.segments.forEach((s, i) => pairs.push([s.t0, now.segments[i]?.t0], [s.t1, now.segments[i]?.t1]))
  const time = Math.max(...pairs.map(([a, b]) => Math.abs(a - b)))
  total.time = Math.max(total.time, time)
  if (!(time < 1e-9)) faults.push('times differ by ' + time + ' s')
  if (fast) return faults

  const a = oldSound(old)
  const b = newSound(now)
  if (a.sound.length !== b.sound.length) faults.push('lengths differ')
  let power = 0
  let error = 0
  a.sound.forEach((block, k) => block.forEach((v, i) => {
    power += v * v
    error += (v - (b.sound[k]?.[i] ?? 9)) ** 2
  }))
  const dB = 10 * Math.log10(error / power)
  if (!(dB < -90)) faults.push('samples differ: ' + dB.toFixed(1) + ' dB')
  if (error === 0) total.equal++
  last = show(dB)
  total.worst = Math.max(total.worst, dB)
  total.seconds += now.duration
  total.oldLoad += a.load * now.duration
  total.newLoad += b.load * now.duration
  return faults
}

// Words only: all words of the dictionary in some places of a phrase, and 20,000 random texts of numbers and signs.
if (!own.length) {
  let bad = 0
  let count = 0
  const same = (text) => {
    count++
    const a = said(textToPhrases(spoken(text, (w) => wordVariants(w).length > 0)))
    const b = said(readText(text, speaker.dictionary))
    if (a !== b && ++bad < 6) console.log('FAULT', JSON.stringify(text), '\n  src/   ', a, '\n  compact', b)
  }
  const list = read('cmudict.txt').toString().split('\n').map((l) => l.split(' ')[0]).filter((w) => w && !w.includes('('))
  for (let i = 0; i < list.length; i += 8) same(list.slice(i, i + 8).join(' '))
  for (const w of list.filter((_, i) => i % 9 === 0)) same(w.split('').reverse().join('') + ' ' + w.slice(1) + 'e') // not in it
  const parts = ('0 1 2 5 7 9 10 12 20 31 42 99 007 100 1000 1066 1908 1984 2005 2026 1,234 1,234,567,890 12345678901 3.5 .75 2.50 ' +
    '$ £ € ¥ % ° °C + - – — = × ÷ / : . , ; ? ! ( ) # & @ ~ ± " \' ½ ¾ st nd th s k m bn p x km kg ft mph lbs min hz m² May Dec Sept. ' +
    'January the of in and to between year people million thousand note a.m. p.m. pm o\'clock Dr. Mr St. J. U.S. BBC NATO etc. e.g. ' +
    'Hello was read record content lead wind close use can that some have do does there I you he').split(' ')
  let seed = 1
  const random = (n) => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) % 65521 % n
  for (let i = 0; i < 20000; i++) {
    let text = ''
    for (let k = 2 + random(9); k; k--) text += parts[random(parts.length)] + ['', ' ', ' '][random(3)]
    same(text)
  }
  if (bad) total.faults += bad
  console.log(`Words: ${count} texts, ${bad} differ.`)
}

texts.forEach((text, i) => {
  const settings = SETTINGS.filter((_, k) => !k || own.length || i % 12 === 4 * k - 1)
  settings.push(...REPAIRED.filter((_, k) => own.length || i % 12 === 2 * k))
  for (const [rate, pitch, repair = 0] of settings) {
    let faults
    try {
      faults = check(text, rate, pitch, repair)
    } catch (e) {
      faults = [e.stack.split('\n').slice(0, 3).join(' ')]
    }
    if (faults.length) total.faults++
    if (faults.length || own.length) console.log(faults.length ? 'FAULT' : 'ok', JSON.stringify(text.slice(0, 60)), rate, pitch, repair ? 'repair ' + repair : '', faults.join('; '), last)
  }
})
// The page stops to send in the middle of a text, then Stop, then a new text: it must sound.
if (!own.length) {
  port = { postMessage() {} }
  const thread = new processors.geckospeach({})
  const send = (id, text, all) => {
    const score = speaker.score(text, 1.3, 0.8)
    const tracks = new Tracks(speaker, score, FS)
    thread.port.onmessage({ data: { type: 'play', id, score: tracks.empty(), names: tracks.names, steps: score.steps } })
    for (let q, k = 0; (all || k < 1) && (q = tracks.next(40)); k++) thread.port.onmessage({ data: { type: 'piece', id, ...q } })
  }
  const peak = (blocks) => {
    let most = 0
    for (; blocks; blocks--) {
      const block = new Float32Array(128)
      thread.process([], [[block]])
      most = Math.max(most, ...block.map(Math.abs))
    }
    return most
  }
  send(1, 'This is a long text, and the page is too slow for it.', false)
  const levels = [peak(300), peak(100)]
  thread.port.onmessage({ data: { type: 'stop' } })
  send(2, 'Second.', true)
  levels.push(peak(300))
  const good = levels[0] > 0.05 && levels[1] === 0 && levels[2] > 0.05
  if (!good) total.faults++
  console.log(`${good ? 'ok' : 'FAULT'}: a page that is too slow, Stop, a new text. Levels ${levels.map((x) => x.toFixed(2)).join(', ')} (sound, silence, sound).`)
}
console.log(`${total.cases} cases (${texts.length} texts), ${total.faults} faults. Largest difference of a time: ${total.time.toExponential(1)} s.`)
if (!fast) {
  console.log(`Samples: ${total.equal} cases exactly equal, largest difference ${show(total.worst)} against the signal, ${total.seconds.toFixed(0)} s of sound.`)
  console.log(`Audio thread, ms for 1 s of sound: src/ ${(total.oldLoad / total.seconds).toFixed(0)}, compact ${(total.newLoad / total.seconds).toFixed(0)}`)
}
process.exitCode = total.faults ? 1 : 0
