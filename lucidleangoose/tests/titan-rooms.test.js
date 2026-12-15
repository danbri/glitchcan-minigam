// Drift's four rooms in #titancity (src/worlds/titan-rooms.js, scripts/fields/titan-rooms.mjs):
// the scenes compile, each stands under its place facing the place's heading, the arrival view is inside the walls,
// the guide's bar stops are kept when the world has rooms.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Group } from 'three'
import { compileField } from '../src/engine/field-program.js'
import { ROOM_DEPTH, TITAN_ROOMS, createTitanRooms, roomFrame, roomPoint, roomView } from '../src/worlds/titan-rooms.js'
import { onSphere } from '../src/worlds/titan-terrain.js'
import { createGuide } from '../src/worlds/titan-guide.js'

const PLACES = JSON.parse(readFileSync(new URL('../src/worlds/titan-places.json', import.meta.url)))
const flat = () => 0

test('each room has a place, a scene that compiles, and two lamps inside its walls', () => {
  assert.equal(TITAN_ROOMS.length, 4)
  for (const r of TITAN_ROOMS) {
    const place = PLACES.find((p) => p.id === r.id)
    assert.ok(place?.room === r.kind, r.id + ' is Drift room ' + r.kind)
    const doc = JSON.parse(readFileSync(new URL('../public/places/' + r.file + '.json', import.meta.url)))
    assert.ok(compileField(doc).count > 10, r.file)
    assert.equal(doc.lights.length, 2)
    for (const [x, y, z] of doc.lights) {
      assert.ok(x > r.x0 - 1 && x < r.x1 + 1 && Math.abs(z) < r.hw + 1 && y > 0 && y < 10, r.id + ' lamp ' + [x, y, z])
    }
  }
})

test('a room stands ROOM_DEPTH under its place, its x along the heading, its z to the right', () => {
  const place = { x: 100, z: -50, y: 1.7, yaw: 0.7, pitch: 0 }
  const f = roomFrame(place, flat)
  assert.equal(f.floor, -ROOM_DEPTH)
  const o = onSphere(100, -50, -ROOM_DEPTH)
  f.origin.forEach((v, i) => assert.ok(Math.abs(v - o[i]) < 1e-6))
  const ahead = roomPoint(f, [10, 0, 0])
  const dx = ahead[0] - f.origin[0],
    dz = ahead[2] - f.origin[2]
  assert.ok(Math.abs(dx - 10 * Math.cos(0.7)) < 0.01 && Math.abs(dz - 10 * Math.sin(0.7)) < 0.01, 'x is the heading')
  const right = roomPoint(f, [0, 0, 10])
  // facing (cos, sin) in x, z with y up, the right hand is (-sin, cos)
  assert.ok(Math.abs(right[0] - f.origin[0] + 10 * Math.sin(0.7)) < 0.01 && Math.abs(right[2] - f.origin[2] - 10 * Math.cos(0.7)) < 0.01, 'z is to the right')
  const v = roomView(f, place)
  assert.ok(Math.abs(v.eye[1] - (f.origin[1] + 1.7)) < 0.01, 'the eye 1.7 m over the floor')
})

test('the rooms load near and free far; below() lets the eye under the ground only at a room', async () => {
  const parent = new Group()
  const rooms = createTitanRooms({ parent, places: PLACES.filter((p) => p.room), ground: flat })
  assert.equal(rooms.rooms.length, 4)
  const r = rooms.rooms[0]
  rooms.update(r.frame.origin)
  for (let i = 0; i < 50 && !r.group; i++) await new Promise((res) => setTimeout(res, 10))
  assert.ok(r.group, 'loaded at its door')
  assert.equal(rooms.below(r.frame.origin) > ROOM_DEPTH, true)
  assert.equal(rooms.below([r.frame.origin[0] + 500, 0, r.frame.origin[2]]), 0)
  const light = r.group.userData.fieldLight()
  assert.ok(light.beacon.power > 0 && light.flame.power > 0)
  rooms.update([r.frame.origin[0] + 2000, 0, r.frame.origin[2]])
  assert.equal(r.group, null, 'freed far away')
  rooms.dispose()
})

test('with rooms the full tour keeps the four bar stops', () => {
  const stops = (rooms) => {
    const g = createGuide({ go: () => true, say: () => {}, rooms })
    g.start('full')
    return g.state.of
  }
  assert.equal(stops(true) - stops(false), 4)
})
