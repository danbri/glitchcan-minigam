import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { sole } from '../src/engine/characters/reflex-balance.js'

for (const [form, triangles, maps] of [
  ['F', 19422, 1],
  ['M', 42712, 5],
]) {
  test(form + ' clothed surface is a rest mesh with both soles on the collision plane', () => {
    const bytes = readFileSync(
      new URL('../docs/studies/picture-house/heath-human-' + form + '.bin', import.meta.url),
    )
    const version = createHash('sha256').update(bytes).digest('hex').slice(0, 8)
    const path = new URL('../scripts/heath-human.mjs', import.meta.url)
    assert.ok(
      readFileSync(path, 'utf8').includes(form + ":'" + version + "'"),
      'Change the public asset URL when the fit changes',
    )
    assert.equal(bytes.toString('ascii', 0, 4), 'LGH1')
    const vertices = bytes.readUInt32LE(4)
    assert.equal(bytes.readUInt32LE(8), triangles * 3)
    assert.equal(bytes.readUInt32LE(12), maps)
    const contacts = [[], [], [], []]
    let i = 16
    for (let k = 0; k < vertices; k++, i += 24) {
      const x = bytes.readInt16LE(i) / 10000
      const y = bytes.readInt16LE(i + 2) / 10000
      const z = bytes.readInt16LE(i + 4) / 10000
      const signed = bytes.readInt16LE(i + 6)
      assert.ok(signed !== 0 && Math.abs(signed) <= maps + 1)
      assert.equal(bytes[i + 21], form === 'M' ? 255 : 0)
      const sum = bytes.subarray(i + 16, i + 21).reduce((a, b) => a + b, 0)
      assert.ok(sum <= 257, 'unit skin weights, rounded to bytes')
      if (y < -0.073) {
        assert.equal(bytes[i + 18], 255, 'shoe must rotate entirely with foot')
        assert.equal(Math.sign(signed), Math.sign(z), 'shoe attached to correct leg')
        contacts[Number(z > 0) * 2 + Number(x > 0)].push([x, y])
      }
    }
    for (const [pad, samples] of contacts.entries()) {
      assert.equal(Math.min(...samples.map((s) => s[1])), -0.082)
      assert.ok(samples.some(([x]) => Math.abs(x - sole[pad % 2]) < 0.005))
    }
    for (let k = 0; k < triangles * 3; k++, i += 4) assert.ok(bytes.readUInt32LE(i) < vertices)
    for (let k = 0; k < maps; k++) {
      const size = bytes.readUInt32LE(i)
      assert.ok(size > 256)
      i += 4 + size
    }
    assert.equal(i, bytes.length, 'no motion track or trailing bytes')
  })
}
