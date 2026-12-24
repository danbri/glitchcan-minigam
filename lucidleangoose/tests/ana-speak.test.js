// The task Speak (src/engine/ana/speak.js) and its rules for lips and jaw (speech-mouth.js). The whole measurement with voice and face: scripts/ana-speak-check.mjs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import test from 'node:test'
import { STARTS } from '../docs/studies/faces/expressions.js'
import { LONGEST, READY, SPEED, breathAt, clean, follow, jawAt, lipsShut, moodOf, mouthOf } from '../src/engine/ana/speech-mouth.js'

/** A voice of made-up sounds: [label, seconds, lips (cm), strong]. at(t)(s) as Geckospeach.mouth(s) at the time t. */
const voiceOf = (sounds) => {
  let end = 0; const list = sounds.map(([label, long, lips = 0.8, strong = 0]) => ({ label, lips, strong, from: end, to: (end += long) }))
  return (now) => (s) => { const t = now + s, x = list.find((q) => t >= q.from && t < q.to); return { t, label: x?.label ?? '', lips: x?.lips ?? 0.1, strong: x?.strong ?? 0, shut: /^[PB]$/.test(x?.label ?? '') } }
}
const line = voiceOf([['', 0.3], ['M', 0.08, 0.05], ['AA', 0.16, 1.4, 1], ['P', 0.08, 0.05], ['UW', 0.16, 0.3, 1], ['S', 0.12, 0.8], ['', 0.6]]), END = 1.5
const walk = (f) => { for (let t = 0; t < END; t += 1 / 240) f(t, mouthOf(line(t))) }

test('the lips are asked to shut before and in M and P, and to open in the vowels', () => {
  assert.equal(mouthOf(line(0.32)).shut > 0, true); assert.equal(mouthOf(line(0.27)).shut, 1, 'before the M')
  const open = mouthOf(line(0.44)); assert.ok(open.shut === 0 && open.jaw > 0.1, JSON.stringify(open))
  assert.ok(lipsShut({ label: 'M' }) && lipsShut({ label: 'P', shut: true }) && !lipsShut({ label: 'P', shut: false }) && !lipsShut({ label: 'T', shut: true }) && !lipsShut(null))
})
test('only a round sound makes round lips; S has an almost shut jaw', () => {
  const oo = mouthOf(line(0.65)), ah = mouthOf(line(0.44)), s = mouthOf(line(0.84))
  assert.ok(oo.round > 0.5 && ah.round < 0.3, oo.round + ' ' + ah.round); assert.ok(s.jaw < 0.045, String(s.jaw))
})
test('the jaw is never faster than the limit, and all numbers stay in their range', () => {
  let last = null
  walk((t, m) => {
    const jaw = jawAt(line(t)); if (last !== null) assert.ok(Math.abs(jaw - last) * 240 < SPEED + 0.01, t + ': ' + (jaw - last) * 240); last = jaw
    if (m) for (const k of ['shut', 'open', 'round']) assert.ok(m[k] >= 0 && m[k] <= 1, k + ' ' + m[k])
  })
})
test('in silence the reflexes have the mouth', () => { assert.equal(mouthOf(line(0.05)), null); assert.equal(mouthOf(line(1.3)), null); assert.equal(mouthOf(() => null), null) })
test('the jaw goes on from where it was', () => {
  assert.ok(Math.abs(follow({ jaw: 0.3 }, READY, 0.1).jaw - 0.11) < 1e-9); assert.equal(follow(null, READY, 0.1).jaw, READY.jaw)
})
test('a mood keeps its brows while she speaks, and lets the lips shut', () => {
  const smile = STARTS['Open smile'], set = moodOf(smile, { shut: 1 }); assert.equal(moodOf(smile, null), smile); assert.equal(set.oculiOrbital, smile.oculiOrbital)
  assert.ok(Math.max(...set.zygomaticusMajor) < 0.25 && !('openers' in set) && !('levatorLabii' in set), JSON.stringify(set)); assert.deepEqual(moodOf(STARTS.Relaxed, { shut: 0 }), { ...STARTS.Relaxed, ...Object.fromEntries(['orisInner', 'orisOuter', 'mentalis', 'buccinator'].map((k) => [k, [STARTS.Relaxed[k], STARTS.Relaxed[k]]])) })
})
test('the breath: in without a sound, out in speech', () => {
  let air = 0.1; for (let i = 0; i < 60; i++) air = breathAt(air, null, 1 / 60); assert.ok(air > 0.45)
  const full = air; for (let i = 0; i < 120; i++) air = breathAt(air, { label: 'AA' }, 1 / 60); assert.ok(air < full - 0.1 && air > 0)
})
test('a text from an address becomes one short line', () => {
  assert.equal(clean('  Hello\n\tthere \u0007 '), 'Hello there'); assert.equal(clean(null), ''); assert.equal(clean('a'.repeat(999)).length, LONGEST)
})

// The addresses that Vite makes for data files (import x from './a.bin?url') are not in Node.
registerHooks({ resolve: (name, context, next) => (/\?url/.test(name) ? { url: 'data:text/javascript,export default ""', shortCircuit: true } : next(name, context)) })
// All test files share one process: each test gives the globals back.
const withPage = (name, run) => test(name, async () => { const { fetch, AudioContext } = globalThis; try { await run() } finally { globalThis.fetch = fetch; if (AudioContext) globalThis.AudioContext = AudioContext; else delete globalThis.AudioContext } })
/** The task with a stand-in for the voice and for the audio of the browser. */
async function speaker(options = {}) {
  const log = [], solver = readFileSync(new URL('../docs/studies/ana-push/ana.wasm', import.meta.url))
  globalThis.fetch = async () => new Response(solver)
  globalThis.AudioContext = class { state = options.blocked ? 'suspended' : 'running'; resume() { return options.blocked ? new Promise(() => {}) : Promise.resolve() } suspend() { log.push('suspend') } close() { log.push('close'); return Promise.resolve() } }
  let done; class Voice {
    static preload() { return options.broken ? Promise.reject(Error('no file')) : Promise.resolve() }
    static async create({ rate, pitch }) { log.push('voice ' + rate + ' ' + pitch); return new Voice() }
    score(text) { return text } play(text) { log.push('play ' + text); return new Promise((end) => { done = end }) } stop() { log.push('stop'); done?.() } heard() { return 0 } mouth(s = 0) { return { t: 1 + s, label: 'AA', lips: 1.2, strong: 1, shut: false } }
  }
  const { speak } = await import('../src/engine/ana/speak.js'), { PEOPLE } = await import('../docs/studies/rummage/people.js')
  const task = await speak(PEOPLE[0], { load: async () => Voice, ...options.task }); return { task, log, act: (id) => task.actions.find((a) => a.id === id), set: (id) => task.settings.find((s) => s.id === id) }
}
const wait = (ms = 20) => new Promise((done) => setTimeout(done, ms))

withPage('Say starts the voice of the homepage, Stop frees the audio, and the face gets its mouth back', async () => {
  const kept = [], { task, log, act } = await speaker({ task: { say: 'My mum.', keep: (t) => kept.push(t) } })
  task.advance(1 / 60); assert.equal(task.mood.mouth, null); assert.equal(act('say').label(), 'Say'); assert.deepEqual(log, [], 'no sound before the tap')
  act('say').run(null); assert.equal(act('say').label(), 'Stop'); task.advance(1 / 60); assert.ok(task.mood.mouth, 'lips apart for the breath'); await wait()
  assert.deepEqual(log, ['voice 1.3 0.8', 'play My mum.']); assert.deepEqual(kept, ['My mum.']); assert.equal(task.says, 'Speaking'); assert.ok(task.quiet, 'a screen reader waits')
  for (let i = 0; i < 20; i++) { await wait(5); task.advance(1 / 60) } assert.ok(task.mood.mouth.jaw > 0.1, JSON.stringify(task.mood.mouth)); assert.ok(task.breathe(0) > 0)
  act('say').run(null); task.advance(1 / 60); assert.equal(task.mood.mouth, null); assert.ok(log.includes('stop') && log.includes('close')); assert.equal(act('say').label(), 'Say'); assert.equal(task.says, 'Ready to speak')
})
withPage('leaving the task while she speaks, or while the voice loads, leaves no sound', async () => {
  const a = await speaker(); a.act('say').run(null); await wait(); a.task.close(); assert.ok(a.log.includes('close'))
  const b = await speaker(); b.act('say').run(null); b.task.close(); await wait(); assert.ok(b.log.includes('close') && !b.log.some((x) => x.startsWith('play')), String(b.log))
})
withPage('no voice: one sentence, and she goes on', async () => {
  const { task, log, act } = await speaker({ broken: true }); const error = console.error; console.error = () => {}
  try { act('say').run(null); await wait() } finally { console.error = error }
  assert.match(task.says, /did not load/); assert.ok(log.includes('close')); assert.equal(act('say').label(), 'Say'); task.advance(1 / 60); assert.equal(task.mood.mouth, null)
})
withPage('without a tap the browser gives no sound: she says so', async () => {
  const { task, log, act } = await speaker({ blocked: true }); act('say').run(null); await wait(1100); assert.equal(task.says, 'Tap Say to hear her'); assert.ok(log.includes('close'))
})
withPage('the panel: a text, ready sentences and the moods of the other task; one line says whose voice it is', async () => {
  const { task, set } = await speaker({ task: { say: '<b>Hello</b>' } }); assert.equal(set('text').get(), '<b>Hello</b>'); assert.equal(set('text').write, LONGEST); assert.equal(set('sentence').get(), '')
  const one = set('sentence').choices[2][0]; set('sentence').set(one); assert.equal(set('text').get(), one); assert.ok(set('expression').choices.length > 3); assert.match(task.note, /man's voice/)
  set('text').set('  '); task.actions[0].run(null); assert.equal(task.says, 'Write a text first')
})
test('no copy of the voice here, and the bundler does not take it in', () => {
  const text = readFileSync(new URL('../src/engine/ana/speak.js', import.meta.url), 'utf8')
  assert.ok(text.includes("'../../geckopeach/geckospeach.js'") && text.includes('@vite-ignore')); assert.ok(!/^import .*geckopeach/m.test(text))
})
