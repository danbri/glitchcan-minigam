// The engine of a page folder in Node, with each part of the text side open: lengths, melody, voice on and off, levels, picture, closings and stops.
//   import { load, PERSONS, ownParts, setParts, third, wav } from './lib.mjs'
// The engine itself: ../../correction-woman-20261230/scripts/lib.mjs. Here the networks work one time for all noises.
import { readFileSync, readdirSync } from 'node:fs'
import { load as open, FORMS, third, wav } from '../../correction-woman-20261230/scripts/lib.mjs'
export { third, wav }
export const PERSONS = {
  woman: { person: FORMS.body.person, late: 86 },
  man: { person: process.env.MAN || 'mancorrect', late: 82 + +(process.env.MANLATE || 0) }, // MAN=manboth MANLATE=683: another man, with the delay of a correction
  // the older networks of the times and the melody, that learned from the teacher af_heart
  womanolder: { person: { rhythm: 'away', pitch: 1.78, length: 0.972, throat: 0.9, lastValve: true }, late: 86 },
}
const HALF = 0.0125
const LATE = 0.004
// As load() there, and sayAll(text, options, noises) -> [samples for each noise]
const threads = {} // a page registers its audio thread only the first time
const heard = { end: false }
export async function load(page, fs = 48000) {
  let made = threads[page]
  const { registerProcessor } = globalThis
  globalThis.AudioWorkletProcessor = class { constructor() { this.port = { postMessage: (m) => (heard.end ||= m.type === 'ended') } } }
  globalThis.registerProcessor = (name, Thread) => { if (name === 'geckospeach-long') made = Thread; registerProcessor(name, Thread) }
  const e = await open(page, fs)
  globalThis.registerProcessor = registerProcessor
  threads[page] = made
  const D = page + '/engine/data/'
  for (const f of readdirSync(D)) {
    if (/^new-voice-stops-.*json$/.test(f)) e.speaker.addStops?.(f.slice(16, -5), readFileSync(D + f, 'utf8'))
    if (f === 'new-voice-correction-sharp.json') e.speaker.addCorrection(readFileSync(D + f, 'utf8'), readFileSync(D + f.replace('.json', '.bin')).slice().buffer, 'sharp')
  }
  const { nextShape } = e.Voice.prototype
  e.sayAll = (text, { person, folds = 'none', rate = 1, pitch = 1 }, noises) => {
    globalThis.sampleRate = fs
    const score = e.speaker.score(text, rate, pitch, folds, person)
    const tracks = e.tracksOf(score)
    const posts = [[0, { type: 'play', id: 1, score: tracks.empty(), names: tracks.names, steps: score.steps }]]
    let more = tracks.next(14)
    posts.push([0, { type: 'piece', id: 1, ...more }])
    for (let blocks = 0; more; ) {
      while (tracks.done * 0.01 >= (blocks * 128) / fs + 0.6) blocks++
      more = tracks.next(10)
      if (more) posts.push([blocks, { type: 'piece', id: 1, ...more }])
    }
    for (const p of posts) p[1] = structuredClone(p[1])
    return noises.map((noise) => {
      heard.end = false
      const thread = new made({})
      e.Voice.prototype.nextShape = function () { if (noise && !this.moved) { this.moved = true; for (let j = noise * 1e5; j--; ) this.random() } return nextShape.call(this) }
      globalThis.currentTime = 0
      const out = []
      for (let k = 0; !heard.end; ) {
        while (k < posts.length && posts[k][0] <= out.length) thread.port.onmessage({ data: structuredClone(posts[k++][1]) })
        const b = new Float32Array(128)
        thread.process([], [[b]])
        out.push(b)
        globalThis.currentTime += 128 / fs
        if (out.length > 60000) throw new Error('no end')
      }
      e.Voice.prototype.nextShape = nextShape
      const x = new Float32Array(out.length * 128)
      out.forEach((b, i) => x.set(b, 128 * i))
      return x
    })
  }
  return e
}
export const timeOf = (i) => (i + 0.5) * HALF - LATE

// What the networks of a person say for a text: { phones, duration, points, levels, closings, voiced, pauses }. given: { phones, pauses }: for these times.
export function ownParts(e, person, text, given) {
  const timer = e.speaker.timerOf(typeof person === 'string' ? e.PEOPLE[person] : person)
  const usual = timer.say
  let said
  timer.say = function (...all) { if (said) throw new Error('one sentence only'); return (said = usual.apply(this, all)) }
  timer.given = given
  try { e.speaker.score(text, 1, 1, 'none', person) } finally { delete timer.say; if (timer.say !== usual) timer.say = usual; delete timer.given }
  return said
}
const near = (known, t) => {
  const k = known.findIndex(([x]) => x > t)
  if (k <= 0) return (k ? known.at(-1) : known[0])[1]
  const [a, b] = [known[k - 1], known[k]]
  return a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0])
}
// Pitch in steps of 12.5 ms (0 = no voice) -> closings of the folds by rule, and voice on and off
export function byRule(hz, duration) {
  const known = hz.map((v, i) => [timeOf(i), v]).filter(([, v]) => v > 0)
  const closings = [-0.02]
  while (closings.at(-1) < duration + 0.02) closings.push(closings.at(-1) + 1 / near(known, closings.at(-1)))
  return { closings, voiced: Array.from({ length: Math.floor(duration / HALF) + 2 }, (_, i) => (hz[i] > 0 ? 1 : 0)) }
}
export const levelsOf = (vowels, phones, en) => {
  const own = phones.flatMap(({ p, t0, t1 }) => {
    if (!vowels.has(p)) return []
    const v = en.filter((_, i) => timeOf(i) >= t0 + 0.2 * (t1 - t0) && timeOf(i) <= t1 - 0.2 * (t1 - t0))
    return [[(t0 + t1) / 2, v.length ? v.reduce((a, b) => a + b) / v.length : en[Math.min(en.length - 1, Math.max(0, Math.round(((t0 + t1) / 2 + LATE) / HALF - 0.5)))]]]
  })
  const mean = own.reduce((a, [, v]) => a + v, 0) / own.length
  return own.map(([t, v]) => [t, ((v - mean) * 0.8686) / 2])
}
// The next score() of this person speaks with these parts: { phones, duration, closings, voiced, levels, picture: rows or null, stops or null }.
export function setParts(e, person, text) {
  const timer = e.speaker.timerOf(typeof person === 'string' ? e.PEOPLE[person] : person)
  const usual = timer.say
  const { valve } = e.Voice.prototype
  const Picture = e.tracksOf(e.speaker.score(text, 1, 1, 'none', person)).mouths[0].picture.constructor
  const { at } = Picture.prototype
  let now = null
  e.Voice.prototype.valve = function () { if (now?.stops) this.score.stops = now.stops; return valve.call(this) }
  timer.say = function (...all) {
    const own = usual.apply(this, all)
    if (!now) return own
    if (own.phones.length !== now.phones.length || own.phones.some(({ p }, i) => p !== now.phones[i].p)) throw new Error('other sounds')
    const { phones, duration, closings, voiced, levels } = now
    return { ...own, phones: phones.map((q, i) => ({ ...q, strong: own.phones[i].strong })), duration, closings, voiced, levels }
  }
  Picture.prototype.at = function (i) { return now?.picture ? now.picture[Math.min(i, now.picture.length - 1)] : at.call(this, i) }
  return (parts) => (now = parts)
}
