// The places of #ana: the address keeps the place, and the orchard is a safe and complete place for the solver.
import test from 'node:test'
import assert from 'node:assert/strict'
import { placeOf } from '../src/worlds/ana-places.js'
import { WAY, across, ground } from '../src/worlds/orchard-ground.js'
import { readFileSync } from 'node:fs'
import { CROP } from '../src/engine/ana/crop.js'
import { nearValues, orchardTrees } from '../src/worlds/orchard-trees.js'
import { retiredRoute } from '../src/engine/placed-scenes.js'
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
test('the old address of the orchard opens Ana there, with the nearest of the old views', () => {
  const open = '#ana?do=pick&place=orchard'
  assert.equal(retiredRoute('#orchard'), open)
  assert.equal(retiredRoute('#orchard?view=portrait'), open + '&view=face')
  for (const view of ['hand', 'fingers']) assert.equal(retiredRoute('#orchard?view=' + view), open + '&view=hands')
  assert.equal(retiredRoute('#orchard?view=path&time=0&tier=phone'), open + '&view=whole&time=0&tier=phone')
  assert.equal(retiredRoute('#orchard?view=basket&place=x&do=push&range=3'), open)
  assert.equal(retiredRoute(open), null)
})
test('each apple of the crop hangs where the solver has it, and the tree grows a bough to that place', async () => {
  const w = (await WebAssembly.instantiate(readFileSync(new URL('../docs/studies/rummage/ana.wasm', import.meta.url)), {})).instance.exports, near = (a, b, e, text) => a.forEach((v, k) => assert.ok(Math.abs(v - b[k]) < e, text + ': ' + a + ' / ' + b))
  const net = readFileSync(new URL('../docs/studies/rummage/orchard-policy.bin', import.meta.url)), room = w.bin_room(net.byteLength); new Uint8Array(w.memory.buffer, room, net.byteLength).set(net); w.bin_learned(); w.bin_who(0)
  const { fruit } = orchardTrees([[1.8, -1.37, true, true]], { wishes: CROP }), values = nearValues({ fruit })
  assert.equal(fruit.length, CROP.length)
  CROP.forEach((c, k) => {
    w.bin_tree(0, c.seed, c.set, 1, 0); const apple = new Float32Array(w.memory.buffer, w.bin_state(), 1040).slice(290, 303), tree = new Float32Array(w.memory.buffer, w.bin_tree_state(), 52).slice()
    near(c.at, apple, 1e-4, 'place'); near([c.r, c.stalk], [apple[12], tree[7]], 1e-5, 'size'); near(fruit[k].centre, c.at, 1e-4, 'fruit of the tree'); near(fruit[k].at, tree.subarray(8, 11), 2e-3, 'end of the bough')
    values.wind = 0; values.at(0); values.hang(k); near([...values.data.subarray(8 + 16 * k, 11 + 16 * k)], c.at, 2e-3, 'in the picture')
  })
  const apart = CROP.flatMap((a, i) => CROP.slice(i + 1).map((b) => Math.hypot(...a.at.map((v, k) => v - b.at[k])))); assert.ok(Math.min(...apart) > 0.3)
})
