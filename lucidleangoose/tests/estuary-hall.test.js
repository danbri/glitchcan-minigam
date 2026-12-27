// Verify the assets actually served by the snapshot, including quantised skin.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { chains } from '../src/estuary/limbs.js'
import { hall, fruit, actors, humans } from '../src/estuary/hall.js'
import { vertexFormat } from '../src/engine/characters/resident-cast.js'

test('every settled wildlife sole is carried only by its planted distal link', () => {
  const bytes = gunzipSync(readFileSync(new URL('../snapshots/estuary-hall-3b/wildlife.bin', import.meta.url)))
  let offset = 0
  for (const species of chains) {
    const size = bytes.readUInt32LE(offset), indices = bytes.readUInt32LE(offset + 4)
    const lowest = [Infinity, Infinity, Infinity, Infinity]
    offset += 8
    for (let p = offset; p < offset+size; p += vertexFormat.arrayStride) {
      const y = bytes.readFloatLE(p+4)
      if (y >= .003) continue
      let sum = 0, pad = -1
      for (let j = 0; j < 4; j++) {
        const weight = bytes[p+52+j]
        if (!weight) continue
        const foot = bytes[p+48+j]-13
        assert.ok(species[foot])
        assert.ok(pad === -1 || pad === foot)
        pad = foot
        sum += weight
      }
      assert.equal(sum, 255)
      lowest[pad] = Math.min(lowest[pad], y)
    }
    species.forEach((chain, j) => { if (chain) assert.ok(Math.abs(lowest[j]) < 1e-6) })
    offset += size + 4*indices
  }
  assert.equal(offset, bytes.length)
})

test('one level floor, one physical support under the apple and contiguous batches', () => {
  const {solids} = hall()
  assert.equal(solids[0].at[1]+solids[0].half[1], 0)
  const support = solids.filter(({at,half}) => Math.abs(at[0]-fruit.x)<half[0] &&
    Math.abs(at[2]-fruit.z)<half[2] && Math.abs(at[1]+half[1]+fruit.r-fruit.y)<1e-6)
  assert.equal(support.length, 1)
  assert.equal(humans, 3)
  assert.ok(actors.length <= 16)
  assert.ok(actors.every(([kind],i) => !i || kind>=actors[i-1][0]))
})
