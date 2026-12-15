import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { Matrix4, PerspectiveCamera, WebGPUCoordinateSystem } from 'three'
import { World } from '../src/engine/world.js'
import { decodeSplat } from '../src/engine/splats.js'
import { composeSplats } from '../src/engine/splat-library.js'
import { londonSplatKind, londonSplats, splatStride, splatView } from '../src/worlds/london-splats.js'

const path = new URL('../public/london/splats/', import.meta.url)
const index = JSON.parse(await readFile(new URL('index.json', path)))
async function read(name) {
  const bytes = gunzipSync(await readFile(new URL(name + '.bin', path)))
  return decodeSplat(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))
}

test('London building tiles stay opt-in and detail bands tolerate small changes in head position', () => {
  assert.equal(londonSplatKind('#london?splats'), 'synth')
  assert.equal(londonSplatKind('#london?time=night&splats=trained'), 'trained')
  assert.equal(londonSplatKind('#london'), null)
  assert.equal(londonSplatKind('#london?splats=off'), null)
  assert.equal(londonSplatKind('#patrol?splats'), null)
  assert.equal(splatStride(28, false, 1), 1)
  assert.equal(splatStride(28, false, 2), 2)
  assert.equal(splatStride(25, true, 1), 2)
  assert.equal(splatStride(190, false, 8), 0)
})

for (const [kind, count, tower] of [
  ['synth', 66606, 13708],
  ['trained', 16045, 3193],
]) {
  test(
    'londat ' + kind + ' tiles match the indexed groups, stream and round-trip through the editor',
    async (t) => {
      let sum = 0
      const files = {}
      for (const [key, groups] of Object.entries(index[kind])) {
        const name = kind + '-' + key
        const data = (files[name] = await read(name))
        assert.equal(data.length, 14 * groups.reduce((n, g) => n + g[5], 0))
        assert.ok(data.every(Number.isFinite))
        sum += data.length / 14
      }
      assert.equal(sum, count)
      const world = new World()
      world.preset = { night: false }
      t.after(() => world.dispose())
      const tiles = await londonSplats(world, kind, 0.1, 3.8, index, async (name) => files[name])
      assert.equal(tiles.stats.loaded, 1)
      const camera = new PerspectiveCamera(splatView.fov, 1, 0.08, 500)
      camera.coordinateSystem = WebGPUCoordinateSystem
      camera.updateProjectionMatrix()
      const vp = new Matrix4()
      function update(position) {
        camera.position.fromArray(position)
        camera.lookAt(...splatView.target)
        camera.updateMatrixWorld()
        vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
        tiles.update({ camera, vp })
      }
      for (let i = 0; i < 12; i++) {
        update(splatView.camera)
        assert.ok(tiles.stats.requests <= 1)
        await new Promise((resolve) => setImmediate(resolve))
      }
      assert.ok(tiles.stats.loaded > 1)
      assert.ok(tiles.stats.count > tower)
      update([220, 200, 0])
      assert.equal(tiles.stats.visible, 0)
      const document = await tiles.toDocument()
      assert.equal(composeSplats(document).length, tower * 14)
      assert.equal(document.assets[0].parts.length, 6)
      assert.equal(
        document.assets[0].parts.reduce((sum, p) => sum + p.count, 0),
        tower,
      )
      assert.match(document.assets[0].credit, /ODbL/)
      const model = tiles.buildings.find((b) => b.id === 5459)
      const one = await tiles.toDocument(model.id)
      assert.equal(composeSplats(one).length, model.count * 14)
      await assert.rejects(tiles.toDocument(-1), /outside/)
    },
  )
}
