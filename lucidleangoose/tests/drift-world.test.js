// The `drift` world protocol's rules (src/engine/drift-world.js): Drift's taleTags, worldVar, taleSync's here and
// the hotspot finding, with no browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createDriftStory, createDwell, hereOf, nearestHot, DRIFT_PLACES, tagKV } from '../src/engine/drift-world.js'

const line = (text, tags) => ({ text, tags })

test('tags split as Drift splits them', () => {
  assert.deepEqual(tagKV('place: market'), ['place', 'market'])
  assert.deepEqual(tagKV('live'), ['live', ''])
  assert.deepEqual(tagKV('hotspot: a @ b: c @ 1 @ 2'), ['hotspot', 'a @ b: c @ 1 @ 2'])
})

test('a beat: place, props, a clue, voices; a scene clears the clues and live', () => {
  const D = createDriftStory()
  const place = [...DRIFT_PLACES.keys()][0]
  const c = D.beat([line('', ['place: ' + place, 'time: dusk', 'prop: person @ 0 @ 4']), line('Hello.', ['voice: Ana', 'hotspot: got_it @ the key @ 20 @ -30']), line('', ['live', 'morse: SOS'])])
  assert.deepEqual(c.map((x) => x.kind), ['place', 'time', 'voice', 'morse', 'props'])
  assert.equal(c[2].who, 'Ana')
  assert.equal(c[2].text, 'Hello.')
  assert.equal(D.state.props.length, 2)
  assert.equal(D.state.hot.length, 1)
  assert.ok(D.state.live)
  assert.deepEqual(D.state.skipped, [])
  assert.equal(D.state.morse, 'SOS', 'a morse tag keys the story message (engine/morse.js)')
  D.beat([line('', ['scene: next'])])
  assert.equal(D.state.hot.length, 0)
  assert.equal(D.state.props.length, 1)
  assert.equal(D.state.live, false)
})

test('a found clue is not offered again; finding one gives its variable and the scene', () => {
  const D = createDriftStory()
  const place = [...DRIFT_PLACES.keys()][0]
  D.beat([line('', ['place: ' + place, 'scene: look', 'hotspot: got_it @ the key @ 20 @ -30'])])
  const f = D.found('got_it')
  assert.deepEqual(f, { set: 'got_it', reenter: 'look', label: 'the key' })
  assert.equal(D.state.props.length, 0)
  D.beat([line('', ['hotspot: got_it @ the key @ 20 @ -30'])])
  assert.equal(D.state.hot.length, 0)
})

test('a replay rebuilds the props but not the voices', () => {
  const D = createDriftStory()
  const place = [...DRIFT_PLACES.keys()][0]
  const c = D.beat([line('Hi', ['place: ' + place, 'voice: Ana', 'speech: a.mp3', 'prop: lamp @ 0 @ 3'])], { replay: true })
  assert.deepEqual(c.map((x) => x.kind), ['place', 'props'])
})

test('want_time and want_weather become commands', () => {
  const D = createDriftStory()
  assert.deepEqual(D.variable('want_time', 'night'), { kind: 'time', value: 'night' })
  assert.deepEqual(D.variable('want_weather', 'snow'), { kind: 'weather', value: 'snow' })
  assert.equal(D.variable('other', 3), null)
})

test('here is the nearest place within 60 m; the nearest clue by angle', () => {
  const p = [...DRIFT_PLACES.values()].find((q) => !q.room)
  assert.equal(hereOf({ x: p.x, y: p.y, z: p.z }), p.id)
  assert.equal(hereOf({ x: 1e7, y: 0, z: 1e7 }), '')
  const hot = [{ v: 'a', bearingDeg: 0, elevDeg: 0, place: 'x' }, { v: 'b', bearingDeg: 90, elevDeg: 0, place: 'x' }]
  const n = nearestHot(hot, [0, 0, 1], () => 0)
  assert.equal(n.h.v, 'b')
  assert.ok(n.angle < 1e-6)
  const dwell = createDwell()
  assert.equal(dwell(n, 0.5), null)
  assert.equal(dwell(n, 0.5), n.h)
  assert.equal(dwell({ ...n, angle: 0.2 }, 1), null)
})
