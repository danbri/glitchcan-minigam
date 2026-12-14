import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { sexprToScene } from '../src/engine/lucid-sexpr.js'
import assert from 'node:assert/strict'
import { Quaternion, Ray, Vector3 } from 'three'
import { sampleField, intersectField } from '../src/engine/field-sample.js'
import { compileField } from '../src/engine/field-program.js'

const v = (...coords) => new Vector3(...coords)
const approx = (a, b, tol = 1e-8) => assert.ok(Math.abs(a - b) < tol, a + ' != ' + b)
const shape = (type, size, center = v()) => ({ type, size, center, quat: new Quaternion() })
const ball = (r, x = 0) => shape('ellipsoid', v(r, r, r), v(x, 0, 0))
const group = (...shapes) => ({ op: 'union', min: v(-5, -5, -5), max: v(5, 5, 5), shapes })
const single = (s) => ({ groups: [group(s)] })

test('Distances in translated and rotated primitive frames, including a torus bore', () => {
  const egg = shape('ellipsoid', v(2, 0.25, 0.5), v(2, 3, 4))
  egg.quat.setFromAxisAngle(v(0, 0, 1), Math.PI / 2)
  const doc = single(egg)
  approx(sampleField(doc, v(2, 3, 4)), -0.25)
  approx(sampleField(doc, v(2, 5, 4)), 0)
  approx(sampleField(doc, v(2, 5.3, 4)), 0.3)
  approx(sampleField(doc, v(2.25, 3, 4)), 0)
  approx(egg.quat.z, Math.SQRT1_2)
  const box = single(shape('box', v(1, 2, 3)))
  approx(sampleField(box, v()), -1)
  approx(sampleField(box, v(2, 3, 4)), Math.sqrt(3))
  const ring = single(shape('torus', v(2, 0.5, 0)))
  approx(sampleField(ring, v()), 1.5)
  approx(sampleField(ring, v(0, 0, 2)), -0.5)
  assert.equal(intersectField(ring, new Ray(v(0, 3, 0), v(0, -1, 0))), null)
})

test('Tapers have spherical ends, tangent sides and a well-defined collapsed limit', () => {
  const cone = shape('taper', v(1, 1, 0.5))
  const doc = single(cone)
  approx(sampleField(doc, v(0, -2, 0)), 0)
  approx(sampleField(doc, v(0, 1.5, 0)), 0)
  approx(sampleField(doc, v(0.75 / Math.sqrt(1 - 0.25 ** 2), 0, 0)), 0)
  cone.size.y = 0
  approx(sampleField(doc, v()), -1)
  cone.size.set(0.5, 0.12, 1)
  approx(sampleField(doc, v(0, 0.12, 0)), -1)
  cone.size.set(0.5, 1, 0.5)
  approx(sampleField(doc, v(0.5, 0, 0)), 0)
})

test('Quadratic sweeps interpolate the spine and radius, including the rounded end caps', () => {
  const model = compileField({
    fieldVersion: 1,
    root: {
      type: 'sweep',
      params: { start: [-1, 0, 0], control: [0, 1, 0], end: [1, 0, 0], radii: [0.1, 0.5, 0.1] },
    },
  })
  // The middle section is at B(1/2) with radius (r0 + 2r1 + r2) / 4.
  approx(sampleField(model, v(0, 0.5, 0)), -0.3)
  approx(sampleField(model, v(0, 0.5, 0.3)), 0)
  approx(sampleField(model, v(0, 0.5, -0.4)), 0.1)
  approx(sampleField(model, v()), 0.2)
  for (const side of [-1, 1]) approx(sampleField(model, v(side * 1.1, 0, 0)), 0)
  const hit = intersectField(model, new Ray(v(0, 0.5, 1), v(0, 0, -1)))
  approx(hit.distance, 0.7, 0.0002)
  approx(hit.normal.z, 1)
})

test('A straight, linearly shrinking sweep agrees with the analytic taper off its axis', () => {
  const cone = single(shape('taper', v(0.7, 1, 0.3)))
  const sweep = single({
    type: 'sweep',
    a: v(0, -1, 0),
    b: v(),
    c: v(0, 1, 0),
    size: v(0.7, 0.5, 0.3),
  })
  // Projecting only onto the spine would miss the sloping tangent.
  for (const p of [v(0.5, 0, 0), v(0.1, 0.4, 0.2), v(0, -0.7, 0.9), v(0.3, 1.5, 0)])
    approx(sampleField(sweep, p), sampleField(cone, p), 1e-6)
})

test('Coincident sweep ends still expose the middle of the curve and its radius', () => {
  const span = { type: 'sweep', a: v(), b: v(1, 0, 0), c: v(), size: v(0.2, 0.2, 0.2) }
  const model = single(span)
  approx(sampleField(model, v(0.5, 0, 0)), -0.2)
  span.b.copy(span.a)
  span.size.y = 0.8
  approx(sampleField(model, v()), -0.5)
  approx(sampleField(model, v(0, 0, 0.6)), 0.1)
  // The maximum of the asymmetric radius profile is now at t = 2/3.
  span.size.z = 0.5
  approx(sampleField(model, v()), -0.6)
})

test('Mirrored sweep templates recompute the curve, profile and pick bounds on a live channel update', () => {
  const model = compileField({
    fieldVersion: 1,
    channels: { bend: [0, 0, 1], width: 0.3 },
    defs: {
      arch: {
        type: 'sweep',
        params: {
          start: [0, -1, 0],
          control: { var: 'bow' },
          end: [0, 1, 0],
          radii: [0.1, { var: 'bulge' }, 0.1],
        },
      },
    },
    root: {
      type: 'mirror',
      child: {
        type: 'ref',
        id: 'arch',
        params: { bow: { var: 'bend' }, bulge: { var: 'width' } },
        transform: { translate: [2, 0, 0], scale: 2 },
      },
    },
  })
  function check(z, radius) {
    for (const sign of [-1, 1]) {
      approx(sampleField(model, v(sign * 2, 0, z)), -radius)
      const hit = intersectField(model, new Ray(v(0, 0, z), v(sign, 0, 0)))
      approx(hit.distance, 2 - radius, 0.0002)
      approx(hit.normal.x, -sign)
      assert.equal(intersectField(model, new Ray(v(0, 0, -z), v(sign, 0, 0))), null)
    }
  }
  check(1, 0.4)
  model.update({ bend: [0, 0, -1], width: 0.5 })
  check(-1, 0.6)
})

test('A live blend across mirrored template instances fills a gap that a hard union leaves open', () => {
  const model = compileField({
    fieldVersion: 1,
    channels: { softness: 0 },
    defs: {
      rib: {
        type: 'sweep',
        params: {
          start: [0.6, -1, 0],
          control: [0.6, 0, 0],
          end: [0.6, 1, 0],
          radii: [0.56, 0.56, 0.56],
        },
      },
    },
    root: {
      type: 'smoothUnion',
      k: { var: 'softness' },
      transform: { scale: 2 },
      children: [
        {
          type: 'mirror',
          child: { type: 'union', children: [{ type: 'ref', id: 'rib' }] },
        },
      ],
    },
  })
  const ray = new Ray(v(0, 0, 2), v(0, 0, -1))
  approx(sampleField(model, v()), 0.08)
  assert.equal(intersectField(model, ray), null)
  model.update({ softness: 0.32 })
  // Equal distances lose k/4 in the smooth minimum, scaled into world units.
  approx(sampleField(model, v()), -0.08)
  const hit = intersectField(model, ray)
  approx(hit.point.z, 2 * Math.sqrt(0.64 ** 2 - 0.6 ** 2), 0.0004)
  approx(hit.normal.z, 1)
  approx(sampleField(model, v(1.2, 0, 0)), -1.12)
})

test('A full blend region bounds its expanded surface and enforces the limit after instancing', () => {
  const pair = { type: 'mirror', child: { type: 'sphere', params: { r: 0.5 } } }
  const doc = {
    fieldVersion: 1,
    defs: { pair },
    root: {
      type: 'smoothUnion',
      k: 0.4,
      children: Array.from({ length: 12 }, () => ({ type: 'ref', id: 'pair' })),
    },
  }
  const model = compileField(doc)
  assert.equal(model.groups.length, 1)
  assert.equal(model.count, 24)
  const radius = -sampleField(model, v())
  assert.ok(radius > 0.8 && radius < 0.9)
  const hit = intersectField(model, new Ray(v(0, 0, 2), v(0, 0, -1)))
  approx(hit.distance, 2 - radius, 0.0002)
  doc.root.children.push({ type: 'sphere', params: { r: 0.1 } })
  assert.throws(() => compileField(doc), /24 primitives/)
})

test('Wing panels are closed fields on either side, around edges and at collapsed tips', () => {
  const panel = { type: 'membrane', size: v(0.03), a: v(), b: v(1, 0, 0), c: v(0, 1, 0) }
  const doc = single(panel)
  approx(sampleField(doc, v(0.3, 0.3, 0)), -0.03)
  approx(sampleField(doc, v(0.3, 0.3, -0.06)), 0.03)
  approx(sampleField(doc, v(-0.1, 0.2, 0)), 0.07)
  approx(sampleField(doc, v(1, 1, 0)), Math.SQRT1_2 - 0.03)
  panel.c.set(-1, 0, 0)
  approx(sampleField(doc, v(-0.5, 0.03, 0)), 0)
  panel.c.copy(panel.a)
  panel.b.copy(panel.a)
  approx(sampleField(doc, v(0, 0, 1)), 0.97)
})

test('Ordered CSG and polynomial blends leave cavities queryable', () => {
  const g = group(ball(1), ball(0.5, 0.5))
  const doc = { groups: [g] }
  approx(sampleField(doc, v()), -1)
  g.op = 'intersect'
  approx(sampleField(doc, v()), 0)
  g.op = 'subtract'
  approx(sampleField(doc, v(0.5, 0, 0)), 0.5)
  g.op = 'smoothSubtract'
  g.k = 0.4
  approx(sampleField(doc, v(1, 0, 0)), 0.1)
  g.op = 'smoothUnion'
  approx(sampleField(doc, v(1, 0, 0)), -0.1)
  g.op = 'smoothIntersect'
  approx(sampleField(doc, v(1, 0, 0)), 0.1)
  g.k = 0
  approx(sampleField(doc, v(1, 0, 0)), 0)
})

test('Ray queries use updated bounds, skip missed groups and return scene-unit distances', () => {
  const near = group(ball(0.5, 3)),
    far = group(ball(0.5, 7))
  function place(g, x) {
    g.min.set(x - 0.5, -0.5, -0.5)
    g.max.set(x + 0.5, 0.5, 0.5)
    g.shapes[0].center.x = x
  }
  place(near, 3)
  place(far, 7)
  const skipped = {
    min: v(0, 1, -1),
    max: v(2, 2, 1),
    get shapes() {
      throw Error('unexpected distant query')
    },
  }
  const program = { groups: [far, skipped, near] }
  const ray = new Ray(v(), v(2, 0, 0))
  const hit = intersectField(program, ray)
  assert.equal(hit.group, near)
  approx(hit.distance, 2.5, 0.0002)
  approx(hit.point.x, 2.5, 0.0002)
  approx(hit.normal.x, -1)
  assert.deepEqual(ray.direction, v(2, 0, 0))
  assert.equal(intersectField(program, ray, { far: 2 }), null)
  assert.equal(intersectField(program, ray, { near: 4 }).group, far)
  place(far, 1)
  assert.equal(intersectField(program, ray).group, far)
  approx(hit.point.x, 2.5, 0.0002)
  assert.equal(intersectField({ groups: [] }, ray), null)
  assert.throws(() => intersectField(program, ray, { steps: 0 }), RangeError)
  assert.throws(() => intersectField(program, new Ray(v(), v())), RangeError)
})

test('Inside-out ray skips overlapping internal surfaces and recovers the thin ellipsoid exit', () => {
  const doc = { groups: [group(ball(1)), group(ball(1, 1.5))] }
  const hit = intersectField(doc, new Ray(v(), v(1, 0, 0)))
  approx(hit.distance, 2.5, 0.0002)
  assert.equal(hit.group, doc.groups[1])
  approx(hit.normal.x, 1)
  const thin = single(shape('ellipsoid', v(2, 0.05, 2)))
  const exit = intersectField(thin, new Ray(v(1, 0, 0), v(0, 1, 0)))
  approx(exit.distance, 0.05 * Math.sqrt(0.75), 0.0002)
  assert.ok(exit.normal.y > 0.99)
})

test('Live template overrides and reflected endpoints match CPU hit points after a pose change', () => {
  const model = compileField({
    fieldVersion: 1,
    channels: { offset: [2, 0, 0] },
    defs: {
      tooth: {
        type: 'taper',
        params: { start: [0, 0, 0], end: [1, 0, 0], r1: { var: 'base' }, r2: 0.05 },
      },
    },
    root: {
      type: 'mirror',
      axis: 'x',
      child: {
        type: 'ref',
        id: 'tooth',
        params: { base: 0.2 },
        transform: { translate: { var: 'offset' } },
      },
    },
  })
  for (const sign of [-1, 1]) {
    const ray = new Ray(v(), v(sign, 0, 0))
    const hit = intersectField(model, ray)
    approx(hit.distance, 1.8, 0.0002)
    approx(hit.normal.x, -sign)
    approx(sampleField(model, v(sign * 3, 0, 0)), -0.05)
  }
  model.update({ offset: [3, 0, 0] })
  approx(sampleField(model, v(-2, 0, 0)), 0.8)
  approx(intersectField(model, new Ray(v(), v(-1, 0, 0))).distance, 2.8, 0.0002)
})

test('Serialized Squibb exposes the moving snout for picking without the scene renderer', () => {
  const file = new URL('../public/dragon/squibb.sexpr', import.meta.url)
  const doc = sexprToScene(readFileSync(file, 'utf8'))
  const model = compileField(doc)
  const head = v(...doc.channels.head)
  const ray = new Ray(head.clone().add(v(0, 0, 9)), v(0, 0, -1))
  const hit = intersectField(model, ray)
  assert.ok(hit.point.z > head.z + 1)
  approx(sampleField(model, hit.point), 0, 0.0002)
  approx(hit.normal.length(), 1)
  assert.ok(hit.normal.dot(ray.direction) < 0)
  const moved = head.clone().add(v(1.5, 0, 0))
  model.update({ head: moved.toArray() })
  assert.ok(sampleField(model, hit.point) > 0.2)
  assert.ok(intersectField(model, ray).distance > hit.distance + 1)
  ray.origin.x = moved.x
  approx(intersectField(model, ray).distance, hit.distance, 0.0002)
})
