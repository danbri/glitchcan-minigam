// Share the moving head of the bin and push studies. Keep gaze in metres,
// in the frame of the undeformed head, including the eye-to-eye separation.
import { Face } from '../../docs/studies/faces/face.js'
import { Reflexes } from '../../docs/studies/faces/drive.js'
import { ana } from '../../scripts/heath-presets.mjs'
import { soleDrop } from './characters/reflex-balance.js'

const pivot = 1.442 + ana.shape[0] * 0.001 + soleDrop
const { sin, cos, atan2, hypot, min, max, exp } = Math

export function headLocal([x, y, z], { pitch, yaw, lift }) {
  const a = cos(yaw) * x + sin(yaw) * z,
    b = y - pivot - lift
  return [
    cos(pitch) * a + sin(pitch) * b,
    pivot - sin(pitch) * a + cos(pitch) * b,
    cos(yaw) * z - sin(yaw) * x,
  ]
}

export function orchardFace(common, person) {
  const face = new Face(common, person)
  const reflex = new Reflexes(face, 31)
  const neck = { pitch: 0, yaw: 0, lift: 0, pivot }
  let air = 0.3,
    vent = 0.1,
    tired = 0
  function observe(dt, eye, drive, grip, phase) {
    let power = 0
    for (const a of drive.activation) power += a * a
    // Scale to this arm's six tendons. These are designed effort and
    // breathing proxies, independent of the Rummage whole-body controller.
    const effort = min(1, 3.6 * Math.sqrt(power / drive.activation.length) + 0.09 * grip)
    vent += (0.1 + 0.7 * effort - vent) * (1 - exp(-dt / 6))
    tired += dt * ((effort * (1 - tired)) / 60 - ((1 - effort) * tired) / 90)
    air += dt * (0.2 + 0.55 * vent) * 2 * Math.PI
    const breath = sin(air) * (0.25 + 0.75 * vent)
    neck.lift = 0.007 * breath
    // The eyes move first on transfer. Limit neck flexion over the basket.
    const [x, y, z] = eye
    const follow = 1 - exp(-dt / 0.11)
    const yaw = 0.73 * atan2(z + 0.0125, x - 0.08)
    const pitch = 0.69 * atan2(y - 1.65, hypot(x - 0.08, z + 0.0125)) + 0.02 * breath
    neck.yaw += (max(-0.93, min(0.93, yaw)) - neck.yaw) * follow
    neck.pitch += (max(-0.66, min(0.5, pitch)) - neck.pitch) * follow
    const resting = phase === 'rest'
    Object.assign(reflex.signal, {
      effort,
      tired,
      breath,
      vent,
      arousal: 0.3 + 0.42 * effort,
      busy: resting ? 0 : 0.35 + 0.4 * grip,
      gaze: headLocal(eye, neck),
      free: resting,
    })
    reflex.step(dt)
    face.step(dt)
  }
  return { face, reflex, neck, observe }
}

// Only the textured fringe and the added curls stay. Both the colour pass
// and the key-light depth pass use this cut, including at a full downward nod.
export function removeScanHead({ bytes, indices }) {
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const drop = new Uint8Array(bytes.length / 24)
  for (let i = 0; i < drop.length; i++) {
    const o = i * 24
    const layer = Math.abs(d.getInt16(o + 6, true)) - 2
    const y = d.getInt16(o + 2, true)
    const neck = layer >= 16 && (layer - 16) >> 8 === 6 && bytes[o + 11] === 2
    if (neck || (layer === 0 && y > 13500 && d.getUint16(o + 12, true) >= 0x36e0)) drop[i] = 1
  }
  const keep = []
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i],
      b = indices[i + 1],
      c = indices[i + 2]
    if (!drop[a] && !drop[b] && !drop[c]) keep.push(a, b, c)
  }
  return { bytes, indices: Uint32Array.from(keep) }
}
