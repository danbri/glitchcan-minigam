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

// Lateral displacement. Keep the hip sockets and the three joint axes
// in place. Leave clearance around the six muscle routes, including the
// medial attachment of the psoas and the lateral attachment on the femur.
function lateral(y, z) {
  const r = Math.abs(z)
  let shift = 0
  if (y < 735) {
    // Pull in the medial calf and distal thigh, tapering to the knee.
    shift += 4 * band(y, 90, 230, 275, 355) * band(r, 0, 33, 36, 68)
    shift += 4 * band(y, 470, 560, 610, 735) * band(r, 0, 27, 40, 82)
    shift -= 5 * band(y, 475, 560, 590, 700) * rise(122, 165, r)
  }
  if (y > 620) {
    // Flare the outer thigh into the greater trochanter. Open the pubic
    // arch below the socket. Broaden the iliac wings above it.
    shift += 10 * band(y, 620, 838, 900, 1040) * band(r, 126, 174, 177, 244)
    shift += 4 * band(y, 745, 792, 807, 855) * band(r, 0, 28, 36, 70)
    shift += 16 * band(y, 895, 969, 985, 1110) * band(r, 74, 155, 158, 234)
  }
  if (y > 700) {
    // Taper the abdominal wall and lower ribs. Set the shoulder girdle
    // inward together with the arms, easing the shift towards the wrists.
    const trunk = band(r, 50, 144, 149, 221)
    shift -= 12 * band(y, 990, 1130, 1320, 1485) * trunk
    shift -= 23 * band(y, 1020, 1330, 1420, 1510) * rise(134, 222, r)
    shift -= 17 * band(y, 700, 850, 1030, 1320) * rise(185, 305, r)
  }
  return Math.sign(z) * shift
}

// Anterior displacement only outside the skeletal envelope. Shape muscle
// bellies in profile without changing a bone, joint seat or force anchor.
function anterior(x, y, z) {
  const r = Math.abs(z)
  if (y < 430) return 6 * band(y, 95, 235, 275, 385) * rise(35, 76, -x)
  if (y < 790) {
    return band(y, 455, 565, 635, 790) * (3 * rise(30, 63, -x) - 6 * rise(42, 80, x))
         * (1 - rise(172, 210, r))
  }
  const gluteal = 5 * band(y, 790, 865, 918, 990) * rise(55, 82, r) * rise(78, 103, -x)
  const abdomen = 7 * band(y, 865, 1015, 1050, 1160) * rise(75, 137, x)
  const arm = band(y, 1150, 1225, 1350, 1400) * rise(150, 192, r)
            * (5 * rise(36, 66, -x) - 4 * rise(19, 47, x))
  return arm - gluteal - abdomen
}

// Copy the complete version-1 buffer. xyz in 0.1 mm, tag, snorm8 normal
// and baked occlusion. Keep the original available for instant comparison.
export function applyHeathForm(arrayBuffer, form = 'M') {
  if (form !== 'M' && form !== 'F') throw RangeError('Unknown Heath form')
  const [version, count, indices] = new Uint32Array(arrayBuffer, 0, 4)
  if (version !== 1 || 16 + 12 * count + 4 * indices !== arrayBuffer.byteLength)
    throw RangeError('Unexpected anatomy data')
  const data = arrayBuffer.slice(0)
  if (form === 'M') return data

  const points = new Int16Array(data, 16, 6 * count)
  const normals = new Int8Array(data, 16, 12 * count)
  for (let i = 0; i < points.length; i += 6) {
    const x = points[i] / 10, y = points[i + 1] / 10, z = points[i + 2] / 10
    const dx = anterior(x, y, z), dz = lateral(y, z)
    if (!dx && !dz) continue
    points[i] += Math.round(10 * dx)
    points[i + 2] += Math.round(10 * dz)

    // Inverse transpose of the local Jacobian [a b c; 0 1 0; 0 d e].
    // Central differences span one mm, before vertex quantisation.
    const a = 1 + anterior(x + .5, y, z) - anterior(x - .5, y, z)
    const b = anterior(x, y + .5, z) - anterior(x, y - .5, z)
    const c = anterior(x, y, z + .5) - anterior(x, y, z - .5)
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
