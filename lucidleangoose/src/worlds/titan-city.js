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
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CapsuleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  OctahedronGeometry,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  UniformsLib,
  UniformsUtils,
  Vector3,
} from 'three'
import { createDriftGen } from '../engine/titan-gen.js'
import { titanSkyAt } from '../engine/titan-time.js'
import { sharedGovernor } from '../engine/governor.js'
import { BLOCK_LOTS, farOfBlock, planBlock, tubeOff, tubeSpans } from './titan-city-plan.js'
import { addRobotaxis } from './robotaxis.js'
import { createCityStream, STREAM_DEFAULTS } from './titan-city-stream.js'
import { createMeshBatcher } from '../engine/mesh-batch.js'
import { globeCamera } from '../engine/globe-camera.js'
import { globePath } from '../engine/webmcp-world.js'
import { bakeGeometry, bakeTitanForm } from './titan-forms.js'
import { bakeForm, formGeometry, FORMS } from './nature-forms.js'
import { createTitanTerrain, fromSphere, onSphere, TITAN_R, tiltAt, titanGlobe, titanGround } from './titan-terrain.js'
import { PAVEMENT, placesOf, residents, walkerAt } from './titan-people.js'
import { createCharacters, placeIndex } from '../engine/characters/system.js'
import { createBodies } from '../engine/characters/body.js'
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
/** Eye height (metres above the ground) from which the planet sphere is drawn beyond the landscape. */
export const PLANET_FROM = 1500
const DEG = Math.PI / 180
const ZONES = ['financial core', 'neon strip', 'old town', 'Chinatown', 'industrial works', 'spaceport', 'dorms', 'crystal gardens']
const KINDS = { 0: 'plaza', 1: 'tower', 2: 'old building', 3: 'crystal housing', 4: 'park', 5: 'open lot', 6: 'landmark', 8: 'organic tower', 9: 'works', 10: 'spaceport pad', 11: 'tower', 13: 'pyramid' }

/**
 * Options from the route hash: ?time=<ISO 8601>&tubes=0&people=0&signs=0&far=0&place=<Drift place id>&view=<label>,
 * batch=0 (one draw per block and kind, for comparison), detail=<m> (full-detail radius), haze=0, snow=1, orbit=0,
 * bloom=0 (no lens pass), grade=0 (bloom without Drift's colour grade), chars=v2 (the shared characters at the
 * night market in place of Drift's walkers; charcount=<n>), smog=0 (no street smog), dof=0 (no depth of field).
 */
export function titanCityOptions(hash = globalThis.location?.hash ?? '') {
  const q = new URLSearchParams(hash.split('?')[1] ?? '')
  const off = (k) => q.get(k) === '0' || q.get(k) === 'off'
  return {
    time: q.get('time') || DEFAULT_INSTANT,
    tubes: !off('tubes'),
    people: !off('people'),
    signs: !off('signs'),
    far: !off('far'),
    place: q.get('place'),
    view: q.get('view'),
    lite: q.has('lite'),
    batch: !off('batch'),
    detail: Number(q.get('detail')) > 0 ? Number(q.get('detail')) : null,
    haze: !off('haze'),
    snow: q.get('snow') === '1' || q.get('snow') === 'on',
    orbit: !off('orbit'),
    bloom: !off('bloom'),
    // chars=v2: the shared characters (src/engine/characters, docs/characters-20261215.md) at the night market
    chars: q.get('chars'),
    charcount: Number(q.get('charcount')) || 0,
    grade: !off('grade'),
    smog: !off('smog'),
    dof: !off('dof') && !q.has('lite'),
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
export const LOOKS = Object.freeze({
  day: { top: [0.36, 0.19, 0.085], middle: [0.78, 0.47, 0.24], horizon: [0.96, 0.7, 0.45], halo: [1, 0.78, 0.5], fog: '#b77a4c', light: 2.3, sky: '#f0b27a', ground: '#4a3024', amb: 1.35, stars: 0, cloud: 0.55 },
  dusk: { top: [0.12, 0.07, 0.06], middle: [0.42, 0.22, 0.13], horizon: [0.78, 0.42, 0.22], halo: [1, 0.6, 0.35], fog: '#6a3f2a', light: 1.1, sky: '#b07050', ground: '#2a1c18', amb: 0.9, stars: 0.25, cloud: 0.45 },
  night: { top: [0.012, 0.022, 0.035], middle: [0.05, 0.06, 0.075], horizon: [0.22, 0.13, 0.09], halo: [0.6, 0.45, 0.3], fog: '#2a2233', light: 0.25, sky: '#40506a', ground: '#140f0e', amb: 0.45, stars: 0.8, cloud: 0.3 },
  // Drift's "Methane snow" look: a pale overcast, thick low haze, flakes falling (createSnow)
  snow: { top: [0.46, 0.33, 0.2], middle: [0.6, 0.45, 0.3], horizon: [0.7, 0.56, 0.4], halo: [0.85, 0.7, 0.5], fog: '#9a7a58', light: 1.5, sky: '#d8b892', ground: '#4a3a2c', amb: 1.5, stars: 0, cloud: 0.8 },
})
// Height haze per look (Drift's main.js looks, den: extinction per metre at the ground; scene.wgsl fogParts:
// falloff 0.012 per metre (a scale height of 83 m), clear for the first 35 m). Applied by the mesh pass (gpu-mesh.js).
export const HAZE = Object.freeze({ day: 0.0019, dusk: 0.003, night: 0.0034, snow: 0.0042, falloff: 0.012, clear: 35 })
/**
 * Lens settings per look (gpu-night.js preset.lens). Drift blooms what is over 1.3 in its HDR image (post.wgsl
 * bloomDown), which by day includes every sunlit wall and the bright sky (its Sun is 2.7 strong), and adds the glow
 * back warm (0.36, 0.3, 0.24): a broad amber halation that lifts the shadows. Here the image is already in display
 * levels, so by day the glow starts at 0.45 (sunlit surfaces) and spreads twice the engine's own radius; at night
 * from 0.26 (lamps, windows, lanterns), stronger. Tuned by eye against #expedition?place=market_1.
 */
export const LENS = Object.freeze({
  day: Object.freeze({ from: 0.45, to: 0.95, gain: 1.5, spread: 2, tint: [1.2, 1, 0.8] }),
  dusk: Object.freeze({ from: 0.35, to: 0.92, gain: 1.4, spread: 2, tint: [1.2, 1, 0.8] }),
  night: Object.freeze({ from: 0.26, to: 0.9, gain: 1.5, spread: 1.6, tint: [1.2, 1, 0.8] }),
})
// tiers with no depth of field (governor.js TIERS): the pass's eight taps are for a computer's GPU
const NO_FOCUS = new Set(['quest', 'phone', 'phone-low', 'ios-phone'])
export const lookFor = (elevation) => (elevation > 6 ? 'day' : elevation > -6 ? 'dusk' : 'night')
// Drift's street smog (scene.wgsl fogParts, second term): extinction 0.02 W (0.3 + neon) per metre at the ground, a
// falloff of 0.045 per metre, up to 0.7, after the same clear 35 m; W the window level of the look (main.js win),
// neon = 0.2 + 1.1 times the share of neon-strip and Chinatown lots round the eye (main.js EVN[70]). Its colour is
// the mean of Drift's violet and teal (0.22, 0.07, 0.25) and (0.06, 0.2, 0.26), times 0.4 + 0.6 neon, through
// Drift's tone map (post.wgsl: ACES of 1.05 x, then gamma 2.2) to display levels.
export const SMOG = Object.freeze({ windows: Object.freeze({ day: 0.35, dusk: 0.95, night: 1.35, snow: 0.4 }), falloff: 0.045 })
const aces = (x) => Math.min(1, Math.max(0, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)))
/** The street smog of a look at a neon share (0..1): { density per metre, color (display levels) }. */
export function smogOf(look, share = 0) {
  const neon = Math.min(1, Math.max(0, 0.2 + 1.1 * share))
  const W = SMOG.windows[look] ?? SMOG.windows.day
  const color = [0.14, 0.135, 0.255].map((c) => Math.pow(aces(1.05 * c * (0.4 + 0.6 * neon)), 1 / 2.2))
  return { density: 0.02 * W * (0.3 + neon), color }
}

// Strings of lanterns along a night market's aisle (Drift's market is lit by lanterns under its awnings and its
// streets by sagging strings of them, scene.wgsl marketSDF and lanternSDF): three strings the length of the market
// (22 m), over the fronts of the two stall rows and over the middle of the aisle, sagging between poles in the gaps
// between the stalls; a lantern every 0.7 m, in Drift's neon colours, hanging 0.25 m under the wire.
// Returns { lanterns: [{ x, y, z, wire, c, stall }], wires: [{ a, b }], poles: [{ x, z, h }] } in local metres.
export const STRING = Object.freeze({ spacing: 0.7, drop: 0.25 })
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
      if (i > 0 && i < n) out.lanterns.push({ x: s.x + x, y: y - STRING.drop, z: s.z + st.z, wire: y, c: NEON[(i + 2 * r) % NEON.length], row: r })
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

// Unit shapes with their base at y = 0 (instances scale them in metres).
function unitShapes() {
  const box = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0)
  const cap = new ConeGeometry(Math.SQRT1_2, 1, 4).translate(0, 0.5, 0)
  const drum = new CylinderGeometry(0.5, 0.5, 1, 24).translate(0, 0.5, 0)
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
  return { box, cap, drum, dome, gable, wheel, tube, tubeMid, pod, boxOpen, junction, junctionMid, column, columnMid }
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
  list.forEach((item, i) => {
    write(o, item, c)
    o.updateMatrix()
    mesh.setMatrixAt(i, o.matrix)
    mesh.setColorAt(i, c)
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
  for (const s of plan.signs) {
    if (s.kind === 'lanterns' || s.kind === 'beacon') continue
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

  // ---- buildings: shared unit shapes and materials; one item per block (far boxes or full detail) ----
  const S = unitShapes()
  // the share of neon-strip and Chinatown lots round the eye (Drift's EX.neon): the street smog's density and colour
  let neonShare = 0.5
  // ?chars=v2: the blocks round market_1 whose market lanterns hang in the characters' XPBD pass
  const market1 = PLACES.find((p) => p.id === 'market_1') ?? { x: -221, z: 48.4 }
  const charBlock = (plan) =>
    options.people && options.chars === 'v2' &&
    Math.abs(plan.bx - Math.floor(market1.x / (BLOCK_LOTS * gen.C))) <= 1 &&
    Math.abs(plan.bz - Math.floor(market1.z / (BLOCK_LOTS * gen.C))) <= 1
  const facade = facadeMaterial()
  const stoneFacade = facadeMaterial('Drift City stone facade')
  const plain = new MeshStandardMaterial({ roughness: 0.8, metalness: 0.1 })
  // the tube structure (Drift material 64): painted, not bare metal; a metalness of 0.6 reflected the dark
  // environment and made every junction a black disc from above (owner's screenshot, 2026-12-15)
  const metal = new MeshStandardMaterial({ roughness: 0.5, metalness: 0.15 })
  const baked = new MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0 })
  const glow = new MeshBasicMaterial({ toneMapped: false })
  const glass = new MeshStandardMaterial({ color: '#c9e4f0', transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.2, depthWrite: false, side: DoubleSide })
  const signMaterial =
    options.signs && globalThis.document?.createElement
      ? new MeshBasicMaterial({ map: drawAtlas(globalThis.document), side: DoubleSide, toneMapped: false })
      : null
  const forms = {
    // Bake sizes chosen for the instance counts of a district (docs/titan-world-20261214.md, measurements),
    // and coarser bakes for the mid band (section 8): indices 4,740 / 1,962, 2,940 / 1,368, 8,628 / 1,920, 2,526 / 600.
    crystal: bakeGeometry(bakeTitanForm('crystal', 36)),
    organic: bakeGeometry(bakeTitanForm('organic', 28)),
    pagoda: bakeGeometry(bakeTitanForm('pagoda')),
    stall: bakeGeometry(bakeTitanForm('teaStall', 28)),
    tree: formGeometry(bakeForm(FORMS[0], 1)),
    crystalMid: bakeGeometry(bakeTitanForm('crystal', 24)),
    organicMid: bakeGeometry(bakeTitanForm('organic', 20)),
    stallMid: bakeGeometry(bakeTitanForm('teaStall', 14)),
    treeMid: formGeometry(bakeForm(FORMS[0], 2)),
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
    dome: [S.dome, plain],
    ring: [S.drum, glow],
    wheel: [S.wheel, plain],
    crystal: [forms.crystal, baked],
    organic: [forms.organic, baked],
    pagoda: [forms.pagoda, baked],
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
    o.rotation.set(0, p.ry, 0)
    o.scale.set(p.sx, p.sy, p.sz)
    c.setRGB(...p.tint)
  }
  function bandItem(plan, band) {
    const [cx, cz] = plan.centre
    const L = BANDS[band]
    const g = blockGroup(plan, 'Drift block ' + band)
    const meshes = []
    const add = adder(g, meshes)
    for (const name of BANDED) add(L[name], baked, plan.parts.filter((p) => p.mesh === name), writePart(cx, cz), 'Drift ' + name)
    // park trees (Drift's broadleaf crown, ported in nature-forms.js): level 1 near, level 2 in the mid band
    add(L.tree, baked, plan.trees, (o, t, c) => {
      const k = (t.h / 11.6) * 0.8
      o.position.set(t.x - cx, 0, t.z - cz)
      o.rotation.set(0, t.s * 6.28, 0)
      o.scale.set(k, k, k)
      // Drift's Titan flora (scene.wgsl material 4): dark waxy fronds in ochres, maroons and olive, varying from
      // plant to plant; the bake's green times this tint gives those tones (darker, warmer, violet in the haze)
      const h = t.s * 6.283
      c.setRGB(1.25 + 0.35 * Math.sin(h), 0.62 + 0.2 * Math.sin(h + 2.1), 0.95 + 0.4 * Math.sin(h + 4.2))
    }, 'Drift park trees')
    // the night markets: Drift's tea stall, baked, in rows
    add(L.stall, baked, plan.stalls, (o, s, c) => {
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
    for (const p of plan.parts) if (!BANDED.has(p.mesh)) (byMesh[p.stone && p.mesh === 'wall' ? 'stone' : p.mesh] ??= []).push(p)
    for (const [name, list] of Object.entries(byMesh)) {
      const [geometry, material] = meshOf[name]
      add(geometry, material, list, writePart(cx, cz), 'Drift ' + name)
    }
    // strings of lanterns along the markets' aisles (lanternStrings: a continuous band of light over the stalls;
    // with ?chars=v2 the lanterns of the markets round market_1 hang in the characters' XPBD pass instead, from the
    // same wires) and beacons on the masts
    const lights = [],
      wires = [],
      poles = []
    const swinging = charBlock(plan)
    for (const s of plan.signs)
      if (s.kind === 'lanterns') {
        const str = lanternStrings(s)
        if (!swinging) for (const l of str.lanterns) lights.push({ x: l.x, y: l.y, z: l.z, w: 0.2, tint: lin(l.c), lantern: true })
        wires.push(...str.wires)
        poles.push(...str.poles)
      } else if (s.kind === 'beacon') lights.push({ x: s.x, y: s.y, z: s.z, w: s.w, tint: lin('#ff4a1b') })
    // a warm lamp under each tea stall's canopy (Drift's stalls are lit from inside)
    for (const st of plan.stalls) lights.push({ x: st.x, y: 2.1, z: st.z, w: 0.55, tint: lin('#ffb25a') })
    add(S.box, glow, lights, (o, l, c) => {
      o.position.set(l.x - cx, l.y, l.z - cz)
      o.rotation.set(0, 0, 0)
      // a lantern is taller than wide (Drift's are ellipsoids, 0.42 by 0.55)
      if (l.lantern) o.scale.set(l.w, l.w * 1.3, l.w)
      else o.scale.setScalar(l.w)
      // bright enough for the lens pass to bloom them (preset.bloom), as Drift's lantern strings do
      c.copy(l.tint).multiplyScalar(3.2)
    }, 'Drift lights')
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
    m.userData.batchChunk = 'f' + Math.floor(blk.bx / 8) + ',' + Math.floor(blk.bz / 8)
    // what the haze test needs: the tallest box (m) and the ground under the block (m above the sphere)
    m.userData.top = list.reduce((t, f) => Math.max(t, f.h), 0)
    m.userData.ground = heightAt(cx, cz)
    return m
  }

  // ---- people: each with a home and a workplace in their block, walking the pavements ----
  const graph = { buildings: new Map(), people: new Map() }
  const peopleOf = new Map() // block key -> residents
  // Residents per block (208 m, 64 lots; many blocks have no homes or workplaces and so none). Each walks about a
  // third of the time; 5 a block left one or two walkers in a street and none in view at the market (owner,
  // 2026-12-15: "i don't see the alleged fading walkers"). Market strollers come on top (marketStrollers).
  const charsV2 = options.people && options.chars === 'v2'
  const perBlock = options.people && !charsV2 ? (options.lite ? 40 : 96) : 0
  function onPlan(plan) {
    const seed = Math.floor(gen.hsh(plan.bx, plan.bz, 317) * 1e6)
    const people = perBlock ? residents(gen, plan.lots, perBlock, { seed, id: (k) => 'person:' + plan.key + ':' + k }) : []
    const g = cityGraph(plan, people)
    for (const [k, v] of g.buildings) graph.buildings.set(k, v)
    for (const [k, v] of g.people) graph.people.set(k, v)
    // the market's own crowd first, so the cap on walkers keeps it
    peopleOf.set(plan.key, perBlock ? [...marketStrollers(plan, options.lite ? 4 : 8), ...people] : people)
  }
  // Strollers in each night market (Drift's markets are busy; residents only walk home to work on the pavements, so
  // none crossed the market). Each walks a loop of the aisles between the two stall rows (plan stalls come six a
  // lot: 3 by 2, 7 m apart, rows at z -3.5 and +3.5), stopping a few seconds at the ends. Not a character system:
  // the same timetable as a resident (titan-people.js walkerAt).
  function marketStrollers(plan, n) {
    const out = []
    for (let i = 0; i + 6 <= plan.stalls.length; i += 6) {
      const x = plan.stalls[i + 1].x,
        z = (plan.stalls[i].z + plan.stalls[i + 3].z) / 2
      for (let k = 0; k < n; k++) {
        const h = (j) => gen.hsh(Math.round(x * 7) + k, Math.round(z * 7), 960 + j)
        const lane = (h(0) - 0.5) * 2.4,
          outer = (h(1) < 0.5 ? -1 : 1) * (6.2 + h(2))
        const pts = [
          [x - 11, z + lane],
          [x + 11, z + lane],
          [x + 11, z + outer],
          [x - 11, z + outer],
        ]
        let length = 0
        for (let j = 1; j < pts.length; j++) length += Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1])
        const pace = 0.8 + 0.4 * h(3),
          walk = length / pace,
          atWork = 3 + 9 * h(4),
          atHome = 3 + 9 * h(5)
        out.push({
          id: 'person:' + plan.key + ':m' + i + '.' + k,
          home: 'market',
          work: 'market',
          route: { pts, length },
          pace,
          timetable: { walk, atWork, atHome, cycle: 2 * walk + atWork + atHome, offset: h(6) * (2 * walk + atWork + atHome) },
          tint: h(7),
        })
      }
    }
    return out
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
  const cityBatch = farBatch
    ? {
        update() {
          let change = detailBatch.update()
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
    farBatch?.dispose()
    detailBatch?.dispose()
    stream.dispose()
  })

  // Walkers and pods: one instanced mesh each, written every frame for the blocks drawn in detail.
  // the crowd is the residents of the nearest blocks in detail, up to this many (about a third out walking:
  // 1,320 indices each, so some 70k vertices in Lite and 140k otherwise)
  const WALKERS_MAX = options.lite ? 160 : 320
  let walkers = null
  if (perBlock) {
    // a faint warm glow of their own, so a walker reads against a dark street at night (lit by the lanterns, in
    // Drift); by day it is lost in the sunlight
    const walkerMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0, emissive: '#3a2a1c' })
    walkers = new InstancedMesh(bakeGeometry(bakeTitanForm('walker', 14)), walkerMaterial, WALKERS_MAX)
    walkers.name = 'Drift walkers'
    walkers.count = 0
    walkers.frustumCulled = false
    root.add(walkers)
  }
  const PODS_MAX = 1024
  const podMesh = options.tubes ? new InstancedMesh(S.pod, plain, PODS_MAX) : null
  if (podMesh) {
    podMesh.name = 'Drift pods'
    podMesh.count = 0
    podMesh.frustumCulled = false
    root.add(podMesh)
  }
  let people = [],
    pods = []
  // Walkers and pods fade in and out (they shrink to nothing at their feet over FADE_S) when their block gains or
  // loses detail, in place of appearing and vanishing at once.
  const FADE_S = 1.5
  const walkerTint = new Color()
  const crowd = createFader(WALKERS_MAX),
    traffic = createFader(PODS_MAX)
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
    people = shown.flatMap((p) => peopleOf.get(p.key) ?? []).slice(0, WALKERS_MAX)
    pods = podMesh ? shown.flatMap((plan) => podsOf(plan).map((p, i) => ({ ...p, id: plan.key + ':' + i }))).slice(0, PODS_MAX) : []
    // the first set is there at once; later changes fade
    const first = !crowd.list.length && !traffic.list.length
    if (walkers) crowd.sync(people, first)
    if (podMesh && traffic.sync(pods, first)) {
      const c = new Color()
      traffic.list.forEach((e, i) => podMesh.setColorAt(i, c.set(e.item.tint)))
      if (podMesh.instanceColor) podMesh.instanceColor.needsUpdate = true
    }
  }
  // Drift's neon scan (main.js EX.neon): once a second, the share of neon-strip and Chinatown lots in 9 x 9 lots
  // three apart round the eye; the smog follows it slowly
  let neonScan = 0,
    neonTarget = neonShare
  function updateSmog(l) {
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
    // in a second, half way (Drift: dt 0.5 a second)
    neonShare = first ? neonTarget : neonShare + (neonTarget - neonShare) * 0.4
    const hz = world.preset?.haze
    if (hz?.smog) hz.smog = smogFor(clock.look)
  }
  /** Stream the city for an eye in frame metres: blocks, then the batch. */
  function streamCity(p, perUpdate) {
    const l = fromSphere(p)
    const alt = l.h - heightAt(l.x, l.z)
    hazeEye = l
    updateSmog(l)
    let change = stream.update([l.x, l.z], alt, perUpdate ? { perUpdate } : {})
    if (change) detailChanged()
    if (cityBatch?.update()) change = true
    else if (!cityBatch) stream.settle(() => true)
    if (change) world.revision++
    return { ...l, alt }
  }

  // ---- methane snow: one instanced mesh of flakes in a box round the eye (look 'snow', or ?snow=1) ----
  const snow = createSnow(options.lite ? 900 : 2400)
  snow.mesh.visible = false
  root.add(snow.mesh)
  world.add('titanCity', root, null, 'Drift City (engine)')

  // ---- sky and time (titan-utc), lights ----
  const key = new DirectionalLight(0xffd0a0, 2)
  const fill = new HemisphereLight(0xf0b27a, 0x4a3024, 1.3)
  world.scene.add(key, fill)
  world.cleanup(() => world.scene.remove(key, fill))
  const clock = { time_system: 'titan-utc', value: options.time, instant: null, look: 'day' }
  const smogFor = (look) => {
    const sm = smogOf(look, neonShare)
    return { density: sm.density / SCALE, color: sm.color }
  }
  function applySky({ sun: s, saturn, look }) {
    const L = LOOKS[look]
    const P = world.preset ?? {}
    world.preset = {
      ...P,
      sun: s.slice(),
      planet: saturn.slice(),
      planetRadius: Math.sin(Math.atan(60268 / 1221870)),
      top: L.top,
      middle: L.middle,
      horizon: L.horizon,
      halo: L.halo,
      stars: L.stars,
      cloud: L.cloud,
      light: L.light,
      ambient: L.amb,
      // height haze in world units (gpu-mesh.js): extinction at height 0, falloff with height, clear distance
      haze: options.haze ? { density: HAZE[look] / SCALE, falloff: HAZE.falloff / SCALE, clear: HAZE.clear * SCALE, smog: options.smog ? smogFor(look) : null } : null,
      // Drift's post pass, cheaply: the engine's lens pass blooms the lights, and its 'drift' grade gives the S
      // curve, saturation, split toning and vignette of drift-city/src/post.wgsl (?bloom=0, ?grade=0 to compare)
      bloom: options.bloom,
      grade: options.bloom && options.grade ? 'drift' : null,
      // the glow (gpu-night.js, LENS): Drift's broad warm halation by day, lamps and lanterns at night. Depth of
      // field (?dof=0 off; off on the phone and Quest tiers and with ?lite): Drift's, in the same pass.
      lens: { ...LENS[look === 'night' ? 'night' : look === 'dusk' ? 'dusk' : 'day'], focus: options.dof && !NO_FOCUS.has(governor.tier), metres: 1 / SCALE },
    }
    snow.mesh.visible = look === 'snow' || options.snow
    key.position.set(s[0], Math.max(s[1], 0.02), s[2]).multiplyScalar(100)
    key.intensity = L.light * Math.max(0.15, Math.min(1, s[1] * 3 + 0.2))
    key.color.set(look === 'night' ? '#7f93b0' : '#ffd0a0')
    fill.color.set(L.sky)
    fill.groundColor.set(L.ground)
    fill.intensity = L.amb
    world.scene.fog?.color.set(L.fog)
    clock.look = look
    world.revision++
  }
  function setInstant(iso) {
    const s = skyAt(gen, iso)
    clock.value = iso
    clock.instant = s.instant
    applySky(s)
    return s
  }
  let sky0
  try {
    sky0 = setInstant(options.time)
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
  const viewpoints = [
    { label: 'Night market', id: 'market_1', ...marketView(places.find((p) => p.id === 'market_1')), ...near },
    { label: 'Conway Corner', id: 'conway_corner', ...fromPlace(places.find((p) => p.id === 'conway_corner')), ...near },
    { label: 'Ferry Street', id: 'street_1', ...fromPlace(places.find((p) => p.id === 'street_1')), ...near },
    { label: 'Rooftop', id: 'roof_1', ...fromPlace(places.find((p) => p.id === 'roof_1')), ...near },
    { label: 'Aerial', id: 'aerial', camera: [-760 * SCALE, 420 * SCALE, 760 * SCALE], target: [-200 * SCALE, 20 * SCALE, 40 * SCALE], ...near },
    { label: 'City edge', id: 'edge', camera: [-900 * SCALE, 260 * SCALE, -2400 * SCALE], target: [-221 * SCALE, 40 * SCALE, 48 * SCALE], ...near },
  ]
  let start = viewpoints[0]
  const want = options.place ?? options.view
  if (want) {
    const v = viewpoints.find((v) => v.id === want || v.label.toLowerCase() === String(want).toLowerCase())
    const p = places.find((p) => p.id === want)
    if (v) start = v
    else if (p) start = { label: p.name, id: p.id, ...fromPlace(p), ...near }
  }
  for (const p of places.filter(inCity))
    world.pin({ title: p.name, detail: p.blurb, layer: 'titanCity', position: onSphere(p.x, p.z, p.y + 4).map((v) => v * SCALE) })
  // The blocks round the first view, all at once (later ones arrive a few a frame).
  streamCity(start.camera.map((v) => v / SCALE), 64)

  // ---- glides for go_to: the person's camera (player.js) or a look camera of the registry ----
  // Long glides (street to orbit, across the body) follow the globe path of webmcp-world.js.
  let trip = null
  const tmp = new Vector3()
  function glideTo(eye, target, seconds = 4, camera = null) {
    const player = globalThis.player
    const cam = camera?.object ?? player?.camera,
      tgt = camera?.target ?? player?.controls?.target
    if (!cam || !tgt) return
    const person = !camera || cam === player?.camera
    if (!person || seconds <= 0) {
      cam.position.fromArray(eye)
      tgt.fromArray(target)
      // up: the sphere's normal under the target (the globe camera keeps it for the person's view)
      cam.up.fromArray(globe.upAt(target.map((v) => v / SCALE)))
      cam.lookAt(tgt)
      cam.updateMatrixWorld?.()
      if (person) trip = null
      return
    }
    const from = cam.position.toArray(),
      fromT = tgt.toArray()
    trip = { from, fromT, eye, target, t: 0, T: seconds, path: globePath(globe, from, fromT, eye, target) }
  }

  // ---- the planet beyond the landscape: a sphere of Titan, seen from high up (?orbit=0 hides it) ----
  const planet = options.orbit ? titanPlanet(gen, globe) : null
  if (planet) {
    planet.visible = false
    land.add(planet)
  }

  // ---- per frame: walkers, pods, snow ----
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
    const step = (dt ?? 0) / FADE_S
    if (walkers) {
      crowd.step(step)
      // only the walkers out walking are drawn, so their colours are written with their matrices
      let n = 0
      for (const e of crowd.list) {
        const w = walkerAt(e.item, clockT)
        if (!w.walking) continue
        const k = e.w * e.w * (3 - 2 * e.w)
        const bob = 0.04 * Math.abs(Math.sin((w.walked / 1.6) * Math.PI))
        walkers.setColorAt(n, walkerTint.setHSL(e.item.tint, 0.35, 0.72))
        walkers.setMatrixAt(n++, standAt(w.x, w.z, heightAt(w.x, w.z) + bob, w.heading, k))
      }
      walkers.count = n
      walkers.instanceMatrix.needsUpdate = true
      if (walkers.instanceColor) walkers.instanceColor.needsUpdate = true
    }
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
  const walkerHead = (p) => {
    const w = walkerAt(p, clockT)
    return onSphere(w.x, w.z, heightAt(w.x, w.z) + 1.6).map((v) => v * SCALE)
  }
  const globeCam = globeCamera(globe)
  world.titanGlobe = globeCam.state
  let eyeAt = null
  world.stream = {
    update(camera, controls, dt) {
      if (trip && controls) {
        trip.t += dt || 0.016
        const u = Math.min(1, trip.t / trip.T),
          s = u * u * (3 - 2 * u)
        if (trip.path) {
          const [e, g] = trip.path(s)
          camera.position.fromArray(e)
          controls.target.fromArray(g)
        } else {
          camera.position.fromArray(trip.from).lerp(tmp.fromArray(trip.eye), s)
          controls.target.fromArray(trip.fromT).lerp(tmp.fromArray(trip.target), s)
        }
        if (u >= 1) trip = null
      }
      // Up, near and far planes and the tilt limit from the eye's altitude (globe-camera.js).
      globeCam.update(camera, controls)
      if (trip) camera.lookAt(controls.target)
      const fov = (camera.fov ?? 50) * DEG
      const K = (globalThis.innerHeight || 800) / (2 * Math.tan(fov / 2))
      const p = camera.position
      const pm = [p.x / SCALE, p.y / SCALE, p.z / SCALE]
      const l = streamCity(pm)
      eyeAt = l
      terrain.update([l.x, l.h, l.z], K)
      if (terrainBatch?.update()) world.revision++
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
      trip = null
    },
  }

  // ---- the tool surface (webmcp-world.js speaks IAU_2015:60600 through it) ----
  const findPlace = (q) => {
    const s = String(q).toLowerCase()
    return (
      viewpoints.find((v) => v.id === s || v.label.toLowerCase() === s) ??
      places.find((p) => p.id === s || p.name.toLowerCase() === s) ??
      places.find((p) => p.name.toLowerCase().includes(s)) ??
      null
    )
  }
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
        const walking = people.filter((p) => {
          const w = walkerAt(p, clockT)
          return w.walking && Math.hypot(w.x - tx, w.z - tz) < 150
        }).length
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
        const all = [
          ...viewpoints.map((v) => ({ id: v.id, name: v.label, kind: 'view' })),
          ...places.map((p) => ({ id: p.id, name: p.name, kind: inCity(p) ? 'city' : 'outside the city' })),
        ]
        return { places: q ? all.filter((p) => p.id.includes(q) || p.name.toLowerCase().includes(q)) : all }
      }
      if (name === 'go_to') {
        const seconds = args.instant ? 0 : 4
        const camera = ctx.camera && ctx.camera.id !== 'person' ? ctx.camera : null
        if (args.place != null) {
          const v = findPlace(args.place)
          if (!v) throw new Error('Unknown place ' + args.place + '; use find_places.')
          const view = v.camera ? v : fromPlace(v)
          glideTo(view.camera, view.target, seconds, camera)
          return { going_to: v.id, name: v.label ?? v.name, instant: !seconds || !!camera }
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
          glideTo(eye.map((v) => v * SCALE), T.map((v) => v * SCALE), seconds ? (alt > 20000 || !inLand ? 9 : 4) : 0, camera)
          return {
            going_to: { lat: args.lat, lon: args.lon, crs: TITAN_CRS },
            local: xz ? { x: xz[0], z: xz[1] } : null,
            ground_m: Math.round(h * 10) / 10,
            alt_m: alt,
            landscape: inLand ? 'Drift City landscape' : 'outside the landscape square: the sphere of Titan, coloured from Drift\'s regions',
            instant: !seconds || !!camera,
          }
        }
        throw new Error('Give a place or lat and lon.')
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
        const el = look === 'day' ? 30 : look === 'snow' ? 18 : look === 'dusk' ? 1 : -20
        applySky({ sun: azElToLocal(120, el), saturn: skyAt(gen, DEFAULT_INSTANT).saturn, look })
        clock.instant = null
        clock.value = look
        return { look }
      }
      throw new Error('Unknown tool ' + name)
    },
  }
  // ---- ?chars=v2: the shared characters at the night market (docs/characters-20261215.md section 8) ----
  // A local tangent frame at the market (Drift metres, y up), holding the system's bodies; places from the 3 x 3
  // blocks round it: homes and workplaces (placesOf) with a door on the lot's south pavement, and the tea stalls
  // (a box each, a front to the aisle, two lanterns). Across 300 m the sphere drops about 2 cm from the plane.
  let chars = null
  if (charsV2) {
    const mk = places.find((p) => p.id === 'market_1')
    const [mx, mz] = mk ? [mk.x, mk.z] : [-221, 48.4]
    const g0 = heightAt(mx, mz)
    const ground = (x, z) => heightAt(mx + x, mz + z) - g0
    const S0 = BLOCK_LOTS * C,
      bx0 = Math.floor(mx / S0),
      bz0 = Math.floor(mz / S0)
    const list = []
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const pl = planBlock(gen, bx0 + i, bz0 + j, { tubes: false })
        const { homes, works } = placesOf(pl.lots)
        for (const [kind, ls] of [['home', homes], ['work', works]])
          for (const l of ls) list.push({ id: kind + ':' + l.id, kind, x: l.x - mx, z: (l.cz + 1) * C - PAVEMENT - mz, door: true })
        // the market's strings of lanterns (lanternStrings; the block draws only the wires): each lantern hangs
        // from its wire in the XPBD pass, as one of the nearest stall's lanterns, in its own colour
        const hang = new Map()
        for (const sg of pl.signs)
          if (sg.kind === 'lanterns')
            for (const l of lanternStrings(sg).lanterns) {
              let best = -1,
                bd = Infinity
              pl.stalls.forEach((st, k) => {
                const d = Math.hypot(st.x - l.x, st.z - l.z)
                if (d < bd) (bd = d), (best = k)
              })
              if (best >= 0) (hang.get(best) ?? hang.set(best, []).get(best)).push(l)
            }
        pl.stalls.forEach((st, k) => {
          const x = st.x - mx,
            z = st.z - mz,
            fz = Math.abs(st.ry) < 1 ? 1 : -1, // row 0 faces +z, row 1 -z: both toward the aisle
            gy = ground(x, z),
            w = 4.1,
            d = 2.5
          list.push({
            id: 'stall:' + pl.key + ':' + k,
            kind: 'stall',
            x,
            z,
            face: fz > 0 ? 0 : Math.PI,
            width: w,
            front: [x, z + fz * (d / 2 + 0.55)],
            back: [x, z - fz * (d / 2 + 0.55)],
            box: [x - w / 2, z - d / 2, x + w / 2, z + d / 2],
            counter: [x - w / 2, gy, z - d / 2, x + w / 2, gy + 0.95, z + d / 2],
            lanterns: [
              ...[-1.2, 1.2].map((o) => [x + o, gy + 2.9, z + fz * (d / 2 + 0.15), 0.35]),
              ...(hang.get(k) ?? []).map((l) => [l.x - mx, l.wire - g0, l.z - mz, STRING.drop, l.c]),
            ],
            hue: st.s,
          })
        })
      }
    const placeList = placeIndex(list, { x0: -1.5 * S0, z0: -1.5 * S0, x1: 1.5 * S0, z1: 1.5 * S0 })
    if (placeList.byKind('home').length) {
      const system = createCharacters({ count: options.charcount || (options.lite ? 60 : 120), seed: 23, places: placeList, groundAt: ground, startHour: 20, hoursPerSecond: 1 / 60 })
      const bodies = createBodies(system)
      const frame = new Group()
      frame.name = 'Characters (Drift market)'
      frame.position.fromArray(at(mx, mz, g0))
      frame.quaternion.copy(tiltAt(mx, mz, new Quaternion()))
      // root carries the scale (metres to world units), as for Drift's walkers
      frame.add(bodies.root)
      root.add(frame)
      chars = { system, bodies, frame, look: null }
      const v = new Vector3()
      const local = (w) => frame.worldToLocal(v.copy(w))
      const toWorld = (m) => frame.localToWorld(v.set(m[0], m[1], m[2])).toArray()
      world.characterSystem = {
        system,
        bodies,
        characters(n = 12) {
          const cam = globalThis.player?.camera
          const e = cam ? local(cam.getWorldPosition(new Vector3())) : v.set(0, 0, 0)
          return system.list(e.x, e.z, n).map((c) => ({ ...c, at: toWorld([c.metres[0], c.metres[1] + 1.6, c.metres[2]]) }))
        },
        find: (id) => system.find(id),
        steer: ({ id, ...rest }) => system.steer(id, rest),
        head(id) {
          const p = system.find(id)
          return p && !p.indoors ? toWorld([p.x, p.y + p.body.H * 0.93, p.z]) : null
        },
      }
      const eye = [0, 0, 0]
      world.animate((_, dt) => {
        if (chars.look !== clock.look) {
          chars.look = clock.look
          system.setHour(clock.look === 'night' ? 21 : clock.look === 'dusk' ? 19 : 13)
        }
        const cam = globalThis.player?.camera
        if (cam) {
          frame.updateWorldMatrix(true, false)
          const e = local(cam.getWorldPosition(new Vector3()))
          eye[0] = e.x
          eye[1] = e.y
          eye[2] = e.z
        }
        system.update(dt ?? 0, { eye: cam ? eye : null })
        bodies.update()
      })
      world.cleanup(() => {
        system.dispose()
        bodies.dispose()
      })
    }
  }

  world.titanCity = {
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
    /** The residents of the blocks drawn in detail now. */
    get people() {
      return people
    },
    /**
     * Walkers near the person's view as characters for the tools (list_characters, a camera's follows):
     * { id, name, kind, at (world units, head height), home, work }, the 12 nearest walking.
     */
    characters() {
      const t = targetXZ()
      if (!t) return []
      return people
        .map((p) => ({ p, w: walkerAt(p, clockT) }))
        .filter((e) => e.w.walking)
        .map((e) => ({ ...e, d: Math.hypot(e.w.x - t[0], e.w.z - t[1]) }))
        .sort((a, b) => a.d - b.d)
        .slice(0, 12)
        .map(({ p, w }) => ({ id: p.id, name: 'walker ' + p.id.slice(7), kind: 'walker', mode: 'walking', state: w.at, intents: [], cues: [], home: p.home, work: p.work, at: walkerHead(p) }))
    },
    /** A walker's head (world units) by id, for a camera that follows it; null when it is indoors or not streamed. */
    locate: (id) => {
      const p = people.find((q) => q.id === id)
      return p && walkerAt(p, clockT).walking ? walkerHead(p) : null
    },
    stats: () => ({
      blocks: { ...stream.stats },
      plan_ms: Math.round(planMs),
      batch: cityBatch ? cityBatch.stats : null,
      terrain: { ...terrain.stats },
      walking: walkers?.count ?? 0,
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
  // Robotaxis at the tube stations (robotaxis.js, docs/vehicles-20261215.md); ?tubes=0 drops them with the tubes.
  if (options.tubes) addRobotaxis(world, { root, at, tiltAt, heightAt, shown: () => stream.shownDetail(), eye: () => eyeAt, look: () => clock.look })
  // Credits: the Sources panel (WORLD_SOURCES.titancity in engine/sources.js).

  return { ...start, viewpoints }
}
