// The world relief of the #moglob globe: heights the globe draws where no
// DEM tile is loaded (levels under the world-base pyramid, and all of the
// Earth outside the testbeds). Int16 metres above the geoid, 1024 x 512,
// row 0 at 90 N, column 0 at 180 W, the sea at 0; 4 x 4 box means of Moglob's
// ETOPO 2022 world texture (NOAA NCEI, public domain), made by
// scripts/build-world-relief.py. docs/globe-frame-20261214.md
export const WORLD_RELIEF = 'terrain/world-relief-1024x512.bin'
export const RELIEF_CREDIT = 'World relief: ETOPO 2022 (NOAA NCEI, public domain).'

/** (lon, lat) -> metres above the geoid, bilinear between cell centres (wraps in longitude). */
export function reliefSampler(bytes, width = 1024, height = 512) {
  const h = new Int16Array(bytes.buffer ?? bytes, bytes.byteOffset ?? 0, width * height)
  const at = (x, y) => h[y * width + x]
  return (lon, lat) => {
    const fx = ((((lon + 180) / 360) * width - 0.5) % width + width) % width
    const fy = Math.max(0, Math.min(height - 1.000001, ((90 - lat) / 180) * height - 0.5))
    const x0 = Math.floor(fx),
      y0 = Math.floor(fy),
      u = fx - x0,
      v = fy - y0,
      x1 = (x0 + 1) % width
    return (at(x0, y0) * (1 - u) + at(x1, y0) * u) * (1 - v) + (at(x0, y0 + 1) * (1 - u) + at(x1, y0 + 1) * u) * v
  }
}
