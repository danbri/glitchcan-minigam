import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Vector3 } from 'three'
import { awningCanvas } from '../src/engine/awning.js'
import { marketPlaces, marketMeshes, PARK_Y } from '../src/worlds/lantern-market.js'
import { marketPieces } from '../src/worlds/titan-market.js'

test('a strip meets its neighbours, folds over the front and costs no more than the original Titan box', () => {
  const g = awningCanvas()
  const { position: p, normal } = g.attributes
  assert.equal(g.index.count / 3, 12)
  assert.ok(normal.getY(0) > 0.9 && normal.getZ(6) > 0.9)
  for (const [start, end] of [[0, 4], [1, 5], [6, 12], [7, 13], [8, 14]]) {
    assert.equal(p.getX(end) - p.getX(start), 1)
    assert.equal(p.getY(start), p.getY(end))
    assert.equal(p.getZ(start), p.getZ(end))
  }
  assert.ok(p.getY(11) < p.getY(8))
  const { awnings } = marketPieces({ stalls: [{ kind: 'jars', x: 0, z: 0, ry: 0, s: 0, colour: 2 }] })
  assert.equal(awnings.length, 12)
  assert.ok(Math.abs(awnings[1].x - awnings[0].x - awnings[0].sx) < 1e-6)
})

test('both London rows face their hems into the lane with the cord and anchors beneath the fabric', () => {
  const places = marketPlaces(), rows = places.byKind('stall')
  const group = marketMeshes(places, PARK_Y)
  assert.equal(group.children.length, 4)
  const [, cloth, lines] = group.children
  assert.equal(cloth.count, rows.length)
  assert.equal(cloth.geometry.index.count / 3, 144)
  const matrix = new Matrix4(), line = new Matrix4()
  assert.equal(new Set(rows.map(r => r.face)).size, 2)
  rows.forEach((st, i) => {
    cloth.getMatrixAt(i, matrix)
    lines.getMatrixAt(i, line)
    const lip = new Vector3(0, 0, 0.5).applyMatrix4(matrix)
    assert.ok((lip.z - st.z) * Math.cos(st.face) > 1)
    for (const [x, y, z] of st.lanterns) {
      assert.ok(Math.abs(line.elements[13] - y) < 0.0001 && Math.abs(line.elements[14] - z) < 0.0001)
      const local = new Vector3(x, y + 0.008, z).applyMatrix4(matrix.clone().invert())
      assert.ok(local.y < -0.28 && Math.abs(local.z) < 0.5)
    }
  })
})
