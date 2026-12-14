import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { driftCell, DriftCells } from '../src/engine/drift-cells.js'

const quay = 'drift/130/-141'
const dock = [3392, -3650]
const works = [2067, -2561]
function memory() {
  const store = new Map()
  return {
    store,
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
    removeItem: (key) => store.delete(key),
  }
}

test('Drift harbour lots match the original cell generator, including old town and industrial approaches', () => {
  // Reference from computeCell in the city.html snapshot named in drift-cells.js.
  // Include zones 4 and 5 and the adjoining part of zone 2 (x>=32 and z<=-33).
  // The one deliberate correction before hashing is top=12 for empty pads
  // (typ 10 and 0.28<=v<0.43). Round lengths to micrometres for comparison.
  const hash = createHash('sha256')
  let count = 0,
    editable = 0
  for (let z = -145; z < 0; z++)
    for (let x = 0; x <= 145; x++) {
      const c = driftCell(x, z)
      if (c.wild) continue
      count++
      if (c.editable) editable++
      const { zone, typ, fl, h, roof, wx, wz, offx, offz, s, v, treeTop, egg, top } = c
      const fields = [x, z, zone, typ, fl, h, roof, wx, wz, offx, offz, s, v, treeTop, egg, top]
      hash.update(JSON.stringify(fields.map((k) => Math.round(k * 1e6))))
    }
  assert.equal(count, 3833)
  assert.equal(editable, 2221)
  assert.equal(hash.digest('hex'), '816e84338d74577f391cc3a256ff7ff945e2c6ee321e87d53dcafd8867f4dd12')
  const tower = driftCell(130, -141)
  assert.equal(tower.id, quay)
  assert.equal(tower.zone, 5)
  assert.equal(tower.h, 39.83668470586376)
  assert.ok(Math.abs(130.5 * 26 + tower.offx - 3392.331318) < 1e-6)
  assert.ok(Math.abs(-140.5 * 26 + tower.offz + 3650.076522) < 1e-6)
  assert.equal(driftCell(125, -141).top, 12)
  assert.equal(driftCell(125 + 768, -141).wild, true)
})

test('A stationary camera reuses every cell, a one-cell move loads exactly one strip', () => {
  const w = new DriftCells(null)
  const start = w.update(...dock)
  const tower = start.get(quay)
  assert.equal(start.size, 1024)
  assert.equal(w.stats.cx, 130)
  assert.equal(w.stats.cz, -141)
  assert.equal(w.revision, 1)
  w.update(dock[0] + 1, dock[1] - 1)
  assert.equal(w.revision, 1)
  w.update(dock[0] + 26, dock[1])
  assert.equal(w.revision, 2)
  assert.equal(w.stats.resident, 1024)
  assert.equal(w.stats.evicted, 32)
  assert.equal(w.stats.loaded, 1056)
  assert.equal(w.cells.get(quay), tower)
  assert.throws(() => w.update(Infinity, 0), RangeError)
  assert.throws(() => w.update(0, Number.MAX_VALUE), RangeError)
  assert.throws(() => driftCell(0.5, 1), RangeError)
  assert.equal(w.revision, 2)
})

test('Height deltas survive full eviction, return and browser reload. Reset is per building', () => {
  const storage = memory()
  const w = new DriftCells(storage)
  w.update(...dock)
  const altered = w.edit(quay, { height: 123 })
  assert.equal(w.revision, 2)
  assert.equal(altered.h, 123)
  assert.equal(altered.baseHeight, driftCell(130, -141).h)
  assert.ok(altered.top >= 138)
  assert.equal(altered.edited, true)
  assert.deepEqual(JSON.parse([...storage.store.values()][0]), [[quay, 123]])
  w.update(...works)
  assert.equal(w.stats.evicted, 1024)
  assert.equal(w.cells.has(quay), false)
  const foundry = 'drift/79/-99'
  assert.equal(w.edit(foundry, { height: 18 }).top, 35)
  assert.equal(w.stats.edited, 2)
  w.update(...dock)
  assert.equal(w.stats.evicted, 2048)
  assert.notEqual(w.cells.get(quay), altered)
  assert.deepEqual(w.cells.get(quay), altered)
  const reopened = new DriftCells(storage)
  assert.deepEqual(reopened.update(...dock).get(quay), altered)
  assert.deepEqual(reopened.reset(quay), driftCell(130, -141))
  assert.equal(reopened.stats.edited, 1)
  const reloaded = new DriftCells(storage)
  assert.equal(reloaded.update(...works).get(foundry).h, 18)
  assert.equal(reloaded.edits.has(quay), false)
  reloaded.reset(foundry)
  assert.equal(storage.store.size, 0)
  assert.equal(reloaded.persistent, true)
})

test('Only height-driven buildings accept edits and each updates its geometry bounds', () => {
  const w = new DriftCells(null)
  w.update(...dock)
  assert.equal(w.edit(quay, { height: -20 }).h, 8)
  assert.equal(w.edit(quay, { height: 200 }).h, 160)
  assert.equal(w.edit('drift/120/-127', { height: 100 }).top, 104)
  assert.ok(w.edit('drift/32/-49', { height: 160 }).top > 169)
  assert.equal(w.stats.resident, 1024)
  for (const id of [
    'drift/123/-141',
    'drift/125/-141',
    'drift/119/-139',
    'drift/0130/-141',
    '__proto__',
    'drift/999/-999',
  ])
    assert.throws(() => w.edit(id, { height: 60 }), RangeError)
  for (const height of [NaN, Infinity, null, '80'])
    assert.throws(() => w.edit(quay, { height }), RangeError)
  assert.equal(w.cells.get(quay).h, 160)
  const restored = w.edit(quay, { height: w.cells.get(quay).baseHeight })
  assert.equal(restored.edited, false)
  assert.equal(w.edits.has(quay), false)
})

test('Corrupt, private or full browser storage still permits in-session edits', () => {
  const malformed = new DriftCells({ getItem: () => '{broken' })
  assert.equal(malformed.edits.size, 0)
  const w = new DriftCells({
    getItem: () =>
      JSON.stringify([[quay, 80], null, ['drift/125/-141', 80], [quay, 999], ['__proto__', 90]]),
    setItem() {
      throw Error('quota')
    },
  })
  assert.equal(w.update(...dock).get(quay).h, 80)
  assert.equal(w.edits.size, 1)
  w.edit(quay, { height: 57 })
  assert.equal(w.persistent, false)
  w.update(...works)
  assert.equal(w.update(...dock).get(quay).h, 57)
  const blocked = new DriftCells({
    getItem() {
      throw Error('storage blocked')
    },
  })
  assert.equal(blocked.persistent, false)
  assert.equal(blocked.edit(quay, { height: 77 }).h, 77)
})
