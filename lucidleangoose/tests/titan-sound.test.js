// Drift City's sound in #titancity (src/worlds/titan-sound.js, scripts/drift-sound.mjs): Drift's own audio.js and
// venue.js assemble into one module with no free names left, and the places round the ear come from Drift's cells.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { assembleDriftSound } from '../scripts/drift-sound.mjs'
import { createDriftGen } from '../src/engine/titan-gen.js'
import { driftAudioWorld, rushStep } from '../src/worlds/titan-sound.js'

const PLACES = JSON.parse(readFileSync(new URL('../src/worlds/titan-places.json', import.meta.url)))

test("Drift's audio.js and venue.js run as one module with the world's stand-ins", async () => {
  const mod = await import('data:text/javascript,' + encodeURIComponent(assembleDriftSound()))
  const timers = []
  const s = mod.createDriftSound({ hostGain: () => 1, hostPaused: () => false, TALE: { on: false }, GUIDE: {}, FEET: { list: [] }, roomNow: () => ({ room: 3 }), addEventListener() {}, setInterval: (f, ms) => timers.push(ms) })
  for (const k of ['audioInit', 'audioSetOn', 'audioStep', 'audioListener', 'venueStep', 'setClock']) assert.equal(typeof s[k], 'function', k)
  // no context yet (Node has no Web Audio): the steps do nothing and do not throw
  s.audioStep(0.016, driftAudioWorld(createDriftGen(), { x: 0, y: 1.7, z: 0, alt: 1.7 }))
  s.setClock(5)
  // Drift's band clock for the Lantern Cellar: a tune of 48 bars, then a gap
  assert.ok(Number.isFinite(s.venueBand(3, 10)))
  // the sound chip's timer only where there is a document (Drift's page): none in Node
  assert.deepEqual(timers, [])
})

test('the places round the ear: pavements and radios in the city, a market at market_1, nothing in the wild', () => {
  const gen = createDriftGen()
  const m = PLACES.find((p) => p.id === 'market_1')
  const w = driftAudioWorld(gen, { x: m.x, y: 1.7, z: m.z, alt: 1.7 }, 'night')
  assert.ok(w.places.sidewalks.length > 5, 'pavements')
  assert.ok(w.places.market, 'the market')
  assert.ok(w.people > 0 && w.tubes > 0)
  assert.equal(w.tod, 2)
  const g = PLACES.find((p) => p.id === 'glade')
  const wild = driftAudioWorld(gen, { x: g.x, y: g.y, z: g.z, alt: 1.7 }, 'night')
  assert.equal(wild.places.sidewalks.length, 0)
  assert.ok(wild.places.cold, 'the ice cracking in the wild at night')
  const high = driftAudioWorld(gen, { x: m.x, y: 900, z: m.z, alt: 900 })
  assert.equal(high.people, 0)
})

test("Drift's footfalls: a step when the gait passes one, at most four a frame, by kind", async () => {
  const { footfalls } = await import('../src/worlds/titan-sound.js')
  const last = new Map()
  const list = (ph) => [0, 1, 2, 3, 2, 2].map((kind, i) => ({ id: 'p' + i, x: i, z: 0, phase: ph, kind }))
  assert.equal(footfalls(list(0.1), last).length, 0, 'the first sight of a walker sounds nothing')
  const steps = footfalls(list(0.6), last)
  assert.equal(steps.length, 4, 'at most four a frame')
  assert.deepEqual(steps.map((s) => s.kind), [0, 1, 2, 2], 'the glider (one step in two cycles) has not stepped')
  assert.equal(steps[1].at[1], 0.6, "an android's servo at its knee")
  assert.ok(steps.every((s) => s.gain >= 0.35 && s.gain <= 0.6))
})

test("Drift's flocks and a story's props reach the city's sound", async () => {
  const { createFlocks } = await import('../src/worlds/titan-fliers.js')
  const gen = createDriftGen()
  let r = 0.3
  const flocks = createFlocks(() => 0, { random: () => ((r = (r * 9301 + 49297) % 233280), r / 233280) })
  for (let i = 0; i < 30; i++) flocks.step(1 / 30, { x: 0, y: 2, z: 0 })
  assert.equal(flocks.flock.length, 96)
  assert.ok(flocks.flock.every((b) => b.p[1] >= 22 - 1e-6 || b.v[1] > 0), 'the fliers keep over the floor or climb')
  const props = [{ kind: 0, x: 3, z: 2, y: 0, room: null }, { kind: 1, x: 5, z: 1, y: 0, room: null }, { kind: 0, x: 1, z: 1, y: 0, room: 'cold_tap' }]
  const W = driftAudioWorld(gen, { x: 0, y: 2, z: 0, alt: 2 }, 'night', 0, { props, flocks })
  assert.equal(W.places.flocks.length, 4)
  assert.ok(W.flierDist < 1e9)
  assert.equal(W.places.persons.length, 1, 'a person in a room is not heard from the street')
  assert.deepEqual(W.places.radios[0], [5, 1.2, 1, 0], "the stall's radio first")
  assert.ok(Math.abs(W.story - 0.35) < 1e-9)
})

test("Drift's rush: a director event in the city, 20 to 75 s apart, 1.6 in the weights, the murmur falls over 20 s", () => {
  const s = { next: 18, rush: 0 }
  // out of the city: no events, the clock does not run
  assert.equal(rushStep(s, 30, { city: false, night: false }), false)
  assert.equal(s.next, 18)
  // a draw under 1.6 of the weights starts a rush; a draw past it is another kind (no rush)
  let draws = [0.5, 0.05]
  assert.equal(rushStep(s, 20, { city: true, night: false, random: () => draws.shift() }), true)
  assert.equal(s.rush, 1)
  assert.ok(Math.abs(s.next - (20 + 0.5 * 55)) < 1e-9)
  draws = [0, 0.5]
  assert.equal(rushStep(s, 47.5, { city: true, night: false, random: () => draws.shift() }), false)
  assert.equal(s.rush, 0)
  // the rate by day is 1.6 / 16.7 of the events, a little less at night
  let n = 0
  const r = { next: 0, rush: 0 }
  let seed = 1
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 20000; i++) {
    r.next = 0
    if (rushStep(r, 0.1, { city: true, night: false, random: rnd })) n++
  }
  assert.ok(Math.abs(n / 20000 - 1.6 / 16.7) < 0.01)
})

test('the assembled Drift sound gives audioRush to #titancity', () => {
  assert.match(assembleDriftSound(), /audioChime, audioRush, setClock/)
})
