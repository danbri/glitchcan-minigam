// The stored clothes mesh of Ana (public/characters/ana-clothes-mesh.bin) is the mesh that figure() and fitClothes() compute, for both bodies. After a change of the clothes, the hands or figure.js: node scripts/garments/mesh-file.mjs.
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import assert from 'node:assert/strict'
import { dressed, rest, root, who } from '../scripts/garments/figure-node.mjs'

const { clothesArrays, clothesMesh, open, arraysOf } = await import(new URL('src/engine/ana/clothes-mesh.js', root)), again = 'run node scripts/garments/mesh-file.mjs again'
// Test the wardrobe codec against its input before the actor replaces the
// arm slot. The actor has a separate contract checked below.
const { meshOf, texture, frames } = await import('../docs/studies/rummage/figure.js')
const bytes = gunzipSync(readFileSync(new URL('public/characters/ana-clothes-mesh.bin', root)))
const file = open(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))
async function decoded(joints, real) {
  await frames()
  return meshOf(who, arraysOf(file, real), [texture(await createImageBitmap(new Blob([file.picture])))], joints, real)
}
const most = (a, b, size = 1) => { assert.equal(a.length, b.length, again); let m = 0; for (let i = 0; i < a.length; i += size) { let s = 0; for (let k = i; k < i + size; k++) s += (a[k] - b[k]) ** 2; m = Math.max(m, s) } return Math.sqrt(m) }
/** Largest allowed difference: half a step of the file. Places and normals: distance; the others: one number. */
const LIMIT = { pos: [3, 2.8e-5], nor: [3, 0.0069], uv: [1, 5e-4], tint: [1, 5e-4], wt: [1, 8e-6], flesh: [1, 1e-7], hem: [1, 0], bone: [1, 0], part: [1, 0], dye: [1, 0], way: [1, 0], meet: [1, 0] }

for (const real of [false, true]) {
  test((real ? 'body 3' : 'body 2') + ': the file is the computed mesh', async () => {
    const joints = await rest(real), want = await dressed(real), got = await decoded(joints, real), a = want.userData, b = got.userData
    assert.notEqual(b.yoke instanceof Function, true, 'this mesh comes from the file, not from the long way')
    assert.deepEqual(file.rests[+real], joints, again)
    assert.equal(b.n, a.n, again); assert.equal(b.sewn, a.sewn); assert.equal(b.real, real)
    for (const [name, [size, limit]] of Object.entries(LIMIT)) { const d = most(a[name], b[name], size); assert.ok(d <= limit, name + ' ' + d + ': ' + again) }
    assert.deepEqual(got.geometry.index.array, want.geometry.index.array, again); assert.deepEqual(got.geometry.groups, want.geometry.groups)
    want.geometry.groups.forEach(({ start, count }, k) => { assert.equal(b.lists[k][0], a.lists[k][0]); assert.deepEqual(b.lists[k][1], want.geometry.index.array.subarray(start, start + count)) })
    for (const [name, limit] of [['uv', 5e-4], ['color', 5e-4]]) assert.ok(most(want.geometry.attributes[name].array, got.geometry.attributes[name].array) <= limit, name)
    assert.deepEqual(got.material.map((m) => [m.vertexColors, m.alphaTest, m.side, m.roughness, !!m.map]), want.material.map((m) => [m.vertexColors, m.alphaTest, m.side, m.roughness, !!m.map]))
    const [p, q] = [want, got].map((m) => m.material.find((x) => x.map).map); assert.deepEqual(q.image.bytes, p.image.bytes, 'the same picture'); for (const k of ['flipY', 'colorSpace', 'wrapS', 'wrapT', 'anisotropy', 'generateMipmaps']) assert.equal(q[k], p[k], k)
  })
}
test('both bodies have the same mesh at rest: the hand of body 2 stands to the side only while it works', async () => {
  const [a, b] = [await clothesArrays(who, await rest()), arraysOf(file, true)]
  assert.ok(most(a.pos, b.pos, 3) < 1e-4, 'SHIFT in figure.js is for the hand in use'); assert.notEqual(a.pos, (await clothesArrays(who, await rest())).pos, 'each call gives new arrays, because the hair fit changes them')
})
test('other joints get the mesh from the long way', async () => {
  const joints = await rest(); joints[0][1] += 0.001; const a = await clothesArrays(who, joints); assert.ok(a.yoke instanceof Function)
})

test('articulated Ana replaces both wardrobe arms with one reflected SDF surface and independent link weights', async () => {
  const joints = await rest(true)
  const { userData: a, geometry } = await clothesMesh(who, joints, true)
  const next = await clothesArrays(who, joints, true)
  const start = file.n, n = (a.n - start) / 2
  assert.ok(Number.isInteger(n) && n > 0)
  assert.deepEqual(a.pos, next.pos)
  const old = arraysOf(file, true)
  const index = geometry.index.array, seen = new Set(index)
  for (let i = 0; i < start; i++) if (old.part[i] === 1) assert.ok(!seen.has(i))
  const bones = [new Set(), new Set()]
  for (let j = 0; j < n; j++) {
    const right = start + j, left = right + n
    for (const [side, i] of [right, left].entries()) {
      assert.ok(seen.has(i))
      const weights = a.wt.subarray(6*i, 6*i + 6)
      assert.ok(Math.abs(weights.reduce((sum, w) => sum + w, 0) - 1) < 1e-5)
      for (const [k, w] of weights.entries()) if (w > 0) bones[side].add(a.bone[6*i+k])
    }
    for (let c = 0; c < 3; c++) {
      const sign = c === 2 ? -1 : 1
      assert.ok(Math.abs(a.pos[3*right+c] - sign*a.pos[3*left+c]) < 1e-6)
      assert.ok(Math.abs(a.nor[3*right+c] - sign*a.nor[3*left+c]) < 1e-6)
    }
  }
  for (let k = 0; k < 16; k++) for (const side of [0, 1]) {
    const id = 45 + 32*side + k
    assert.ok(bones[side].has(id) && !bones[1-side].has(id), 'hand link ' + id)
  }
  const indices = index.filter(i => i >= start)
  const half = indices.length / 2
  for (let j = 0; j < half; j += 3) {
    assert.equal(indices[j]+n, indices[half+j])
    assert.equal(indices[j+1]+n, indices[half+j+2])
    assert.equal(indices[j+2]+n, indices[half+j+1])
  }
})

test('changing the neck pivot cannot restore the retired head or shoes through the arm cache', async () => {
  const joints = await rest(true)
  const cached = await clothesMesh(who, joints, true)
  joints[16][1] += 0.004
  const alternate = await clothesMesh(who, joints, true)
  const indices = cached.geometry.index.array
  assert.equal(alternate.geometry.index.count, indices.length)
  assert.deepEqual(alternate.geometry.index.array, indices)
  assert.deepEqual(alternate.geometry.groups, cached.geometry.groups)
})
