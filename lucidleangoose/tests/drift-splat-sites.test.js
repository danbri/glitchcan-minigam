import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createDriftGen } from '../src/engine/titan-gen.js'
import { driftLots, HALL } from '../src/worlds/drift-splat-sites.js'

const gen = createDriftGen()
const [ox, oz] = gen.DESIGN.hall.block.map((b) => (b + 0.5) * gen.BIG)
const sites = driftLots()

test('the Assembly Hall is the origin at its actual latitude and east longitude', () => {
  const lat = HALL.lat * Math.PI / 180
  const lon = HALL.lon * Math.PI / 180
  const direction = [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)]
  const dot = (axis) => direction.reduce((v, d, i) => v + d * axis[i], 0)
  const scale = gen.TITAN_RM / dot(gen.GEO.U)
  assert.ok(Math.abs(scale * dot(gen.GEO.E) - ox) < 1e-6)
  assert.ok(Math.abs(-scale * dot(gen.GEO.N) - oz) < 1e-6)
  const [hall] = sites
  assert.equal(hall.name, 'Assembly Hall')
  assert.deepEqual([hall.x, hall.z, hall.height, hall.kind], [0, 0, gen.DESIGN.hall.top, 3])
})

test('the district is deterministic plain data with all five silhouettes and disjoint footprints', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(sites)), driftLots())
  assert.ok(sites.length >= 80 && sites.length <= 160)
  assert.equal(new Set(sites.map((s) => s.name)).size, sites.length)
  assert.deepEqual(new Set(sites.map((s) => s.kind)), new Set([0, 1, 2, 3, 4]))
  for (const [i, a] of sites.entries()) {
    assert.ok(a.rx > 0 && a.rz > 0 && a.height > 0)
    assert.ok(a.color.length === 3 && a.color.every((c) => c >= 0 && c <= 1))
    for (const b of sites.slice(i + 1)) {
      assert.ok(Math.abs(a.x - b.x) >= a.rx + b.rx || Math.abs(a.z - b.z) >= a.rz + b.rz, a.name + ' overlaps ' + b.name)
    }
  }
})

test('towers keep Drift lot offsets and dimensions and leave the south avenue clear', () => {
  for (const s of sites.slice(1)) {
    const cx = Math.floor((s.x + ox) / gen.C)
    const cz = Math.floor((s.z + oz) / gen.C)
    const cell = gen.cellAt(cx, cz)
    const [, rx, rz] = gen.farInfo(cx, cz)
    assert.equal(s.name, 'building:' + cx + ',' + cz)
    assert.equal(s.x, (cx + 0.5) * gen.C + cell.offx - ox)
    assert.equal(s.z, (cz + 0.5) * gen.C + cell.offz - oz)
    assert.deepEqual([s.rx, s.rz, s.height], [rx, rz, cell.top])
    if (s.z > gen.BIG / 2) assert.ok(Math.abs(s.x) - s.rx >= gen.C, s.name)
  }
})
