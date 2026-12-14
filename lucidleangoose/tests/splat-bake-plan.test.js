import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 as V } from 'three'
import { bakeEdges } from '../src/engine/bake-plan.js'
import { surfaceCells } from '../src/engine/splat-bake.js'

const corners = Array.from({ length: 8 }, (_, i) => new V(i & 1, (i >> 1) & 1, i >> 2))
const edges = []
for (let a = 0; a < 8; a++)
  for (let b = a + 1; b < 8; b++) if ([1, 2, 4].includes(a ^ b)) edges.push([a, b])

test('The emitted table decodes to the ordered crossing edges for every cell mask', () => {
  assert.equal(bakeEdges.length, 256)
  for (let mask = 0; mask < 256; mask++) {
    const active = edges.filter(([a, b]) => ((mask >> a) ^ (mask >> b)) & 1)
    assert.deepEqual(
      bakeEdges[mask].map((code) => [code >>> 3, code & 7]),
      active,
    )
    assert.equal(active.length === 0, mask === 0 || mask === 255)
  }
})

// Packed WebGPU readback. Scalar oracle retained from the original traversal.
// Classify all eight corners independently and test every cube edge.
function scalar(grid, block, { values }, emit, start = 0, end = block.nz - 1) {
  const { origin, h } = grid
  const { nx, ny, x: x0 = 0, y: y0 = 0, z: z0 = 0 } = block
  const stride = 4
  const offsets = corners.map((c) => stride * (c.x + nx * (c.y + ny * c.z)))
  const d = new Float64Array(8)
  const p = new V(),
    edge = new V(),
    n = new V(),
    rgb = new V()
  for (let z = start; z < end; z++) {
    for (let y = 0; y < ny - 1; y++)
      for (let x = 0; x < nx - 1; x++) {
        const base = stride * (x + nx * (y + ny * z))
        let mask = 0
        for (let i = 0; i < 8; i++) {
          d[i] = values[base + offsets[i]]
          if (d[i] < 0) mask |= 1 << i
        }
        if (!mask || mask === 255) continue
        // Surface nets without triangles. Average all edge crossings in the
        // cell and orient the narrow Gaussian axis along its SDF gradient.
        n.set(
          d[1] - d[0] + d[3] - d[2] + d[5] - d[4] + d[7] - d[6],
          d[2] - d[0] + d[3] - d[1] + d[6] - d[4] + d[7] - d[5],
          d[4] - d[0] + d[5] - d[1] + d[6] - d[2] + d[7] - d[3],
        )
        if (!(n.lengthSq() > 0 && Number.isFinite(n.lengthSq()))) continue
        n.normalize()
        p.set(0, 0, 0)
        let hits = 0,
          closest = Infinity,
          best = 0
        for (const [a, b] of edges) {
          if (d[a] < 0 === d[b] < 0) continue
          const t = d[a] / (d[a] - d[b])
          p.add(edge.lerpVectors(corners[a], corners[b], t))
          hits++
          const i = t < 0.5 ? a : b
          if (Math.abs(d[i]) < closest) {
            closest = Math.abs(d[i])
            best = base + offsets[i]
          }
        }
        p.multiplyScalar(1 / hits)
          .add(edge.set(x + x0, y + y0, z + z0))
          .multiplyScalar(h)
          .add(origin)
        if (!grid.box.containsPoint(p)) continue
        emit('Surface', p, n, rgb.fromArray(values, best + 1))
      }
  }
}
function lattice(nx, ny, nz, distance) {
  const origin = new V(-1, -1, -1),
    h = 2 / (nx - 1)
  const box = new Box3(origin, new V(1, 1, 1))
  const grid = { nx, ny, nz, origin, h, box }
  const values = new Float32Array(nx * ny * nz * 4)
  for (let i = 0; i < nx * ny * nz; i++) {
    const x = (i % nx) * h - 1,
      y = (Math.floor(i / nx) % ny) * h - 1,
      z = Math.floor(i / (nx * ny)) * h - 1
    values.set([distance(i, x, y, z), x, y, z], 4 * i)
  }
  return { grid, values }
}

const collect = (fn, { grid, values }) => {
  const rows = []
  fn(grid, grid, { values }, (_, p, n, rgb) =>
    rows.push(...p.toArray(), ...n.toArray(), ...rgb.toArray()),
  )
  return rows
}

test('Sliding masks preserve all emitted positions, normals and colour ties, including zero distances', () => {
  for (let mask = 0; mask < 256; mask++) {
    const field = lattice(2, 2, 2, (i) => (mask & (1 << i) ? -(i + 1) : 1))
    assert.deepEqual(collect(surfaceCells, field), collect(scalar, field))
  }
  const irregular = lattice(19, 9, 7, (i) => (i % 9 === 0 ? 0 : Math.cos(i * 0.87)))
  const expected = collect(scalar, irregular)
  assert.ok(expected.length > 100)
  assert.deepEqual(collect(surfaceCells, irregular), expected)
  const bySlice = (grid, block, samples, emit) => {
    for (let z = 0; z < grid.nz - 1; z++) surfaceCells(grid, block, samples, emit, z, z + 1)
  }
  assert.deepEqual(collect(bySlice, irregular), expected)
})

// Optional isolated CPU extraction profile. No renderer, device readback,
// field evaluations or serialization in the timed interval.
if (process.env.BAKE_PROFILE)
  test('Paired scalar and sliding scan profile', () => {
    const median = (values) => values.sort((a, b) => a - b)[values.length >> 1]
    for (const cells of [64, 96]) {
      const { grid, values } = lattice(
        cells + 1,
        cells + 1,
        cells + 1,
        (_, x, y, z) => Math.hypot(x, y, z) - 0.83,
      )
      function timed(fn) {
        let count = 0,
          checksum = 0
        const start = performance.now()
        fn(grid, grid, { values }, (_, p, n, rgb) => {
          count++
          checksum += p.x + n.y + rgb.z
        })
        return { count, checksum, ms: performance.now() - start }
      }
      const baseline = [],
        sliding = []
      let count
      for (let i = 0; i < 22; i++) {
        const first = timed(i % 2 ? surfaceCells : scalar)
        const second = timed(i % 2 ? scalar : surfaceCells)
        assert.equal(first.count, second.count)
        assert.equal(first.checksum, second.checksum)
        count = first.count
        if (i < 5) continue
        baseline.push(i % 2 ? second.ms : first.ms)
        sliding.push(i % 2 ? first.ms : second.ms)
      }
      console.log({ cells, count, scalarMs: median(baseline), slidingMs: median(sliding) })
    }
  })
