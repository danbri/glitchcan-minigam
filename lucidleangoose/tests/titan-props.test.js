// Drift's props and room bands in #titancity (src/worlds/titan-props.js): placement by Drift's rules, the bands
// drawn while their room is loaded, kinds that are not Drift's refused.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
import { createTitanProps, placeProp, clueProp, roomClamp, ROOM_WALLS, ROOM_BAND } from '../src/worlds/titan-props.js'
import { roomFrame } from '../src/worlds/titan-rooms.js'
import PLACES from '../src/worlds/titan-places.json' with { type: 'json' }

const street = PLACES.find((p) => !p.room)
const cellar = PLACES.find((p) => p.room === 3)

test('a street prop stands where Drift puts it: bearing from the heading, distance, on the floor', () => {
  const p = placeProp(street, 'person @ 0 @ 5 @ 0 @ 0.3 @ 1')
  assert.equal(p.kind, 0)
  assert.ok(Math.abs(p.x - (street.x + Math.cos(street.yaw) * 5)) < 1e-9)
  assert.ok(Math.abs(p.z - (street.z + Math.sin(street.yaw) * 5)) < 1e-9)
  assert.ok(Math.abs(p.y - (street.y - 1.7)) < 1e-9)
  assert.equal(placeProp(street, 'dragon @ 0 @ 5'), null)
})

test('a room prop stays inside the walls (roomClamp)', () => {
  const p = placeProp(cellar, 'crates @ 90 @ 40 @ 0 @ 0 @ 0')
  const R = ROOM_WALLS[3]
  assert.ok(p.z <= R.hw - 0.9 + 1e-9 && p.x >= R.x0)
  const [x, z] = roomClamp(ROOM_WALLS[4], 30, 14, 0.9)
  assert.ok(Math.hypot(x - 12, z) <= 15.2 - 0.9 + 1e-9)
})

test('a clue lies on the ground where you look: nearer for a steeper look down', () => {
  const hsh = () => 0.5
  const a = clueProp(street, { v: 'found_key', bearingDeg: 0, elevDeg: -10 }, hsh)
  const b = clueProp(street, { v: 'found_key', bearingDeg: 0, elevDeg: -40 }, hsh)
  const d = (p) => Math.hypot(p.x - street.x, p.z - street.z)
  assert.equal(a.kind, 8)
  assert.equal(a.clue, 'found_key')
  assert.ok(d(b) < d(a))
})

test('the bands of loaded rooms and the story props are drawn, and freed', () => {
  const g = new Group()
  const F = roomFrame(cellar, () => 0)
  const P = createTitanProps({ parent: g, roomFrameOf: (id) => (id === cellar.id ? F : null) })
  assert.equal(P.setBands([{ id: cellar.id, kind: 3 }]), ROOM_BAND[3].length)
  assert.equal(P.set([placeProp(street, 'lamp @ 0 @ 4'), placeProp(street, 'stall @ 30 @ 6')]), ROOM_BAND[3].length + 2)
  assert.ok(P.stats().vertices > 500)
  assert.equal(P.setBands([]), 2)
  P.dispose()
  assert.equal(g.children.length, 0)
})
