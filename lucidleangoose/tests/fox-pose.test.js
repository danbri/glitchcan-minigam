import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { foxPose } from '../src/worlds/fox-pose.js'
import { compileField } from '../src/engine/field-program.js'
import { sampleField } from '../src/engine/field-sample.js'
import { sexprToScene } from '../src/engine/lucid-sexpr.js'

const asset = (ext) => readFileSync(new URL('../public/wildlife/fox.' + ext, import.meta.url), 'utf8')
const fox = JSON.parse(asset('json'))

test('the fox is a portable field with one shared template for each pair', () => {
  assert.deepEqual(sexprToScene(asset('sexpr')), fox)
  assert.deepEqual(fox.channels, { sideX: 1, ...foxPose() })
  assert.equal(fox.meridianWorld, 'fox')
  const field = compileField(fox)
  assert.ok(field.groups.length < 55)
  assert.ok(field.count > field.groups.length)
  assert.equal(fox.root.children.filter((c) => c.type === 'mirror').length, 2)
})

test('all four planted pads meet the pavement, and the field follows each paw', () => {
  const field = compileField(fox)
  for (const speed of [0, 1.23, 2.7, 4.65]) {
    for (let i = 0; i <= 24; i++) {
      const time = i / 24
      const p = foxPose({ time, speed, distance: speed * time, look: Math.sin(time * 7), alert: 1 })
      field.update(p)
      assert.ok(sampleField(field, new Vector3(...p.neck)) < 0)
      for (const [side, sign] of [
        ['left', 1],
        ['right', -1],
      ]) {
        for (const [leg, x, z] of [
          ['Fore', 0.059, 0.21],
          ['Hind', 0.062, -0.215],
        ]) {
          const [dx, dy, dz] = p[side + leg + 'Paw']
          assert.ok(dy >= 0)
          const sole = new Vector3(sign * (x + dx), dy, z + dz - 0.004)
          assert.ok(sampleField(field, sole.clone().setY(-0.003)) > 0)
          assert.ok(sampleField(field, sole.clone().setY(dy + 0.006)) < 0)
          if (!speed) assert.equal(dy, 0)
        }
      }
    }
  }
})

test('trot plants diagonal pairs and the gallop includes a suspension phase', () => {
  const trot = (distance) => foxPose({ distance, speed: 1.2 })
  const a = trot(0.05),
    b = trot(0.15)
  assert.equal(a.rightForePaw[1], 0)
  assert.equal(a.leftHindPaw[1], 0)
  assert.ok(a.leftForePaw[1] > 0 && a.rightHindPaw[1] > 0)
  for (const paw of ['rightForePaw', 'leftHindPaw']) {
    assert.ok(Math.abs(a[paw][2] - b[paw][2] - 0.1) < 1e-8)
  }
  const poses = Array.from({ length: 64 }, (_, i) => foxPose({ distance: (i / 64) * 1.34, speed: 4.65 }))
  assert.ok(
    poses.some((p) =>
      ['leftForePaw', 'rightForePaw', 'leftHindPaw', 'rightHindPaw'].every((k) => p[k][1] > 0),
    ),
  )
  assert.ok(poses.some((p) => p.rightHindPaw[1] > 0.11))
})

test('gaze, ears, tail and chest remain responsive when the fox is standing still', () => {
  const idle = foxPose(),
    alert = foxPose({ alert: 1, look: 0.9 }),
    later = foxPose({ time: 2.2 })
  assert.ok(alert.headTurn[1] > 45 && alert.neck[0] > 0 && alert.neck[1] > idle.neck[1])
  assert.notDeepEqual(alert.leftEar, alert.rightEar)
  assert.notDeepEqual(later.rightEar, idle.rightEar)
  assert.notDeepEqual(later.brush6, idle.brush6)
  assert.notEqual(later.breathe, idle.breathe)
  assert.equal(later.blink, 1)
  assert.deepEqual(later.leftForePaw, idle.leftForePaw)
})
