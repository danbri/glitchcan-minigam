import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Vector3 } from 'three'
import { sampleField } from '../../../src/engine/field-sample.js'
import { deck, post, waterfront, wildlife, views } from './wharf-layout.js'
import { lighting, tideHeight, times } from './thames-clock.js'
import { viewMatrix } from './company.js'
import { reflect } from './wharf-render.js'

function close(a, b, epsilon = 1e-8) {
  assert.ok(Math.abs(a - b) < epsilon, `${a} vs ${b}`)
}

test('Planet.mirror_intercept and mirror_forward in the two production views', () => {
  for (const [eye, aim, f] of Object.values(views)) {
    const fw = new Vector3(...aim).sub(new Vector3(...eye)).normalize()
    const rt = fw
      .clone()
      .cross(new Vector3(0, 1, 0))
      .normalize()
    const up = rt.clone().cross(fw)
    const frame = { eye, fw: fw.toArray(), rt: rt.toArray(), up: up.toArray() }
    for (let j = 0; j <= 64; j++) {
      const h = tideHeight(j / 64)
      assert.ok(-2.4 <= h && h <= 2.9 && h < deck)
      const mirror = reflect(frame, h)
      const again = reflect(mirror, h)
      for (const k of Object.keys(frame)) frame[k].forEach((v, i) => close(v, again[k][i]))
      const intercept = (c) => {
        const dir = new Vector3(...c.fw).addScaledVector(new Vector3(...c.up), -0.84 * f)
        const t = (h - c.eye[1]) / dir.y
        assert.ok(t > 0)
        return new Vector3(...c.eye).addScaledVector(dir, t)
      }
      const p = intercept(frame)
      close(p.y, h)
      close(p.distanceTo(intercept(mirror)), 0)
      for (const ratio of [390 / 720, 16 / 9]) {
        const a = p.clone().applyMatrix4(viewMatrix(frame, f, ratio))
        const b = p.clone().applyMatrix4(viewMatrix(mirror, f, ratio))
        close(a.distanceTo(b), 0)
        close(a.y, -0.84)
        assert.ok(a.z > 0)
      }
    }
  }
  close(tideHeight(0.25) - tideHeight(0.75), 5.3)
})
test('Day, dusk, dawn and moonrise use the London sky frame', () => {
  for (const hour of Object.values(times)) {
    const { sun, moon, windows } = lighting(hour)
    close(Math.hypot(...sun), 1)
    close(Math.hypot(...moon), 1)
    assert.ok(windows.every(Number.isFinite))
  }
  const { sun, moon, daylight } = lighting(times.night)
  assert.ok(sun[1] < 0 && moon[1] > 0 && moon[0] > 0 && daylight === 0)
  assert.ok(lighting(times.day).sun[1] > 0.58 && lighting(times.dawn).sun[0] > 0.8)
  assert.ok(lighting(times.dusk).sun[0] < -0.8)
})
test('Measured paws and webbed feet stay on the landing while the gull banks', () => {
  const animals = wildlife()
  const points = [
    [
      [0.058, 0.224],
      [-0.062, 0.194],
      [-0.062, -0.22],
      [0.064, -0.202],
    ],
    [
      [0.052, -0.004],
      [-0.032, 0.008],
    ],
  ]
  for (const time of [0, 0.5, 1.1, 9, 30]) {
    animals.forEach((a, i) => {
      a.pose(time)
      const pos = new Vector3().setFromMatrixPosition(a.matrix)
      if (i === 2) {
        assert.ok(pos.y > 8 && pos.y < 11)
        return
      }
      for (const [x, z] of points[i]) {
        const y = (i ? post : deck) - pos.y
        close(sampleField(a.program, new Vector3(x, y, z)), 0, 0.001)
        assert.ok(sampleField(a.program, new Vector3(x, y - 0.002, z)) > 0)
        assert.ok(sampleField(a.program, new Vector3(x, y + 0.002, z)) < 0)
      }
    })
  }
})
test('Real land rings keep docks separate and the ferry has its own geometry', async () => {
  const map = JSON.parse(await readFile(new URL('../../../public/london/map.json', import.meta.url)))
  const { points, indices, lights } = waterfront(map)
  assert.ok(points.every(Number.isFinite) && lights.every(Number.isFinite))
  assert.ok(indices.length % 3 === 0 && indices.every((i) => i >= 0 && i < points.length / 4))
  const parts = new Set()
  for (let i = 3; i < points.length; i += 4) parts.add(points[i])
  for (const k of [0, 1, 5, 6, 7, 8, 10, 11, 12]) assert.ok(parts.has(k))
})
