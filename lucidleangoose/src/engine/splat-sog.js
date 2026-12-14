// Magpie DBDB's SOG v2 garden uses five lossless WebP planes. This
// decoder expands only the DC band into Lucid Goose's 14-float records.
import { unzipSync } from 'three/addons/libs/fflate.module.js'
import { MAX_SPLATS } from './splat-formats.js'

function validate(meta) {
  if (meta?.version !== 2 || !Number.isInteger(meta.count) || meta.count < 1 || meta.count > 8388608)
    throw Error('Expected a SOG v2 scene with at most 8,388,608 records')
  for (const a of [meta.means?.mins, meta.means?.maxs])
    if (!Array.isArray(a) || a.length !== 3 || !a.every(Number.isFinite))
      throw Error('Invalid SOG bounds')
  for (const code of [meta.scales?.codebook, meta.sh0?.codebook])
    if (!Array.isArray(code) || code.length !== 256 || !code.every(Number.isFinite))
      throw Error('Invalid SOG codebook')
}

export function decodeSogPlanes(meta, planes, { stride = 1 } = {}) {
  validate(meta)
  if (!Number.isInteger(stride) || stride < 1 || Math.ceil(meta.count / stride) > MAX_SPLATS)
    throw Error('Increase the SOG sampling stride')
  const { means, scales, sh0, count } = meta
  const { lo, hi, rot, scale, color } = planes
  for (const plane of [lo, hi, rot, scale, color])
    if (!ArrayBuffer.isView(plane) || plane.BYTES_PER_ELEMENT !== 1 || plane.length < 4 * count)
      throw Error('Truncated SOG texture')
  const data = new Float32Array(Math.ceil(count / stride) * 14)
  for (let i = 0, p = 0; i < count * 4; i += stride * 4, p += 14) {
    // Low two bits of the 252–255 tag select the omitted component in WXYZ order.
    const missing = rot[i + 3] - 252
    if (missing < 0 || missing > 3) throw Error('Invalid SOG quaternion tag')
    let remain = 1,
      channel = 0
    for (let k = 0; k < 4; k++) {
      if (k === missing) continue
      const value = (rot[i + channel++] / 255 - 0.5) * Math.SQRT2
      data[p + 3 + ((k + 3) % 4)] = value
      remain -= value * value
    }
    data[p + 3 + ((missing + 3) % 4)] = Math.sqrt(Math.max(0, remain))
    for (let k = 0; k < 3; k++) {
      const f = (lo[i + k] + 256 * hi[i + k]) / 65535
      const signed = means.mins[k] * (1 - f) + means.maxs[k] * f
      data[p + k] = Math.sign(signed) * Math.expm1(Math.abs(signed))
      data[p + 7 + k] = Math.exp(scales.codebook[scale[i + k]]) * Math.sqrt(stride)
      data[p + 10 + k] = Math.min(1, Math.max(0, 0.5 + 0.28209479177387814 * sh0.codebook[color[i + k]]))
    }
    data[p + 13] = color[i + 3] / 255
  }
  if (!data.every(Number.isFinite)) throw Error('SOG value out of range')
  return data
}

async function webp(bytes) {
  // WebCodecs preserves the quaternion tag and unassociated colour bytes.
  if (typeof ImageDecoder !== 'undefined' && (await ImageDecoder.isTypeSupported('image/webp'))) {
    const decoder = new ImageDecoder({ type: 'image/webp', data: bytes, colorSpaceConversion: 'none' })
    try {
      const { image } = await decoder.decode()
      try {
        const n = image.codedWidth * image.codedHeight
        if (n > 10_000_000) throw Error('Oversized SOG texture')
        const rgba = new Uint8Array(n * 4)
        await image.copyTo(rgba, { format: 'RGBA' })
        return rgba
      } finally {
        image.close()
      }
    } finally {
      decoder.close()
    }
  }
  // Canvas readback on browsers without ImageDecoder can round the lowest
  // colour bits on translucent splats. Geometry and widths are opaque.
  const image = await createImageBitmap(new Blob([bytes], { type: 'image/webp' }), {
    colorSpaceConversion: 'none',
    premultiplyAlpha: 'none',
  })
  try {
    if (image.width * image.height > 10_000_000) throw Error('Oversized SOG texture')
    const canvas = new OffscreenCanvas(image.width, image.height)
    const ctx = canvas.getContext('2d')
    ctx.drawImage(image, 0, 0)
    return ctx.getImageData(0, 0, image.width, image.height).data
  } finally {
    image.close()
  }
}

// Accept the single ZIP-based .sog container or the file list from a
// multi-select of DBDB's meta.json and WebP planes. Never resolve remote URLs.
export async function decodeSog(input, { stride, maxCount = MAX_SPLATS, readPixels = webp } = {}) {
  const files = new Map()
  if (input instanceof ArrayBuffer) {
    if (input.byteLength < 22) throw Error('Truncated SOG container')
    let size = 0
    const entries = unzipSync(new Uint8Array(input), {
      filter: (entry) => {
        if (!/^(meta\.json|[A-Za-z0-9_.-]+\.webp)$/.test(entry.name)) return false
        size += Math.max(entry.size, entry.originalSize)
        if (size > 96 * 1024 * 1024) throw Error('SOG archive exceeds 96 MiB')
        return true
      },
    })
    for (const [key, value] of Object.entries(entries)) files.set(key, value)
  } else {
    for (const file of input) files.set(file.name, file)
  }
  async function read(name) {
    const f = files.get(name)
    if (!f) throw Error('Missing SOG file ' + name)
    return f instanceof Uint8Array ? f : new Uint8Array(await f.arrayBuffer())
  }
  const meta = JSON.parse(new TextDecoder().decode(await read('meta.json')))
  validate(meta)
  if (!Number.isInteger(maxCount) || maxCount < 1) throw Error('Invalid SOG point budget')
  const planes = {}
  for (const [key, field, j] of [
    ['lo', 'means', 0],
    ['hi', 'means', 1],
    ['scale', 'scales', 0],
    ['rot', 'quats', 0],
    ['color', 'sh0', 0],
  ]) {
    planes[key] = await readPixels(await read(meta[field]?.files?.[j]))
  }
  return decodeSogPlanes(meta, planes, { stride: stride ?? Math.ceil(meta.count / maxCount) })
}
