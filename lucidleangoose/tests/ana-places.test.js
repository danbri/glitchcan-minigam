// The places of #ana: the address keeps the place, and the orchard is a safe and complete place for the solver.
import test from 'node:test'
import assert from 'node:assert/strict'
import { placeOf } from '../src/worlds/ana-places.js'
import { WAY, across, ground } from '../src/worlds/orchard-ground.js'
import { shareHash, shareOf } from '../src/time-place.js'

test('an unknown place is the studio', () => {
  assert.equal(placeOf('orchard')[0], 'orchard')
  for (const name of [null, undefined, '', 'moon']) assert.equal(placeOf(name)[0], 'studio')
})
test('a share link of Ana keeps her place and her task', () => {
  const route = '#ana?do=pick&place=orchard', hash = shareHash(shareOf({ route, target: { x: 0, y: 1, z: 0 }, camera: {}, focus: 'Ana' }, 'ana'), route)
  assert.match(hash, /do=pick/); assert.match(hash, /place=orchard/)
  assert.doesNotMatch(shareHash(shareOf({ route: '#ana?do=push', target: { x: 0, y: 1, z: 0 }, camera: {} }, 'ana'), '#ana?do=push'), /place=/)
})
test('the ground is whole: no broken number, each triangle has its corners, the mown way goes through her place', () => {
  const { vertices, indices } = ground({ x: 0.06, z: -0.9, bottom: 0.012, top: 0.147, baseRadius: 0.128, radius: 0.158, rim: 0.009 }, [[2, 2]], 400), n = vertices.length / 12
  assert.ok(vertices.every(Number.isFinite)); assert.ok(indices.every((i) => i < n))
  assert.equal(across(0, 0), 0); assert.ok(Math.abs(across(3 * WAY[0], 3 * WAY[1])) < 1e-9)
})
