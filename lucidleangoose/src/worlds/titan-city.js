// #titancity: Drift City rebuilt as content on the shared engine.
// The whole city, streamed by 8 x 8 lot block (full detail near the eye, one
// box per lot further out), its landscape and the planet, drawn by the
// engine's own passes (meshes merged by mesh-batch.js, the facade shader, the
// sky, height haze and methane snow, the governor, the shared camera, the
// camera registry and the world tools). No raymarch renderer, no camera,
// story runner or walker system of its own: owner direction of 2026-12-14
// (docs/drift-convergence-20261214.md, section 7).
// - Generator: src/engine/titan-gen.js (Drift's world.js, checked against it).
// - Plan: titan-city-plan.js (lots to instances, tubes, signs, skyline; per block).
// - Streaming: titan-city-stream.js (blocks under the governor's pool 'titan-city').
// - SDF forms baked to meshes: titan-forms.js (tea stall, crystal, organic,
//   pagoda, walker) and nature-forms.js (park trees).
// - Landscape: titan-terrain.js (height pyramid on Drift's terrainAt).
// - People with a home and a workplace: titan-people.js.
// - Coordinates: IAU_2015:60600 (Titan sphere, 2,575 km); time: titan-utc.
// Frame: the globe frame of geo-frame.js (an ENU frame at the city centre,
// metres x east, y up, z south), shown at 0.1 world unit a metre (as #moglob),
// with the vertical floating origin; Drift's local (x, z) goes on the sphere
// with onSphere (its gnomonic map, exact). Design, measurements, limits:
// docs/titan-world-20261214.md (sections 2 and 7).
import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CapsuleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DataTexture,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  OctahedronGeometry,
  PlaneGeometry,
  Quaternion,
  RedFormat,
  RepeatWrapping,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  UniformsLib,
  UniformsUtils,
  Vector3,
} from 'three'
import { applePoint } from '../engine/apple.js'
import { createDriftGen } from '../engine/titan-gen.js'
import { titanSkyAt } from '../engine/titan-time.js'
import { sharedGovernor } from '../engine/governor.js'
import { BLOCK_LOTS, farOfBlock, planBlock, TUBE_Y, tubeOff, tubeSpans } from './titan-city-plan.js'
import { addRobotaxis } from './robotaxis.js'
import { createCityStream, STREAM_DEFAULTS } from './titan-city-stream.js'
import { createMeshBatcher } from '../engine/mesh-batch.js'
import { globeCamera } from '../engine/globe-camera.js'
import { flyCamera, flightFrameOf } from '../engine/flight-run.js'
import { bakeGeometry, bakeTitanForm, driftGiant, driftRuin } from './titan-forms.js'
import { meshSDF } from '../engine/sdf-mesh.js'
import { bakeForm, formGeometry, FORMS } from './nature-forms.js'
import { createTitanTerrain, fromSphere, onSphere, TITAN_R, tiltAt, titanGlobe, titanGround } from './titan-terrain.js'
import { residents } from './titan-people.js'
import { mountTitanCrowd } from './titan-crowd.js'
import { awningCanvas } from '../engine/awning.js'
import { AWNING_TRANSLUCENCY, drawPaving, drawPool, MARKET_LAMPS, marketPieces } from './titan-market.js'
import { whiteLinear } from '../engine/emissive.js'
import { registerToggle } from '../engine/ab-toggles.js'
import { createLifeBoards, LIFE_TEX } from '../engine/life-board.js'
import { createGuide, grandTour, GUIDE_LINES } from './titan-guide.js'
import { createSaturnSystem, driftToScene, GRAND_TOUR, SPACE_PLACES, spacePlace, spaceView } from './titan-space.js'
import { createSiteLandscape, destination, TITAN_DESTINATIONS, titanDistanceM } from './titan-sites.js'
import { createWildForest } from './titan-wild.js'
import { createTitanFliers } from './titan-fliers.js'
import { createTitanRooms } from './titan-rooms.js'
import { clueProp, createTitanProps, placeProp } from './titan-props.js'
import { DRIFT_WALKER, createTitanSound } from './titan-sound.js'
import { personLook } from '../engine/characters/person-field.js'
import { driftLife } from '../engine/gpu-facade.js'
import { createMorse } from '../engine/morse.js'
import PLACES from './titan-places.json' with { type: 'json' }

export const SCALE = 0.1
export const TITAN_CRS = 'IAU_2015:60600'
// The first slice's district round the night market of the neon quarter (Drift place market_1): planDistrict,
// kept for the tests and comparisons. The world now streams the whole city by block (titan-city-stream.js).
export const DISTRICT = Object.freeze({ centre: [-221, 48], radius: 600, tubes: 420, far: 7000 })
// A daytime instant for the default sky (titan-utc): the Sun 22.5 degrees high in the south over Drift City,
// near its highest there in this season; Saturn 23 degrees up in the south-west.
export const DEFAULT_INSTANT = '2026-12-17T00:00:00Z'
/** go_to's highest eye (metres above the sphere): the whole of Titan in view. */
export const ALT_MAX_M = 1e7
/** Metres from Titan's centre past which the eye is among Saturn's moons (titan-space.js): 20,000 km. */
export const SPACE_FROM = 2e7
/** Eye height (metres above the ground) from which the planet sphere is drawn beyond the landscape. */
export const PLANET_FROM = 1500
/** Half the side of the city's landscape square (m, titan-terrain.js: 32 leaves of 832 m). */
const LAND_HALF = 13312
const DEG = Math.PI / 180
const ZONES = ['financial core', 'neon strip', 'old town', 'Chinatown', 'industrial works', 'spaceport', 'dorms', 'crystal gardens']
const KINDS = { 0: 'plaza', 1: 'tower', 2: 'old building', 3: 'crystal housing', 4: 'ruin', 5: 'open lot', 6: 'landmark', 8: 'organic tower', 9: 'works', 10: 'spaceport pad', 11: 'tower', 13: 'pyramid' }

/**
 * Options from the route hash: ?time=<ISO 8601 or day|dusk|night|snow>&people=0&place=<Drift place id>&view=<label>,
 * crowd=<n> (people round the eye, the shared characters of titan-crowd.js; default by device tier); for measurement
 * batch=0 (one draw per block and kind, for comparison) and detail=<m> (full-detail radius). The look (glow, Drift's
 * tone curve and grade, depth of field) is the compositor's finish node (looks.js, titan-*); the street smog and the
 * haze are the compositor's layers node (smog, haze). The layer cuts tubes=0, signs=0, far=0, wild=0, orbit=0 and the
 * look flags haze=0, snow=1 were removed on 2026-12-15 (docs/convergence-plan-20261214.md section 3c; the bench's
 * A/B switches wild, rooms, market, tubeglass, lifeboards, hazealoft, stalllight measure layers; time=snow is snow).
 */
export function titanCityOptions(hash = globalThis.location?.hash ?? '') {
  const q = new URLSearchParams(hash.split('?')[1] ?? '')
  const off = (k) => q.get(k) === '0' || q.get(k) === 'off'
  return {
    time: q.get('time') || DEFAULT_INSTANT,
    tubes: true,
    people: !off('people'),
    signs: true,
    far: true,
    place: q.get('place'),
    // fly: the view opens on the default start and flies to the place (webmcp-world.js applyShare; a cut with
    // reduced motion or in a headset). docs/flight-20261215.md, section 10
    fly: q.has('fly') && q.get('fly') !== '0',
    // a story event on opening (story-world.js): tour.short, tour.full, tour.grand (Drift's landing page "Tour the Saturn system")
    event: q.get('event'),
    wild: true,
    view: q.get('view'),
    lite: q.has('lite'),
    batch: !off('batch'),
    detail: Number(q.get('detail')) > 0 ? Number(q.get('detail')) : null,
    orbit: true,
    // people round the eye (titan-crowd.js, docs/characters-20261215.md); 0 or absent: the tier's number
    crowd: Math.max(0, Math.min(20000, Math.round(Number(q.get('crowd')) || 0))),
  }
}

// ---- coordinates: Drift's local frame <-> IAU_2015:60600 (the same gnomonic map as Drift's geoN) ----
/** Local metres (x east, z south of the city centre) -> { lon (east), lat } in IAU_2015:60600. */
export function toTitan(gen, x, z) {
  const n = gen.geoN(x, z)
  return { lat: Math.asin(Math.max(-1, Math.min(1, n[1]))) / DEG, lon: ((((Math.atan2(n[2], n[0]) / DEG + 180) % 360) + 360) % 360) - 180 }
}
/** IAU_2015:60600 lon (east), lat -> local metres [x, z], or null on the far hemisphere. */
export function fromTitan(gen, lon, lat) {
  const f = lat * DEG,
    l = lon * DEG
  const d = [Math.cos(f) * Math.cos(l), Math.sin(f), Math.cos(f) * Math.sin(l)]
  const { E, U, N } = gen.GEO
  const du = d[0] * U[0] + d[1] * U[1] + d[2] * U[2]
  if (du <= 0.01) return null
  const de = d[0] * E[0] + d[1] * E[1] + d[2] * E[2],
    dn = d[0] * N[0] + d[1] * N[1] + d[2] * N[2]
  return [(TITAN_R * de) / du, (-TITAN_R * dn) / du]
}
/** A body-fixed IAU direction (x to longitude 0, z north) -> local [east, up, south] at the city. */
export function iauToLocal(gen, v) {
  const d = [v[0], v[2], v[1]] // IAU -> Drift's Titan frame (+Y north)
  const { E, U, N } = gen.GEO
  const dot = (a) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2]
  return [dot(E), dot(U), -dot(N)]
}
/** Azimuth (from north, clockwise) and elevation (degrees) -> local [east, up, south]. */
export const azElToLocal = (az, el) => [Math.sin(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG), -Math.cos(az * DEG) * Math.cos(el * DEG)]

// ---- the sky: Drift's lighting looks, as engine presets (display-space colours) ----
// The key light: Drift's sun colour and strength (main.js looks: sunCol 2.7, 1.75, 0.88 by day, luminance 1.89;
// here '#ffd0a0' at 2.7 has 1.86); at night Drift's moonglow (sunCol 0.2, 0.42, 0.45, linear) from its moon A,
// Rhea, 30 degrees up in the south-south-west (DRIFT_MOONS; Saturn stands 23 degrees up in the south-west). Drift adds
// its light to an albedo with no 1/pi (scene.wgsl lightSurf); the engine's surfaces divide by pi (gpu-mesh.js
// litMesh), so the lights are DRIFT_LIGHT (pi) times Drift's numbers. The fill is Drift's own ambient (driftAmbient,
// from DRIFT_TOD), not a sky and ground colour picked by eye.
export const DRIFT_LIGHT = Math.PI
export const LOOKS = Object.freeze({
  day: { top: [0.36, 0.19, 0.085], middle: [0.78, 0.47, 0.24], horizon: [0.96, 0.7, 0.45], halo: [1, 0.78, 0.5], key: '#ffd0a0', light: 2.7, stars: 0, cloud: 0.55 },
  dusk: { top: [0.12, 0.07, 0.06], middle: [0.42, 0.22, 0.13], horizon: [0.78, 0.42, 0.22], halo: [1, 0.6, 0.35], key: '#ffd0a0', light: 1.05, stars: 0.25, cloud: 0.45 },
  night: { top: [0.012, 0.022, 0.035], middle: [0.05, 0.06, 0.075], horizon: [0.22, 0.13, 0.09], halo: [0.6, 0.45, 0.3], key: [0.2, 0.42, 0.45], light: 1, stars: 0.8, cloud: 0.3, moonlit: true },
  // Drift's "Methane snow" look: a pale overcast, thick low haze, flakes falling (createSnow)
  snow: { top: [0.46, 0.33, 0.2], middle: [0.6, 0.45, 0.3], horizon: [0.7, 0.56, 0.4], halo: [0.85, 0.7, 0.5], key: '#ffd0a0', light: 1.5, stars: 0, cloud: 0.8 },
})
// Drift's times of day (drift-city/src/main.js TOD: Amber day, Saturnshine, Moonglow night, Methane snow), linear,
// as far as its ambient needs them.
export const DRIFT_TOD = Object.freeze({
  day: { skyTop: [0.22, 0.11, 0.045], skyHor: [0.82, 0.47, 0.18], fog: [0.5, 0.29, 0.11], sunCol: [2.7, 1.75, 0.88], win: 0.35, stars: 0 },
  dusk: { skyTop: [0.1, 0.05, 0.05], skyHor: [0.42, 0.22, 0.13], fog: [0.28, 0.16, 0.1], sunCol: [1.05, 0.58, 0.27], win: 0.95, stars: 0.25 },
  night: { skyTop: [0.008, 0.02, 0.035], skyHor: [0.05, 0.065, 0.08], fog: [0.045, 0.06, 0.07], sunCol: [0.2, 0.42, 0.45], win: 1.35, stars: 0.8 },
  snow: { skyTop: [0.46, 0.33, 0.2], skyHor: [0.68, 0.53, 0.37], fog: [0.58, 0.45, 0.3], sunCol: [1.5, 1.15, 0.72], win: 0.4, stars: 0 },
})
/**
 * Drift's two glowing moons (its fiction: drift-city/src/titan.js MOONS, Rhea in teal and Hyperion in rose, fixed
 * on their orbits round Saturn) as seen from Drift City (58 N, 42 E), local axes x east, y up, z south: titan.js
 * skyGeometry with the city's frame, worked out once (Saturn from the same formula is 23.1 degrees up at -133 degrees,
 * as titan-utc has it). r: the disc's angular radius as Drift draws it (at least 0.0022). light: the colour of their
 * light on the city (scene.wgsl lightSurf moonL). Rhea is also the key light of Drift's night (main.js: the night's
 * sun turns to moon A).
 */
// Titan's north pole (Saturn's ring normal: Titan orbits in the ring plane) in the city's local frame (x east, y up,
// z south) at Drift's latitude, 58 N
const TITAN_POLE = [0, Math.sin((58 * Math.PI) / 180), -Math.cos((58 * Math.PI) / 180)]
export const DRIFT_MOONS = Object.freeze([
  { name: 'Rhea', dir: [-0.283, 0.506, 0.814], r: 0.0022, color: [0.3, 1, 0.88], light: [0.16, 0.5, 0.45] },
  { name: 'Hyperion', dir: [0.461, 0.469, 0.753], r: 0.0022, color: [1, 0.42, 0.62], light: [0.5, 0.18, 0.3] },
])
/**
 * Drift's ambient (scene.wgsl lightSurf) as the engine's hemisphere light, linear and without pi: `up` for a face
 * looking up, `down` for one looking down (the engine mixes them by 0.5 + 0.5 n.up, as Drift mixes its amb).
 * amb = mix(fog 0.16 + skyHor 0.08, skyTop 1.1, 0.5 + 0.5 n.y); by day a cool fill (0.05, 0.085, 0.13) dayK
 * (0.55 + 0.45 n.y) (1 - 0.75 sha), taken in the sun for up-facing faces and in shade for down-facing ones; the
 * ground's bounce sunCol 0.03 (0.5 - 0.5 n.y). The awning undersides of the market take most of their light from
 * this (fog and skyHor), which a sky colour and a dark ground colour did not give them. Drift's two moons' light
 * (moonL, two directional lights) is folded into the up colour (below).
 */
export function driftAmbient(t) {
  const dayK = Math.min(1, Math.max(0, 1 - (t.win - 0.35) / 0.6))
  const cool = [0.05, 0.085, 0.13]
  // the moons' light, (0.08 + 0.3 stars) max(n.m, 0) each, as a hemisphere: sin(elevation) on an up face (exact),
  // so the mean over a wall's directions (cos(elevation) / pi) comes out near the half that the engine gives a wall
  const k = 0.08 + 0.3 * t.stars
  const moon = (i) => DRIFT_MOONS.reduce((a, m) => a + m.light[i] * k * Math.max(m.dir[1], 0), 0)
  return {
    up: [0, 1, 2].map((i) => t.skyTop[i] * 1.1 + cool[i] * dayK * 0.25 + moon(i)),
    down: [0, 1, 2].map((i) => t.fog[i] * 0.16 + t.skyHor[i] * 0.08 + cool[i] * dayK * 0.1 + t.sunCol[i] * 0.03),
  }
}
// Height haze per look (Drift's main.js looks, den: extinction per metre at the ground; scene.wgsl fogParts:
// falloff 0.012 per metre (a scale height of 83 m), clear for the first 35 m). Applied by the mesh pass (gpu-mesh.js).
export const HAZE = Object.freeze({ day: 0.0019, dusk: 0.003, night: 0.0034, snow: 0.0042, falloff: 0.012, clear: 35 })
// Titan's haze aloft (Drift's space view, space.wgsl: vertical optical depth 0.5 over a 55 km scale height, HS, and
// 0.07 per km in the lowest 2 km), per metre at height 0 and falloff per metre. From orbit it veils the ground by
// about half straight down (exp(-0.64)) and hides it at the limb; at street level it adds 4 % to the ground haze.
export const HAZE_HIGH = Object.freeze([
  Object.freeze({ density: 0.5 / 55000, falloff: 1 / 55000 }),
  Object.freeze({ density: 0.07 / 1000, falloff: 1 / 2000 }),
])
/**
 * Drift's sky gradient (scene.wgsl skyCol, linear light) at a view ray's height y (sin of its elevation): skyHor to
 * skyTop by sqrt(y), the detached haze band just over the horizon and the fog's glow at y = 0.2.
 */
export function driftSkyAt(t, y) {
  const k = Math.sqrt(Math.max(y, 0))
  const band = 0.3 * Math.exp(-Math.abs(y - 0.07) * 28),
    glow = 0.15 * Math.exp(-Math.abs(y - 0.2) * 12)
  return t.skyHor.map((h, i) => h + (t.skyTop[i] - h) * k + h * band + t.fog[i] * glow)
}
/**
 * The engine sky's three colours (gpu-ocean.js skyColor: horizon, middle, top; it takes them to the power 2.2, so
 * they are display levels, not linear light) for a look: Drift's own sky (driftSkyAt) at the horizon, at 12 degrees
 * and overhead, seen through Drift's height haze (scene.wgsl fogParts: a ray at elevation e crosses an optical depth
 * HAZE / (0.012 sin e) and takes the fog colour by 1 - exp(-that)), then to display levels. Before this the looks'
 * colours were Drift's linear numbers read as display levels, so the night sky was about ten times too dark (near
 * black over Conway Corner where Drift's is teal-grey).
 */
export function hazedSky(look) {
  const t = DRIFT_TOD[look]
  const den = HAZE[look] ?? 0
  const at = (deg) => {
    const y = Math.sin((deg * Math.PI) / 180)
    const c = driftSkyAt(t, y)
    const f = 1 - Math.exp(-den / (HAZE.falloff * Math.max(y, 0.02)))
    return c.map((v, i) => Math.pow(Math.max(0, v + (t.fog[i] - v) * f), 1 / 2.2))
  }
  return { horizon: at(1), middle: at(12), top: at(90) }
}
export const lookFor = (elevation) => (elevation > 6 ? 'day' : elevation > -6 ? 'dusk' : 'night')
// Drift's street smog (scene.wgsl fogParts, second term): extinction 0.02 W (0.3 + neon) per metre at the ground, a
// falloff of 0.045 per metre, up to 0.7, after the same clear 35 m; W the window level of the look (main.js win),
// neon = 0.2 + 1.1 times the share of neon-strip and Chinatown lots round the eye (main.js EVN[70]). Its colour is
// the mean of Drift's violet and teal (0.22, 0.07, 0.25) and (0.06, 0.2, 0.26), times 0.4 + 0.6 neon, through
// Drift's tone map (post.wgsl: ACES of 1.05 x, then gamma 2.2) to display levels.
export const SMOG = Object.freeze({ windows: Object.freeze({ day: 0.35, dusk: 0.95, night: 1.35, snow: 0.4 }), falloff: 0.045 })
const aces = (x) => Math.min(1, Math.max(0, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)))
/**
 * The street smog of a look at a neon share (0..1): { density per metre, color (display levels) }. at: Drift's
 * noises where the smog is (scene.wgsl fogParts, at the ray's point up to 200 m out; here one value for the view,
 * at the eye): hue, vnoise(xz / 140, 34), which mixes Drift's violet (0.22, 0.07, 0.25) to its teal (0.06, 0.2,
 * 0.26), and patch, vnoise(xz / 350, 33), which scales the neon by 0.7 + 0.6 patch. Without it, the mean of both.
 */
export function smogOf(look, share = 0, at = null) {
  const neon = Math.min(1, Math.max(0, (0.2 + 1.1 * share) * (at ? 0.7 + 0.6 * at.patch : 1)))
  const W = SMOG.windows[look] ?? SMOG.windows.day
  const hue = at ? at.hue : 0.5
  const color = [0, 1, 2].map((i) => Math.pow(aces(1.05 * ([0.22, 0.07, 0.25][i] * (1 - hue) + [0.06, 0.2, 0.26][i] * hue) * (0.4 + 0.6 * neon)), 1 / 2.2))
  return { density: 0.02 * W * (0.3 + neon), color }
}

// Strings of lanterns along a night market's aisle (Drift's market is lit by lanterns under its awnings and its
// streets by sagging strings of them, scene.wgsl marketSDF and lanternSDF): three strings the length of the market
// (22 m), over the fronts of the two stall rows and over the middle of the aisle, sagging between poles in the gaps
// between the stalls; a lantern every 0.7 m, Drift's red paper lantern (scene.wgsl material 43: emission 1, 0.25,
// 0.08), hanging 0.25 m under the wire.
// Returns { lanterns: [{ x, y, z, wire, c, stall }], wires: [{ a, b }], poles: [{ x, z, h }] } in local metres.
export const STRING = Object.freeze({ spacing: 0.7, drop: 0.25 })
/** Drift's lantern light (scene.wgsl material 43), linear. */
export const LANTERN = Object.freeze([1, 0.25, 0.08])
export function lanternStrings(s) {
  const out = { lanterns: [], wires: [], poles: [] }
  const side = [-11, -3.5, 3.5, 11]
  const strings = [
    { z: -2.3, top: 4.4, sag: 0.55, P: side },
    // the middle string spans the whole aisle from end to end, so no pole stands in the way
    { z: 0, top: 5.3, sag: 1.1, P: [-11, 11] },
    { z: 2.3, top: 4.4, sag: 0.55, P: side },
  ]
  strings.forEach((st, r) => {
    const P = st.P
    const wireY = (x) => {
      // a parabola between the two poles round x
      let k = 0
      while (k < P.length - 2 && x > P[k + 1]) k++
      const t = (x - P[k]) / (P[k + 1] - P[k])
      return st.top - 4 * st.sag * t * (1 - t)
    }
    const n = Math.round((P[P.length - 1] - P[0]) / STRING.spacing)
    let prev = null
    for (let i = 0; i <= n; i++) {
      const x = P[0] + (i * (P[P.length - 1] - P[0])) / n
      const y = wireY(x)
      const pt = [s.x + x, y, s.z + st.z]
      if (prev) out.wires.push({ a: prev, b: pt })
      prev = pt
      if (i > 0 && i < n) out.lanterns.push({ x: s.x + x, y: y - STRING.drop, z: s.z + st.z, wire: y, c: LANTERN, row: r })
    }
    for (const x of P) out.poles.push({ x: s.x + x, z: s.z + st.z, h: st.top + 0.1 })
  })
  return out
}

/** The Titan sky at an instant over the city: sun and Saturn in local axes, the look, and the titan-utc report. */
export function skyAt(gen, iso) {
  const ms = Date.parse(iso)
  if (!Number.isFinite(ms)) throw new RangeError('Expected an ISO 8601 instant, got ' + iso)
  const at = toTitan(gen, 0, 0)
  const s = titanSkyAt(ms, at.lon, at.lat)
  return {
    instant: new Date(ms).toISOString().replace('.000Z', 'Z'),
    sun: azElToLocal(s.sun_azimuth_deg, s.sun_elevation_deg),
    saturn: azElToLocal(s.saturn_azimuth_deg, s.saturn_elevation_deg),
    look: lookFor(s.sun_elevation_deg),
    report: s,
  }
}

// The facade material of the Titan worlds: instanced boxes with a colour per instance. In WebGPU the engine's
// mesh pass draws it with the Titan facade (gpu-facade.js ldnTitan: lit windows by floor); this GLSL is for WebGL.
function facadeMaterial(name = 'Drift City facade') {
  return new ShaderMaterial({
    // the name picks Drift's facade looks in the mesh pass (gpu-facade.js ldnDrift: windows by the sun, window
    // kinds, Life boards, roof plant; 'Drift City stone facade', ldnDriftStone: warm stone, arched windows); the
    // GLSL below is the WebGL fallback's plainer pattern
    name,
    fog: true,
    uniforms: UniformsUtils.clone(UniformsLib.fog),
    vertexShader: `
      #include <fog_pars_vertex>
      varying vec3 p,n,tint;
      void main(){
        vec4 wp=modelMatrix*instanceMatrix*vec4(position,1.);
        p=wp.xyz; n=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
        tint=instanceColor;
        vec4 mvPosition=viewMatrix*wp;
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <fog_pars_fragment>
      varying vec3 p,n,tint;
      float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
      void main() {
        float x=(p.x+p.z)*3.4, y=p.y*2.7;
        float seed=hash(floor(vec2(x*.35,y)));
        float win=step(.781,seed)*step(.36,fract(y))*step(.25,fract(x))*(1.-abs(n.y));
        float lit=max(0.,dot(n,vec3(.77,.41,-.5)));
        vec3 c=tint*(lit+.3)+vec3(.16,.071,.04)*pow(lit,3.);
        c+=win*mix(vec3(1.,.457,.117),vec3(.083,.65,.86),step(.94,seed))*(.1+.59*hash(floor(p.xz)));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  })
}

// Drift's megatower at the spire's block, baked (titan-forms.js driftGiant; 2.3 m cells, about 0.25 s once a page).
function giantGeometry(gen) {
  const b = gen.DESIGN.spire.block
  const G = driftGiant(gen.hsh, [gen.wrapN(b[0], 96), gen.wrapN(b[1], 96)])
  const bake = meshSDF((x, y, z) => G.field(x, y, z)[0], G.box, 96, { color: () => [1, 1, 1] })
  return bakeGeometry(bake)
}

// Drift's ruin (titan-forms.js driftRuin) baked once (24 cells: 1.6 m), coloured by Drift's material 8: stone (0.42,
// 0.4, 0.35) under dark moss (0.06, 0.1, 0.03) on up-facing and low surfaces, broken by vnoise (key 17).
function ruinGeometry(gen, cells) {
  const R = driftRuin()
  const sst = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)
  }
  const bake = meshSDF((x, y, z) => R.field(x, y, z)[0], R.box, cells, {
    occlusion: 0.6,
    color: (p, n, occ) => {
      const m = sst(0.35, 0.75, n[1] * 0.4 + 0.5 + (gen.vnoise(p[0] + p[2], p[1] * 0.35, 17) - 0.5) * 0.8 - p[1] * 0.01)
      return [0.42 + (0.06 - 0.42) * m, 0.4 + (0.1 - 0.4) * m, 0.35 + (0.03 - 0.35) * m].map((c) => c * (0.55 + 0.45 * occ))
    },
  })
  return bakeGeometry(bake)
}

// Unit shapes with their base at y = 0 (instances scale them in metres).
function unitShapes() {
  const box = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0)
  const cap = new ConeGeometry(Math.SQRT1_2, 1, 4).translate(0, 0.5, 0)
  const drum = new CylinderGeometry(0.5, 0.5, 1, 24).translate(0, 0.5, 0)
  // a round tower: 20 sides and a top, no bottom face (it stands on the ground; 180 indices)
  const round = new CylinderGeometry(0.5, 0.5, 1, 20).translate(0, 0.5, 0)
  round.setIndex(Array.from(round.index.array.slice(0, round.groups[2].start)))
  round.clearGroups()
  const dome = new SphereGeometry(0.5, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 2, 1)
  // a gable roof: ridge along x at z = 0, eaves at z = +-0.5
  const gable = new BufferGeometry()
  const P = [
    [-0.5, 0, -0.5], [0.5, 0, -0.5], [0.5, 1, 0], [-0.5, 1, 0], [-0.5, 0, 0.5], [0.5, 0, 0.5],
  ]
  const tri = [0, 2, 1, 0, 3, 2, 4, 5, 2, 4, 2, 3, 0, 4, 3, 1, 2, 5]
  gable.setAttribute('position', new Float32BufferAttribute(tri.flatMap((i) => P[i]), 3))
  gable.computeVertexNormals()
  const wheel = new TorusGeometry(9, 0.3, 6, 40).rotateY(Math.PI / 2).translate(0, 10, 0)
  // the lit rings: an open band (no caps) of radius 0.5 and height 1, for the round towers' rings (their caps were
  // inside the tower) and the megatower's ring (scene.wgsl giantSDF: a torus 42 m in radius, its tube 0.7 m plus
  // 0.0025 of the distance; here a band 2 m high), one draw for both (the Quest's 100 draws)
  const halo = new CylinderGeometry(0.5, 0.5, 1, 48, 1, true).translate(0, 0.5, 0)
  // a tube piece: an open cylinder along +z from 0 to 1 (12 sides near, 8 in the mid band)
  const tube = new CylinderGeometry(1, 1, 1, 12, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5)
  const tubeMid = new CylinderGeometry(1, 1, 1, 8, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5)
  const pod = new CapsuleGeometry(0.85, 2.6, 3, 8).rotateX(Math.PI / 2)
  // Levels of detail (docs/titan-world-20261214.md, section 8): a far box has no bottom face (it stands on the
  // ground; 30 indices for 36); tube junction drums with 16 and 10 sides, the columns under them open (their ends
  // are in the ground and in the drum) with 10 and 6 sides, in place of the 24-sided capped drum (288 indices).
  const boxOpen = withoutFace(new BoxGeometry(1, 1, 1).translate(0, 0.5, 0), 3)
  const junction = new CylinderGeometry(0.5, 0.5, 1, 16).translate(0, 0.5, 0)
  const junctionMid = new CylinderGeometry(0.5, 0.5, 1, 10).translate(0, 0.5, 0)
  const column = new CylinderGeometry(0.5, 0.5, 1, 10, 1, true).translate(0, 0.5, 0)
  const columnMid = new CylinderGeometry(0.5, 0.5, 1, 6, 1, true).translate(0, 0.5, 0)
  // the market's pieces (titan-market.js): a centred box, a ball (lamps and lanterns: Drift's are spheres and
  // ellipsoids), a standing jar or bowl, a ground quad (the lamp pools), and the paving with its pavers repeated
  // every 6 m (a 24 x 16 m quad, scaled by the instance)
  const cube = new BoxGeometry(1, 1, 1)
  const ball = new SphereGeometry(0.5, 10, 7)
  const apple = ball.clone()
  const skin = apple.attributes.position, blush = []
  for (let i = 0; i < skin.count; i++) {
    const a = Math.atan2(skin.getZ(i),skin.getX(i)), y = 2 * skin.getY(i)
    const point = applePoint(a,y,2 * Math.hypot(skin.getX(i),skin.getZ(i)))
    skin.setXYZ(i,point[0]/2,point[1]/2,point[2]/2)
    const warmth = .93 + .33*y + .14*Math.cos(a*3)
    blush.push(warmth, warmth*.84, warmth*.78)
  }
  apple.setAttribute('color',new Float32BufferAttribute(blush,3))
  apple.computeVertexNormals()
  const jar = new CylinderGeometry(0.5, 0.5, 1, 10).translate(0, 0.5, 0)
  const pool = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  const paving = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  const uv = paving.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * (16 / 6))
  return { box, cap, drum, round, dome, gable, wheel, halo, tube, tubeMid, pod, boxOpen, junction, junctionMid, column, columnMid, cube, awning: awningCanvas(), ball, apple, jar, pool, paving }
}
/** A BoxGeometry without one of its faces (0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z): its 6 indices and 4 vertices go. */
function withoutFace(box, face) {
  const keep = [...Array(24).keys()].filter((i) => Math.floor(i / 4) !== face)
  const g = new BufferGeometry()
  for (const name of ['position', 'normal', 'uv']) {
    const a = box.attributes[name]
    g.setAttribute(name, new Float32BufferAttribute(keep.flatMap((i) => Array.from(a.array.slice(i * a.itemSize, (i + 1) * a.itemSize))), a.itemSize))
  }
  const at = new Map(keep.map((i, k) => [i, k]))
  g.setIndex(Array.from(box.index.array).filter((i) => Math.floor(i / 4) !== face).map((i) => at.get(i)))
  box.dispose()
  return g
}

const lin = (hex) => new Color(hex)

/**
 * The planet beyond the landscape: a sphere of Titan 40 m under the IAU 2015
 * sphere (so the landscape square covers it near the city), vertex colours
 * from Drift's large-scale geography (titan-gen.js geoField and biomeW: seas,
 * dune belts, uplands). Positions relative to the body's centre (float32 holds
 * them to 0.25 m), the mesh at the centre in frame metres. 160 x 80 segments.
 */
export function titanPlanet(gen, globe, { lonSeg = 160, latSeg = 80 } = {}) {
  const R = TITAN_R - 40
  const n = (lonSeg + 1) * (latSeg + 1)
  const pos = new Float32Array(n * 3),
    nrm = new Float32Array(n * 3),
    col = new Float32Array(n * 3)
  const C = globe.centre
  const c = [0, 0, 0]
  let k = 0
  for (let j = 0; j <= latSeg; j++)
    for (let i = 0; i <= lonSeg; i++, k++) {
      const lat = -90 + (180 * j) / latSeg,
        lon = -180 + (360 * i) / lonSeg
      const p = globe.point(lon, lat, -40)
      const u = [p[0] - C[0], p[1] - C[1], p[2] - C[2]]
      pos.set(u, 3 * k)
      nrm.set(u.map((v) => v / R), 3 * k)
      // Drift's frame: x to longitude 0, y north, z to longitude 90 E
      const f = lat * DEG,
        l = lon * DEG
      const g = gen.geoField([Math.cos(f) * Math.cos(l), Math.sin(f), Math.cos(f) * Math.sin(l)])
      const dry = 0.5 + g[0],
        elev = 0.5 + g[1]
      const w = gen.biomeW(dry, elev)
      titanGround(w.mnt * 300 + g[2], w.sea > 0.35 ? 1 : -100, dry, elev, 0, c)
      col.set(c, 3 * k)
    }
  const idx = []
  for (let j = 0; j < latSeg; j++)
    for (let i = 0; i < lonSeg; i++) {
      const a = j * (lonSeg + 1) + i,
        b = a + 1,
        d = a + lonSeg + 1,
        e = d + 1
      idx.push(a, b, d, b, e, d)
    }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geo.setAttribute('normal', new Float32BufferAttribute(nrm, 3))
  geo.setAttribute('color', new Float32BufferAttribute(col, 3))
  geo.setIndex(idx)
  geo.computeBoundingSphere()
  const mesh = new Mesh(geo, new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, name: 'titan planet' }))
  mesh.name = 'Titan (planet)'
  mesh.position.fromArray(C)
  mesh.renderOrder = -4
  mesh.userData.reflect = false
  return mesh
}

/**
 * Methane snow (Drift's fourth look): n flakes in a 70 x 36 x 70 m box that
 * moves with the eye; each flake keeps its own place in the air (the box wraps
 * round it), falls at 0.6 to 1.1 m/s (Titan's thick air, low gravity) and
 * drifts with the wind. One instanced draw; written only while it is shown.
 */
export function createSnow(n = 2400) {
  const geo = new OctahedronGeometry(0.08, 0)
  const mesh = new InstancedMesh(geo, new MeshBasicMaterial({ color: '#f4e7d4', toneMapped: false }), n)
  mesh.name = 'Titan methane snow'
  mesh.frustumCulled = false
  const B = [70, 36, 70]
  const seed = new Float32Array(n * 4)
  const h = (i, k) => {
    const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
    return x - Math.floor(x)
  }
  for (let i = 0; i < n; i++) seed.set([h(i, 1) * B[0], h(i, 2) * B[1], h(i, 3) * B[2], 0.6 + 0.5 * h(i, 4)], 4 * i)
  const m = new Matrix4()
  const wrap = (v, s) => ((v % s) + s) % s
  /** eye: { x, z, alt } (Drift's local metres, height above ground); place(x, z, h) -> frame metres; tilt: the sphere's up there. */
  function update(eye, t, place, tilt) {
    const p = place(eye.x, eye.z, 0)
    mesh.position.fromArray(p)
    mesh.quaternion.copy(tilt)
    mesh.updateMatrix()
    for (let i = 0; i < n; i++) {
      const k = 4 * i
      const x = wrap(seed[k] + 0.35 * t + 0.4 * Math.sin(t * 0.3 + i) - eye.x, B[0]) - B[0] / 2
      const y = wrap(seed[k + 1] - seed[k + 3] * t - eye.alt, B[1]) - B[1] / 2 + eye.alt
      const z = wrap(seed[k + 2] + 0.12 * t - eye.z, B[2]) - B[2] / 2
      m.makeTranslation(x, y, z)
      mesh.setMatrixAt(i, m)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
  return { mesh, update }
}
/**
 * Items that fade in and out: sync(items, now) sets which items are wanted (by item.id; now: at full weight at
 * once), step(dw) moves every weight w (0..1) by dw towards 1 for wanted items and 0 for the others and drops
 * those at 0. list: [{ item, w }] in a stable order (an item keeps its slot while it stays). Both return true when
 * the list's members changed (the caller rewrites per-slot colours).
 */
export function createFader(max = Infinity) {
  const byId = new Map()
  let list = []
  return {
    get list() {
      return list
    },
    sync(items, now = false) {
      const want = new Set()
      let changed = false
      for (const it of items) {
        want.add(it.id)
        const e = byId.get(it.id)
        if (e) (e.item = it), (e.wanted = true)
        else if (list.length < max) {
          const n = { item: it, w: now ? 1 : 0, wanted: true }
          byId.set(it.id, n)
          list.push(n)
          changed = true
        }
      }
      for (const e of list) if (!want.has(e.item.id)) e.wanted = false
      return changed
    },
    step(dw) {
      let changed = false
      for (const e of list) e.w = Math.max(0, Math.min(1, e.w + (e.wanted ? dw : -dw)))
      if (list.some((e) => !e.wanted && e.w <= 0)) {
        list = list.filter((e) => e.wanted || e.w > 0)
        for (const [id, e] of byId) if (!e.wanted && e.w <= 0) byId.delete(id)
        changed = true
      }
      return changed
    },
  }
}
function instanced(geometry, material, list, write, name) {
  const mesh = new InstancedMesh(geometry, material, Math.max(1, list.length))
  mesh.name = name
  const o = new Object3D(),
    c = new Color()
  // a tower's Life board (titan-city-plan.js lifeCode) rides in the instance colour's fourth component (1: none)
  const four = list.some((item) => item.life != null)
  if (four) mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(Math.max(1, list.length) * 4), 4)
  list.forEach((item, i) => {
    write(o, item, c)
    o.updateMatrix()
    mesh.setMatrixAt(i, o.matrix)
    if (four) mesh.instanceColor.array.set([c.r, c.g, c.b, item.life ?? 1], 4 * i)
    else mesh.setColorAt(i, c)
  })
  mesh.count = list.length
  mesh.instanceMatrix.needsUpdate = true
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  mesh.computeBoundingSphere()
  return mesh
}

// ---- signs: one atlas (canvas) of neon words, posters and the Org's emblem ----
const WORDS = ['BAR', 'HOTEL', 'RAMEN', 'OPEN', '24H', 'SUSHI', 'CLUB', 'NOODLE', 'CAFE', 'LIVE', 'ARCADE', 'NEON', 'DINER', 'HEAT', 'TUBE', 'PODS']
const NEON = ['#ff3d7f', '#35e0ff', '#ffb02e', '#8cff6a', '#c77dff', '#ff6a3d']
// Posters after scene.wgsl posterLine/posterLook: emigration (GO HOME / TO EARTH / SHIPS DAILY and others),
// the tokes trade, the Org's sign-off jobs, exo hire, and the Org's notice with its emblems.
const POSTERS = [
  { lines: ['GO HOME', 'TO EARTH', 'SHIPS DAILY'], look: 'emigration' },
  { lines: ['LEAVE TITAN', 'PASSAGE PAID', 'BOOK NOW'], look: 'emigration' },
  { lines: ['YOUR FUTURE', 'IS EARTH', 'SEATS LEFT'], look: 'emigration' },
  { lines: ['LUCKY TOKES', '2X BONUS', 'FREE SPIN'], look: 'tokes' },
  { lines: ['WORK FROM BED', 'SIGN OFF', 'ORG APPROVED'], look: 'org' },
  { lines: ['THE ORG', 'HEAT', 'BREATHE'], look: 'emblem' },
]
export const ATLAS = Object.freeze({ size: 1024, word: [256, 64], poster: [256, 192] })
const atlasRect = (kind, i) => {
  const S = ATLAS.size
  if (kind === 'word') return [((i % 4) * 256) / S, (Math.floor(i / 4) * 64) / S, 256 / S, 64 / S]
  if (kind === 'poster') return [((i % 4) * 256) / S, (256 + Math.floor(i / 4) * 192) / S, 256 / S, 192 / S]
  return [0, 640 / S, 64 / S, 64 / S] // a plain glowing square (lanterns, beacons)
}
function drawAtlas(doc) {
  const S = ATLAS.size
  const cv = doc.createElement('canvas')
  cv.width = cv.height = S
  const g = cv.getContext('2d')
  g.fillStyle = '#000'
  g.fillRect(0, 0, S, S)
  WORDS.forEach((w, i) => {
    const x = (i % 4) * 256,
      y = Math.floor(i / 4) * 64
    const col = NEON[i % NEON.length]
    g.fillStyle = '#07040a'
    g.fillRect(x + 2, y + 2, 252, 60)
    g.strokeStyle = col
    g.lineWidth = 3
    g.strokeRect(x + 6, y + 6, 244, 52)
    g.font = 'bold 40px monospace'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.shadowColor = col
    g.shadowBlur = 12
    g.fillStyle = col
    g.fillText(w, x + 128, y + 34)
    g.shadowBlur = 0
  })
  POSTERS.forEach((p, i) => {
    const x = (i % 4) * 256,
      y = 256 + Math.floor(i / 4) * 192
    const bg = { emigration: '#0d1f5c', tokes: '#5a0a48', org: '#9ea39a', emblem: '#10161c' }[p.look]
    g.fillStyle = bg
    g.fillRect(x, y, 256, 192)
    if (p.look === 'emigration') {
      g.fillStyle = '#8c0d10'
      g.fillRect(x, y + 160, 256, 32)
      // the small Earth, blue and green
      g.fillStyle = '#1a5ae6'
      g.beginPath()
      g.arc(x + 222, y + 30, 20, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = '#3c9a33'
      g.fillRect(x + 212, y + 22, 12, 9)
    }
    if (p.look === 'org') {
      g.strokeStyle = '#555'
      g.lineWidth = 12
      g.setLineDash([6, 6])
      g.strokeRect(x + 6, y + 6, 244, 180)
      g.setLineDash([])
    }
    if (p.look === 'emblem') {
      // the Org's emblems: the U1 cycler drawn as an atom, and Saturn's hexagonal polar storm
      g.strokeStyle = '#7fc8ff'
      g.lineWidth = 3
      const cx = x + 200,
        cy = y + 96
      for (let k = 0; k < 3; k++) {
        g.beginPath()
        g.ellipse(cx, cy, 44, 14, (k * Math.PI) / 3, 0, Math.PI * 2)
        g.stroke()
      }
      g.fillStyle = '#7fc8ff'
      g.beginPath()
      g.arc(cx, cy, 6, 0, Math.PI * 2)
      g.fill()
      g.beginPath()
      for (let k = 0; k <= 6; k++) g[k ? 'lineTo' : 'moveTo'](x + 46 + 30 * Math.cos((k * Math.PI) / 3), y + 150 + 30 * Math.sin((k * Math.PI) / 3))
      g.stroke()
    }
    const ink = { emigration: '#fff7e6', tokes: '#ffe14a', org: '#111', emblem: '#cfe9ff' }[p.look]
    g.fillStyle = ink
    g.textAlign = p.look === 'emblem' ? 'left' : 'center'
    g.textBaseline = 'middle'
    g.font = 'bold 30px monospace'
    p.lines.forEach((t, l) => g.fillText(t, p.look === 'emblem' ? x + 14 : x + 128, y + 40 + l * 44, p.look === 'emblem' ? 130 : 236))
  })
  g.fillStyle = '#fff'
  g.fillRect(0, 640, 64, 64)
  const tex = new CanvasTexture(cv)
  tex.colorSpace = SRGBColorSpace
  return tex
}
// Face f of a lot: 0 +x, 1 -x, 2 +z, 3 -z (Drift's face()).
const FACE = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
]
/** Quads for the signs of a plan (positions, uvs, colours), in local metres with the ground under each lot. */
export function signGeometry(plan, groundAt) {
  const pos = [],
    uv = [],
    col = []
  const quad = (c, u, v, rect, tint) => {
    // c centre, u and v half-axes
    const corners = [
      [-1, -1, 0, 1],
      [1, -1, 1, 1],
      [1, 1, 1, 0],
      [-1, -1, 0, 1],
      [1, 1, 1, 0],
      [-1, 1, 0, 0],
    ]
    for (const [a, b, s, t] of corners) {
      pos.push(c[0] + a * u[0] + b * v[0], c[1] + a * u[1] + b * v[1], c[2] + a * u[2] + b * v[2])
      uv.push(rect[0] + s * rect[2], 1 - (rect[1] + t * rect[3]))
      col.push(...tint)
    }
  }
  // neon words first, then posters: two groups (the emitters neon and poster, emissive.js)
  const order = plan.signs.filter((s) => s.kind !== 'lanterns' && s.kind !== 'beacon').sort((a, b) => (a.kind === 'poster') - (b.kind === 'poster'))
  let words = 0
  for (const s of order) {
    if (s.kind !== 'poster') words++
    const [fx, fz] = FACE[s.face]
    const wall = [s.x + fx * (s.wx ?? 0), s.z + fz * (s.wz ?? 0)]
    const g = groundAt(s.x, s.z)
    const along = [-fz, 0, fx] // along the wall
    if (s.kind === 'blade') {
      // a vertical blade standing out of the wall, readable along the street
      const c = [wall[0] + fx * 1.0, g + s.y + s.h / 2, wall[1] + fz * 1.0]
      quad(c, [fx * s.w * 0.5, 0, fz * s.w * 0.5], [0, s.h / 2, 0], atlasRect('word', s.word), [1, 1, 1])
    } else {
      const c = [wall[0] + fx * 0.08, g + s.y + s.h / 2, wall[1] + fz * 0.08]
      const rect = s.kind === 'poster' ? atlasRect('poster', s.poster) : atlasRect('word', s.word)
      quad(c, along.map((a) => (a * s.w) / 2), [0, s.h / 2, 0], rect, [1, 1, 1])
    }
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new Float32BufferAttribute(col, 3))
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  geo.addGroup(0, words * 6, 0)
  geo.addGroup(words * 6, (order.length - words) * 6, 1)
  return geo
}

/** The people's graph: buildings (lots) and residents with home and workplace (fictional, no names). */
export function cityGraph(plan, people) {
  const buildings = new Map()
  for (const l of plan.lots)
    buildings.set(l.id, {
      id: l.id,
      kind: KINDS[l.typ] ?? 'lot',
      district: ZONES[l.zone],
      height_m: Math.round(l.top * 10) / 10,
      x: l.x,
      z: l.z,
      homes: [],
      workers: [],
    })
  for (const p of people) {
    buildings.get(p.home)?.homes.push(p.id)
    buildings.get(p.work)?.workers.push(p.id)
  }
  return { buildings, people: new Map(people.map((p) => [p.id, { id: p.id, home: p.home, work: p.work }])) }
}

export async function titanCity(world, sun) {
  const options = titanCityOptions()
  const governor = sharedGovernor()
  const gen = createDriftGen()
  // One frame from the street to orbit: the globe of the IAU 2015 sphere of
  // Titan (an ENU frame at the city centre), a floating origin that also moves
  // vertically, and a camera whose up follows the body (docs/globe-frame-20261214.md).
  const globe = titanGlobe(SCALE)
  world.globe = globe
  world.originOptions = { ...world.originOptions, vertical: true }
  const root = new Group()
  root.name = 'Drift City (engine)'
  root.scale.setScalar(SCALE)
  const P = [0, 0, 0],
    tq = new Quaternion()
  /** Local point (x, z) at h metres above the sphere -> frame metres (a reused array). */
  const at = (x, z, h = 0) => onSphere(x, z, h, P)
  /** An object stood upright on the sphere at local (x, z), h metres up. */
  const stand = (o, x, z, h = 0) => {
    o.position.fromArray(at(x, z, h))
    o.quaternion.copy(tiltAt(x, z, tq))
    return o
  }

  // ---- landscape ----
  const terrain = createTitanTerrain(gen, { governor, onChange: () => world.revision++ })
  const land = new Group()
  land.scale.setScalar(SCALE)
  land.add(terrain.root)
  const terrainBatch = options.batch ? createMeshBatcher({ source: terrain.root, name: 'Titan terrain' }) : null
  if (terrainBatch) land.add(terrainBatch.root)
  world.add('titanTerrain', land, null, 'Titan landscape')
  world.cleanup(() => {
    terrainBatch?.dispose()
    terrain.dispose()
  })
  /** Frame y (metres) of the ground under local x, z. */
  const groundAt = (x, z) => terrain.groundAt(x, z)
  const heightAt = (x, z) => terrain.heightAt(x, z)
  world.groundAt = (x, z) => groundAt(x / SCALE, z / SCALE) * SCALE
  // Drift's four rooms, each under its place (titan-rooms.js; Drift draws them in place of the city)
  // the players on the stands of a loaded room, and a story's props (titan-props.js; Drift's ROOM_BAND and taleAddProp)
  let props = null
  const rooms = createTitanRooms({
    parent: land,
    places: PLACES.filter((p) => p.room),
    ground: (x, z) => gen.terrainAt(x, z)[0],
    scale: SCALE,
    onChange: () => {
      props?.setBands(rooms.rooms.filter((r) => r.group).map((r) => ({ id: r.id, kind: r.kind })))
      world.revision++
    },
  })
  props = createTitanProps({ parent: land, roomFrameOf: (id) => rooms.rooms.find((r) => r.id === id)?.frame ?? null, onChange: () => world.revision++ })
  world.cleanup(() => props.dispose())
  // Drift's wild forest round the city (titan-wild.js: Drift's wild tree rules, baked forms round the eye)
  const P2 = [0, 0, 0]
  const cityForest = options.wild ? createWildForest(gen, { parent: land, place: (x, z, h) => onSphere(x, z, h, P2), tilt: tiltAt, governor }) : null
  world.cleanup(() => cityForest?.dispose())
  // Drift's fliers: four flocks of mantas round the eye (titan-fliers.js), heard by the city's sound
  const P3 = [0, 0, 0]
  const fliers = createTitanFliers((x, z) => gen.terrainAt(x, z)[0], { parent: land, place: (x, z, h) => onSphere(x, z, h, P3), tilt: tiltAt })
  world.cleanup(() => fliers.dispose())
  world.driftFliers = fliers
  // Measurement only (bench ?benchab=fliers): A has no fliers (no draw, no flocking)
  const fliersBench = { on: true }
  world.cleanup(
    registerToggle('fliers', {
      about: "Drift's four flocks of mantas in #titancity (A: none, B: the flocks, titan-fliers.js)",
      get: () => fliersBench.on,
      set: (on) => ((fliersBench.on = !!on), (fliers.mesh.visible = !!on), world.revision++),
    }),
  )
  // Drift's destinations (titan-sites.js): one at a time, its landscape drawn from its own anchor, as Drift's setAnchor
  let site = null
  function siteFor(dest) {
    if (site?.dest.id === dest.id) return site
    site?.dispose()
    site = createSiteLandscape(dest, { globe, governor, onChange: () => world.revision++, forest: options.wild })
    land.add(site.group)
    if (!wildBench.on) showWild()
    world.revision++
    return site
  }
  world.cleanup(() => site?.dispose())
  // Measurement only (bench ?benchab=wild): A hides the wild forest round the city and at the destination
  const wildBench = { on: true }
  const showWild = () => {
    for (const f of [cityForest, site?.forest]) if (f) for (const m of Object.values(f.meshes)) m.visible = wildBench.on
    world.revision++
  }
  world.cleanup(
    registerToggle('wild', {
      about: "Drift's wild forest in #titancity (A: none, B: the trees round the eye, titan-wild.js)",
      get: () => wildBench.on,
      set: (on) => ((wildBench.on = !!on), showWild()),
    }),
  )
  // Measurement only (bench ?benchab=frond): A draws the wild crowns without Drift's frond glow
  const frondBench = { on: true }
  world.cleanup(
    registerToggle('frond', {
      about: "Drift's frond glow on the wild crowns in #titancity (A: none, B: the tips and bulbs, gpu-mesh.js frondGlow)",
      get: () => frondBench.on,
      set: (on) => {
        frondBench.on = !!on
        for (const f of [cityForest, site?.forest])
          if (f)
            for (const m of Object.values(f.meshes)) {
              const u = m.material.userData
              if (!on && u.frond !== undefined) (u.frondKind = u.frond), delete u.frond
              else if (on && u.frondKind !== undefined) u.frond = u.frondKind
            }
        world.revision++
      },
    }),
  )
  world.cleanup(rooms.dispose)
  // Measurement only (bench ?benchab=rooms): A hides the rooms' fields
  world.cleanup(
    registerToggle('rooms', {
      about: "Drift's four rooms under their places in #titancity (A: hidden, B: drawn, titan-rooms.js)",
      get: () => rooms.root.visible,
      set: (on) => ((rooms.root.visible = !!on), world.revision++),
    }),
  )

  // ---- buildings: shared unit shapes and materials; one item per block (far boxes or full detail) ----
  const S = unitShapes()
  // the share of neon-strip and Chinatown lots round the eye (Drift's EX.neon): the street smog's density and colour
  let neonShare = 0.5
  const facade = facadeMaterial()
  // Drift's Conway's Life boards in the towers' windows (life-board.js): stepped four times a second on the page, a
  // 64 x 120 texture of colour classes the facade reads (gpu-facade.js ldnDrift, driftLife)
  const life = createLifeBoards()
  const lifeTexture = new DataTexture(life.texels, LIFE_TEX.width, LIFE_TEX.height, RedFormat)
  lifeTexture.name = 'Drift Life boards'
  driftLife.texture = lifeTexture
  world.life = life
  world.cleanup(() => {
    if (driftLife.texture === lifeTexture) driftLife.texture = null
    lifeTexture.dispose()
  })
  const stoneFacade = facadeMaterial('Drift City stone facade')
  // the organic towers' ribs, lit floors and Life screens (gpu-facade.js ldnDriftOrganic) on the baked shape
  const organicFacade = facadeMaterial('Drift City organic facade')
  const plain = new MeshStandardMaterial({ roughness: 0.8, metalness: 0.1 })
  // the tube structure (Drift material 64): painted, not bare metal; a metalness of 0.6 reflected the dark
  // environment and made every junction a black disc from above (owner's screenshot, 2026-12-15)
  const metal = new MeshStandardMaterial({ roughness: 0.5, metalness: 0.15 })
  const baked = new MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0 })
  // Emitters (emissive.js): their colour times the kind's radiance, through the exposure of the world's light
  const emitter = (kind, o = {}) => {
    const m = new MeshBasicMaterial({ toneMapped: false, ...o })
    m.userData.emitter = kind
    return m
  }
  const lanternLight = emitter('lantern'),
    stallLamp = emitter('stall-lamp'),
    beaconLight = emitter('beacon'),
    counterGlow = emitter('counter'),
    stripLight = emitter('strip')
  // the red lights on the masts blink as Drift's (scene.wgsl material 10, gpu-mesh.js kind 27 with blink); two in
  // five key the city's Morse (engine/morse.js; a Drift story's `# morse:` sets the message: world.driftMorse)
  const morse = createMorse()
  beaconLight.userData.blink = true
  world.driftMorse = morse
  const doc = globalThis.document?.createElement ? globalThis.document : null
  const texture = (canvas, repeat = false) => {
    const t = new CanvasTexture(canvas)
    t.colorSpace = SRGBColorSpace
    if (repeat) t.wrapS = t.wrapT = RepeatWrapping
    return t
  }
  // the light the stall lamps pool on the paving (added: AdditiveBlending, as the cars' beams)
  const poolLight = emitter('pool', { map: doc ? texture(drawPool(doc)) : null, transparent: true, blending: AdditiveBlending, depthWrite: false })
  const paving = new MeshStandardMaterial({ map: doc ? texture(drawPaving(doc), true) : null, roughness: 0.7, metalness: 0 })
  paving.userData.marketStone = true
  // the stalls and goods: Drift's matt wood and canvas (spec 0.04)
  const fruitSkin = new MeshStandardMaterial({roughness: .32, metalness: 0, vertexColors: true})
  const marketMatt = new MeshStandardMaterial({ roughness: 0.9, metalness: 0 })
  // the awnings' cloth: as the stalls, and lit from behind by the lamps under it (gpu-mesh.js lampGrid)
  const awningCloth = new MeshStandardMaterial({ roughness: 0.9, metalness: 0, vertexColors: true, side: DoubleSide })
  awningCloth.userData.translucent = AWNING_TRANSLUCENCY
  // the market's own materials, marked for the bench switch ?benchab=market (their clones in the batches keep it)
  for (const m of [stallLamp, counterGlow, poolLight, paving, fruitSkin, marketMatt, awningCloth]) m.userData.market = true
  // the tubes' glass (scene.wgsl tubesFx): clear, the sky reflected by Fresnel's law and nothing else. Drift's
  // 0.015 + 0.2 (1 - cos)^5 of a reflection at 0.45 - 0.2 W of the sky is a coat of 0.08 on a sheet with no colour of
  // its own (gpu-mesh.js coatOver). A pale sheet at 0.2 drew a milky band across the view behind every market.
  const glass = new MeshStandardMaterial({ color: '#000000', transparent: true, opacity: 0, roughness: 0.05, metalness: 0, depthWrite: false, side: DoubleSide })
  glass.userData.coat = 0.08
  glass.userData.tubeGlass = true
  const atlas = options.signs && doc ? drawAtlas(doc) : null
  const signMaterial = atlas ? [emitter('neon', { map: atlas, side: DoubleSide }), emitter('poster', { map: atlas, side: DoubleSide })] : null
  const forms = {
    // Bake sizes chosen for the instance counts of a district (docs/titan-world-20261214.md, measurements),
    // and coarser bakes for the mid band (section 8): indices 4,740 / 1,962, 2,940 / 1,368, 8,628 / 1,920, 2,526 / 600.
    crystal: bakeGeometry(bakeTitanForm('crystal', 36)),
    organic: bakeGeometry(bakeTitanForm('organic', 28)),
    pagoda: bakeGeometry(bakeTitanForm('pagoda')),
    stall: bakeGeometry(bakeTitanForm('teaStall', 28)),
    // Drift's city trees (planBlock cityTrees: up to about 600 a forested block) at level 3 (26 vertices: Drift's crown
    // is an ellipsoid and two spheres); level 2 (105) near made the phone tier refuse 10 of the market's blocks
    tree: formGeometry(bakeForm(FORMS[0], 3)),
    crystalMid: bakeGeometry(bakeTitanForm('crystal', 24)),
    organicMid: bakeGeometry(bakeTitanForm('organic', 20)),
    stallMid: bakeGeometry(bakeTitanForm('teaStall', 14)),
    treeMid: formGeometry(bakeForm(FORMS[0], 3)),
    // Drift's megatower, the ringed spire in the core (one block: DESIGN.spire), baked once at 2.3 m cells
    giant: giantGeometry(gen),
    // the ruin (about 11 a block in the core): one bake of 631 vertices at every detailed distance (in two bands it
    // took four more draws, over the Quest's 100; a finer bake of 2,071 made the phone tier refuse blocks)
    ruin: ruinGeometry(gen, 24),
  }
  // The two bands of a detailed block (titan-city-stream.js): the shapes that change with distance.
  const BANDS = {
    near: { crystal: forms.crystal, organic: forms.organic, stall: forms.stall, tree: forms.tree, tube: S.tube, junction: S.junction, column: S.column, step: 26 },
    mid: { crystal: forms.crystalMid, organic: forms.organicMid, stall: forms.stallMid, tree: forms.treeMid, tube: S.tubeMid, junction: S.junctionMid, column: S.columnMid, step: 52 },
  }
  const BANDED = new Set(['crystal', 'organic'])
  const meshOf = {
    wall: [S.box, facade],
    stone: [S.box, stoneFacade],
    ledge: [S.box, plain],
    walk: [S.box, plain],
    mast: [S.box, plain],
    cap: [S.cap, plain],
    gable: [S.gable, plain],
    drum: [S.drum, facade],
    // Drift's round towers (scene.wgsl modern, 0.4 <= v < 0.72: a rounded rectangle with corners of 0.85 of the
    // half width, so near a cylinder): a drum of 20 sides
    round: [S.round, facade],
    roundStone: [S.round, stoneFacade],
    dome: [S.dome, plain],
    ring: [S.halo, stripLight],
    strip: [S.box, stripLight],
    wheel: [S.wheel, plain],
    crystal: [forms.crystal, baked],
    organic: [forms.organic, baked],
    pagoda: [forms.pagoda, baked],
    giant: [forms.giant, facade],
    ruin: [forms.ruin, baked],
  }
  // vertices for the governor: the template's vertices times its instances (what the vertex stage runs)
  const vertsOf = (g) => g.attributes.position.count
  const a = new Vector3(),
    b = new Vector3(),
    zAxis = new Vector3(0, 0, 1),
    yAxis = new Vector3(0, 1, 0),
    q = new Quaternion()
  // Instances of a block are written in the block's tangent frame (metres from its centre, y up); the block item
  // stands on the sphere at its centre (the drop across a 208 m block from that plane is 2 mm). A block is three
  // items: the core (buildings, lights, signs) and two bands, near and mid, of the shapes that change with distance
  // (tubes, junctions, park trees, tea stalls, crystal houses, organic towers); the stream shows one band.
  function blockGroup(plan, name) {
    const g = new Group()
    g.name = name + ' ' + plan.key
    stand(g, plan.centre[0], plan.centre[1], 0)
    return g
  }
  function itemOf(g, meshes, extra = null) {
    let vertices = extra ? extra.attributes.position.count : 0,
      bytes = extra ? extra.attributes.position.count * 32 : 0
    for (const m of meshes) {
      vertices += m.count * vertsOf(m.geometry)
      bytes += m.count * 76
    }
    return { object: g, vertices, bytes, meshes, extra }
  }
  function adder(g, meshes) {
    return (geometry, material, list, write, name) => {
      if (!list.length) return
      const m = instanced(geometry, material, list, write, name)
      meshes.push(m)
      g.add(m)
    }
  }
  const writePart = (cx, cz) => (o, p, c) => {
    o.position.set(p.x - cx, p.y, p.z - cz)
    o.rotation.set(p.rx ?? 0, p.ry, 0)
    o.scale.set(p.sx, p.sy, p.sz)
    c.setRGB(...p.tint)
  }
  function bandItem(plan, band) {
    const [cx, cz] = plan.centre
    const L = BANDS[band]
    const g = blockGroup(plan, 'Drift block ' + band)
    const meshes = []
    const add = adder(g, meshes)
    for (const name of BANDED) add(L[name], name === 'organic' ? organicFacade : baked, plan.parts.filter((p) => p.mesh === name), writePart(cx, cz), 'Drift ' + name)
    // Drift's city trees (broadleaf crown, ported in nature-forms.js): level 3 in both bands
    add(L.tree, baked, plan.trees, (o, t, c) => {
      // the bake's 11.6 m stands for Drift's trunk height plus its crown (2.6 R), times its scale hash (titan-wild.js)
      const k = ((t.th + 2.6 * t.R) / 11.6) * t.s
      o.position.set(t.x - cx, 0, t.z - cz)
      o.rotation.set(0, t.h * 6.28, 0)
      o.scale.set(k, k, k)
      // Drift's Titan flora (scene.wgsl material 4): dark waxy fronds in ochres, maroons and olive, varying from
      // plant to plant; the bake's green times this tint gives those tones (darker, warmer, violet in the haze)
      const h = t.h * 6.283
      c.setRGB(1.25 + 0.35 * Math.sin(h), 0.62 + 0.2 * Math.sin(h + 2.1), 0.95 + 0.4 * Math.sin(h + 4.2))
    }, 'Drift city trees')
    // the night markets' tea stalls (Drift's propSDF case 1, baked); the market stalls are boxes (titan-market.js)
    add(L.stall, baked, plan.stalls.filter((s) => s.kind === 'tea'), (o, s, c) => {
      o.position.set(s.x - cx, 0, s.z - cz)
      o.rotation.set(0, s.ry, 0)
      // Drift's own size (scene.wgsl propSDF case 1 is in metres); canopies in Drift's market reds and ambers,
      // brighter than the bake (a tint over 1) as Drift's stalls glow under their own lamps
      o.scale.setScalar(1.15)
      c.setRGB(2.4 + 0.6 * s.s, 0.7 + 0.6 * s.s, 0.3)
    }, 'Drift tea stalls')
    // the sealed traffic tubes (pieces of up to 26 m near, 52 m in the mid band; a straight line in one piece a run),
    // their junction drums and columns
    add(L.tube, glass, plan.tubeRuns ? tubeSpans(gen, plan.tubeRuns, L.step) : plan.tubes, (o, t, c) => {
      a.set(t.a[0] - cx, t.a[1], t.a[2] - cz)
      b.set(t.b[0] - cx, t.b[1], t.b[2] - cz)
      const d = b.clone().sub(a)
      o.position.copy(a)
      o.quaternion.copy(q.setFromUnitVectors(zAxis, d.clone().normalize()))
      o.scale.set(1.7, 1.7, d.length())
      c.setRGB(1, 1, 1)
    }, 'Drift tubes')
    add(L.junction, metal, plan.junctions, (o, j, c) => {
      o.position.set(j.x - cx, j.y0, j.z - cz)
      o.rotation.set(0, 0, 0)
      o.scale.set(2 * j.r, j.h, 2 * j.r)
      // Drift's bronze-green paint (0.16, 0.26, 0.22); a station is a glazed drum, dark glass (0.04 to 0.07) lit
      // from inside, here lighter as the instance has no glow of its own
      if (j.station) c.setRGB(0.12, 0.16, 0.17)
      else c.setRGB(0.16, 0.26, 0.22)
    }, 'Drift tube junctions')
    // a station's glazing lit from inside and its band of lettering (scene.wgsl material 65: warm (1, .82, .55) at
    // 0.2 + 1.3 W on 82 % of the glazing, from 1.8 m under the tube line to 2.5 m over it; the lettering's band to the
    // drum's top in cyan (.3, .9, 1), about 0.9 (0.4 + W)): emitter drums just outside the glass, in the LED strips'
    // draw (1.8 (0.3 + W): the glazing at 0.54 of it, the lettering at 0.5)
    const ringAt = (y0, h, k, t) => (j) => ({ x: j.x, y: TUBE_Y + y0, z: j.z, r: j.r + 0.03, h, tint: t.map((v) => v * k) })
    const stations = plan.junctions.filter((j) => j.station).flatMap((j) => [ringAt(-1.8, 4.3, 0.54, [1, 0.82, 0.55])(j), ringAt(2.5, 1.5, 0.5, [0.3, 0.9, 1])(j)])
    add(S.halo, stripLight, stations, (o, j, c) => {
      o.position.set(j.x - cx, j.y, j.z - cz)
      o.rotation.set(0, 0, 0)
      o.scale.set(2 * j.r, j.h, 2 * j.r)
      c.setRGB(...j.tint)
    }, 'Drift station glazing')
    add(L.column, metal, plan.columns, (o, k, c) => {
      o.position.set(k.x - cx, 0, k.z - cz)
      o.rotation.set(0, 0, 0)
      o.scale.set(2 * k.r, k.h, 2 * k.r)
      c.setRGB(0.16, 0.26, 0.22)
    }, 'Drift tube columns')
    return itemOf(g, meshes)
  }
  function detailItem(blk, plan) {
    const [cx, cz] = plan.centre
    const g = blockGroup(plan, 'Drift block')
    const meshes = []
    const add = adder(g, meshes)
    const byMesh = {}
    const stoneOf = { wall: 'stone', round: 'roundStone' }
    for (const p of plan.parts) if (!BANDED.has(p.mesh)) (byMesh[(p.stone && stoneOf[p.mesh]) || p.mesh] ??= []).push(p)
    for (const [name, list] of Object.entries(byMesh)) {
      const [geometry, material] = meshOf[name]
      add(geometry, material, list, writePart(cx, cz), 'Drift ' + name)
    }
    // strings of lanterns along the markets' aisles (lanternStrings: a continuous band of light over the stalls)
    // and beacons on the masts: emitters (emissive.js), colour times the kind's radiance
    const lanterns = [],
      beacons = [],
      wires = [],
      poles = []
    for (const s of plan.signs)
      if (s.kind === 'lanterns') {
        const str = lanternStrings(s)
        for (const l of str.lanterns) lanterns.push({ x: l.x - cx, y: l.y, z: l.z - cz, sx: 0.2, sy: 0.26, sz: 0.2, ry: 0, rx: 0, tint: l.c })
        wires.push(...str.wires)
        poles.push(...str.poles)
      } else if (s.kind === 'beacon') beacons.push({ x: s.x - cx, y: s.y, z: s.z - cz, sx: s.w, sy: s.w, sz: s.w, ry: 0, rx: 0, tint: [1, 0.12, 0.03] })
    // the markets: Drift's stalls, goods, lamps, the light on the paving and the paving (titan-market.js)
    const mk = marketPieces(plan, cx, cz)
    const piece = (o, p, c) => {
      o.position.set(p.x, p.y, p.z)
      o.rotation.set(p.rx, p.ry, 0, 'YXZ')
      o.scale.set(p.sx, p.sy, p.sz)
      c.setRGB(...p.tint)
    }
    add(S.ball, lanternLight, [...lanterns, ...mk.lanterns], piece, 'Drift lanterns')
    add(S.ball, beaconLight, beacons, piece, 'Drift beacons')
    add(S.ball, stallLamp, mk.lamps, piece, 'Drift stall lamps')
    add(S.cube, marketMatt, mk.boxes, piece, 'Drift market stalls')
    add(S.awning, awningCloth, mk.awnings, piece, 'Drift market awnings')
    add(S.cube, counterGlow, mk.strips, piece, 'Drift counter strips')
    add(S.jar, marketMatt, mk.cylinders, piece, 'Drift market goods')
    add(S.apple, fruitSkin, mk.produce, piece, 'Drift market fruit')
    add(S.paving, paving, mk.floors, piece, 'Drift market paving')
    add(S.pool, poolLight, mk.pools, piece, 'Drift lamp pools')
    // the wires (a short straight piece from lantern to lantern) and the poles that carry them
    add(S.box, plain, wires, (o, w, c) => {
      a.set(w.a[0] - cx, w.a[1], w.a[2] - cz)
      b.set(w.b[0] - cx, w.b[1], w.b[2] - cz)
      const d = b.clone().sub(a)
      o.position.copy(a)
      o.quaternion.copy(q.setFromUnitVectors(yAxis, d.clone().normalize()))
      o.scale.set(0.03, d.length(), 0.03)
      c.setRGB(0.05, 0.045, 0.04)
    }, 'Drift lantern wires')
    add(S.box, plain, poles, (o, p, c) => {
      o.position.set(p.x - cx, 0, p.z - cz)
      o.rotation.set(0, 0, 0)
      o.scale.set(0.09, p.h, 0.09)
      c.setRGB(0.09, 0.08, 0.07)
    }, 'Drift lantern poles')
    let signGeo = null
    if (signMaterial && plan.signs.some((s) => s.kind !== 'lanterns' && s.kind !== 'beacon')) {
      signGeo = signGeometry(plan, (x, z) => heightAt(x, z)).translate(-cx, 0, -cz)
      const signs = new Mesh(signGeo, signMaterial)
      signs.name = 'Drift signs'
      g.add(signs)
    }
    const core = itemOf(g, meshes, signGeo)
    const bands = { near: bandItem(plan, 'near'), mid: bandItem(plan, 'mid') }
    return {
      ...core,
      bands,
      dispose() {
        for (const it of [core, bands.near, bands.mid]) for (const m of it.meshes) m.dispose()
        signGeo?.dispose()
      },
    }
  }
  function farItem(blk) {
    const list = options.far ? farOfBlock(gen, blk.bx, blk.bz) : []
    if (!list.length) return null
    const [cx, cz] = blk.centre
    const m = instanced(S.boxOpen, facade, list, (o, f, c) => {
      o.position.set(f.x - cx, 0, f.z - cz)
      o.rotation.set(0, 0, 0)
      o.scale.set(2 * f.wx, Math.max(2, f.h), 2 * f.wz)
      c.setRGB(...f.tint)
    }, 'Drift skyline ' + blk.key)
    stand(m, cx, cz, 0)
    m.userData.vertices = m.count * vertsOf(S.boxOpen)
    // a batch chunk of 8 x 8 blocks (1.7 km): a block going in or out of detail rebuilds its chunk, not the skyline
    // Centre one column on x = 0 to group the thin strips at the city edges.
    m.userData.batchChunk = 'f' + Math.floor((blk.bx + 4) / 8) + ',' + Math.floor(blk.bz / 8)
    // what the haze test needs: the tallest box (m) and the ground under the block (m above the sphere)
    m.userData.top = list.reduce((t, f) => Math.max(t, f.h), 0)
    m.userData.ground = heightAt(cx, cz)
    return m
  }

  // ---- the city graph: each building's residents and workers (features_at). The people who walk are the shared
  // characters (titan-crowd.js, mounted below), not these records. ----
  const graph = { buildings: new Map(), people: new Map() }
  const perBlock = options.people ? (options.lite ? 40 : 96) : 0
  function onPlan(plan) {
    const seed = Math.floor(gen.hsh(plan.bx, plan.bz, 317) * 1e6)
    const people = perBlock ? residents(gen, plan.lots, perBlock, { seed, id: (k) => 'person:' + plan.key + ':' + k }) : []
    const g = cityGraph(plan, people)
    for (const [k, v] of g.buildings) graph.buildings.set(k, v)
    for (const [k, v] of g.people) graph.people.set(k, v)
  }
  // Far boxes hidden by the haze (preset.haze, as the mesh pass draws it) are not drawn: the test takes the block's
  // nearest point and its tallest box, whose line of sight has the least haze, at a few heights.
  let hazeEye = null
  const LN_HIDDEN = Math.log(400) // the haze leaves under 0.25 % of the box's own colour: under one step of 255
  function farVisible(blk) {
    const hz = world.preset?.haze
    const m = blk.far
    if (!hz || !hazeEye || !m) return true
    const dens = hz.density * SCALE,
      fall = hz.falloff * SCALE,
      clear = hz.clear / SCALE
    const half = (BLOCK_LOTS * gen.C) / 2
    const dxz = Math.hypot(Math.max(0, Math.abs(hazeEye.x - blk.centre[0]) - half), Math.max(0, Math.abs(hazeEye.z - blk.centre[1]) - half))
    const h0 = Math.max(0, hazeEye.h)
    const e0 = Math.exp(-fall * h0)
    for (const k of [1, 0.6, 0.3]) {
      const ht = m.userData.ground + k * m.userData.top
      const d = Math.max(Math.hypot(dxz, ht - h0), 1e-3)
      const tt = Math.max(d - clear, 0) / (1 + Math.max(d - 57 * clear, 0) / (257 * clear))
      const dh = ((ht - h0) * tt) / d
      const od = Math.abs(fall * dh) > 1e-4 ? ((e0 - Math.exp(-fall * (h0 + dh))) * tt) / (fall * dh) : e0 * tt
      if (dens * od < LN_HIDDEN) return true
    }
    return false
  }
  const t0 = performance.now()
  const stream = createCityStream(gen, { far: farItem, detail: detailItem }, { governor, tubes: options.tubes, onPlan, detail: options.detail ?? STREAM_DEFAULTS.detail, farVisible })
  const planMs = performance.now() - t0
  root.add(stream.root)
  // Merged draws (mesh-batch.js): one batcher for the far boxes, one for the detail blocks, each in chunks (8 x 8
  // blocks far, 4 x 4 blocks of detail: the items' batchChunk) with mesh-batch.js's time slice (budgetMs), so a jump
  // rebuilds a chunk or two a frame. The detail batcher goes first; settle() then keeps a block's far boxes drawn
  // until its detail is in the batch.
  const BUDGET_MS = 3
  const farBatch = options.batch ? createMeshBatcher({ source: stream.farRoot, name: 'Drift skyline', budgetMs: BUDGET_MS }) : null
  const detailBatch = options.batch ? createMeshBatcher({ source: stream.detailRoot, name: 'Drift City', budgetMs: BUDGET_MS }) : null
  if (farBatch) root.add(farBatch.root, detailBatch.root)
  // Measurement only (bench ?benchab=market, ab-toggles.js): A hides the market's pieces (titan-market.js), B draws
  // them. Applied to the drawn meshes after each batch update (the batches draw clones of the materials).
  const bench = { market: true }
  const showMarket = () => {
    for (const r of [detailBatch?.root ?? stream.detailRoot]) r?.traverse((o) => o.material?.userData?.market && (o.visible = bench.market))
  }
  // Measurement only: ?benchab=tubeglass (A: the old pale sheet, opacity 0.2, no coat; B: Drift's clear glass) and
  // ?benchab=lifeboards (A: no boards, the facade skips them; B: Drift's boards), applied to the drawn clones
  const tubeGlassAs = (on) =>
    root.traverse((o) => {
      const m = o.material
      if (!m?.userData?.tubeGlass) return
      m.opacity = on ? 0 : 0.2
      m.color.set(on ? '#000000' : '#c9e4f0')
      m.userData.coat = on ? 0.08 : 0
    })
  bench.tubeglass = true
  bench.lifeboards = true
  const unGlass = registerToggle('tubeglass', { about: "The traffic tubes' glass in #titancity (A: a pale sheet at 0.2, B: Drift's clear glass with the sky by Fresnel)", get: () => bench.tubeglass, set: (on) => ((bench.tubeglass = !!on), tubeGlassAs(bench.tubeglass)) })
  const unLife = registerToggle('lifeboards', { about: "Drift's Life boards in #titancity's tower windows (A: none, B: on the towers Drift chooses)", get: () => bench.lifeboards, set: (on) => ((bench.lifeboards = !!on), (driftLife.texture = on ? lifeTexture : null)) })
  // ?benchab=hazealoft (A: no haze aloft, B: Titan's haze aloft, HAZE_HIGH)
  const highHaze = () => HAZE_HIGH.map((l) => ({ density: l.density / SCALE, falloff: l.falloff / SCALE }))
  const unHigh = registerToggle('hazealoft', {
    about: "Titan's haze aloft in #titancity's mesh pass (A: none, B: Drift's space-view haze, two layers)",
    get: () => !!world.preset?.haze?.high,
    set: (on) => {
      if (world.preset?.haze) world.preset.haze.high = on ? highHaze() : null
    },
  })
  world.cleanup(unGlass)
  world.cleanup(unLife)
  world.cleanup(unHigh)
  const untoggle = registerToggle('market', { about: "Drift's market in #titancity (A: none, B: stalls, goods, lamps, pools, paving)", get: () => bench.market, set: (on) => ((bench.market = !!on), showMarket()) })
  const cityBatch = farBatch
    ? {
        update() {
          let change = detailBatch.update()
          if (!bench.market && change) showMarket()
          if (!bench.tubeglass && change) tubeGlassAs(false)
          const drawn = new Set(detailBatch.members())
          stream.settle((o) => drawn.has(o))
          if (farBatch.update()) change = true
          return change
        },
        get stats() {
          const a = farBatch.stats,
            b = detailBatch.stats
          return { meshes: a.meshes + b.meshes, chunks: a.chunks + b.chunks, items: a.items + b.items, pending: a.pending + b.pending, rebuilds: a.rebuilds + b.rebuilds, bytes: a.bytes + b.bytes, maxBuildMs: { far: Math.round(a.maxBuildMs), detail: Math.round(b.maxBuildMs) } }
        },
      }
    : null
  world.cleanup(() => {
    untoggle()
    farBatch?.dispose()
    detailBatch?.dispose()
    stream.dispose()
  })

  const PODS_MAX = 1024
  const podMesh = options.tubes ? new InstancedMesh(S.pod, plain, PODS_MAX) : null
  if (podMesh) {
    podMesh.name = 'Drift pods'
    podMesh.count = 0
    podMesh.frustumCulled = false
    root.add(podMesh)
  }
  let pods = []
  // Pods fade in and out (they shrink to nothing over FADE_S) when their block gains or loses detail, in place of
  // appearing and vanishing at once.
  const FADE_S = 1.5
  const traffic = createFader(PODS_MAX)
  const C = gen.C
  // Pods: one a lane on each tube line of a block drawn in detail, at 9 to 15 m/s, along the block's side.
  function podsOf(plan) {
    const lines = new Map()
    for (const t of plan.tubes) lines.set(t.ax + ':' + t.k, (lines.get(t.ax + ':' + t.k) ?? 0) + 1)
    const out = []
    const S0 = BLOCK_LOTS * C
    for (const [key, n] of lines) {
      if (n < 8) continue
      const [ax, k] = key.split(':').map(Number)
      const lo = (ax === 0 ? plan.bz : plan.bx) * S0
      for (let lane = 0; lane < 2; lane++) {
        const h = gen.hsh(k, ax * 7 + lane * 3 + plan.bx * 31 + plan.bz * 17, 890)
        out.push({ ax, k, kid: ax === 0 ? k : k + 7777, lane, lo, span: S0, at: h * S0, v: (9 + 6 * gen.hsh(k, lane, 891)) * (lane ? 1 : -1), tint: NEON[Math.floor(h * 6)] })
      }
    }
    return out
  }
  function detailChanged() {
    // nearest blocks first, so the cap keeps the crowd round the eye
    const e = hazeEye
    const shown = stream.shownDetail()
    if (e) shown.sort((a, b) => Math.hypot(a.centre[0] - e.x, a.centre[1] - e.z) - Math.hypot(b.centre[0] - e.x, b.centre[1] - e.z))
    pods = podMesh ? shown.flatMap((plan) => podsOf(plan).map((p, i) => ({ ...p, id: plan.key + ':' + i }))).slice(0, PODS_MAX) : []
    // the first set is there at once; later changes fade
    const first = !traffic.list.length
    if (podMesh && traffic.sync(pods, first)) {
      const c = new Color()
      traffic.list.forEach((e, i) => podMesh.setColorAt(i, c.set(e.item.tint)))
      if (podMesh.instanceColor) podMesh.instanceColor.needsUpdate = true
    }
  }
  // Drift's neon scan (main.js EX.neon): once a second, the share of neon-strip and Chinatown lots in 9 x 9 lots
  // three apart round the eye; the smog follows it slowly
  let neonScan = 0,
    neonTarget = neonShare,
    // Drift's smog noises at the eye (smogOf), in Drift's local metres
    smogAt = null
  function updateSmog(l, look) {
    const now = performance.now()
    if (now < neonScan) return
    const first = !neonScan
    neonScan = now + 1000
    const cx0 = Math.floor(l.x / gen.C),
      cz0 = Math.floor(l.z / gen.C)
    let n = 0
    for (let j = -4; j <= 4; j++)
      for (let i = -4; i <= 4; i++) {
        const c = gen.cellAt(cx0 + i * 3, cz0 + j * 3)
        const z = (c.fl >> 15) & 7
        if (!c.wild && (z === 1 || z === 3)) n++
      }
    neonTarget = n / 81
    // Drift takes its smog's noises where each ray is, 35 to 200 m out; one value for the view: their mean along the
    // view's heading over that span (at the eye when there is no heading)
    let dx = (look?.x ?? l.x) - l.x,
      dz = (look?.z ?? l.z) - l.z
    const dl = Math.hypot(dx, dz)
    dx = dl > 1e-6 ? dx / dl : 0
    dz = dl > 1e-6 ? dz / dl : 0
    let hue = 0,
      patch = 0
    for (let t = 35; t <= 200; t += 33) {
      hue += gen.vnoise((l.x + dx * t) / 140, (l.z + dz * t) / 140, 34) / 6
      patch += gen.vnoise((l.x + dx * t) / 350, (l.z + dz * t) / 350, 33) / 6
    }
    smogAt = { hue, patch }
    // in a second, half way (Drift: dt 0.5 a second)
    neonShare = first ? neonTarget : neonShare + (neonTarget - neonShare) * 0.4
    // the compositor's layers node turns the street smog on and off (world.streetSmog)
    // and the haze (world.titanHaze)
    const wantHaze = world.titanHaze !== false
    if (world.preset && hazeFull && wantHaze !== !!world.preset.haze) {
      world.preset = { ...world.preset, haze: wantHaze ? hazeFull : null }
      world.revision++
    }
    const hz = world.preset?.haze
    if (hz) hz.smog = world.streetSmog === false ? null : smogFor(clock.look)
  }
  /** Stream the city for an eye in frame metres: blocks, then the batch. */
  function streamCity(p, perUpdate, lookAt) {
    const l = fromSphere(p)
    const alt = l.h - heightAt(l.x, l.z)
    hazeEye = l
    updateSmog(l, lookAt ? fromSphere(lookAt) : null)
    let change = stream.update([l.x, l.z], alt, perUpdate ? { perUpdate } : {})
    if (change) detailChanged()
    if (cityBatch?.update()) change = true
    else if (!cityBatch) stream.settle(() => true)
    if (change) world.revision++
    return { ...l, alt }
  }

  // ---- methane snow: one instanced mesh of flakes in a box round the eye (look 'snow', or a story's weather) ----
  const snow = createSnow(options.lite ? 900 : 2400)
  snow.mesh.visible = false
  root.add(snow.mesh)
  world.add('titanCity', root, null, 'Drift City (engine)')
  // world units a metre, for the compositor (the depth of field, haze and markers read depth in metres)
  world.unitsPerMetre = SCALE

  // ---- sky and time (titan-utc), lights ----
  const key = new DirectionalLight(0xffd0a0, 2)
  const fill = new HemisphereLight(0xf0b27a, 0x4a3024, 1.3)
  world.scene.add(key, fill)
  world.cleanup(() => world.scene.remove(key, fill))
  const clock = { time_system: 'titan-utc', value: options.time, instant: null, look: 'day' }
  // a story's weather (world.driftWeather): true, false, or null for the look's own
  const weather = { snow: null }
  const snowOn = (look) => weather.snow ?? look === 'snow'
  // The exposure of the emitters (emissive.js): Titan's noon white is 600 cd/m² (Drift's fiction), this light's
  // white at noon (the key at full height and Drift's ambient by day) its engine value.
  const linRGB = (c, k) => (Array.isArray(c) ? new Color().setRGB(...c) : new Color(c)).multiplyScalar(k * DRIFT_LIGHT).toArray()
  const dayAmb = driftAmbient(DRIFT_TOD.day)
  const dayWhite = whiteLinear({ key: linRGB(LOOKS.day.key, LOOKS.day.light), up: linRGB(dayAmb.up, 1), down: linRGB(dayAmb.down, 1) })
  const smogFor = (look) => {
    const sm = smogOf(look, neonShare, smogAt)
    return { density: sm.density / SCALE, color: sm.color }
  }
  let hazeFull = null
  // ---- the Saturn system (titan-space.js): Drift's space destinations, at their true distances in Drift's frame ----
  // space.on while the eye is farther than SPACE_FROM from Titan's centre: the city and the landscape are hidden, the
  // sky is space's, the planes and the light come from the bodies (the globe camera stops at 10,000 km up).
  const space = { on: false, sys: null, matrix: null, inv: null, sky: null, sunKey: '', up: null }
  world.titanSpace = space
  const spaceSky = (P) => ({ ...P, planetRadius: 0, top: [0, 0, 0], middle: [0.002, 0.002, 0.003], horizon: [0.004, 0.004, 0.005], cloud: 0, stars: 1, moons: [], haze: null })
  function spaceFrame() {
    if (space.matrix) return space
    const C0 = globe.centre
    const ax = (lon, lat) => {
      const v = globe.point(lon, lat, 0).map((x, i) => x - C0[i])
      const l = Math.hypot(...v)
      return v.map((x) => x / l)
    }
    // Drift's frame: +X the sub-Saturn point (0 N 0 E), +Y the north pole, +Z 0 N 90 E; km
    space.matrix = driftToScene(ax(0, 0), ax(0, 90), ax(90, 0), C0.map((v) => v * SCALE), 1000 * SCALE)
    space.inv = space.matrix.clone().invert()
    return space
  }
  /** Drift's frame (km) <-> the scene (world units): points, and directions (unit). */
  const sceneOf = (q) => new Vector3(...q).applyMatrix4(spaceFrame().matrix).toArray()
  const driftOf = (v) => new Vector3(...v).applyMatrix4(spaceFrame().inv).toArray()
  const driftDir = (v) => new Vector3(...v).transformDirection(spaceFrame().inv).toArray()
  const sceneDir = (v) => new Vector3(...v).transformDirection(spaceFrame().matrix).toArray()
  function saturnSystem() {
    if (space.sys) return space.sys
    space.sys = createSaturnSystem({ lite: !!options.lite })
    const g = space.sys.group
    g.matrixAutoUpdate = false
    g.matrix.copy(spaceFrame().matrix)
    g.visible = false
    world.add('titanSpace', g, null, 'Saturn system')
    world.cleanup(() => space.sys?.dispose())
    return space.sys
  }
  const spaceSun = () => driftDir(space.on && space.sky ? space.sky.sun : world.preset?.sun ?? [0, 1, 0])
  /** A space destination's view (Drift's camera) in world units, for go_to and the address key place=. */
  const spaceSceneView = (p) => {
    const v = spaceView(p.id, spaceSun())
    return { label: p.name, id: p.id, space: true, note: p.note, camera: sceneOf(v.eye), target: sceneOf(v.look), up: sceneDir(v.up), near: 0.001, far: 1e10 }
  }
  function applySky({ sun: s, saturn, look }) {
    const L = LOOKS[look]
    const P = world.preset ?? {}
    world.preset = {
      ...P,
      sun: s.slice(),
      planet: saturn.slice(),
      planetRadius: Math.sin(Math.atan(60268 / 1221870)),
      // the space view (gpu-ocean.js saturn, moonGlow): Titan orbits in Saturn's ring plane, so the rings are seen
      // edge-on, a line through the disc; their normal is Titan's north pole as seen from the city (58 N); the sun
      // lights the planet as it lights the city. Drift's two moons (fiction, skyExtras) glow in the sky.
      planetAxis: TITAN_POLE,
      planetLight: s.slice(),
      moons: DRIFT_MOONS.map(({ dir, r, color }) => ({ dir, r, color })),
      ...hazedSky(look),
      halo: L.halo,
      stars: L.stars,
      cloud: L.cloud,
      light: L.light,
      // height haze in world units (gpu-mesh.js): extinction at height 0, falloff with height, clear distance
      // (the compositor's layers node turns it off: world.titanHaze false)
      haze: (hazeFull = {
            density: HAZE[look] / SCALE,
            falloff: HAZE.falloff / SCALE,
            clear: HAZE.clear * SCALE,
            smog: world.streetSmog === false ? null : smogFor(look),
            high: HAZE_HIGH.map((l) => ({ density: l.density / SCALE, falloff: l.falloff / SCALE })),
          }) && world.titanHaze !== false ? hazeFull : null,
    }
    snow.mesh.visible = snowOn(look)
    // the key: the sun (held at the horizon as it sets), or at night Drift's moon A, Rhea (main.js: the night's sun
    // turns to it), in Drift's moonglow colour
    if (L.moonlit) key.position.fromArray(DRIFT_MOONS[0].dir).multiplyScalar(100)
    else key.position.set(s[0], Math.max(s[1], 0.02), s[2]).multiplyScalar(100)
    key.intensity = DRIFT_LIGHT * L.light * (L.moonlit ? 1 : Math.max(0.15, Math.min(1, s[1] * 3 + 0.2)))
    if (Array.isArray(L.key)) key.color.setRGB(...L.key)
    else key.color.set(L.key)
    const amb = driftAmbient(DRIFT_TOD[look])
    fill.color.setRGB(...amb.up)
    fill.groundColor.setRGB(...amb.down)
    fill.intensity = DRIFT_LIGHT
    // the air: Drift's fog colour of the look (linear; the night's teal-grey 0.045, 0.06, 0.07)
    world.scene.fog?.color.setRGB(...DRIFT_TOD[look].fog)
    clock.look = look
    // the lighting name for the compositor's looks (compositor-view.js placeTime)
    world.lighting = look
    // the emitters' exposure and level (the key stops at the horizon; the level follows the sun itself)
    world.emission = { body: 'titan', dayWhite, sunUp: s[1] }
    // out among Saturn's moons (titan-space.js): the sky of space, not Titan's
    if (space.on) {
      space.sky = world.preset
      world.preset = spaceSky(world.preset)
    }
    world.revision++
  }
  function setInstant(iso) {
    const s = skyAt(gen, iso)
    clock.value = iso
    clock.instant = s.instant
    applySky(s)
    return s
  }
  // A look by name (Drift's day, dusk, night, snow), as the set_time tool and the address key time=night
  function setLook(look) {
    const el = look === 'day' ? 30 : look === 'snow' ? 18 : look === 'dusk' ? 1 : -20
    const s = { sun: azElToLocal(120, el), saturn: skyAt(gen, DEFAULT_INSTANT).saturn, look }
    applySky(s)
    clock.instant = null
    clock.value = look
    return s
  }
  let sky0
  try {
    sky0 = LOOKS[options.time] ? (setInstant(DEFAULT_INSTANT), setLook(options.time)) : setInstant(options.time)
  } catch {
    sky0 = setInstant(DEFAULT_INSTANT)
  }

  // ---- views: Drift's addresses in the city, and a few of the engine's own ----
  const fromPlace = (pl) => {
    const f = [Math.cos(pl.yaw) * Math.cos(pl.pitch), Math.sin(pl.pitch), Math.sin(pl.yaw) * Math.cos(pl.pitch)]
    const eye = onSphere(pl.x, pl.z, pl.y)
    const d = pl.y < 10 ? 40 : 90
    return {
      camera: eye.map((v) => v * SCALE),
      target: [eye[0] + f[0] * d, eye[1] + f[1] * d, eye[2] + f[2] * d].map((v) => v * SCALE),
    }
  }
  // max: out to 15,000 km (orbit); free: the globe camera sets the tilt limit from altitudes.
  const near = { min: 0.15, max: 1.5e6, near: 0.05, far: 8000, ground: -9, fov: 55, portraitZoom: 30, free: true }
  const inCity = (p) => !!stream.blockAt(p.x, p.z)
  const places = PLACES.filter((p) => !p.room)
  const roomPlaces = PLACES.filter((p) => p.room)
  /** A room's arrival view (world units): inside the room, at its door. */
  const roomViewOf = (p) => {
    const v = rooms.view(p.id)
    return { label: p.name, id: p.id, room: true, camera: v.eye.map((x) => x * SCALE), target: v.target.map((x) => x * SCALE), ...near }
  }
  // market_1 framed for the people as well as the stalls: Drift's address puts the eye at 1.7 m behind the first
  // stall row, which hides the aisle; this view stands at the west end of the nearest market, 2.6 m up, and looks
  // down its aisle (the strings of lanterns overhead, the stalls each side, the strollers walking it)
  const marketView = (pl) => {
    const S0 = BLOCK_LOTS * gen.C
    let m = null
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (const sg of planBlock(gen, Math.floor(pl.x / S0) + i, Math.floor(pl.z / S0) + j, { tubes: false }).signs)
          if (sg.kind === 'lanterns' && (!m || Math.hypot(sg.x - pl.x, sg.z - pl.z) < Math.hypot(m.x - pl.x, m.z - pl.z))) m = sg
    if (!m) return fromPlace(pl)
    // 1.3 m to the side of the middle string's end pole
    const eye = onSphere(m.x - 15.5, m.z + 1.3, 2.6)
    const at = onSphere(m.x + 6, m.z + 0.2, 1.5)
    return { camera: eye.map((v) => v * SCALE), target: at.map((v) => v * SCALE) }
  }
  // Drift's camera at Drift's addresses (#expedition's views): its lens, a vertical half-angle tangent of 0.72 (main.js:
  // 71.5 degrees), the same in portrait, and the horizon in the middle of a portrait screen (no lift for the
  // transport bar: the engine's 0.12 put it about 100 px higher on an 844 px phone)
  const driftLens = { fov: 71.5, portraitZoom: 0, portraitLift: 0 }
  const address = (id) => ({ ...fromPlace(places.find((p) => p.id === id)), ...near, ...driftLens })
  // Drift's orbit (src/expedition/titan.js hop and orbitCam, space 1): 1,500 km up, over the point where the sun is
  // 40 degrees up (at most 50 degrees from the city towards the sun), heading across the sun's direction and looking
  // down by acos(R / r) + 0.55 (limits 0.3 and 1.5 rad). Drift's sun is at infinity, so the frame's local sun
  // direction is its direction from Titan's centre too.
  const orbitView = () => {
    const R = TITAN_R,
      r = R + 1.5e6
    const nrm = (v) => {
      const l = Math.hypot(...v) || 1
      return v.map((x) => x / l)
    }
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
    const d0 = [0, 1, 0],
      sT = nrm(world.preset?.sun ?? [0, 1, 0])
    const ang = Math.acos(Math.max(-1, Math.min(1, dot(sT, d0))))
    let d = d0
    if (ang > 50 * DEG) {
      // Drift's slerp3(sT, d0, 50 deg / ang)
      const t = (50 * DEG) / ang,
        s = Math.sin(ang)
      const a = Math.sin((1 - t) * ang) / s,
        b = Math.sin(t * ang) / s
      d = nrm(sT.map((x, i) => x * a + d0[i] * b))
    }
    let H = cross(d, sT.map((x, i) => x - d[i] * dot(d, sT)))
    if (Math.hypot(...H) < 1e-4) H = cross(TITAN_POLE, d)
    H = nrm(H)
    const down = Math.max(0.3, Math.min(1.5, Math.acos(R / r) + 0.55))
    const F = H.map((h, i) => h * Math.cos(down) - d[i] * Math.sin(down))
    const C = [0, -R, 0]
    const eye = d.map((x, i) => C[i] + x * r)
    // the looked-at point: where the view meets the sphere
    const oc = eye.map((x, i) => x - C[i])
    const bq = dot(oc, F),
      disc = bq * bq - (dot(oc, oc) - R * R)
    const k = disc > 0 ? -bq - Math.sqrt(disc) : r
    const target = eye.map((x, i) => x + F[i] * k)
    return { camera: eye.map((v) => v * SCALE), target: target.map((v) => v * SCALE), orbit: true }
  }
  const viewpoints = [
    { label: 'Night market', id: 'market_1', ...marketView(places.find((p) => p.id === 'market_1')), ...near },
    // Drift's own address of market_1: 1.7 m up across the street, 13 m from the first row
    { label: 'Night market stalls', id: 'market_1_stalls', ...address('market_1') },
    { label: 'Conway Corner', id: 'conway_corner', ...address('conway_corner') },
    { label: 'Ferry Street', id: 'street_1', ...address('street_1') },
    { label: 'Rooftop', id: 'roof_1', ...address('roof_1') },
    { label: 'Aerial', id: 'aerial', camera: [-760 * SCALE, 420 * SCALE, 760 * SCALE], target: [-200 * SCALE, 20 * SCALE, 40 * SCALE], ...near },
    { label: 'Titan orbit', id: 'orbit', ...orbitView(), ...near },
    { label: 'City edge', id: 'edge', camera: [-900 * SCALE, 260 * SCALE, -2400 * SCALE], target: [-221 * SCALE, 40 * SCALE, 48 * SCALE], ...near },
    // Fourth stall of the north row at market_1. Stand clear of the posts on the aisle side.
    { label: 'Fruit stall', id: 'market_fruit', ...near, fov: 52,
      camera: onSphere(-219.49,64.27,1.92).map(x=>x*SCALE),
      target: onSphere(-217.79,61.47,1.39).map(x=>x*SCALE) },
  ]
  // Drift's destinations (titan-sites.js): a view 250 m over each, built with its landscape when asked for
  const destView = (d) => {
    const v = siteFor(d).view()
    return { label: d.name, id: d.id, destination: true, camera: v.eye.map((x) => x * SCALE), target: v.target.map((x) => x * SCALE), ...near }
  }
  let start = viewpoints[0]
  const want = options.fly && options.place ? options.view : (options.place ?? options.view)
  if (want) {
    const v = viewpoints.find((v) => v.id === want || v.label.toLowerCase() === String(want).toLowerCase())
    const p = places.find((p) => p.id === want)
    const r = roomPlaces.find((p) => p.id === want)
    const d = destination(want)
    if (v) start = v
    else if (p) start = { label: p.name, id: p.id, ...address(p.id) }
    else if (r) start = roomViewOf(r)
    else if (d) start = destView(d)
    else if (spacePlace(want)) start = spaceSceneView(spacePlace(want))
  }
  space.up = start.up ?? null
  for (const p of places.filter(inCity))
    world.pin({ title: p.name, detail: p.blurb, layer: 'titanCity', position: onSphere(p.x, p.z, p.y + 4).map((v) => v * SCALE) })
  // The blocks round the first view, all at once (later ones arrive a few a frame).
  streamCity(start.camera.map((v) => v / SCALE), 64, start.target?.map((v) => v / SCALE))

  // ---- flights for go_to and the guide: the person's camera (player.js) or a look camera of the registry ----
  // The shared flight system (engine/flight.js, flight-run.js; docs/flight-20261215.md): a path over Titan that
  // rises for a long hop and comes down gently, out to Saturn's system and back, and a gaze that glances at
  // Saturn and the city's landmarks on the way. It steps with the world's own clock (stream.update below).
  let trip = null
  let tripClock = 0,
    tripNext = null
  const tripMotion = { status: 'idle', token: 0 }
  // the ground of the flight frame: Drift's landscape inside its square, the sphere (0) beyond
  const flightWorld = {
    globe,
    groundHeightAt(lon, lat) {
      const xz = fromTitan(gen, lon, lat)
      return xz && Math.max(Math.abs(xz[0]), Math.abs(xz[1])) <= LAND_HALF ? heightAt(xz[0], xz[1]) : 0
    },
  }
  // Notable things the scenic gaze may glance at: Saturn (a direction, it is far), the city's landmarks.
  world.flightSubjects = () => {
    const out = []
    // the sky's Saturn (applySky: local axes of the city, the scene's axes near it)
    const sat = world.preset?.planet
    if (sat) out.push({ dir: sat.slice(), name: 'Saturn', size: 0.25 })
    return out
  }
  /** Fly to eye, target (world units) over `seconds` (null: the flight's own pace; 0: a jump). -> seconds. */
  function glideTo(eye, target, seconds = 4, camera = null, flight = {}) {
    const player = globalThis.player
    const cam = camera?.object ?? player?.camera,
      tgt = camera?.target ?? player?.controls?.target
    if (!cam || !tgt) return 0
    const person = !camera || cam === player?.camera
    if (!person || seconds === 0) {
      cam.position.fromArray(eye)
      tgt.fromArray(target)
      // up: the sphere's normal under the target (the globe camera keeps it for the person's view)
      cam.up.fromArray(globe.upAt(target.map((v) => v / SCALE)))
      cam.lookAt(tgt)
      cam.updateMatrixWorld?.()
      if (person && trip) trip.stop('replaced')
      return 0
    }
    if (trip) trip.stop('replaced')
    const entry = { object: cam, target: tgt, controls: player.controls, motion: tripMotion }
    const run = flyCamera(entry, { eye, target }, {
      frame: flightFrameOf(flightWorld),
      now: () => tripClock * 1000,
      raf: (cb) => (tripNext = cb),
      duration_s: flight.duration_s ?? seconds,
      speed_m_s: flight.speed_m_s,
      style: flight.path ?? 'scenic',
      gaze: flight.gaze ?? 'scenic',
      clearance_m: flight.clearance_m,
      aspect: cam.aspect ?? 0.46,
      subjects: () => [...(world.pins ?? []).filter((p) => p.layer === 'titanCity').map((p) => ({ point: p.position, name: p.title, size_m: 60 }))],
      onEvent: (type) => {
        if (type === 'end') {
          if (trip === run) trip = null
          if (player.flight === run) player.flight = null
        }
      },
    })
    trip = run
    player.flight = run
    // get_flight reads it after the end (webmcp-world.js)
    world.lastFlight = run
    return run.plan.T
  }

  // ---- the planet beyond the landscape: a sphere of Titan, seen from high up ----
  const planet = options.orbit ? titanPlanet(gen, globe) : null
  if (planet) {
    planet.visible = false
    land.add(planet)
  }

  // ---- per frame: pods, snow ----
  let clockT = 0
  const o = new Object3D(),
    heading = new Quaternion(),
    up = new Vector3(0, 1, 0)
  const standAt = (x, z, h, turn, scale = 1) => {
    o.position.fromArray(at(x, z, h))
    o.quaternion.copy(tiltAt(x, z, tq)).multiply(heading.setFromAxisAngle(up, turn))
    o.scale.setScalar(scale)
    o.updateMatrix()
    return o.matrix
  }
  world.animate((t, dt) => {
    clockT += dt ?? 0
    beaconLight.userData.morse = morse.key(clockT)
    if (life.step(dt ?? 0)) lifeTexture.needsUpdate = true
    const step = (dt ?? 0) / FADE_S
    if (podMesh) {
      if (traffic.step(step)) {
        const c = new Color()
        traffic.list.forEach((e, i) => podMesh.setColorAt(i, c.set(e.item.tint)))
        if (podMesh.instanceColor) podMesh.instanceColor.needsUpdate = true
      }
      traffic.list.forEach((e, i) => {
        const p = e.item
        const along = p.lo + ((((p.at + p.v * clockT) % p.span) + p.span) % p.span)
        const line = p.k * C
        const off = tubeOff(gen, p.kid, p.ax, p.lane, along)
        const y = off[1] - 0.3
        const k = e.w * e.w * (3 - 2 * e.w)
        const m = p.ax === 0 ? standAt(line + off[0], along, y, 0, k) : standAt(along, line + off[0], y, Math.PI / 2, k)
        podMesh.setMatrixAt(i, m)
      })
      podMesh.count = traffic.list.length
      podMesh.instanceMatrix.needsUpdate = true
    }
  })
  // The stall lamps of the nearest streamed market as a grid of point lamps (gpu-mesh.js lampGrid): its centre and
  // axes in frame units (the block's tangent frame on the sphere, as blockGroup stands it), the stall lamp's radiance
  // times r^2 each frame (emissive.js, world.emitters). Within 40 m of the eye only: the near band, where the stalls
  // are drawn. Bench switch ?benchab=stalllight (A: none, B: the lamps' light).
  const L0 = new Vector3(),
    LX = new Vector3(),
    LZ = new Vector3()
  const lampGrid = { on: true, centre: [0, 0, 0], ax: [0, 0, 0], az: [0, 0, 0], strength: 0, ...MARKET_LAMPS }
  function lampGridAt(l) {
    world.lampGrid = null
    if (!lampGrid.on || !bench.market || l.alt > 60) return
    let best = null,
      plan = null
    const S0 = BLOCK_LOTS * gen.C
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const blk = stream.blockAt(l.x + i * S0, l.z + j * S0)
        const pl = blk ? stream.planOf(blk) : null
        for (const m of pl?.markets ?? []) if (!best || Math.hypot(m.x - l.x, m.z - l.z) < Math.hypot(best.x - l.x, best.z - l.z)) (best = m), (plan = pl)
      }
    if (!best || Math.hypot(best.x - l.x, best.z - l.z) > 40) return
    const [cx, cz] = plan.centre
    tiltAt(cx, cz, tq)
    L0.fromArray(at(cx, cz, 0)).add(LX.set(best.x - cx, 0, best.z - cz).applyQuaternion(tq)).multiplyScalar(SCALE)
    LX.set(SCALE, 0, 0).applyQuaternion(tq)
    LZ.set(0, 0, SCALE).applyQuaternion(tq)
    L0.toArray(lampGrid.centre)
    LX.toArray(lampGrid.ax)
    LZ.toArray(lampGrid.az)
    lampGrid.strength = (world.emitters?.['stall-lamp'] ?? 0) * MARKET_LAMPS.r * MARKET_LAMPS.r
    world.lampGrid = lampGrid
  }
  const unLamps = registerToggle('stalllight', {
    about: "The stall lamps' light on the market in #titancity (A: none, B: a grid of point lamps in the mesh pass)",
    get: () => lampGrid.on,
    set: (on) => (lampGrid.on = !!on),
  })
  world.cleanup(unLamps)
  // in a room (40 m under the street) the eye may look level: the tilt limit counts from the room's floor
  const globeCam = globeCamera(globe, { below: (t) => rooms.below([t.x / SCALE, t.y / SCALE, t.z / SCALE]) })
  world.titanGlobe = globeCam.state
  let eyeAt = null,
    siteCheck = 0
  /**
   * The eye among Saturn's moons (farther than SPACE_FROM from Titan's centre): the city, the landscape and the
   * destinations are hidden, the Saturn system shown, the sky is space's, and the planes follow the nearest
   * surface (the globe camera's rule is for heights over Titan). Returns true while out there.
   */
  function spaceStep(camera, controls) {
    const p = camera.position
    const r = Math.hypot(p.x / SCALE - globe.centre[0], p.y / SCALE - globe.centre[1], p.z / SCALE - globe.centre[2])
    const out = r > SPACE_FROM
    if (out !== space.on) {
      space.on = out
      const sys = saturnSystem()
      sys.group.visible = out
      root.visible = land.visible = !out
      if (out) {
        space.sky = world.preset
        world.preset = spaceSky(world.preset)
        controls.minPolarAngle = 0
        controls.maxPolarAngle = Math.PI
        // the orbit distance: hundreds of thousands of km (the view's own limit is for the city)
        space.maxDistance = controls.maxDistance
        controls.maxDistance = Infinity
      } else {
        if (space.sky) world.preset = { ...space.sky, haze: world.titanHaze !== false ? hazeFull : null }
        space.sky = null
        if (space.maxDistance != null) controls.maxDistance = space.maxDistance
      }
      world.revision++
    }
    if (!out) return false
    const sys = space.sys
    const sun = spaceSun()
    const key = sun.map((v) => v.toFixed(4)).join(',')
    if (key !== space.sunKey) {
      space.sunKey = key
      sys.light(sun)
      world.revision++
    }
    const eye = driftOf([p.x, p.y, p.z])
    // the nearest surface (km): planes from a quarter of it to far beyond Iapetus
    space.eye = eye
    space.km = sys.near(eye)
    const d = space.km * 1000 * SCALE
    camera.near = Math.max(1e-4, Math.min(0.25 * d, 1e6))
    camera.far = 1e10
    camera.updateProjectionMatrix()
    // up: the rings' normal (Titan's pole), or a view's own up (the cloud tops)
    camera.up.fromArray(space.up ?? sceneDir([0, 1, 0]))
    eyeAt = null
    return true
  }
  world.stream = {
    update(camera, controls, dt) {
      if (trip && controls && tripNext) {
        tripClock += dt || 0.016
        const f = tripNext
        tripNext = null
        f()
      }
      if (spaceStep(camera, controls)) {
        if (trip) camera.lookAt(controls.target)
        return
      }
      // Up, near and far planes and the tilt limit from the eye's altitude (globe-camera.js).
      globeCam.update(camera, controls)
      if (trip) camera.lookAt(controls.target)
      const fov = (camera.fov ?? 50) * DEG
      const K = (globalThis.innerHeight || 800) / (2 * Math.tan(fov / 2))
      const p = camera.position
      const pm = [p.x / SCALE, p.y / SCALE, p.z / SCALE]
      const t = controls.target
      const l = streamCity(pm, undefined, [t.x / SCALE, t.y / SCALE, t.z / SCALE])
      eyeAt = l
      lampGridAt(l)
      terrain.update([l.x, l.h, l.z], K)
      if (terrainBatch?.update()) world.revision++
      // the city's landscape is a 26 km square: its forest only over it (a destination has its own)
      const inLand = Math.max(Math.abs(l.x), Math.abs(l.z)) < LAND_HALF && l.h < 2e5
      if (cityForest?.update(inLand ? { x: l.x, z: l.z, alt: l.alt } : null)) world.revision++
      if (fliersBench.on && fliers.update(dt || 0.016, inLand && !rooms.kindAt(pm) ? { x: l.x, y: l.h, z: l.z, alt: l.alt } : null)) world.revision++
      // a destination's landscape while the eye is within 300 km of it and below 200 km (checked twice a second)
      siteCheck -= dt || 0.016
      if (siteCheck <= 0) {
        siteCheck = 0.5
        const g = globe.geodetic(pm)
        let best = null
        if (g.h < 2e5 && !inLand)
          for (const d of TITAN_DESTINATIONS) {
            const dm = titanDistanceM(g, d)
            if (dm < 3e5 && (!best || dm < best.dm)) best = { d, dm }
          }
        if (best) siteFor(best.d)
        else if (site && (inLand || titanDistanceM(g, site.dest) > 4e5)) {
          site.dispose()
          site = null
          world.revision++
        }
      }
      if (site) site.update(pm, K)
      rooms.update(pm)
      if (planet) planet.visible = l.alt > PLANET_FROM
      // Titan's haze thins with height. The mesh pass draws it per pixel (preset.haze, gpu-mesh.js); the linear
      // fog below is for the WebGL path and reaches further from higher up (Drift's fogParts, exp(-y b)).
      const alt = Math.max(0, l.alt)
      const fog = world.scene.fog
      if (fog) {
        const L = clock.look === 'night' ? 0.55 : clock.look === 'snow' ? 0.6 : 1
        fog.near = (20 + 0.5 * alt) * SCALE
        fog.far = Math.min(4e6, (2200 + 9 * alt) * L) * SCALE
      }
      if (snow.mesh.visible) snow.update(l, clockT, (x, z, h) => at(x, z, h), tiltAt(l.x, l.z, tq))
    },
    reset() {
      trip?.stop('replaced')
      trip = null
    },
  }

  // ---- the tool surface (webmcp-world.js speaks IAU_2015:60600 through it) ----
  const findPlace = (q) => {
    const s = String(q).toLowerCase()
    return (
      viewpoints.find((v) => v.id === s || v.label.toLowerCase() === s) ??
      places.find((p) => p.id === s || p.name.toLowerCase() === s) ??
      roomPlaces.find((p) => p.id === s || p.name.toLowerCase() === s) ??
      TITAN_DESTINATIONS.find((d) => d.id === s || d.name.toLowerCase() === s) ??
      SPACE_PLACES.find((p) => p.id === s || p.name.toLowerCase() === s) ??
      places.find((p) => p.name.toLowerCase().includes(s)) ??
      TITAN_DESTINATIONS.find((d) => d.name.toLowerCase().includes(s)) ??
      null
    )
  }
  /** The camera and target (world units) of a found place: a view, a Drift address or a destination. */
  const viewOf = (v) => (v.orbit ? { ...v, ...orbitView() } : v.space ? spaceSceneView(v) : v.camera ? v : v.room ? roomViewOf(v) : v.note != null && v.type != null ? destView(v) : fromPlace(v))
  // The camera of a tool call: a registry entry ({ object, target }) passed by webmcp-world.js, or the person's view.
  const camOf = (ctx) => (ctx?.camera?.object && ctx.camera.target ? ctx.camera : globalThis.player ? { object: globalThis.player.camera, target: globalThis.player.controls?.target } : null)
  function where(ctx) {
    const c = camOf(ctx)
    const cam = c?.object
    if (!cam) return null
    const pm = [cam.position.x / SCALE, cam.position.y / SCALE, cam.position.z / SCALE]
    const g = globe.tangent(pm)
    const l = fromSphere(pm)
    const f = cam.getWorldDirection(new Vector3())
    const dot = (v) => f.x * v[0] + f.y * v[1] + f.z * v[2]
    const e = dot(g.east),
      n = dot(g.north),
      u = dot(g.up)
    return {
      crs: TITAN_CRS,
      lat: Math.round(g.lat * 1e6) / 1e6,
      lon: Math.round(((((g.lon + 180) % 360) + 360) % 360 - 180) * 1e6) / 1e6,
      alt: Math.round(g.h * 10) / 10,
      view: { az: Math.round((((Math.atan2(e, n) / DEG) + 360) % 360) * 100) / 100, el: Math.round((Math.asin(Math.max(-1, Math.min(1, u))) / DEG) * 100) / 100 },
      local: { x: l.x, y: pm[1], z: l.z },
    }
  }
  /** The looked-at point (lon, lat east, degrees) and the eye's distance from it in metres, as #moglob's get_view. */
  function lookedAt(ctx) {
    const c = camOf(ctx)
    if (!c?.target || !c.object) return {}
    const g = globe.tangent([c.target.x / SCALE, c.target.y / SCALE, c.target.z / SCALE])
    const lon = ((((g.lon + 180) % 360) + 360) % 360) - 180
    return {
      target: { lon: Math.round(lon * 1e7) / 1e7, lat: Math.round(g.lat * 1e7) / 1e7 },
      camera: { range: Math.round(c.object.position.distanceTo(c.target) / SCALE) },
    }
  }
  /** Drift's local x, z under the looked-at point of a call's camera. */
  function targetXZ(ctx) {
    const t = camOf(ctx)?.target
    if (!t) return null
    const l = fromSphere([t.x / SCALE, t.y / SCALE, t.z / SCALE])
    return [l.x, l.z]
  }
  function lotAt(x, z) {
    const blk = stream.blockAt(x, z)
    if (blk) stream.planOf(blk)
    const cx = Math.floor(x / C),
      cz = Math.floor(z / C)
    return graph.buildings.get('building:' + gen.wrapS(cx) + ',' + gen.wrapS(cz)) ?? null
  }
  function districtAt(x, z) {
    if (gen.citySdf(x, z) > 0) return 'outside the city'
    return ZONES[gen.zoneAt(Math.floor(x / C), Math.floor(z / C))]
  }
  function describeLot(b) {
    if (!b) return null
    return { id: b.id, kind: b.kind, district: b.district, height_m: b.height_m, homes_of: b.homes.length, workplace_of: b.workers.length }
  }
  // Drift's guided flights (titan-guide.js): glides to the stops' views, a caption for every line and the ship's
  // computer's recordings (public/titan/audio/computer) where the page may play sound
  let caption = null,
    voice = null
  // A story beside the city (fink-world.js, story-world.js): `# goose.event: tour.short` starts a tour; a tour heard
  // to its end is the event tour.done (the story variable took_tour).
  const storyListeners = new Set()
  // A Drift story's props (drift-world.js state.props: `# prop:` values and `# hotspot:` clues at Drift's places),
  // drawn by titan-props.js with Drift's placement
  const placeById = new Map(PLACES.map((p) => [p.id, p]))
  let soundProps = []
  world.driftProps = (list) => {
    const made = list.map((p) => (p.hot ? clueProp(placeById.get(p.place), p.hot, gen.hsh) : placeProp(placeById.get(p.place), p.value)))
    soundProps = made.filter(Boolean)
    return props.set(made)
  }
  // The eye for a Drift story (fink-world.js drift mode): Drift's local x, z and height, the room it is in, the view
  // direction in Drift's local axes (x east, y up, z as Drift's z), and whether a glide is still on its way.
  const camDir = new Vector3(),
    unTilt = new Quaternion()
  world.driftEye = () => {
    const cam = globalThis.player?.camera
    if (!cam) return null
    const pm = [cam.position.x / SCALE, cam.position.y / SCALE, cam.position.z / SCALE]
    const l = fromSphere(pm)
    const room = rooms.rooms.find((r) => Math.hypot(pm[0] - r.frame.origin[0], pm[1] - r.frame.origin[1], pm[2] - r.frame.origin[2]) < 30)
    cam.getWorldDirection(camDir).applyQuaternion(tiltAt(l.x, l.z, unTilt).invert())
    return { x: l.x, z: l.z, y: room ? room.place.y : l.h, room: room?.id ?? null, f: camDir.toArray(), moving: !!trip }
  }
  // A direction in Drift's local axes at (x, z) to the frame (for the clue's glint on the screen)
  world.driftDirToFrame = (x, z, d) => new Vector3(...d).applyQuaternion(tiltAt(x, z, new Quaternion()))
  // Drift's `# weather:` (taleWantWeather): snow forces the flakes on, clear off, null back to the look's own
  world.driftWeather = (v) => {
    weather.snow = v
    snow.mesh.visible = snowOn(clock.look)
    world.revision++
  }
  world.driftSnowing = () => snow.mesh.visible
  world.storyEvents = {
    request(scene, event) {
      if (scene !== 'tour' || !['short', 'full', 'grand'].includes(event)) throw new RangeError('No event ' + scene + '.' + event)
      guide.start(event)
      return { tour: event }
    },
    onEvent(cb) {
      storyListeners.add(cb)
      return () => storyListeners.delete(cb)
    },
  }
  const guide = createGuide({
    rooms: true,
    // Drift's Grand tour: Titan's destinations and the Saturn system (titan-space.js GRAND_TOUR)
    tours: { grand: grandTour(GRAND_TOUR) },
    note: (id) => {
      const v = findPlace(id)
      return v ? (v.label ?? v.name) + '. ' + (v.note ?? v.blurb ?? '') : null
    },
    onEnd: (name) => {
      for (const cb of storyListeners) cb({ id: 'tour', event: 'done', tour: name })
    },
    go(place, seconds = 4) {
      const v = findPlace(place)
      if (!v) return false
      const view = viewOf(v)
      if (space.on && !view.space) {
        const o = orbitView()
        glideTo(o.camera, o.target, 0)
      }
      space.up = view.up ?? null
      return glideTo(view.camera, view.target, seconds) || true
    },
    say(n) {
      const doc = globalThis.document
      if (doc?.body?.append) {
        if (!caption) {
          caption = doc.createElement('div')
          caption.className = 'titan-guide-caption'
          caption.setAttribute('role', 'status')
          caption.setAttribute('aria-live', 'polite')
          Object.assign(caption.style, { position: 'fixed', left: '50%', bottom: '18%', transform: 'translateX(-50%)', maxWidth: 'min(34em, 88vw)', padding: '0.6em 0.9em', borderRadius: '0.6em', background: 'rgba(8, 10, 14, 0.72)', color: '#f4efe6', font: '500 0.95rem/1.4 system-ui, sans-serif', textAlign: 'center', pointerEvents: 'none', zIndex: 20 })
          doc.body.append(caption)
        }
        caption.hidden = n == null
        caption.textContent = n == null ? '' : typeof n === 'object' ? n.text : GUIDE_LINES[n]
      }
      if (n == null || typeof n === 'object') voice?.pause?.()
      else if (typeof Audio !== 'undefined' && doc?.baseURI) {
        voice ??= new Audio()
        voice.src = new URL('titan/audio/computer/' + String(n).padStart(2, '0') + '.mp3', doc.baseURI).href
        voice.play()?.catch?.(() => {})
      }
    },
  })
  world.animate((_, dt) => guide.tick(dt ?? 0))
  // the address's event=tour.short|full|grand starts a tour on opening (Drift's landing page: "Tour the Saturn system")
  {
    const ev = /^tour\.(short|full|grand)$/.exec(options.event ?? '')
    if (ev) guide.start(ev[1])
  }
  world.cleanup(() => {
    guide.stop()
    caption?.remove()
  })

  // ---- sound: Drift's city and venue sound (titan-sound.js), on the page's sound switch (scene-sound.js) ----
  const earDir = new Vector3()
  const ear = () => {
    const cam = globalThis.player?.camera
    if (!cam) return null
    const pm = [cam.position.x / SCALE, cam.position.y / SCALE, cam.position.z / SCALE]
    const l = fromSphere(pm)
    // in a room (40 m under its place) the city is heard from the street, through the walls (Drift's muffle)
    const inRoom = rooms.kindAt(pm)
    const ground = gen.terrainAt(l.x, l.z)[0]
    const y = inRoom ? ground + 1.7 : l.h
    cam.getWorldDirection(earDir)
    // the frame's axes are Drift's (x east, y up, z south) near the city
    return { x: l.x, y, z: l.z, alt: Math.max(0, y - ground), f: earDir.toArray(), up: cam.up.toArray() }
  }
  // what the sound hears of the world beyond the generator: the walkers' feet (the shared crowd), the fliers, a
  // Drift story's props out of doors (soundProps, set by world.driftProps)
  const sound = createTitanSound({
    gen,
    ear,
    room: () => rooms.kindAt(eyeFrame()),
    look: () => clock.look,
    paused: () => !!globalThis.player?.paused,
    voice: () => voice,
    walkers: (x, z, r, n) => (sharedCrowd?.walkers?.(x, z, r, n) ?? []).map((w) => ({ id: w.id, x: w.x, z: w.z, phase: w.phase, kind: DRIFT_WALKER[personLook(w.person, 'titan').outfit] ?? 2 })),
    flocks: fliers.flocks,
    props: () => soundProps,
    morse: morse.state,
  })
  const eyeFrame = () => {
    const p = globalThis.player?.camera?.position
    return p ? [p.x / SCALE, p.y / SCALE, p.z / SCALE] : [0, 1e9, 0]
  }
  world.titanSound = sound
  const soundButton = globalThis.document?.getElementById?.('titan-sound')
  if (soundButton) {
    const paint = () => {
      soundButton.setAttribute('aria-pressed', String(sound.on))
      soundButton.setAttribute('aria-label', sound.on ? 'Mute the city' : "Hear the city and its bars")
      soundButton.title = soundButton.getAttribute('aria-label')
    }
    soundButton.onclick = () => {
      soundButton.setAttribute('aria-busy', 'true')
      sound
        .set(!sound.on)
        .catch((e) => console.warn('titan sound:', e))
        .finally(() => {
          soundButton.setAttribute('aria-busy', 'false')
          paint()
        })
    }
    paint()
    world.cleanup(() => {
      soundButton.onclick = null
      soundButton.setAttribute('aria-pressed', 'false')
    })
  }
  world.animate((_, dt) => sound.step(dt ?? 0))
  world.cleanup(() => sound.dispose())
  const api = {
    tools: [
      { name: 'get_view', readOnly: true, description: 'The camera in IAU_2015:60600 and local metres, the district under it, the look and the titan-utc clock.', inputSchema: { type: 'object', properties: {} } },
      { name: 'describe_view', readOnly: true, description: 'Describe the view: district, the buildings near the looked-at point, the people walking, the sky.', inputSchema: { type: 'object', properties: {} } },
      { name: 'find_places', readOnly: true, description: 'Search Drift City addresses and this world\'s views by name or id.', inputSchema: { type: 'object', properties: { query: { type: 'string' }, scope: { type: 'string', enum: ['destinations', 'city', 'all'] } } } },
      {
        name: 'go_to',
        description: 'Glide to a place (find_places) or to any point of Titan (lat, lon east; IAU_2015:60600) with the eye alt_m above it, from street level to orbit (10,000 km). Long glides rise over the body. Set instant for a direct jump.',
        inputSchema: { type: 'object', properties: { place: { type: 'string' }, lat: { type: 'number', minimum: -90, maximum: 90 }, lon: { type: 'number', minimum: -360, maximum: 360 }, alt_m: { type: 'number', minimum: 1, maximum: 1e7 }, instant: { type: 'boolean' } } },
      },
      { name: 'features_at', readOnly: true, description: 'What is at a point (lat, lon east; IAU_2015:60600) or under the view: district, the lot and its building, who lives and works there, the ground and any liquid.', inputSchema: { type: 'object', properties: { lat: { type: 'number', minimum: -90, maximum: 90 }, lon: { type: 'number', minimum: -360, maximum: 360 } } } },
      {
        name: 'set_time',
        description: 'A lighting look (day, dusk, night) or, from the titan-utc time system, the Sun direction sun_iau in Titan body-fixed axes with its look and instant.',
        inputSchema: { type: 'object', properties: { time: { type: 'string', enum: ['day', 'dusk', 'night', 'snow'] }, sun_iau: { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3 }, look: { type: 'string', enum: ['day', 'dusk', 'night'] }, instant: { type: 'string' } } },
      },
      {
        name: 'start_tour',
        description: "Start Drift City's narrated guided flight: short (seven stops over the city), full (the city's landmarks, the signal and Life towers, its four bars), or grand (Drift's Grand tour: Titan orbit, its seas and highlands, the Saturn system, the rings, Saturn's cloud tops, Enceladus, Iapetus, and home; each place's note as the caption). Captions always; the ship's computer's voice where the page may play sound.",
        inputSchema: { type: 'object', properties: { route: { type: 'string', enum: ['short', 'full', 'grand'] } } },
      },
      { name: 'stop_tour', description: 'End the narrated flight; the view stays where it is.', inputSchema: { type: 'object', properties: {} } },
    ],
    call(name, args = {}, ctx = {}) {
      if (name === 'get_view') {
        const at = where(ctx)
        const nearest = at ? [...places].sort((a, b) => Math.hypot(a.x - at.local.x, a.z - at.local.z) - Math.hypot(b.x - at.local.x, b.z - at.local.z))[0] : null
        return {
          world: 'titancity',
          at,
          local: at ? { ...at.local, anchor: 'Drift City centre (58 N, 42 E)' } : null,
          district: at ? districtAt(at.local.x, at.local.z) : null,
          nearest: nearest ? { id: nearest.id, name: nearest.name } : null,
          time: clock.look,
          clock: { value: clock.value, instant: clock.instant },
          arriving: !!trip,
          globe: at ? { altitude_m: at.alt, alt_max_m: ALT_MAX_M, body: 'titan' } : null,
          // the looked-at point and the eye's distance from it (the FINK world adapter's arrival: story-world.js placeAt)
          ...lookedAt(ctx),
          // the destination whose landscape is drawn (within 300 km of it), and the eye's distance from it
          destination: site && at ? { id: site.dest.id, name: site.dest.name, distance_km: Math.round(titanDistanceM(at, site.dest) / 100) / 10 } : null,
        }
      }
      if (name === 'describe_view') {
        const at = where(ctx)
        const txz = targetXZ(ctx)
        if (!at || !txz) return { text: 'No camera yet.' }
        const [tx, tz] = txz
        if (Math.hypot(tx, tz) > 20000 || at.alt > 200000) {
          return {
            text: 'Titan from ' + Math.round(at.alt / 1000) + ' km, over ' + Math.abs(at.lat).toFixed(1) + (at.lat >= 0 ? ' N ' : ' S ') + Math.abs(at.lon).toFixed(1) + (at.lon >= 0 ? ' E' : ' W') + '; Drift City is ' + Math.round(Math.hypot(tx, tz) / 1000) + ' km from the looked-at point.',
            look: clock.look,
          }
        }
        // the lots of the blocks round the looked-at point
        const S0 = BLOCK_LOTS * C
        const near = []
        for (let dz = -1; dz <= 1; dz++)
          for (let dx = -1; dx <= 1; dx++) {
            const blk = stream.blockAt(tx + dx * S0, tz + dz * S0)
            if (blk) near.push(...stream.planOf(blk).lots)
          }
        const lots = near
          .map((l) => ({ l, d: Math.hypot(l.x - tx, l.z - tz) }))
          .filter((e) => e.d < 120 && e.l.h > 0)
          .sort((a, b) => a.d - b.d)
          .slice(0, 6)
          .map(({ l, d }) => ({ ...describeLot(graph.buildings.get(l.id)), distance_m: Math.round(d) }))
        const walking = sharedCrowd ? sharedCrowd.walkingNear(tx, tz, 150) : 0
        const sky = { night: 'at night', dusk: 'at dusk', snow: 'in falling methane snow' }[clock.look] ?? 'by day, Saturn low in the south-west'
        return {
          text: 'Drift City, ' + districtAt(tx, tz) + ', ' + sky + '; ' + walking + ' people walking within 150 m; tubes overhead at 11 m.',
          district: districtAt(tx, tz),
          buildings: lots,
          people_walking: walking,
          look: clock.look,
        }
      }
      if (name === 'find_places') {
        const q = String(args.query ?? '').toLowerCase()
        // Drift's scopes (worldtools.js): destinations (the default with no query), city, all
        const scope = args.scope ?? (q ? 'all' : 'destinations')
        const dests = [
          ...TITAN_DESTINATIONS.map((d) => ({ id: d.id, name: d.name, kind: 'destination', lat: d.lat, lon: d.lon, crs: TITAN_CRS, note: d.note, link: '#titancity?place=' + d.id })),
          // Drift's space destinations: the Saturn system, the rings, Saturn's cloud tops, seven moons (titan-space.js)
          ...SPACE_PLACES.map((p) => ({ id: p.id, name: p.name, kind: 'space', note: p.note, link: '#titancity?place=' + p.id })),
        ]
        const city = [
          ...viewpoints.map((v) => ({ id: v.id, name: v.label, kind: 'view', link: '#titancity?place=' + v.id })),
          ...places.map((p) => ({ id: p.id, name: p.name, kind: inCity(p) ? 'city' : 'outside the city', link: '#titancity?place=' + p.id })),
          ...roomPlaces.map((p) => ({ id: p.id, name: p.name, kind: 'room', link: '#titancity?place=' + p.id })),
        ]
        const all = scope === 'destinations' ? dests : scope === 'city' ? city : [...dests, ...city]
        return { scope, places: q ? all.filter((p) => p.id.includes(q) || p.name.toLowerCase().includes(q)) : all }
      }
      if (name === 'go_to') {
        // webmcp-world.js passes the flight hints (args.flight: duration_s, speed_m_s, path, gaze; fly: fly_to's
        // own pace) to the shared flight system
        const fl = args.flight ?? {}
        const seconds = args.instant ? 0 : fl.duration_s ?? (fl.fly ? null : 4)
        const camera = ctx.camera && ctx.camera.id !== 'person' ? ctx.camera : null
        if (args.place != null) {
          const v = findPlace(args.place)
          if (!v) throw new Error('Unknown place ' + args.place + '; use find_places.')
          const view = viewOf(v)
          // back from Saturn's system: the glide starts in Titan orbit (a straight line from Saturn could cross Titan)
          if (space.on && !view.space && !camera) {
            const o = orbitView()
            glideTo(o.camera, o.target, 0)
          }
          space.up = view.up ?? null
          // a destination is far: the globe path's long glide (9 s), as go_to lat, lon
          const T = glideTo(view.camera, view.target, seconds === 4 && (view.destination || view.orbit || view.space) ? 9 : seconds, camera, fl)
          return { going_to: v.id, name: v.label ?? v.name, instant: !T, duration_s: Math.round((T || 0) * 10) / 10, ...(view.destination ? { destination: true, note: v.note, lat: v.lat, lon: v.lon } : {}), ...(view.space ? { space: true, note: v.note } : {}) }
        }
        if (args.lat != null && args.lon != null) {
          // Any point of Titan: inside the landscape's 26 km square the ground is Drift's; elsewhere the sphere.
          const alt = args.alt_m ?? 120
          if (!(alt > 0) || alt > ALT_MAX_M) throw new Error('alt_m goes from 1 m to ' + ALT_MAX_M + ' m (10,000 km: the whole of Titan in view).')
          const xz = fromTitan(gen, args.lon, args.lat)
          const inLand = !!xz && Math.max(Math.abs(xz[0]), Math.abs(xz[1])) <= 12500
          const h = inLand ? heightAt(xz[0], xz[1]) : 0
          const T = globe.point(args.lon, args.lat, h)
          const t = globe.tangentAt(args.lon, args.lat)
          // from the south, pitched down 39 degrees near the ground and 80 degrees from space
          const back = alt * (alt > 20000 ? 0.18 : 0.8)
          const eye = [0, 1, 2].map((i) => T[i] + t.up[i] * alt - t.north[i] * back)
          const secs = glideTo(eye.map((v) => v * SCALE), T.map((v) => v * SCALE), seconds === 4 ? (alt > 20000 || !inLand ? 9 : 4) : seconds, camera, fl)
          return {
            going_to: { lat: args.lat, lon: args.lon, crs: TITAN_CRS },
            local: xz ? { x: xz[0], z: xz[1] } : null,
            ground_m: Math.round(h * 10) / 10,
            alt_m: alt,
            landscape: inLand ? 'Drift City landscape' : 'outside the landscape square: the sphere of Titan, coloured from Drift\'s regions',
            instant: !secs,
            duration_s: Math.round((secs || 0) * 10) / 10,
          }
        }
        throw new Error('Give a place or lat and lon.')
      }
      if (name === 'start_tour') {
        guide.start(args.route ?? 'short')
        return { tour: guide.state }
      }
      if (name === 'stop_tour') {
        guide.stop()
        return { tour: guide.state }
      }
      if (name === 'features_at') {
        let x, z
        if (args.lat != null && args.lon != null) {
          const xz = fromTitan(gen, args.lon, args.lat)
          if (!xz) throw new Error('That point is on the far side of Titan from Drift City.')
          ;[x, z] = xz
        } else {
          const txz = targetXZ(ctx)
          if (!txz) throw new Error('No view yet.')
          ;[x, z] = txz
        }
        const tr = gen.terrainAt(x, z)
        const b = lotAt(x, z)
        const g = toTitan(gen, x, z)
        const close = places
          .map((p) => ({ id: p.id, name: p.name, distance_km: Math.round(Math.hypot(p.x - x, p.z - z)) / 1000 }))
          .sort((a, b) => a.distance_km - b.distance_km)
          .slice(0, 5)
        return {
          crs: TITAN_CRS,
          lat: g.lat,
          lon: g.lon,
          local: { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10 },
          district: districtAt(x, z),
          ground_m: Math.round(Math.max(tr[0], 0) * 10) / 10,
          liquid: tr[1] > tr[0] + 0.05 ? { level_m: Math.round(tr[1] * 10) / 10, kind: 'methane and ethane' } : null,
          building: describeLot(b),
          residents: b ? b.homes : [],
          workers: b ? b.workers : [],
          places: close,
        }
      }
      if (name === 'set_time') {
        if (args.sun_iau) {
          const s = iauToLocal(gen, args.sun_iau)
          const el = Math.asin(Math.max(-1, Math.min(1, s[1]))) / DEG
          const az = (Math.atan2(s[0], -s[2]) / DEG + 360) % 360
          const iso = args.instant ?? clock.value
          let saturn = skyAt(gen, DEFAULT_INSTANT).saturn
          try {
            saturn = skyAt(gen, iso).saturn
          } catch {}
          clock.value = iso
          clock.instant = args.instant ?? null
          applySky({ sun: s, saturn, look: args.look ?? lookFor(el) })
          return { look: clock.look, sun: { azimuth_deg: Math.round(az * 100) / 100, elevation_deg: Math.round(el * 100) / 100 }, instant: clock.instant }
        }
        const look = args.time
        if (!LOOKS[look]) throw new Error('Use day, dusk, night or snow.')
        setLook(look)
        return { look }
      }
      throw new Error('Unknown tool ' + name)
    },
  }
  // ---- the people: the shared characters in a district round the eye (titan-crowd.js) ----
  let sharedCrowd = null
  if (options.people) {
    const S0 = BLOCK_LOTS * C
    sharedCrowd = mountTitanCrowd(world, {
      gen,
      root,
      heightAt,
      clock,
      tier: governor.tier,
      lite: options.lite,
      count: options.crowd,
      scale: SCALE,
      // the people of Drift's rooms (titan-crowd.js ROOM_PEOPLE)
      rooms,
      start: [(places.find((p) => p.id === (options.place || 'market_1')) ?? { x: -221 }).x, (places.find((p) => p.id === (options.place || 'market_1')) ?? { z: 48.4 }).z],
      // the stream's plans when the block is streamed (no second plan), else planBlock
      planOf: (bx, bz) => {
        const blk = stream.blockAt((bx + 0.5) * S0, (bz + 0.5) * S0)
        return blk ? stream.planOf(blk) : null
      },
    })
    world.characterSystem = sharedCrowd.facade
    world.animate((_, dt) => sharedCrowd.update(dt))
    world.cleanup(() => sharedCrowd.dispose())
  }

  // The headset's A and B (engine/world-xr.js, xr-ui.js action): the next or the last stop of Drift's Grand tour
  // (GRAND_TOUR, as #expedition's bridge.next did). instant: a cut, not a glide (stereo: no continuous motion).
  let grandStop = 0
  const nextStop = ({ back = false, instant = false } = {}) => {
    const n = GRAND_TOUR.length
    if (back) grandStop = (grandStop + n - 2) % n
    const place = GRAND_TOUR[grandStop++ % n]
    grandStop %= n
    return api.call('go_to', { place, instant })
  }
  world.titanCity = {
    nextStop,
    gen,
    globe,
    stream,
    batch: cityBatch,
    terrain,
    graph,
    api,
    clock,
    setInstant,
    where,
    stats: () => ({
      blocks: { ...stream.stats },
      plan_ms: Math.round(planMs),
      batch: cityBatch ? cityBatch.stats : null,
      terrain: { ...terrain.stats },
      walking: sharedCrowd?.walkingNear(0, 0) ?? 0,
      forest: cityForest ? { ...cityForest.stats } : null,
      rooms: rooms.stats(),
      props: props.stats(),
      site: site ? { id: site.dest.id, terrain: { ...site.terrain.stats }, forest: site.forest ? { ...site.forest.stats } : null, eye: site.eye } : null,
      crowd: sharedCrowd ? sharedCrowd.stats() : null,
      pods: pods.length,
      snow: snow.mesh.visible,
      eye: eyeAt ? { x: Math.round(eyeAt.x), z: Math.round(eyeAt.z), alt_m: Math.round(eyeAt.alt) } : null,
    }),
  }
  world.cleanup(() => {
    for (const g of Object.values(S)) g.dispose()
    for (const g of Object.values(forms)) g.dispose()
    snow.mesh.geometry.dispose()
    planet?.geometry.dispose()
  })
  // Self-driving robotaxis on the street lines (robotaxis.js, engine/traffic/, docs/traffic-20261215.md).
  if (options.tubes) addRobotaxis(world, { root, at, tiltAt, heightAt, shown: () => stream.shownDetail(), eye: () => eyeAt, look: () => clock.look, crowd: sharedCrowd }, { tier: governor.tier })
  // Credits: the Sources panel (WORLD_SOURCES.titancity in engine/sources.js).

  return { ...start, viewpoints }
}
