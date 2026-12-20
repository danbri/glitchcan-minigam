// Adult display forms for the fitted BodyParts3D atlas.
// © The Database Center for Life Science, CC BY 4.0.
// See docs/people-body/heath.md for attribution and registration. M is the
// original fitted reference. F is an artist's construction on that reference.
// Neither form selects mass, strength, feedback gains or a motion sequence.
//
// Millimetres in the neutral atlas, measured from the ankle. Deform the
// space shared by neighbouring surfaces, so two coincident vertices stay
// coincident even when their material or rigid segment differs.
function rise(a, b, x) {
  if (x <= a) return 0
  if (x >= b) return 1
  const t = (x - a) / (b - a)
  return t * t * (3 - 2 * t)
}

function band(x, a, b, c, d) {
  return rise(a, b, x) - rise(c, d, x)
}

// Lateral displacement in the rest atlas. Keep all sixteen force anchors
// clear. The outer hip passes outside the medius attachments on the
// greater trochanter (149 mm from centre) and iliac wing (133 mm).
function lateral(y, z) {
  const r = Math.abs(z)
  let shift = 0
  if (y < 700) {
    // Taper calf and thigh without narrowing the knee seat.
    shift += 5 * band(y, 90, 220, 275, 355) * band(r, 0, 30, 36, 68)
    shift -= 4 * band(y, 125, 218, 260, 350) * rise(123, 150, r)
    shift += 4 * band(y, 470, 548, 600, 700) * band(r, 0, 27, 40, 79)
    shift -= 8 * band(y, 475, 545, 565, 660) * rise(122, 165, r)
  }
  if (y > 580 && y < 1080) {
    // Spread the upper thigh progressively into the buttock. Leave the
    // hip seats and both lateral lines of pull in the neutral position.
    const edge = 130 + 26 * band(y, 750, 844, 880, 975) + 10 * rise(880, 970, y)
    shift += 21 * band(y, 580, 796, 946, 1080) * band(r, edge, 184, 187, 242)
    shift += 4 * band(y, 745, 792, 807, 850) * band(r, 0, 28, 36, 70)
  }
  if (y > 690) {
    // Narrow the lower ribcage with the waist. Move the arm with the
    // shoulder girdle, tapering the offset through the forearm.
    const ribs = band(y, 1030, 1110, 1220, 1450)
    const elbow = band(y, 934, 1110, 1220, 1450)
    shift -= 19 * ribs * band(r, 49, 142, 154, 240)
    shift -= 22 * elbow * rise(154, 240, r)
    shift -= 38 * band(y, 1220, 1450, 1450, 1520) * rise(43, 218, r)
    shift -= 17 * band(y, 968, 1210, 1220, 1450) * rise(158, 250, r)
    shift -= 18 * band(y, 690, 855, 934, 1110) * rise(196, 308, r)
  }
  if (y > 1425) {
    // Follow the jaw angle back into the neck. Reduce the displacement
    // above the cheekbones and keep the centre of the face undisturbed.
    shift -= 10 * band(y, 1425, 1508, 1560, 1630) * rise(17, 64, r)
    shift -= 4 * band(y, 1560, 1630, 1690, 1765) * rise(28, 85, r)
  }
  return Math.sign(z) * shift
}

// Anterior displacement outside the skeletal envelope, in profile.
function anterior(x, y, z, cover) {
  const r = Math.abs(z)
  if (y < 430) return 8 * band(y, 95, 235, 275, 385) * rise(35, 76, -x)
  if (y < 790) {
    return band(y, 455, 550, 612, 790) * (5 * rise(30, 63, -x) - 8 * rise(42, 80, x))
         * (1 - rise(172, 210, r))
  }
  const gluteal = 9 * band(y, 790, 876, 902, 990) * rise(55, 82, r) * rise(78, 103, -x)
  const abdomen = 16 * band(y, 865, 1015, 1050, 1160) * rise(75, 137, x)
  const arm = band(y, 1150, 1225, 1350, 1400) * rise(150, 192, r)
            * (8 * rise(36, 66, -x) - 6 * rise(19, 47, x))
  const back = 6 * band(y, 1120, 1220, 1360, 1460) * rise(90, 112, -x)
  // A shallow rest contour over the pectorals belongs to the covering
  // only. The ribs and muscles keep their own depth and binding.
  const chest = cover ? 12 * band(y, 1170, 1250, 1275, 1380)
              * band(r, 0, 58, 78, 142) * rise(85, 136, x) : 0
  return arm + back + chest - gluteal - abdomen
}

// Copy the complete version-1 buffer. xyz in 0.1 mm, tag, snorm8 normal
// and baked occlusion. Keep the original available for instant comparison.
export function applyHeathForm(arrayBuffer, form = 'M') {
  if (form !== 'M' && form !== 'F') throw RangeError('Unknown Heath form')
  const [version, count, indices, parts] = new Uint32Array(arrayBuffer, 0, 4)
  if (version !== 1 || 16 + 12 * count + 4 * indices !== arrayBuffer.byteLength)
    throw RangeError('Unexpected anatomy data')
  const data = arrayBuffer.slice(0)
  if (form === 'M') return data

  const cover = parts === 1 // build-heath-envelope.py emits a single shell
  const points = new Int16Array(data, 16, 6 * count)
  const normals = new Int8Array(data, 16, 12 * count)
  for (let i = 0; i < points.length; i += 6) {
    const x = points[i] / 10, y = points[i + 1] / 10, z = points[i + 2] / 10
    const dx = anterior(x, y, z, cover), dz = lateral(y, z)
    if (!dx && !dz) continue
    points[i] += Math.round(10 * dx)
    points[i + 2] += Math.round(10 * dz)

    // Inverse transpose of the local Jacobian [a b c; 0 1 0; 0 d e].
    // Central differences span one mm, before vertex quantisation.
    const a = 1 + anterior(x + .5, y, z, cover) - anterior(x - .5, y, z, cover)
    const b = anterior(x, y + .5, z, cover) - anterior(x, y - .5, z, cover)
    const c = anterior(x, y, z + .5, cover) - anterior(x, y, z - .5, cover)
    const d = lateral(y + .5, z) - lateral(y - .5, z)
    const e = 1 + lateral(y, z + .5) - lateral(y, z - .5)
    const k = 2 * i + 8
    const nx = normals[k] / a
    const nz = (normals[k + 2] - c * nx) / e
    const ny = normals[k + 1] - b * nx - d * nz
    const scale = 127 / (Math.hypot(nx, ny, nz) || 1)
    normals[k] = Math.round(nx * scale)
    normals[k + 1] = Math.round(ny * scale)
    normals[k + 2] = Math.round(nz * scale)
  }
  return data
}
