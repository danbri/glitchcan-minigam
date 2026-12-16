import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Vector3 } from 'three'
import { stepSurface } from '../src/engine/step-surface.js'
import { wharfDetail } from '../src/worlds/wharf-detail.js'
import map from '../public/london/map.json' with { type: 'json' }

const close = (a, b, epsilon = 1e-10) => assert.ok(Math.abs(a - b) < epsilon, a + ' differs from ' + b)

test('A round pad crosses grid cells before its centre reaches a step', () => {
  const surface = stepSurface(1)
  surface.add(-0.5, 0.12, 0, 0.8, 2)
  close(surface.heightAt(0.1, 0), 0)
  close(surface.heightAt(0.1, 0, 0.6), 0.12 - 0.6 + Math.sqrt(0.36 - 0.04))
  close(surface.heightAt(0.1, 1.1, 0.6), 0.12 - 0.6 + Math.sqrt(0.36 - 0.05))
  close(surface.heightAt(0.3, 0, 0.6), 0)
  close(surface.heightAt(-0.2, 0, 0.6, 0.2), 0.2)
  close(surface.heightAt(-0.1, 0, 1.5), 0.12)
  close(surface.heightAt(-5, 0, 0.6, -1), -1)
  close(surface.heightAt(Infinity, 0, 0.6, 3.98), 3.98)
  assert.throws(() => stepSurface(0), RangeError)
})

test('A rotated top ends at its own edges and the highest support wins at a seam', () => {
  for (const sign of [-1, 1]) for (const reverse of [true, false]) {
    const s = stepSurface()
    const yaw = sign * Math.PI / 4
    const panels = [[-8, 4.1, 8, 6, 0.4, yaw], [-8, 4.07, 8, 6, 4, yaw]]
    for (const p of reverse ? panels.reverse() : panels) s.add(...p)
    const height = (u, v, r = 0) => s.heightAt(-8 + u * Math.cos(yaw) + v * Math.sin(yaw),
      8 - u * Math.sin(yaw) + v * Math.cos(yaw), r, 3.98)
    close(height(2.98, 0), 4.1)
    close(height(2.9, 0.3), 4.07)
    close(height(2.9, 0.3, 0.6), 4.1 - 0.6 + Math.sqrt(0.35))
    close(height(2.9, 0.5, 0.6), 4.07)
    close(height(3.6, 0.5, 0.6), 3.98)
  }
})

test('Wharf paving follows the rendered slabs, beds, kerbs and gutters only', () => {
  const s = stepSurface()
  const root = wharfDetail(map, false, null, s)
  const slabs = root.getObjectByName('Granite paving')
  const boxes = root.getObjectByName('Street and rooftop fittings')
  const centre = new Vector3(), m = new Matrix4()
  const levels = new Set()
  for (const mesh of [slabs, boxes]) for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, m)
    centre.set(0, mesh === slabs ? 0 : 0.5, 0).applyMatrix4(m)
    const top = +centre.y.toFixed(4)
    if (mesh === boxes && ![3.986, 4.0895, 4.097].includes(top)) continue
    const h = s.heightAt(centre.x, centre.z, 0, 3.98)
    assert.ok(h >= top - 1e-5 && h <= 4.10001)
    if (Math.abs(h - top) < 1e-5) levels.add(top)
  }
  assert.deepEqual([...levels].sort(), [3.986, 4.0895, 4.097, 4.1])
  close(s.heightAt(153.602, 158.955, 0.6, 3.98), 4.10)
  const roof = stepSurface()
  wharfDetail(map, true, null, roof)
  close(roof.heightAt(153.602, 158.955, 0.6, 3.98), 3.98)
})
