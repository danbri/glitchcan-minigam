// The stored clothes mesh of Ana (public/characters/ana-clothes-mesh.bin) is the mesh that figure() and fitClothes() compute, for both bodies. After a change of the clothes, the hands or figure.js: node scripts/garments/mesh-file.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import { dressed, rest, root, who } from '../scripts/garments/figure-node.mjs'

const { clothesArrays, clothesMesh } = await import(new URL('src/engine/ana/clothes-mesh.js', root)), again = 'run node scripts/garments/mesh-file.mjs again'
const most = (a, b, size = 1) => { assert.equal(a.length, b.length, again); let m = 0; for (let i = 0; i < a.length; i += size) { let s = 0; for (let k = i; k < i + size; k++) s += (a[k] - b[k]) ** 2; m = Math.max(m, s) } return Math.sqrt(m) }
/** Largest allowed difference: half a step of the file. Places and normals: distance; the others: one number. */
const LIMIT = { pos: [3, 2.8e-5], nor: [3, 0.0069], uv: [1, 5e-4], tint: [1, 5e-4], wt: [1, 8e-6], flesh: [1, 1e-7], hem: [1, 0], bone: [1, 0], part: [1, 0], dye: [1, 0], way: [1, 0], meet: [1, 0] }

for (const real of [false, true]) {
  test((real ? 'body 3' : 'body 2') + ': the file is the computed mesh', async () => {
    const joints = await rest(real), want = await dressed(real), got = await clothesMesh(who, joints, real), a = want.userData, b = got.userData
    assert.notEqual(b.yoke instanceof Function, true, 'this mesh comes from the file, not from the long way')
    assert.equal(b.n, a.n, again); assert.equal(b.sewn, a.sewn); assert.equal(b.real, real)
    for (const [name, [size, limit]] of Object.entries(LIMIT)) { const d = most(a[name], b[name], size); assert.ok(d <= limit, name + ' ' + d + ': ' + again) }
    assert.deepEqual(got.geometry.index.array, want.geometry.index.array, again); assert.deepEqual(got.geometry.groups, want.geometry.groups)
    want.geometry.groups.forEach(({ start, count }, k) => { assert.equal(b.lists[k][0], a.lists[k][0]); assert.deepEqual(b.lists[k][1], want.geometry.index.array.subarray(start, start + count)) })
    for (const [name, limit] of [['uv', 5e-4], ['color', 5e-4]]) assert.ok(most(want.geometry.attributes[name].array, got.geometry.attributes[name].array) <= limit, name)
    assert.deepEqual(got.material.map((m) => [m.vertexColors, m.alphaTest, m.side, m.roughness, !!m.map]), want.material.map((m) => [m.vertexColors, m.alphaTest, m.side, m.roughness, !!m.map]))
    const [p, q] = [want, got].map((m) => m.material.find((x) => x.map).map); assert.deepEqual(q.image.bytes, p.image.bytes, 'the same picture'); for (const k of ['flipY', 'colorSpace', 'wrapS', 'wrapT', 'anisotropy', 'generateMipmaps']) assert.equal(q[k], p[k], k)
  })
}
test('the two bodies differ in the hands, so a wrong body would show', async () => {
  const [a, b] = [await clothesArrays(who, await rest()), await clothesArrays(who, await rest(true), true)]
  assert.ok(Math.abs(most(a.pos, b.pos, 3) - 0.008) < 1e-4, 'SHIFT in figure.js: the hand of body 2 stands 8 mm to the side'); assert.notEqual(a.pos, (await clothesArrays(who, await rest())).pos, 'each call gives new arrays, because the hair fit changes them')
})
test('other joints get the mesh from the long way', async () => {
  const joints = await rest(); joints[0][1] += 0.001; const a = await clothesArrays(who, joints); assert.ok(a.yoke instanceof Function)
})
