// Drift City's sound in #titancity (src/worlds/titan-sound.js, scripts/drift-sound.mjs): Drift's own audio.js and
// venue.js assemble into one module with no free names left, and the places round the ear come from Drift's cells.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { assembleDriftSound } from '../scripts/drift-sound.mjs'
import { createDriftGen } from '../src/engine/titan-gen.js'
import { driftAudioWorld } from '../src/worlds/titan-sound.js'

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
