// Hand study LHN1 skin, posed before the orchard shader turns the forearms.
// Frames and weights have the same order as docs/studies/hands/hand-skin.js.
import frames from '../../docs/studies/hands/hand-frames.json' with { type: 'json' }

// Degrees about each joint's local X axis, from knuckle to tip. The closing
// angles fit the 39 mm fruit at grasp([0,0,0]) in the unturned right arm.
const open = [4, 12, 8, 5, 13, 8, 6, 15, 10, 7, 17, 11, -3, 4, 4]
const closed = [27, 39, 27, 22, 41, 28, 20, 37, 26, 24, 34, 23, 1, 20, 14]
const relaxed = [38, 44, 20, 40, 44, 20, 42, 44, 20, 44, 44, 20, 6, 12, 14]
const spread = [3, 0, -5, -10]
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]
// Fitted wrist origins in metres before soleDrop. The picking hand extends
// from the cuff to put the thumb and fingertips either side of the fruit.
const pickingWrist = [-0.021, 0.762, 0.234]
const restingWrist = [-0.021, 0.78, 0.234]

// Append a rotation about a joint in the straight hand. Each of the three
// rows stores a rotated axis and the translation that keeps the joint fixed.
function bend(parent, [x, y, z], [a, b, c], degrees) {
  const angle = (degrees * Math.PI) / 180
  const s = Math.sin(angle),
    t = 1 - Math.cos(angle)
  const result = []
  for (let i = 0; i < 12; i += 4) {
    const u = parent[i],
      v = parent[i + 1],
      w = parent[i + 2]
    const dot = a * u + b * v + c * w
    const du = (v * c - w * b) * s + (a * dot - u) * t
    const dv = (w * a - u * c) * s + (b * dot - v) * t
    const dw = (u * b - v * a) * s + (c * dot - w) * t
    result.push(u + du, v + dv, w + dw, parent[i + 3] - du * x - dv * y - dw * z)
  }
  return result
}

function bones(grip, left) {
  const palm = left ? identity : bend(identity, [0, 0, 0], [1, 0, 0], -14)
  const skin = [palm]
  skin[16] = palm
  for (const [j, { at, r }] of frames.entries()) {
    const angle = left ? relaxed[j] : open[j] + grip * (closed[j] - open[j])
    const axis = [r[0], r[3], r[6]]
    // The study assigns weights to half turns as well as full turns, to
    // keep the skin round over a bent joint. All fingers start at the palm.
    for (const fraction of [1, 0.5]) {
      let parent = j % 3 ? skin[j] : palm
      if (!left && j === 12) {
        // Bring the thumb around to the far side of the apple.
        parent = bend(parent, at, [1, 0, 0], (10 + 18 * grip) * fraction)
        parent = bend(parent, at, [0, 1, 0], 30 * grip * fraction)
      } else if (!left && j % 3 === 0) {
        parent = bend(parent, at, [0, 0, 1], spread[j / 3] * fraction)
      }
      skin[j + 1 + (fraction === 1 ? 0 : 16)] = bend(parent, at, axis, angle * fraction)
    }
  }
  return skin
}

/** Replace the original hands in a dressed LGH1 mesh. The added vertices keep
 * their original texture coordinates. pose(grip) returns two vec4f per added
 * vertex: fitted point and wrist blend, followed by the rotated normal. */
export function orchardHands({ bytes, indices }, buffer) {
  const header = new DataView(buffer)
  const count = header.getUint32(4, true),
    size = header.getUint32(8, true)
  if (header.getUint32(0, true) !== 0x314e484c || 12 + 40 * count + 4 * size !== buffer.byteLength)
    throw Error('Invalid orchard hand mesh.')
  const raw = new Uint8Array(buffer, 12, 40 * count)
  const points = new DataView(buffer, 12, raw.byteLength)
  const faces = new Uint32Array(buffer, 12 + raw.byteLength, size)
  const start = bytes.byteLength / 24
  const all = new Uint8Array(bytes.byteLength + 24 * count)
  all.set(bytes)
  for (let i = 0; i < count; i++) all.set(raw.subarray(40 * i, 40 * i + 24), bytes.byteLength + 24 * i)

  // Preserve cuffs and all faces crossing the cut at 800 mm. The matching
  // seam on the new mesh has zero hand influence, so it follows the sleeve.
  const body = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const old = (i) =>
    body.getInt16(i * 24 + 2, true) < 8000 &&
    bytes[i * 24 + 20] > 160 &&
    Math.abs(body.getInt16(i * 24 + 6, true)) < 18
  const triangles = new Uint32Array(indices.length + faces.length)
  let end = 0
  for (let i = 0; i < indices.length; i += 3) {
    if (old(indices[i]) && old(indices[i + 1]) && old(indices[i + 2])) continue
    triangles[end++] = indices[i]
    triangles[end++] = indices[i + 1]
    triangles[end++] = indices[i + 2]
  }
  for (const i of faces) triangles[end++] = start + i

  const posed = new Float32Array(count * 8)
  const left = bones(0, true)
  let previous
  function pose(grip = 0) {
    if (previous === grip) return posed
    const right = bones(grip, false)
    for (let i = 0, o = 0; i < count; i++, o += 40) {
      const side = Math.sign(points.getInt16(o + 6, true))
      if (side < 0 && previous !== undefined) continue
      const skin = side < 0 ? left : right
      const wrist = side < 0 ? restingWrist : pickingWrist
      // Both hands use right-hand matrices. Mirror the left input and output.
      const x = points.getInt16(o + 24, true) / 1e5
      const y = points.getInt16(o + 26, true) / 1e5
      const z = (side * points.getInt16(o + 28, true)) / 1e5
      const u = points.getInt8(o + 8) / 127
      const v = points.getInt8(o + 9) / 127
      const w = (side * points.getInt8(o + 10)) / 127
      for (let k = 0; k < 3; k++) {
        let p = 0,
          n = 0
        const a = 4 * k
        for (let j = 0; j < 4; j++) {
          const weight = raw[o + 36 + j] / 255
          if (!weight) continue
          const m = skin[raw[o + 32 + j]]
          p += weight * (m[a] * x + m[a + 1] * y + m[a + 2] * z + m[a + 3])
          n += weight * (m[a] * u + m[a + 1] * v + m[a + 2] * w)
        }
        const scale = k === 2 ? side : 1
        posed[8 * i + k] = (p + wrist[k]) * scale
        posed[8 * i + 4 + k] = n * scale
      }
      posed[8 * i + 3] = raw[o + 30] / 255
    }
    previous = grip
    return posed
  }
  return { bytes: all, indices: triangles.subarray(0, end), start, pose }
}
