// Magpie interop: xyz, orientation (xyzw), three standard deviations, sRGB + alpha.
export const FLOATS_PER_SPLAT = 14
export const MAX_SPLATS = 1024 * 1024

function sampledBuffer(count, stride) {
  if (!Number.isInteger(stride) || stride < 1) throw new RangeError('Invalid splat stride')
  const size = Math.ceil(count / stride)
  if (!size || size > MAX_SPLATS) throw new RangeError('Invalid splat count, consider increasing stride')
  return new Float32Array(size * FLOATS_PER_SPLAT)
}

// The common 32-byte .splat interchange format stores unsigned normalized
// colours and signed biased quaternion bytes, scalar component first.
export function decodeSplat(buffer, { stride = 1 } = {}) {
  if (buffer.byteLength % 32) throw new Error('Incomplete .splat record')
  const source = new DataView(buffer)
  const result = sampledBuffer(buffer.byteLength / 32, stride)
  for (let p = 0, o = 0; p < buffer.byteLength; p += stride * 32, o += 14) {
    for (let i = 0; i < 3; i++) {
      result[o + i] = source.getFloat32(p + i * 4, true)
      result[o + 7 + i] = source.getFloat32(p + 12 + i * 4, true) * Math.sqrt(stride)
    }
    for (let i = 0; i < 4; i++) {
      result[o + 3 + i] = source.getUint8(p + 28 + ((i + 1) % 4)) / 128 - 1
      result[o + 10 + i] = source.getUint8(p + 24 + i) / 255
    }
  }
  return result
}

// SuperSplat compressed PLY as used by the Magpie dbdb stamps. Preserve
// authored coordinates so different stamps can share a frame of reference.
export function decodeCompressedPly(
  buffer,
  { stride = 1, maxScale = Infinity, maxAspect = Infinity } = {},
) {
  if (!(maxScale > 0 && maxAspect >= 1)) throw new RangeError('Invalid splat scale or aspect cap')
  const header = new TextDecoder('latin1').decode(
    new Uint8Array(buffer, 0, Math.min(65536, buffer.byteLength)),
  )
  const body = /^end_header\r?\n/m.exec(header)
  const lines = header
    .slice(0, body?.index)
    .split(/\r?\n/)
    .filter((line) => !line.startsWith('comment ') && line.trim())
  const chunks = Number(lines[2]?.match(/^element chunk (\d+)$/)?.[1])
  const count = Number(lines[21]?.match(/^element vertex (\d+)$/)?.[1])
  const fields = ['x y z', 'scale_x scale_y scale_z', 'r g b'].flatMap((group) =>
    ['min', 'max'].flatMap((side) =>
      group.split(' ').map((key) => 'property float ' + side + '_' + key),
    ),
  )
  const words = ['position', 'rotation', 'scale', 'color'].map((key) => 'property uint packed_' + key)
  if (
    !body ||
    lines[0] !== 'ply' ||
    lines[1] !== 'format binary_little_endian 1.0' ||
    !count ||
    Math.ceil(count / 256) !== chunks ||
    !fields.every((field, i) => lines[i + 3] === field) ||
    !words.every((word, i) => lines[i + 22] === word) ||
    lines[26]?.startsWith('property')
  ) {
    throw new Error(
      'Expected a SuperSplat compressed PLY with 18 float chunk fields and 4 packed vertex fields',
    )
  }
  const start = body.index + body[0].length
  const vertexStart = start + 72 * chunks
  if (vertexStart + 16 * count > buffer.byteLength) throw new Error('Truncated compressed PLY')
  const view = new DataView(buffer)
  const output = sampledBuffer(count, stride)
  const ranges = new Float32Array(18)
  let chunk = -1
  for (let i = 0, o = 0; i < count; i += stride, o += 14) {
    if (chunk !== i >>> 8) {
      chunk = i >>> 8
      for (let j = 0; j < 18; j++) ranges[j] = view.getFloat32(start + 72 * chunk + 4 * j, true)
    }
    const offset = vertexStart + 16 * i
    const position = view.getUint32(offset, true)
    const rotation = view.getUint32(offset + 4, true)
    const scale = view.getUint32(offset + 8, true)
    const rgba = view.getUint32(offset + 12, true)
    for (let k = 0; k < 3; k++) {
      const bits = k === 0 ? 21 : k === 1 ? 11 : 0
      const mask = k === 1 ? 1023 : 2047
      output[o + k] = interpolate(ranges, k, ((position >>> bits) & mask) / mask)
      output[o + 7 + k] =
        Math.exp(interpolate(ranges, k + 6, ((scale >>> bits) & mask) / mask)) * Math.sqrt(stride)
      output[o + 10 + k] = interpolate(ranges, k + 12, ((rgba >>> (24 - k * 8)) & 255) / 255)
    }
    if (maxAspect < Infinity || maxScale < Infinity) {
      const shortest = Math.min(output[o + 7], output[o + 8], output[o + 9])
      const cap = Math.min(maxScale, Math.max(shortest, 1e-4) * maxAspect)
      for (let k = 7; k < 10; k++) output[o + k] = Math.min(cap, output[o + k])
    }
    output[o + 13] = (rgba & 255) / 255
    const omitted = rotation >>> 30
    let square = 0
    for (let k = 0, shift = 20; k < 4; k++) {
      if (k === omitted) continue
      const value = (((rotation >>> shift) & 1023) / 1023 - 0.5) * Math.SQRT2
      output[o + 3 + k] = value
      square += value * value
      shift -= 10
    }
    output[o + 3 + omitted] = Math.sqrt(Math.max(0, 1 - square))
  }
  return output
}

function interpolate(ranges, offset, t) {
  return ranges[offset] + t * (ranges[offset + 3] - ranges[offset])
}

// splat-transform's uncompressed CSV, as used by Magpie's organic stamps.
// Keep the source coordinate frame and only the DC band of the radiance.
export function decodeSplatCsv(text, { stride = 1 } = {}) {
  const lines = text.trim().split(/\r?\n/)
  const header = lines
    .shift()
    .split(',')
    .map((s) => s.trim())
  const fields =
    'x y z rot_1 rot_2 rot_3 rot_0 scale_0 scale_1 scale_2 f_dc_0 f_dc_1 f_dc_2 opacity'.split(' ')
  const columns = fields.map((name) => {
    const i = header.indexOf(name)
    if (i < 0) throw new Error('Missing 3DGS column ' + name)
    return i
  })
  const data = sampledBuffer(lines.length, stride)
  for (let i = 0, p = 0; i < lines.length; i += stride, p += 14) {
    const row = lines[i].split(',')
    for (let k = 0; k < 14; k++) {
      const raw = row[columns[k]]?.trim()
      const v = raw ? Number(raw) : NaN
      if (!Number.isFinite(v)) throw new Error('Invalid 3DGS value on line ' + (i + 2))
      data[p + k] =
        k < 7
          ? v
          : k < 10
            ? Math.exp(v) * Math.sqrt(stride)
            : k < 13
              ? Math.max(0, Math.min(1, 0.5 + 0.28209479177387814 * v))
              : 1 / (1 + Math.exp(-v))
      if (!Number.isFinite(data[p + k])) throw new Error('3DGS value out of range')
    }
  }
  return data
}

// .splat is a compact, self-contained exchange format. Quantization happens
// only on export. Coordinates and the standard deviations stay float32.
export function encodeSplat(data) {
  if (!data.length || data.length % 14 || data.length / 14 > MAX_SPLATS || !data.every(Number.isFinite))
    throw new Error('Expected 14 finite values per splat')
  const output = new ArrayBuffer((data.length / 14) * 32)
  const view = new DataView(output)
  const byte = (n) => Math.min(255, Math.max(0, Math.round(n)))
  for (let i = 0, p = 0; i < data.length; i += 14, p += 32) {
    const norm = Math.hypot(data[i + 3], data[i + 4], data[i + 5], data[i + 6])
    for (let k = 0; k < 3; k++) {
      if (data[i + 7 + k] < 0) throw new Error('Negative standard deviation')
      view.setFloat32(p + k * 4, data[i + k], true)
      view.setFloat32(p + 12 + k * 4, data[i + 7 + k], true)
    }
    for (let k = 0; k < 4; k++) {
      view.setUint8(p + 24 + k, byte(data[i + 10 + k] * 255))
      const q = norm ? data[i + 3 + ((k + 3) % 4)] / norm : Number(k === 0)
      view.setUint8(p + 28 + k, byte(128 + 128 * q))
    }
  }
  return output
}
