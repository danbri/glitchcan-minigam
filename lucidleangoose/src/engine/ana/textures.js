// Pictures and tables as WebGPU textures with smaller levels.
const USE = () => GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT
const levels = (w, h) => Math.floor(Math.log2(Math.max(w, h))) + 1

/** Pictures (ImageBitmap) as the layers of one texture. A canvas makes the smaller levels, one time at the start. size: width and height of each layer. */
export function pictures(device, list, { srgb = false, size = [list[0].width, list[0].height], array = list.length > 1, label } = {}) {
  const [w, h] = size, mipLevelCount = levels(w, h), texture = device.createTexture({ label, size: [w, h, list.length], mipLevelCount, format: srgb ? 'rgba8unorm-srgb' : 'rgba8unorm', usage: USE() })
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d')
  list.forEach((source, z) => {
    for (let mipLevel = 0; mipLevel < mipLevelCount; mipLevel++) {
      const a = Math.max(1, w >> mipLevel), b = Math.max(1, h >> mipLevel)
      canvas.width = a; canvas.height = b; pen.imageSmoothingQuality = 'high'; pen.drawImage(source, 0, 0, a, b)
      device.queue.copyExternalImageToTexture({ source: canvas }, { texture, mipLevel, origin: [0, 0, z] }, [a, b])
    }
  })
  canvas.width = canvas.height = 0
  return texture.createView({ dimension: array ? '2d-array' : '2d' })
}
/** Four bytes for each point (slopes and depth, no colour), with smaller levels. */
export function bytes(device, { data, size }, label) {
  const mipLevelCount = levels(size, size), texture = device.createTexture({ label, size: [size, size], mipLevelCount, format: 'rgba8unorm', usage: USE() })
  let d = data, n = size
  for (let mipLevel = 0; mipLevel < mipLevelCount; mipLevel++) {
    device.queue.writeTexture({ texture, mipLevel }, d, { bytesPerRow: 4 * n }, [n, n])
    if (n === 1) break
    const m = n >> 1, e = new Uint8Array(4 * m * m)
    for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) for (let k = 0; k < 4; k++) { const o = 4 * (2 * y * n + 2 * x) + k; e[4 * (y * m + x) + k] = (d[o] + d[o + 4] + d[o + 4 * n] + d[o + 4 * n + 4] + 2) >> 2 }
    d = e; n = m
  }
  return texture.createView()
}
/** A table of half floats that a sampler can read. half: function from number to half float. */
export function table(device, { data, width, height }, half, label) {
  const texture = device.createTexture({ label, size: [width, height], format: 'rgba16float', usage: USE() })
  device.queue.writeTexture({ texture }, Uint16Array.from(data, half), { bytesPerRow: 8 * width }, [width, height])
  return texture.createView()
}
