// Cache only the static part of a view. Restore both attachments before
// drawing live geometry so it can pass behind a post or a basket rim.
// A held frame, a live layer and a persistent world sample have different
// lifetimes. Never capture the water or actors into this layer.
export function fixedLayer(device, format) {
  let color, depth, key
  const usage = GPUTextureUsage.COPY_DST | GPUTextureUsage.COPY_SRC
  const stats = { hits: 0, builds: 0, bytes: 0 }
  function release() {
    depth?.destroy()
    color?.destroy()
    color = depth = key = null
    stats.bytes = 0
  }
  function copy(encoder, c, z, outC, outZ) {
    const size = [c.width, c.height]
    encoder.copyTextureToTexture({ texture: c }, { texture: outC }, size)
    encoder.copyTextureToTexture({ texture: z }, { texture: outZ }, size)
  }
  return {
    stats,
    release,
    draw(cmd, frame, c, z, revision, build) {
      const shape = [
        c.width,
        c.height,
        frame.f,
        ...frame.eye,
        ...frame.rt,
        ...frame.up,
        ...frame.fw,
        revision,
      ].join('/')
      if (shape === key) {
        copy(cmd, color, depth, c, z)
        stats.hits++
        return
      }
      build()
      const size = [c.width, c.height]
      if (c.width !== color?.width || c.height !== color?.height) {
        release()
        const bytes = c.width * c.height * (format === 'rgba16float' ? 12 : 8)
        if (bytes > 32 * 1024 * 1024) return
        color = device.createTexture({ size, format, usage })
        depth = device.createTexture({ size, format: 'depth32float', usage })
        stats.bytes = bytes
      }
      copy(cmd, c, z, color, depth)
      key = shape
      stats.builds++
    },
  }
}
