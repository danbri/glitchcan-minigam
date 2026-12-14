// Drift City's floating origin (src/expedition/main.js recentre()): the world
// repeats every LW metres, so the camera and everything tied to it move back by
// LW when the camera passes 0.75 LW from the origin. This is the engine's
// floating origin (src/engine/floating-origin.js) with the cell equal to the
// world's period, which keeps every hash-based pattern in place. Measured here:
// the largest coordinate the GPU sees on a long flight, and the float32 screen
// error it causes, against an origin that never moves.
// docs/drift-convergence-20261214.md, "Floating origin".
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const head = readFileSync(new URL('../src/expedition/world.js', import.meta.url), 'utf8').split('\n')[0]
const C = Number(/\bC = (\d+)/.exec(head)[1])
const NW = Number(/\bNW = (\d+)/.exec(head)[1])
const LW = NW * C
const f = Math.fround

// Drift's rule, as in recentre(): per axis, a shift of one period past 0.75 LW.
function recentre(st) {
  const dx = Math.abs(st.x) > LW * 0.75 ? -Math.sign(st.x) * LW : 0
  const dz = Math.abs(st.z) > LW * 0.75 ? -Math.sign(st.z) * LW : 0
  st.x += dx
  st.z += dz
}
// Screen error (px) of a point `ahead` metres in front of the eye at coordinate x, when both reach the GPU as
// float32 and the shader subtracts them (projectPx and the ray march do wp - u.camPos). 600 px high, u.fov 0.72.
function screenError(x, ahead) {
  const exact = ahead
  const gpu = f(f(x + ahead) - f(x))
  return (Math.abs(gpu - exact) / ahead / 0.72) * 300
}

test('Drift recentre keeps the eye within 0.75 LW on a 500 km flight; float32 error stays sub-pixel', () => {
  assert.equal(LW, 19968)
  const st = { x: 0, z: 0 }
  let max = 0,
    shifts = 0
  const step = 40 / 60 // 40 m/s at 60 frames a second, heading 30 degrees north of east
  for (let i = 0; (i < 500000 / step) | 0; i++) {
    st.x += step * Math.cos(Math.PI / 6)
    st.z -= step * Math.sin(Math.PI / 6)
    const before = st.x
    recentre(st)
    if (st.x !== before) shifts++
    max = Math.max(max, Math.abs(st.x), Math.abs(st.z))
  }
  assert.ok(max <= 0.75 * LW + step, String(max))
  assert.ok(shifts >= 20)
  // Worst case: a street-level surface 12 m ahead, at the largest coordinate the wrap allows, and at 500 km.
  let wrapped = 0,
    unwrapped = 0
  for (let k = 0; k < 2000; k++) {
    const ahead = 12 + k * 0.00731
    wrapped = Math.max(wrapped, screenError(0.75 * LW - k * 0.0137, ahead))
    unwrapped = Math.max(unwrapped, screenError(500000 - k * 0.0137, ahead))
  }
  assert.ok(wrapped < 0.05, 'wrapped ' + wrapped)
  assert.ok(unwrapped > 0.5, 'unwrapped ' + unwrapped)
  console.log(
    '# drift origin: max |coordinate|',
    max.toFixed(1),
    'm; screen error at 0.75 LW',
    wrapped.toFixed(4),
    'px; at 500 km without the wrap',
    unwrapped.toFixed(3),
    'px',
  )
})
