import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { cast } from '../scripts/fields/cast.mjs'
import { greeting, landmarks } from '../scripts/fields/greeting.mjs'
import { greetingCast, movingField, fitGreeting } from '../scripts/cast-motion.mjs'
import { bipedLengths } from '../src/engine/characters/biped.js'

const asset = (name) => readFileSync(new URL('../docs/studies/05-figures/' + name, import.meta.url))
const fits = JSON.parse(asset('cast-motion.json'))
const snapshot = (field) =>
  field.groups
    .filter((g) => !/_(Torso|Back|PalmR|ArmR)$/.test(g.shapes[0].layerId))
    .flatMap((g) =>
      g.shapes.flatMap((s) =>
        ['center', 'quat', 'size', 'a', 'b', 'c'].flatMap((k) => s[k]?.toArray() ?? []),
      ),
    )

test('the eight adults keep their builds, opposite gesture, grounded stance and bone lengths over 49 poses', () => {
  for (const p of cast) {
    const a = greetingCast(p)
    assert.equal(a.tissue, p.tissue)
    assert.equal(a.frame, p.frame)
    const rest = landmarks(p),
      raised = landmarks(a)
    assert.deepEqual(rest.limbs[1], raised.limbs[1])
    for (const key of ['hip', 'knee', 'ankle'])
      assert.deepEqual(rest.limbs[0][key], raised.limbs[0][key])
    const before = greeting('surface', [p]).defs,
      after = greeting('surface', [a]).defs
    for (const name of Object.keys(before)) {
      if (!/_(ArmR|PalmR|SurfaceMarks|Back|Torso)$/.test(name))
        assert.deepEqual(before[name], after[name], name)
    }
    const fit = fits.find((row) => row.actor === p.name)
    const body = movingField(p, 'surface', fit.angles)
    const unchanged = snapshot(body.field)
    const { upperArm, foreArm } = bipedLengths(1, p.build)
    const { shoulder, elbow, wrist } = body.rig.outputs
    const top = wrist.clone()
    for (let i = 0; i <= 48; i++) {
      body.pose(i / 48)
      if (i === 0) assert.ok(wrist.distanceTo(top) > 0.2)
      assert.ok(Math.abs(shoulder.distanceTo(elbow) - upperArm) < 1e-7)
      assert.ok(Math.abs(elbow.distanceTo(wrist) - foreArm) < 1e-7)
      assert.deepEqual(snapshot(body.field), unchanged)
    }
    assert.ok(wrist.distanceTo(top) < 1e-8)
  }
})

test('retargeting resolves both distinct conflicts without changing the raised hand', () => {
  assert.deepEqual(
    fits.filter((r) => r.original.bladeMm < 0).map((r) => r.actor),
    ['V', 'VII', 'VIII'],
  )
  assert.deepEqual(
    fits.filter((r) => r.original.elbowMm < 0).map((r) => r.actor),
    ['II', 'VII'],
  )
  for (const r of fits) {
    assert.ok(r.fitted.bladeMm > 0 && r.fitted.elbowMm > 0)
    const p = cast.find((p) => p.name === r.actor)
    assert.equal(r.height, p.height)
    const original = movingField(p, 'skeleton')
    const fitted = movingField(p, 'skeleton', r.angles)
    fitted.pose(0)
    assert.notDeepEqual(original.rig.outputs.wrist, fitted.rig.outputs.wrist)
    fitted.pose(1)
    assert.deepEqual(original.rig.outputs.wrist, fitted.rig.outputs.wrist)
    assert.ok(r.coverage.armToSkinMm.min > 0 && r.coverage.bladeToSkinMm.min > 0)
    assert.equal(r.coverage.ribToBladeMm.min, r.fitted.bladeMm)
  }
  const row = fitGreeting(cast[6])
  assert.deepEqual(row.angles, fits[6].angles)
  assert.ok(Math.abs(row.fitted.elbowMm - fits[6].fitted.elbowMm) < 0.0001)
})

test('each cast sheet contains 49 different projections with fixed feet and clear edges', () => {
  for (const r of fits) {
    const png = asset('reply-' + r.actor + '.png')
    assert.equal(png.readUInt32BE(16), 7 * 288)
    assert.equal(png.readUInt32BE(20), 7 * 400)
    assert.equal(png.toString('ascii', 37, 41), 'IDAT')
    const bytes = inflateSync(png.subarray(41, 41 + png.readUInt32BE(33)))
    const stride = 1 + 7 * 288 * 3
    assert.equal(bytes.length, stride * 2800)
    const fingerprints = new Set()
    for (let i = 0; i < 49; i++) {
      let hash = 0,
        dark = 0,
        clipped = 0,
        movingFeet = 0
      for (let y = 0; y < 400; y++) {
        let j = 1 + (y + 400 * Math.floor(i / 7)) * stride + (i % 7) * 288 * 3
        for (let x = 0; x < 288; x++, j += 3) {
          const value = bytes[j]
          if (value < 128) {
            dark++
            if (!x || !y || x === 287) clipped++
          }
          if (y >= 320 && value !== bytes[1 + y * stride + x * 3]) movingFeet++
          hash = Math.imul(hash ^ value, 16777619)
        }
      }
      assert.ok(dark > 4000 && !clipped && !movingFeet)
      fingerprints.add(hash)
    }
    assert.equal(fingerprints.size, 49)
  }
})
