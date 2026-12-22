// Offline experiment. Count possible savings before allocating runtime buffers.
// From lucidleangoose/ run node scripts/sdf-cell-audit.mjs
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import squibb from '../public/dragon/squibb.json' with { type: 'json' }
import { compileField } from '../src/engine/field-program.js'
import { primitiveDistance, regionDistance } from '../src/engine/field-sample.js'
import { canDrop } from './sdf-cell-plan.js'

// Capped tapers are signed distances to the convex hull of two balls.
// March.lip_smooth_union propagates their common unit Lipschitz bound
// through the ordered prefix. Exclude tangent estimators and Newton sweeps.
function mask(group, center, radius) {
  const { shapes, k } = group
  let a = primitiveDistance(shapes[0], center)
  const kept = [shapes[0]]
  for (let i = 1; i < shapes.length; i++) {
    const b = primitiveDistance(shapes[i], center)
    if (canDrop(a, b, radius, k)) continue
    kept.push(shapes[i])
    const h = Math.max(0, k - Math.abs(a - b))
    a = Math.min(a, b) - (k > 0 ? (h * h) / (4 * k) : 0)
  }
  assert.equal(a, regionDistance(group, center))
  return { ...group, shapes: kept }
}

function audit(program, n) {
  const center = new Vector3(),
    p = new Vector3()
  let regions = 0,
    cells = 0,
    removed = 0,
    evaluations = 0,
    checks = 0
  for (const g of program.groups) {
    if (g.op !== 'smoothUnion' || !g.shapes.every((s) => s.type === 'taper')) continue
    regions++
    // Disable the CPU's existing per-point box shortcut on both sides.
    const full = { ...g, shapes: g.shapes.map((s) => ({ ...s, bounds: null })) }
    const size = g.bounds.getSize(new Vector3()).multiplyScalar(1 / n)
    // Double-precision guard band for the experiment. No f32 claim.
    const radius = size.length() * 0.5 + 1e-7
    for (let index = 0; index < n ** 3; index++) {
      center.set((index % n) + 0.5, (Math.floor(index / n) % n) + 0.5, Math.floor(index / (n * n)) + 0.5)
      center.multiply(size).add(g.min)
      const reduced = mask(full, center, radius)
      cells++
      evaluations += full.shapes.length
      removed += full.shapes.length - reduced.shapes.length
      // All corners and an asymmetric interior position. The theorem needs
      // bounds over the whole cell. Samples only test the implementation.
      for (let i = 0; i < 9; i++) {
        if (i === 8) p.set(0.13, -0.23, 0.41)
        else p.set(i & 1 ? 0.5 : -0.5, i & 2 ? 0.5 : -0.5, i & 4 ? 0.5 : -0.5)
        p.multiply(size).add(center)
        const d = regionDistance(full, p)
        assert.ok(Number.isFinite(d))
        assert.equal(regionDistance(reduced, p), d)
        checks++
      }
    }
  }
  assert.ok(regions > 0)
  return {
    n,
    regions,
    cells,
    evaluations,
    removed,
    checks,
    fraction: +(removed / evaluations).toFixed(5),
    // Uniform queries, no indexing cost. One centre evaluation per cell.
    queriesPerCellToRecoup: removed ? +(evaluations / removed).toFixed(2) : null,
  }
}

const program = compileField(squibb)
for (const jaw of [0, 0.6, 1]) {
  program.update({ jaw })
  for (const n of [2, 4, 8]) console.log(JSON.stringify({ jaw, ...audit(program, n) }))
}
