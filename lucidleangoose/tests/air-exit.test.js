// airExit off the GPU (field-sample.js, the CPU march of the field programs, the same on WebGL2 and WebGPU) against
// the WGSL of field-shader.js, and the property the jump needs (lean/AirExit.lean): every point the jump skips is
// air (the region's distance is positive there), so no surface is skipped. The WGSL itself runs in
// scripts/air-exit-parity-browser.mjs (WebGPU on SwiftShader).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Quaternion, Ray, Vector3 } from 'three'
import { airExit, intersectField, regionDistance } from '../src/engine/field-sample.js'
import { compileField } from '../src/engine/field-program.js'
import { fieldShaderSource, portableFieldShaderSource } from '../src/engine/field-shader.js'

// A small seeded generator (the same cases on every run).
function rng(seed) {
  let a = seed >>> 0
  return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296)
}
function shape(type, r, extra = {}) {
  const q = new Quaternion().setFromAxisAngle(new Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), r() * 6.28)
  return { type, center: new Vector3((r() - 0.5) * 4, (r() - 0.5) * 4, (r() - 0.5) * 4), quat: q, size: new Vector3(0.4 + r() * 2, 0.4 + r() * 2, 0.4 + r() * 2), ...extra }
}
/** A cut region: a big body minus 1 to 4 cutters (ellipsoids, sharp boxes, a rounded box, a taper). */
function region(r) {
  const body = { type: 'box', center: new Vector3(), quat: new Quaternion(), size: new Vector3(4, 4, 4) }
  const cutters = []
  const n = 1 + Math.floor(r() * 4)
  for (let i = 0; i < n; i++) {
    const u = r()
    cutters.push(u < 0.45 ? shape('ellipsoid', r) : u < 0.85 ? shape('box', r) : shape('box', r, { round: 0.2 }))
  }
  const smooth = r() < 0.5
  return { op: smooth ? 'smoothSubtract' : 'subtract', k: smooth ? 0.3 : 0, shapes: [body, ...cutters] }
}
// A point inside a cutter: its centre, moved a little.
const inside = (r, c) => c.center.clone().add(new Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.3 * Math.min(c.size.x, c.size.y, c.size.z)))
const direction = (r) => new Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize()

test('airExit (CPU): every point it skips is air, and it jumps out of the cutter it starts in', () => {
  const r = rng(7)
  let jumped = 0,
    cases = 0
  for (let n = 0; n < 400; n++) {
    const g = region(r)
    const cutter = g.shapes[1 + Math.floor(r() * (g.shapes.length - 1))]
    const ro = inside(r, cutter),
      rd = direction(r)
    const limit = 20
    const t = airExit(g, ro, rd, 0, limit)
    assert.ok(t >= 0, 'never moves backwards')
    if (t > 0) jumped++
    cases++
    // dense samples over the skipped interval: all in air
    const p = new Vector3()
    const top = Math.min(t, limit)
    for (let k = 0; k < 300; k++) {
      const s = (top * k) / 300
      const d = regionDistance(g, p.copy(ro).addScaledVector(rd, s))
      assert.ok(d > 0, 'case ' + n + ': a solid point at ' + s + ' of ' + t + ' (d ' + d + ')')
    }
  }
  // most rays start in an ellipsoid or a sharp box, which airExit leaves; rounded boxes are left to the march
  assert.ok(jumped > cases * 0.6, jumped + ' of ' + cases)
})

test('airExit (CPU): a region that is not a cut, and a ray outside every cutter, are left as they are', () => {
  const r = rng(11)
  const g = region(r)
  const union = { ...g, op: 'union' }
  assert.equal(airExit(union, inside(r, g.shapes[1]), direction(r), 0.5, 20), 0.5)
  const far = new Vector3(50, 50, 50)
  assert.equal(airExit(g, far, new Vector3(1, 0, 0), 0, 20), 0)
})

test('intersectField with airExit finds the first surface (dense sampling agrees), on the cut regions', () => {
  const r = rng(23)
  let hits = 0
  for (let n = 0; n < 150; n++) {
    const g = region(r)
    g.min = new Vector3(-6, -6, -6)
    g.max = new Vector3(6, 6, 6)
    const program = { groups: [g] }
    const cutter = g.shapes[1 + Math.floor(r() * (g.shapes.length - 1))]
    const ro = inside(r, cutter),
      rd = direction(r)
    const hit = intersectField(program, new Ray(ro, rd), { steps: 512, epsilon: 1e-5 })
    // the first sign change by dense sampling from the origin
    let first = null,
      prev = regionDistance(g, ro)
    const p = new Vector3()
    for (let k = 1; k <= 6000 && first == null; k++) {
      const s = (k / 6000) * 12
      const d = regionDistance(g, p.copy(ro).addScaledVector(rd, s))
      if (prev > 0 && d <= 0) first = s
      prev = d
    }
    if (first == null) continue
    assert.ok(hit, 'case ' + n + ': no hit, the samples cross at ' + first)
    assert.ok(Math.abs(hit.distance - first) < 0.01, 'case ' + n + ': hit ' + hit.distance + ', samples ' + first)
    hits++
  }
  assert.ok(hits > 50, hits + ' hits')
})

test("airExit on Squibb's home: rays from the chamber jump toward the wall, and every skipped point is air", () => {
  const doc = JSON.parse(readFileSync(new URL('../public/places/stromboli-hearth.json', import.meta.url), 'utf8'))
  const program = compileField(doc)
  const rock = program.groups.find((g) => g.op.endsWith('ubtract'))
  assert.ok(rock, 'the rock is a cut region')
  const chamber = rock.shapes.find((s, i) => i > 0 && s.type === 'ellipsoid')
  const r = rng(5)
  let jumps = 0
  for (let n = 0; n < 60; n++) {
    const ro = inside(r, chamber),
      rd = direction(r)
    const t = airExit(rock, ro, rd, 0, 500)
    if (t > 1) jumps++
    const p = new Vector3()
    for (let k = 0; k < 200; k++) assert.ok(regionDistance(rock, p.copy(ro).addScaledVector(rd, (Math.min(t, 500) * k) / 200)) > 0)
  }
  assert.ok(jumps >= 55, jumps + ' of 60 rays jump more than 1 m')
})

test('airExit: the CPU copy uses the WGSL constants and tests (both shader sources)', () => {
  const js = readFileSync(new URL('../src/engine/field-sample.js', import.meta.url), 'utf8')
  const cpu = js.slice(js.indexOf('export function airExit'), js.indexOf('/** Closest surface'))
  for (const src of [fieldShaderSource(), portableFieldShaderSource()]) {
    const wgsl = src.slice(src.indexOf('fn airExit'), src.indexOf('fn slab'))
    assert.match(wgsl, /hop<4u/)
    assert.match(wgsl, /t\+\.9995\*leave/)
    assert.match(wgsl, /next<=t\+\.0001\*\(1\.\+t\)/)
    assert.match(wgsl, /kind!=0\. && !\(kind==3\. && f\.profile\.x==0\.\)/)
    assert.match(wgsl, /if\(c<0\. && a>0\.\)\{leave=\(-b\+sqrt\(max\(0\.,b\*b-a\*c\)\)\)\/a;\}/)
    assert.match(wgsl, /abs\(d\)<vec3f\(1\.e-10\)/)
    assert.match(src, /start=airExit\(info,/)
  }
  assert.match(cpu, /hop < 4/)
  assert.match(cpu, /t \+ 0\.9995 \* leave/)
  assert.match(cpu, /next <= t \+ 0\.0001 \* \(1 \+ t\)/)
  assert.match(cpu, /if \(c < 0 && a > 0\) leave = \(-b \+ Math\.sqrt\(Math\.max\(0, b \* b - a \* c\)\)\) \/ a/)
  assert.match(cpu, /Math\.abs\(v\) < 1e-10 \? 1e-10 : v/)
})
