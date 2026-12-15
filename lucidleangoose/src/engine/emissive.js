// Emitters as light: windows, lanterns, stall lamps, neon, signs, lamp lenses, beacons, embers. Each kind has a
// luminance (cd/m², "nits") when fully on and a level by time of day (Drift City's: more lights on at night).
// The exposure model turns nits into the scene's linear light: exposure = the engine's linear value of a sunlit
// white now (from the world's own key and sky light) over that white's luminance in nits now (the body's daylight,
// never under the luminance of a lit city street, to which an eye or a camera stays adapted at night). So a lamp
// is faint by day and bright at night, without a separate look for each, and the finish's glow and tone curve see
// real ratios. Pure: no DOM, no GPU. Design: docs/compositor-20261215.md, section 14.
//
// Titan's light is Drift City's fiction, not the real moon's: its noon white is 600 cd/m² ("Amber day"; real Titan
// noon light is about 1/10 to 1/20 of that), chosen so that Drift's emitters keep Drift's ratio to its lit surfaces
// by day (scene.wgsl lightSurf: col = alb (sun + amb) + emi; a stall lamp is half a sunlit white). At other times
// a Titan white is 600 cd/m² times its engine value over the engine's noon white (the world gives it: dayWhite), so
// the camera keeps its exposure until the city's floor.

const clamp01 = (x) => Math.min(1, Math.max(0, x))
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

/**
 * Emitter kinds. nits: luminance fully on (typical values, not measurements of one product). drift: Drift City's
 * level as a + b W, W its window level (main.js looks: day 0.35, dusk 0.95, night 1.35); the level here is that
 * over its night value, so 1 at night. Sources: Drift's scene.wgsl materials named in `from`.
 */
export const EMITTERS = Object.freeze({
  // a lit room seen through a window (interior 100 to 400 cd/m²); Drift's lit window bands (material 41: 0.9 W)
  window: { nits: 300, drift: [0, 0.9], from: 'scene.wgsl material 41' },
  // a paper lantern on a string (a bulb behind paper: 500 to 2,000); Drift's red lanterns (material 43: 0.3 + 1.8 W)
  lantern: { nits: 800, drift: [0.3, 1.8], from: 'scene.wgsl material 43' },
  // the lamp under a stall's awning (Drift's market, material 23: 0.4 + 2 W)
  'stall-lamp': { nits: 900, drift: [0.4, 2], from: 'scene.wgsl material 23' },
  // the glowing strip along a stall's counter (material 21: 0.25 (0.3 + W))
  counter: { nits: 120, drift: [0.075, 0.25], from: 'scene.wgsl material 21' },
  // neon tube lettering (1,000 to 3,000); Drift's shop names (facadeFx: 2.2 (0.25 + W))
  neon: { nits: 1000, drift: [0.55, 2.2], from: 'scene.wgsl facadeFx shop name' },
  // a lit shop window with goods (facadeFx: 0.9 (0.3 + 0.7 W))
  shop: { nits: 260, drift: [0.27, 0.63], from: 'scene.wgsl facadeFx shop window' },
  // an LED strip of scrolling code under a crown (facadeFx: 1.8 (0.3 + W))
  strip: { nits: 800, drift: [0.54, 1.8], from: 'scene.wgsl facadeFx LED strip' },
  // a backlit poster or screen (300 to 800; facadeFx billboard: 0.35 + 0.9 W)
  poster: { nits: 400, drift: [0.35, 0.9], from: 'scene.wgsl facadeFx billboard' },
  // a red obstruction beacon on a mast (material 41 crown: 3 (0.4 + 0.6 W))
  beacon: { nits: 1000, drift: [1.2, 1.8], from: 'scene.wgsl material 41 crown light' },
  // lamp light pooled on paving (a reflected luminance, not a source: Drift's road lamp pools, zoneLamp 0.16 W)
  pool: { nits: 55, drift: [0, 0.16], from: 'scene.wgsl road lamp pools' },
  // a vehicle's lamp lens seen from the side and behind (vehicles.js lampLevel: 0.38 + 1.25 glow)
  'vehicle-lamp': { nits: 3000, glow: [0.38, 1.25], from: 'vehicles.js lampLevel' },
  // a street or work lamp's lens (sodium or LED luminaire, 5,000 to 50,000 seen off-axis)
  lamp: { nits: 8000, glow: [0.2, 1], from: 'street lighting luminaires' },
  // embers and sparks (glowing coal and sparks at 1,300 to 1,800 K)
  ember: { nits: 20000, glow: [1, 0], from: 'blackbody coal' },
  // lava in a pool or a vent, glowing through a thin dark crust (about 1,000 to 1,100 degrees C; typical, not a
  // measurement of one flow)
  lava: { nits: 4000, glow: [1, 0], from: 'incandescent basaltic lava under a crust' },
})

/**
 * The luminance an eye or a camera inside a lava-lit cave is adapted to (cd/m²): metered on the lava, as a camera
 * exposes a lava scene, so the pool stays orange (3.2 times a white) and the rock it lights stays visible. A cave
 * has no daylight, so this does not change with the time of day. A choice of look, not a measurement.
 */
export const CAVE_NITS = 1250

/** The linear radiance of an emitter kind (fully on) for an eye adapted to a cave (CAVE_NITS). */
export function caveRadiance(kind) {
  const e = EMITTERS[kind]
  if (!e) throw new RangeError('Unknown emitter kind ' + kind)
  return (e.nits * emitterLevel(kind, -1)) / CAVE_NITS
}

/** Drift's window level W from the sine of the sun's elevation (gpu-facade.js ldnDrift: day 0.35, night 1.35). */
export function windowLevel(sunUp) {
  return 1.35 - smooth(-0.06, 0.22, sunUp)
}

/** The level of a kind (0..1 of fully on) at a sun elevation (sine). */
export function emitterLevel(kind, sunUp) {
  const e = EMITTERS[kind]
  if (!e) return 1
  if (e.drift) {
    const [a, b] = e.drift
    return (a + b * windowLevel(sunUp)) / (a + b * 1.35)
  }
  const [a, b] = e.glow
  const g = 1 - smooth(-0.1, 0.05, sunUp) // sun-sky.js nightGlow
  return (a + b * g) / (a + b)
}

// A sunlit white (albedo 0.8) in cd/m² against the sun's elevation in degrees: clear-sky illuminance (direct and sky)
// from civil twilight to a high sun (about 0.03 lux at -12°, 3 lux at -6°, 400 lux at 0°, 15,000 lux at 10°,
// 95,000 lux at 60°). Interpolated in log.
const EARTH_WHITE = [
  [-12, 0.01],
  [-6, 0.9],
  [-3, 12],
  [0, 110],
  [5, 1500],
  [10, 3800],
  [20, 8800],
  [30, 15000],
  [45, 21000],
  [60, 24000],
  [90, 28000],
]
/** Titan (Drift's fiction): a sunlit white at noon, cd/m². */
export const TITAN_DAY_NITS = 600
/** The luminance of a lit city street (EN 13201 road classes M1 to M3: 1 to 2 cd/m²): the eye's floor at night. */
export const CITY_FLOOR_NITS = 2

/**
 * A sunlit white's luminance (cd/m²) on a body at a sun elevation (sine). Titan: from the engine's own light
 * (white, dayWhite: whiteLinear() now and at noon), at TITAN_DAY_NITS at noon.
 */
export function whiteNits(body, sunUp, { white = 1, dayWhite = 1 } = {}) {
  if (body === 'titan') return Math.max(CITY_FLOOR_NITS, (TITAN_DAY_NITS * white) / Math.max(dayWhite, 1e-6))
  const deg = (Math.asin(Math.max(-1, Math.min(1, sunUp))) * 180) / Math.PI
  const T = EARTH_WHITE
  let nits = T[0][1]
  if (deg >= T[T.length - 1][0]) nits = T[T.length - 1][1]
  else
    for (let i = 1; i < T.length; i++)
      if (deg < T[i][0]) {
        const t = (deg - T[i - 1][0]) / (T[i][0] - T[i - 1][0])
        nits = Math.exp(Math.log(T[i - 1][1]) + Math.max(0, t) * (Math.log(T[i][1]) - Math.log(T[i - 1][1])))
        break
      }
  return Math.max(CITY_FLOOR_NITS, nits)
}

const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
/**
 * The engine's linear value of a white (albedo 0.8) lit by the world's key light, facing it, and its sky light
 * (gpu-mesh.js litMesh: (hemi + key n.l) / pi). key, up, down: linear colours; instant: a globe world at an
 * instant, whose light follows the sun at the point (litMesh's terms).
 */
export function whiteLinear({ key, up, down, sunUp = 1, instant = false }) {
  let k = lum(key),
    s = 0.5 * (lum(up) + lum(down))
  if (instant) {
    k *= smooth(-0.035, 0.07, sunUp)
    s *= 0.048 + 0.952 * smooth(-0.21, 0.05, sunUp)
  }
  return (0.8 * (k + s)) / Math.PI
}

/**
 * Linear light per cd/m²: the exposure that maps a sunlit white's nits to its engine value. The camera adapts as
 * the light falls, but never past the city floor: at most nightWhite / CITY_FLOOR_NITS, nightWhite the engine's
 * white under the world's deepest night light (whiteLinear with sunUp -1). Without it the exposure would rise and
 * fall again through twilight wherever the engine's light falls slower than the sky's (Earth from 0 to -6 degrees).
 */
export function exposureOf({ body = 'earth', sunUp = 1, white, dayWhite = white, nightWhite = null }) {
  const e = white / whiteNits(body, sunUp, { white, dayWhite })
  return nightWhite == null ? e : Math.min(e, Math.max(nightWhite, 1e-9) / CITY_FLOOR_NITS)
}

/**
 * The linear radiance of an emitter kind fully at its level now: nits x level x exposure. ctx: { body, sunUp,
 * white, dayWhite, nightWhite } (whiteLinear() now, at noon (Titan) and in the deepest night). Multiply by the emitter's colour (linear, its brightest channel 1).
 */
export function emitterRadiance(kind, ctx) {
  const e = EMITTERS[kind]
  if (!e) throw new RangeError('Unknown emitter kind ' + kind)
  return e.nits * emitterLevel(kind, ctx.sunUp ?? 1) * exposureOf(ctx)
}

/** All kinds at once (a frame's table for the mesh pass): { kind: radiance }. */
export function emitterTable(ctx, out = {}) {
  for (const k in EMITTERS) out[k] = emitterRadiance(k, ctx)
  return out
}

/** The exposure context of the last emitterFrame (body, sunUp, white, dayWhite, nightWhite). */
export const emitterContext = { body: 'earth', sunUp: 1, white: 1, dayWhite: 1, nightWhite: null }
const lightRGB = { key: [0, 0, 0], up: [0, 0, 0], down: [0, 0, 0], sunUp: 1, instant: false }
const rgbOf = (c, out) => {
  out[0] = c.r ?? c[0]
  out[1] = c.g ?? c[1]
  out[2] = c.b ?? c[2]
}
/**
 * The radiance of each emitter kind for a world's light now, kept on world.emitters for the other passes (the
 * field characters' lamps, the fire's embers, the lamp grid) and the tools. Shared by the WebGPU mesh pass
 * (gpu-mesh.js) and the WebGL2 stage (gl-stage.js). key, up, down: the light (three Colors or [r, g, b], linear);
 * sky: a globe world's sky (sun-sky.js) or null; sunY: the key light's direction's height (unit). sunUp: the sun at
 * the looked-at point (a globe world at an instant), else the world's own (world.emission.sunUp: Titan's key light
 * stops at the horizon) or sunY. Titan (world.emission.dayWhite) keeps Drift's exposure; an instant world adapts down
 * to its night light over the city floor.
 */
export function emitterFrame(world, key, up, down, sky, sunY) {
  const instant = sky?.mode === 'instant'
  rgbOf(key, lightRGB.key)
  rgbOf(up, lightRGB.up)
  rgbOf(down, lightRGB.down)
  lightRGB.instant = instant
  lightRGB.sunUp = instant ? (sky.sunUp ?? 1) : (world?.emission?.sunUp ?? sunY)
  const ctx = emitterContext
  ctx.body = world?.emission?.body ?? world?.body ?? 'earth'
  ctx.sunUp = lightRGB.sunUp
  ctx.white = whiteLinear(lightRGB)
  ctx.dayWhite = world?.emission?.dayWhite ?? ctx.white
  if (instant) {
    lightRGB.sunUp = -1
    ctx.nightWhite = whiteLinear(lightRGB)
  } else ctx.nightWhite = world?.emission?.nightWhite ?? null
  return emitterTable(ctx, world ? (world.emitters ??= {}) : {})
}
