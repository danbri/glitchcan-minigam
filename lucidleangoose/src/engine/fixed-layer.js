// Static RGB + reversed depth. A layer belongs to one camera and one device.
// Only a fresh render can seed the cache. Never splat a previous splat.
import { liveCapacity, liveSamples } from './world-samples.js'

export function closeView(base, frame, maxShift) {
  const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]))
  return (
    distance(base.eye, frame.eye) <= maxShift &&
    ['rt', 'up', 'fw'].every((k) => distance(base[k], frame[k]) <= 0.025)
  )
}

export function fixedLayer(device, format, { maxShift = 0 } = {}) {
  let color, depth, base, samples, recorded, last
  const T = GPUTextureUsage
  const usage = T.COPY_DST | T.COPY_SRC | T.TEXTURE_BINDING
  const stats = {
    hits: 0,
    builds: 0,
    bytes: 0,
    splats: 0,
    records: 0,
    replays: 0,
    worldBytes: 0,
    pending: false,
  }
  function invalidate() {
    base = last = null
    recorded = stats.pending = false
    stats.splats = 0
  }
  function release() {
    invalidate()
    samples?.release()
    depth?.destroy()
    color?.destroy()
    samples = color = depth = null
    stats.bytes = stats.worldBytes = 0
  }
  function copy(encoder, c, z, outC, outZ) {
    const size = [c.width, c.height]
    encoder.copyTextureToTexture({ texture: c }, { texture: outC }, size)
    encoder.copyTextureToTexture({ texture: z }, { texture: outZ }, size)
  }
  return {
    stats,
    release,
    invalidate,
    draw(cmd, frame, c, z, revision, build, allowPan = true) {
      const { width, height } = c
      const {
        eye,
        rt,
        up,
        fw,
        f,
        lens = [height / (width * f), 1 / f, 0, 0],
        depth: range = [0, 0.018],
      } = frame
      const id = [width, height, ...lens, ...range, revision].join('/')
      const key = [...eye, ...rt, ...up, ...fw].join('/')
      const repeat = key === last
      last = key
      stats.pending = false
      if (id === base?.id) {
        if (key === base.key) {
          copy(cmd, color, depth, c, z)
          stats.hits++
          return
        }
        if (
          allowPan &&
          !repeat &&
          maxShift > 0 &&
          base.age < 8 &&
          stats.splats &&
          closeView(base, frame, maxShift)
        ) {
          // No allocation or compute for a stationary camera. Capture once
          // from the exact textures on first motion, reuse for the whole pan.
          samples ??= liveSamples(device, color, depth)
          stats.worldBytes = samples.bytes
          if (!recorded) {
            samples.record(cmd, base)
            stats.records++
            recorded = true
          }
          samples.draw(cmd, { ...frame, lens, depth: range }, base.eye, c, z)
          base.age++
          stats.replays++
          stats.pending = true
          return
        }
      }
      build()
      if (width !== color?.width || height !== color?.height) {
        release()
        const bytes = width * height * (format === 'rgba16float' ? 12 : 8)
        if (bytes > 32 * 1024 * 1024) return
        const size = [width, height]
        color = device.createTexture({ size, format, usage })
        depth = device.createTexture({ size, format: 'depth32float', usage })
        stats.bytes = bytes
      }
      copy(cmd, c, z, color, depth)
      base = {
        id,
        key,
        age: 0,
        eye: [...eye],
        rt: [...rt],
        up: [...up],
        fw: [...fw],
        lens: [...lens],
        depth: [...range],
      }
      recorded = false
      stats.splats = maxShift > 0 && width * height <= liveCapacity ? width * height : 0
      stats.builds++
    },
  }
}
