// Drift's guided flights on the engine (src/worlds/titan-guide.js; docs/titan-world-20261214.md, section 11).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGuide, GUIDE_DUR, GUIDE_LINES, GUIDE_TOURS } from '../src/worlds/titan-guide.js'
import PLACES from '../src/worlds/titan-places.json' with { type: 'json' }

test("every stop is a Drift place, every line has its recording's length", () => {
  assert.equal(GUIDE_LINES.length, GUIDE_DUR.length)
  for (const t of Object.values(GUIDE_TOURS))
    for (const s of t.stops) {
      const p = PLACES.find((p) => p.id === s.place)
      assert.ok(p, s.place)
      assert.equal(!!s.room, !!p.room, s.place)
    }
})

test('a tour flies stop to stop, says each line once and ends with control back', () => {
  const went = [],
    said = []
  const g = createGuide({ go: (p) => (went.push(p), true), say: (n) => said.push(n) })
  g.start('short')
  assert.equal(g.state.on, true)
  for (let i = 0; i < 3000 && g.state.on; i++) g.tick(0.1)
  assert.equal(g.state.on, false)
  assert.deepEqual(went, GUIDE_TOURS.short.stops.map((s) => s.place))
  assert.deepEqual(said, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, null])
  // without the rooms, the full tour skips the four bars
  went.length = 0
  g.start('full')
  for (let i = 0; i < 5000 && g.state.on; i++) g.tick(0.1)
  assert.equal(went.length, GUIDE_TOURS.full.stops.filter((s) => !s.room).length)
  assert.throws(() => g.start('grand'), /Unknown tour/)
})
