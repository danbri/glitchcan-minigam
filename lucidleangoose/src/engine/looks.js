// Looks: the tone curve, glow and grade of a place and time, as data. The compositor's finish node
// (compositor.js) names a look, or 'auto' to take the first of LOOK_RULES that matches the place and time
// (lookFor). finishSettings() turns a finish node, its look and the device tier into the numbers of the output
// pass (gpu-finish.js). Pure: no DOM, no GPU. Design: docs/compositor-20261215.md, section 13.
//
// Units. exposure, gain: on linear light before the curve. glow.threshold: linear luminance where the glow
// starts (glow.knee times it: full); glow.gain and tint: how much of the glow goes back, in linear light (Drift adds
// 0.36, 0.3, 0.24 of its bloom). After the curve, in display levels: scurve (a smoothstep mix, Drift 0.28), sat,
// the split toning (shadows: multiply and add; highlights: multiply; amount), fade (multiply, then add: faded
// blacks), vignette (Drift's form). haze: the colour of the finish's aerial haze (display levels) and the share of
// the node's haze strength the look takes (0 where the world has its own haze). glitch: Earth -1 only.

/** Tone curves of the finish pass: neutral (Khronos PBR Neutral's shoulder), aces (Narkowicz's fit), agx (three.js AgX), drift (Drift City's), person (the neutral curve with its toe, as in ana/light.js: keeps the hue of skin). */
export const CURVES = Object.freeze(['neutral', 'aces', 'agx', 'drift', 'person'])

const look = (o) => Object.freeze({ exposure: 1, gain: [1, 1, 1], scurve: 0, sat: 1, split: null, fade: null, haze: { color: [0.72, 0.78, 0.86], share: 1 }, glow: null, vignette: 0.2, focus: false, glitch: null, ...o })

// Drift City's grade (drift-city/src/post.wgsl comp): S curve 0.28, saturation 1.2, the "1970s paperback cover"
// split toning (violet-teal shadows, peach highlights) and faded blacks.
const DRIFT_GRADE = {
  scurve: 0.28,
  sat: 1.2,
  split: { shadowMul: [0.82, 0.95, 1.08], shadowAdd: [0.015, 0.03, 0.045], highMul: [1.08, 0.98, 0.86], amount: 1 },
  fade: { mul: 0.93, add: [0.035, 0.03, 0.045] },
}
// Drift's bloom (post.wgsl bloomDown and comp): from luminance 1.3 (full at 4), added back warm.
const DRIFT_GLOW = { threshold: 1.3, knee: 3.1, gain: 1, tint: [0.36, 0.3, 0.24], spread: 2 }

export const LOOKS = Object.freeze({
  neutral: look({ label: 'Neutral', curve: 'neutral', vignette: 0 }),
  // ACES per channel: very bright saturated light (lava, fire, the sun) goes to yellow and white, not to pink.
  day: look({ label: 'Day', curve: 'aces', exposure: 0.9, scurve: 0.06, sat: 1.06, glow: { threshold: 1.4, knee: 3, gain: 0.25, tint: [1, 0.97, 0.92], spread: 1 }, vignette: 0.18 }),
  plain: look({ label: 'Plain (the world’s own tone)', curve: 'neutral', haze: { color: [0.72, 0.78, 0.86], share: 0 }, vignette: 0 }),
  // For a person near the camera: the lit cheek stays under white and keeps its hue.
  portrait: look({ label: 'Portrait', curve: 'person', exposure: 0.94, gain: [1.015, 1, 0.985], scurve: 0.05, sat: 0.97, haze: { color: [0.72, 0.78, 0.86], share: 0 }, glow: { threshold: 0.8, knee: 3, gain: 0.12, tint: [1, 0.95, 0.9], spread: 1.6 }, vignette: 0.25 }),
  'portrait-dusk': look({ label: 'Portrait, dusk', curve: 'person', exposure: 0.74, gain: [1.05, 0.98, 0.93], scurve: 0.08, sat: 0.96, split: { shadowMul: [0.9, 0.97, 1.08], shadowAdd: [0.004, 0.008, 0.02], highMul: [1.03, 0.99, 0.94], amount: 0.8 }, haze: { color: [0.86, 0.68, 0.6], share: 0 }, glow: { threshold: 0.8, knee: 3, gain: 0.18, tint: [1, 0.85, 0.7], spread: 1.8 }, vignette: 0.35 }),
  dusk: look({
    label: 'Dusk',
    curve: 'aces',
    exposure: 1.15,
    gain: [1.06, 0.98, 0.9],
    scurve: 0.12,
    sat: 1.1,
    haze: { color: [0.86, 0.68, 0.6], share: 1 },
    glow: { threshold: 1, knee: 3, gain: 0.5, tint: [1, 0.85, 0.65], spread: 1.4 },
    vignette: 0.25,
  }),
  night: look({ label: 'Night', curve: 'aces', exposure: 1.3, gain: [0.94, 0.98, 1.08], scurve: 0.1, sat: 1.05, haze: { color: [0.1, 0.12, 0.18], share: 1 }, glow: { threshold: 0.8, knee: 3, gain: 0.8, tint: [1, 0.9, 0.75], spread: 1.4 }, vignette: 0.25 }),
  // Docklands (Moglob, London): the sun low over the river, warm light on glass, cool shadows, lamps and windows glowing.
  'london-dusk': look({
    label: 'London dusk',
    curve: 'agx',
    exposure: 1.6,
    gain: [1.2, 0.98, 0.8],
    scurve: 0.3,
    sat: 1.45,
    split: { shadowMul: [0.8, 0.94, 1.16], shadowAdd: [0.01, 0.02, 0.045], highMul: [1.12, 0.97, 0.8], amount: 1 },
    fade: { mul: 0.95, add: [0.02, 0.016, 0.032] },
    haze: { color: [0.95, 0.62, 0.46], share: 1.3 },
    glow: { threshold: 0.6, knee: 2.2, gain: 1.1, tint: [1, 0.74, 0.48], spread: 1.8 },
    vignette: 0.36,
  }),
  'london-night': look({
    label: 'London night',
    curve: 'agx',
    exposure: 1.7,
    gain: [0.95, 0.98, 1.06],
    scurve: 0.18,
    sat: 1.25,
    split: { shadowMul: [0.88, 0.95, 1.12], shadowAdd: [0.006, 0.01, 0.026], highMul: [1.08, 0.98, 0.86], amount: 1 },
    haze: { color: [0.1, 0.12, 0.2], share: 1 },
    glow: { threshold: 0.7, knee: 3, gain: 0.9, tint: [1, 0.82, 0.6], spread: 1.6 },
    vignette: 0.3,
  }),
  // Greenwich, morning: pale gold low sun, cool soft shadows, a light mist over the park and the river.
  'greenwich-morning': look({
    label: 'Greenwich morning',
    curve: 'neutral',
    exposure: 1.05,
    gain: [1.04, 1.0, 0.93],
    scurve: 0.1,
    sat: 1.08,
    split: { shadowMul: [0.93, 0.98, 1.07], shadowAdd: [0.006, 0.01, 0.018], highMul: [1.05, 1.0, 0.92], amount: 0.7 },
    fade: { mul: 0.96, add: [0.022, 0.022, 0.026] },
    haze: { color: [0.9, 0.88, 0.84], share: 1.4 },
    glow: { threshold: 1.2, knee: 3, gain: 0.35, tint: [1, 0.9, 0.74], spread: 1.4 },
    vignette: 0.2,
  }),
  // Titan (#titancity, Drift Harbour): Drift City's own chain (post.wgsl comp: no exposure but its curve's 1.05, its
  // grade, its warm bloom), on Drift's light (titan-city.js LOOKS at pi times Drift's numbers, so a lit surface has
  // Drift's value) and Drift's emitters (emissive.js). The worlds have their own height haze and street smog
  // (gpu-mesh.js): the finish adds none. Glow: Drift's threshold 1.3 times the engine's white over Drift's (0.85)
  // by day; lower at dusk and night, so the lanterns, stall lamps and neon (0.9 to 1.2 in luminance) halate as
  // Drift's soft focus makes them do.
  'titan-day': look({ label: 'Titan, amber day', curve: 'drift', ...DRIFT_GRADE, haze: { color: [0.52, 0.36, 0.2], share: 0 }, glow: { ...DRIFT_GLOW, threshold: 1.1 }, vignette: 0.26, focus: true }),
  'titan-dusk': look({ label: 'Titan, dusk', curve: 'drift', ...DRIFT_GRADE, haze: { color: [0.42, 0.24, 0.16], share: 0 }, glow: { ...DRIFT_GLOW, threshold: 0.8, knee: 3 }, vignette: 0.26, focus: true }),
  'titan-night': look({ label: 'Titan, night market', curve: 'drift', ...DRIFT_GRADE, haze: { color: [0.1, 0.09, 0.14], share: 0 }, glow: { ...DRIFT_GLOW, threshold: 0.6, knee: 3 }, vignette: 0.26, focus: true }),
  // Earth -1, the mirrored Earth: the same data in a wrong mirror. Hue turned, a fixed colour split, a slow band
  // that slides down the view (no flicker: one band, 14 s a sweep, the same for both eyes; never in a headset).
  'earth-1-glitch': look({
    label: 'Earth -1, glitch',
    curve: 'agx',
    exposure: 1.05,
    scurve: 0.28,
    sat: 1.35,
    split: { shadowMul: [1.08, 0.86, 1.12], shadowAdd: [0.02, 0.0, 0.03], highMul: [0.9, 1.04, 1.1], amount: 1 },
    haze: { color: [0.62, 0.42, 0.8], share: 0.5 },
    glow: { threshold: 1, knee: 3, gain: 0.5, tint: [0.85, 0.6, 1], spread: 1.4 },
    vignette: 0.3,
    glitch: { hue: 0.42, chroma: 1.5, band: 1, period: 14 },
  }),
})

/**
 * Which look 'auto' takes: the first rule whose conditions all hold. when: body (a crs.js body id), world (ids),
 * time ('day' | 'morning' | 'dusk' | 'night'; 'morning' is also 'day'), near ({ lat, lon, km }), unless (a story
 * variable: the rule fails when ctx.vars has it true; story state, not a look flag).
 */
export const LOOK_RULES = Object.freeze([
  // Until a story clears it (earth-mirror.js: the earth1_clear achievement; docs/multiverse-20261215.md 0d).
  { look: 'earth-1-glitch', when: { body: 'earth-1', unless: 'earth1_clear' } },
  { look: 'titan-night', when: { body: 'titan', time: 'night' } },
  { look: 'titan-dusk', when: { body: 'titan', time: 'dusk' } },
  { look: 'titan-day', when: { body: 'titan' } },
  { look: 'greenwich-morning', when: { world: ['moglob', 'london'], near: { lat: 51.4806, lon: -0.0055, km: 2.2 }, time: 'morning' } },
  { look: 'london-night', when: { world: ['moglob', 'london'], time: 'night' } },
  { look: 'london-dusk', when: { world: ['moglob', 'london'], time: 'dusk' } },
  { look: 'night', when: { time: 'night' } },
  { look: 'dusk', when: { time: 'dusk' } },
  { look: 'day', when: {} },
])

const km = (a, b) => {
  const r = Math.PI / 180
  const x = (b.lon - a.lon) * r * Math.cos(((a.lat + b.lat) / 2) * r)
  const y = (b.lat - a.lat) * r
  return 6371 * Math.hypot(x, y)
}
function holds(when, ctx) {
  if (when.body && ctx.body !== when.body) return false
  if (when.unless && ctx.vars?.[when.unless] === true) return false
  if (when.world && !when.world.includes(ctx.world)) return false
  if (when.time) {
    const t = ctx.time ?? 'day'
    if (!(t === when.time || (when.time === 'day' && t === 'morning'))) return false
  }
  if (when.near) {
    if (!Number.isFinite(ctx.lat) || !Number.isFinite(ctx.lon)) return false
    if (km(ctx, when.near) > when.near.km) return false
  }
  return true
}
/** The look id for a place and time: { world, body, time, lat, lon, vars }. */
export function lookFor(ctx = {}) {
  return LOOK_RULES.find((r) => holds(r.when, ctx))?.look ?? 'day'
}

/**
 * The time of day from what a world knows: a named look (Titan's clock: day, dusk, night, snow), else the sun's
 * elevation (sin, sunUp) and the local solar hour (for 'morning'). Dusk: the sun under 8 degrees and over -5
 * (or the evening at that height); night: under -5 degrees.
 */
export function timeOfDay({ look = null, sunUp = null, solarHour = null } = {}) {
  if (look === 'snow') return 'day'
  if (look === 'day' || look === 'dusk' || look === 'night') {
    if (look === 'day' && solarHour != null && solarHour < 11) return 'morning'
    return look
  }
  if (sunUp == null) return 'day'
  const deg = (Math.asin(Math.max(-1, Math.min(1, sunUp))) * 180) / Math.PI
  if (deg < -5) return 'night'
  if (deg < 8) return solarHour != null && solarHour < 12 ? 'morning' : 'dusk'
  return solarHour != null && solarHour < 11 ? 'morning' : 'day'
}

/**
 * What each tier's finish draws (docs/compositor-20261215.md, costs): glow (the quarter-size pass), contact shade
 * (8 depth taps), haze, depth of field (4 depth taps and 1 tap of the quarter-size soft copy), vignette, the glitch band and colour split.
 * xr: the eyes of a headset (no screen-space effect that is not the same in both eyes or that comfort forbids).
 */
export const FINISH_TIERS = Object.freeze({
  desktop: { glow: 1, ao: 1, haze: 1, focus: 1, vignette: 1, glitch: 1 },
  mac: { glow: 1, ao: 1, haze: 1, focus: 1, vignette: 1, glitch: 1 },
  'desktop-low': { glow: 1, ao: 1, haze: 1, focus: 1, vignette: 1, glitch: 1 },
  'ios-tablet': { glow: 1, ao: 0, haze: 1, focus: 1, vignette: 1, glitch: 1 },
  'ios-phone': { glow: 1, ao: 0, haze: 1, focus: 1, vignette: 1, glitch: 1 },
  phone: { glow: 1, ao: 0, haze: 1, focus: 1, vignette: 1, glitch: 1 },
  'phone-low': { glow: 0, ao: 0, haze: 0, focus: 0, vignette: 0, glitch: 0 },
  quest: { glow: 1, ao: 0, haze: 1, focus: 0, vignette: 0, glitch: 0 },
  xr: { glow: 0, ao: 0, haze: 1, focus: 0, vignette: 0, glitch: 0 },
})

const CURVE_ID = { neutral: 0, aces: 1, agx: 2, drift: 3, person: 4 }
/**
 * The numbers of the output pass for a finish node (or null: the bare transform, the neutral curve and nothing
 * else), its look id (resolved: not 'auto') and the tier ('xr' for a headset's eyes).
 */
export function finishSettings(node, lookId, tier = 'desktop') {
  const L = LOOKS[lookId] ?? LOOKS.neutral
  const cap = FINISH_TIERS[tier] ?? FINISH_TIERS.desktop
  if (!node)
    return { look: 'neutral', curve: 0, exposure: 1, gain: [1, 1, 1], scurve: 0, sat: 1, split: null, fade: null, haze: 0, hazeColor: L.haze.color, ao: 0, glow: null, focus: false, vignette: 0, glitch: null }
  const glowOn = L.glow && cap.glow > 0 && node.glow > 0
  return {
    look: lookId,
    curve: CURVE_ID[L.curve] ?? 0,
    exposure: L.exposure * node.exposure,
    gain: L.gain,
    scurve: L.scurve,
    sat: L.sat,
    split: L.split,
    fade: L.fade,
    haze: node.haze * L.haze.share * cap.haze,
    hazeColor: L.haze.color,
    ao: node.ao * cap.ao,
    glow: glowOn ? { ...L.glow, gain: L.glow.gain * node.glow } : null,
    focus: cap.focus > 0 && (node.focus === 'on' || (node.focus === 'auto' && !!L.focus)),
    vignette: L.vignette * node.vignette * cap.vignette,
    glitch: L.glitch && cap.glitch > 0 ? L.glitch : L.glitch ? { ...L.glitch, chroma: 0, band: 0 } : null,
  }
}

const mixN = (x, y, t) => y + (x - y) * t
const mixV = (x, y, t) => x.map((v, i) => mixN(v, y[i], t))
const NO_SPLIT = { shadowMul: [1, 1, 1], shadowAdd: [0, 0, 0], highMul: [1, 1, 1], amount: 0 }
const NO_FADE = { mul: 1, add: [0, 0, 0] }
/**
 * Two finishes mixed: a with weight t, b with 1 - t (the Earth -1 glitch easing out into the place's own look,
 * earth-mirror.js glitchStrength). Numbers and colours mix; the tone curves mix in the pass (curve: b's,
 * curve2: a's, curveMix: t); the glitch's hue turn, colour split and band scale with t. t >= 1: a; t <= 0: b.
 * still: no band and no colour split (reduced motion: a tint only).
 */
export function blendFinish(a, b, t, { still = false } = {}) {
  const calm = (s) => (still && s.glitch ? { ...s, glitch: { ...s.glitch, chroma: 0, band: 0 } } : s)
  if (t >= 1) return calm(a)
  if (t <= 0) return b
  const sa = a.split ?? NO_SPLIT,
    sb = b.split ?? NO_SPLIT
  const fa = a.fade ?? NO_FADE,
    fb = b.fade ?? NO_FADE
  const ga = a.glow,
    gb = b.glow
  const glow = ga || gb ? { threshold: mixN((ga ?? gb).threshold, (gb ?? ga).threshold, t), knee: mixN((ga ?? gb).knee, (gb ?? ga).knee, t), gain: mixN(ga?.gain ?? 0, gb?.gain ?? 0, t), tint: mixV((ga ?? gb).tint, (gb ?? ga).tint, t), spread: mixN((ga ?? gb).spread, (gb ?? ga).spread, t) } : null
  const x = a.glitch
  return {
    ...b,
    look: b.look,
    curve: b.curve,
    curve2: a.curve,
    curveMix: a.curve === b.curve ? 0 : t,
    exposure: mixN(a.exposure, b.exposure, t),
    gain: mixV(a.gain, b.gain, t),
    scurve: mixN(a.scurve, b.scurve, t),
    sat: mixN(a.sat, b.sat, t),
    split: a.split || b.split ? { shadowMul: mixV(sa.shadowMul, sb.shadowMul, t), shadowAdd: mixV(sa.shadowAdd, sb.shadowAdd, t), highMul: mixV(sa.highMul, sb.highMul, t), amount: mixN(sa.amount, sb.amount, t) } : null,
    fade: a.fade || b.fade ? { mul: mixN(fa.mul, fb.mul, t), add: mixV(fa.add, fb.add, t) } : null,
    haze: mixN(a.haze, b.haze, t),
    hazeColor: mixV(a.hazeColor, b.hazeColor, t),
    ao: mixN(a.ao, b.ao, t),
    glow,
    vignette: mixN(a.vignette, b.vignette, t),
    glitch: x ? { ...x, hue: x.hue * t, chroma: still ? 0 : x.chroma * t, band: still ? 0 : (x.band ?? 0) * t } : null,
  }
}

/**
 * Water optics, as data: the compositor's layers node names one (water: 'dock' | 'river' | 'sea'), or 'auto' to take
 * the first of WATER_RULES that holds for the place (waterFor). visibility: metres to the Secchi-like limit (a dark
 * object fades to 5 % of its contrast); absorb: the share of the extinction per channel (red goes first in clear
 * water, blue in dock water heavy with plankton and silt); color: the water's own colour lit by a full day sky
 * (linear light; scaled by the light at the place). sigma (per metre) = 3 / visibility x absorb, so exp(-sigma d) is
 * 0.05 at the visibility. caustics: how strongly the surface focuses sunlight on what is under it (0 in turbid water).
 * Docs: docs/gpu-soft-physics-20261215.md, section 11; docs/compositor-20261215.md.
 */
export const WATERS = Object.freeze({
  // Greenland Dock: an enclosed, still basin; green-brown, about 4 m of visibility.
  dock: Object.freeze({ label: 'Dock water', visibility: 4, absorb: [1.15, 0.85, 1], color: [0.035, 0.06, 0.045], caustics: 0.6 }),
  // The tidal Thames: silt, under a metre.
  river: Object.freeze({ label: 'Tidal river', visibility: 0.8, absorb: [1.05, 0.95, 1], color: [0.06, 0.065, 0.045], caustics: 0.1 }),
  // Open coastal sea: blue-green, about 12 m.
  sea: Object.freeze({ label: 'Coastal sea', visibility: 12, absorb: [1.45, 0.8, 0.75], color: [0.012, 0.05, 0.07], caustics: 1 }),
})
export const WATER_IDS = Object.freeze(['auto', ...Object.keys(WATERS)])
/** Which water 'auto' takes: the first rule whose conditions all hold (the same conditions as LOOK_RULES). */
export const WATER_RULES = Object.freeze([
  // the Surrey Docks: Greenland Dock and the basins round it (South Dock, Surrey Water)
  { water: 'dock', when: { world: ['moglob', 'london'], near: { lat: 51.4955, lon: -0.0385, km: 0.9 } } },
  { water: 'river', when: { world: ['moglob', 'london'] } },
  { water: 'sea', when: {} },
])
/** The water id for a place: { world, body, time, lat, lon, vars }. */
export function waterFor(ctx = {}) {
  return WATER_RULES.find((r) => holds(r.when, ctx))?.water ?? 'sea'
}
/**
 * The numbers of a water for a time of day ('day' | 'morning' | 'dusk' | 'night'): { id, sigma: per metre (rgb),
 * color: its colour in linear light at that time, caustics, light: the daylight level 0..1 }.
 */
export function waterSettings(id, time = 'day') {
  const w = WATERS[id] ?? WATERS.sea
  const light = time === 'night' ? 0.03 : time === 'dusk' ? 0.35 : 1
  return {
    id: WATERS[id] ? id : 'sea',
    sigma: w.absorb.map((a) => (3 / w.visibility) * a),
    color: w.color.map((c) => c * light),
    caustics: w.caustics * (time === 'night' ? 0 : 1),
    light,
  }
}
