import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { compileField } from '../src/engine/field-program.js'
import { sampleField } from '../src/engine/field-sample.js'
import { sweepBounds } from '../src/engine/field-plan.js'
import { createPyramidPlan } from '../src/expedition/pyramid.js'
import squibb from '../public/dragon/squibb.json' with { type: 'json' }

function randomGenerator(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

test('Half-hulls contain curved spheres with varying radius, including collapsed endpoints', () => {
  const next = randomGenerator(28)
  const box = new Box3()
  const vector = () => new Vector3(next() - 0.5, next() - 0.5, next() - 0.5).multiplyScalar(20)
  const p = new Vector3()
  let oldVolume = 0,
    newVolume = 0
  for (let i = 0; i < 500; i++) {
    const a = vector(),
      b = vector(),
      c = i % 9 ? vector() : a
    const r = new Vector3(next(), next(), next())
    sweepBounds(box, a, b, c, r)
    for (const axis of ['x', 'y', 'z']) {
      assert.ok(box.min[axis] >= Math.min(a[axis] - r.x, b[axis] - r.y, c[axis] - r.z) - 1e-10)
      assert.ok(box.max[axis] <= Math.max(a[axis] + r.x, b[axis] + r.y, c[axis] + r.z) + 1e-10)
    }
    const volume = (v) => v.x * v.y * v.z
    newVolume += volume(box.getSize(p))
    oldVolume += volume(
      new Box3()
        .setFromPoints([a, b, c])
        .expandByScalar(Math.max(r.x, r.y, r.z))
        .getSize(p),
    )
    for (let j = 0; j <= 80; j++) {
      const t = j / 80,
        u = 1 - t
      const rad = u * u * r.x + 2 * t * u * r.y + t * t * r.z
      p.copy(a)
        .multiplyScalar(u * u)
        .addScaledVector(b, 2 * t * u)
        .addScaledVector(c, t * t)
      for (const axis of ['x', 'y', 'z']) {
        assert.ok(p[axis] + rad <= box.max[axis] + 1e-10)
        assert.ok(p[axis] - rad >= box.min[axis] - 1e-10)
      }
    }
  }
  assert.ok(newVolume < oldVolume * 0.7)
})

test('Pruned CPU queries match all-stroke sampling across live Squibb poses', () => {
  const next = randomGenerator(383)
  const program = compileField(squibb)
  const reference = {
    groups: program.groups.map((g) => ({
      ...g,
      strokeSlack: null,
      shapes: g.shapes.map((s) => ({ ...s, bounds: null })),
    })),
  }
  const p = new Vector3()
  const size = new Vector3()
  const pts = []
  for (const jaw of [0, 0.6, 1]) {
    program.update({ jaw })
    for (let j = 0; j < reference.groups.length; j++) reference.groups[j].k = program.groups[j].k
    for (let i = 0; i < 350; i++) {
      const g = program.groups[Math.floor(next() * program.groups.length)]
      g.bounds.getSize(size)
      p.set(next(), next(), next()).multiply(size).add(g.min)
      assert.equal(sampleField(program, p), sampleField(reference, p))
      if (jaw === 1) pts.push(p.clone())
    }
  }
  if (!process.env.FIELD_PROFILE) return
  const run = (model) => {
    const start = performance.now()
    let sum = 0
    for (const point of pts) sum += sampleField(model, point)
    return [sum, performance.now() - start]
  }
  const before = [],
    after = []
  for (let i = 0; i < 15; i++) {
    const [x, y] = i % 2 ? [run(reference), run(program)] : [run(program), run(reference)].reverse()
    assert.equal(x[0], y[0])
    if (i >= 4) {
      before.push(x[1])
      after.push(y[1])
    }
  }
  console.log('350 Squibb queries, median ms', ...[before, after].map((a) => a.sort((a, b) => a - b)[5]))
})

test('Titan schedules exactly the workgroups touched by every row, including seam and tail batches', () => {
  const plan = createPyramidPlan()
  const ref = [96, 48, 24, 12, 6, 3, 2, 1, 1]
  assert.deepEqual(plan.widths, ref)
  const full = ref.reduce((n, x) => n + x * x, 0)
  const check = (order, i, end) => {
    plan.update(order, i, end)
    let work = 0
    for (let l = 0; l < ref.length; l++) {
      const wanted = new Set()
      for (let j = i; j < end; j++) wanted.add(Math.floor(order[j] / (8 * 2 ** l)) * 8)
      const actual = plan.rows.slice(l * plan.stride, l * plan.stride + plan.counts[l])
      assert.deepEqual(new Set(actual), wanted)
      assert.equal(actual.length, wanted.size)
      work += actual.length * ref[l]
    }
    return work
  }
  const rows = Array.from({ length: 768 }, (_, i) => i)
  for (const y of rows) check(rows, y, y + 1)
  let total = 0
  const dist = (x) => Math.min(x, 768 - x)
  const order = rows.slice().sort((a, b) => dist(a) - dist(b))
  for (let j = 0; j < 768; j += 24) total += check(order, j, j + 24)
  check(order, 729, 768)
  plan.update()
  for (let l = 0; l < ref.length; l++) {
    assert.equal(plan.counts[l], ref[l])
    for (let j = 0; j < ref[l]; j++) assert.equal(plan.rows[l * plan.stride + j], j * 8)
  }
  assert.ok(total < 32 * full * 0.1)
  if (process.env.FIELD_PROFILE) console.log('Titan height workgroups, 32 batches', 32 * full, total)
})
