// #titancity: Drift City rebuilt as content on the shared engine, first slice.
// One district (the neon quarter, the financial core's edge, Chinatown and the
// crystal gardens around the night market on Orchid Walk) and the Titan
// landscape round the city, drawn by the engine's own passes (meshes, the
// facade shader, the sky, the governor, the shared camera and the world
// tools). No raymarch renderer, no camera, story runner or walker system of
// its own: owner direction of 2026-12-14 (docs/drift-convergence-20261214.md,
// section 7).
// - Generator: src/engine/titan-gen.js (Drift's world.js, checked against it).
// - Plan: titan-city-plan.js (lots to instances, tubes, signs, skyline).
// - SDF forms baked to meshes: titan-forms.js (tea stall, crystal, organic,
//   pagoda, walker) and nature-forms.js (park trees).
// - Landscape: titan-terrain.js (height pyramid on Drift's terrainAt).
// - People with a home and a workplace: titan-people.js.
// - Coordinates: IAU_2015:60600 (Titan sphere, 2,575 km); time: titan-utc.
// Frame: metres x east, y up, z south of the city centre, shown at 0.1 world
// unit a metre (as #moglob); the sphere's curvature is applied to every
// instance and patch. Design, measurements, limits: docs/titan-world-20261214.md.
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
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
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
import { planDistrict, tubeOff } from './titan-city-plan.js'
import { bakeGeometry, bakeTitanForm } from './titan-forms.js'
import { bakeForm, formGeometry, FORMS } from './nature-forms.js'
import { createTitanTerrain, curvatureDrop, TITAN_R } from './titan-terrain.js'
import { residents, walkerAt } from './titan-people.js'
import PLACES from './titan-places.json' with { type: 'json' }

export const SCALE = 0.1
export const TITAN_CRS = 'IAU_2015:60600'
// The district: centred on the night market of the neon quarter (Drift place market_1).
export const DISTRICT = Object.freeze({ centre: [-221, 48], radius: 600, tubes: 420, far: 7000 })
// A daytime instant for the default sky (titan-utc): the Sun 22.5 degrees high in the south over Drift City,
// near its highest there in this season; Saturn 23 degrees up in the south-west.
export const DEFAULT_INSTANT = '2026-12-17T00:00:00Z'
const DEG = Math.PI / 180
const ZONES = ['financial core', 'neon strip', 'old town', 'Chinatown', 'industrial works', 'spaceport', 'dorms', 'crystal gardens']
const KINDS = { 0: 'plaza', 1: 'tower', 2: 'old building', 3: 'crystal housing', 4: 'park', 5: 'open lot', 6: 'landmark', 8: 'organic tower', 9: 'works', 10: 'spaceport pad', 11: 'tower', 13: 'pyramid' }

/** Options from the route hash: ?time=<ISO 8601>&tubes=0&people=0&signs=0&far=0&place=<Drift place id>&view=<label>. */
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
  night: { top: [0.012, 0.022, 0.035], middle: [0.05, 0.06, 0.075], horizon: [0.22, 0.13, 0.09], halo: [0.6, 0.45, 0.3], fog: '#1c1714', light: 0.25, sky: '#40506a', ground: '#140f0e', amb: 0.45, stars: 0.8, cloud: 0.3 },
})
export const lookFor = (elevation) => (elevation > 6 ? 'day' : elevation > -6 ? 'dusk' : 'night')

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
function facadeMaterial() {
  return new ShaderMaterial({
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
  // a tube piece: an open cylinder along +z from 0 to 1
  const tube = new CylinderGeometry(1, 1, 1, 12, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5)
  const pod = new CapsuleGeometry(0.85, 2.6, 3, 8).rotateX(Math.PI / 2)
  return { box, cap, drum, dome, gable, wheel, tube, pod }
}

const lin = (hex) => new Color(hex)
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
  const t0 = performance.now()
  const plan = planDistrict(gen, { ...DISTRICT, far: options.far ? DISTRICT.far : 0, tubes: options.tubes ? DISTRICT.tubes : 0 })
  const planMs = performance.now() - t0
  const drop = curvatureDrop
  const root = new Group()
  root.name = 'Drift City (engine)'
  root.scale.setScalar(SCALE)

  // ---- landscape ----
  const terrain = createTitanTerrain(gen, { governor, onChange: () => world.revision++ })
  const land = new Group()
  land.scale.setScalar(SCALE)
  land.add(terrain.root)
  world.add('titanTerrain', land, null, 'Titan landscape')
  world.cleanup(() => terrain.dispose())
  const groundAt = (x, z) => terrain.groundAt(x, z)
  world.groundAt = (x, z) => groundAt(x / SCALE, z / SCALE) * SCALE

  // ---- buildings: shared unit shapes, one instanced mesh per shape and material ----
  const S = unitShapes()
  const facade = facadeMaterial()
  const plain = new MeshStandardMaterial({ roughness: 0.8, metalness: 0.1 })
  const baked = new MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0 })
  const glow = new MeshBasicMaterial({ toneMapped: false })
  const byMesh = {}
  for (const p of plan.parts) (byMesh[p.mesh] ??= []).push(p)
  const place = (o, p, c) => {
    o.position.set(p.x, p.y - drop(p.x, p.z), p.z)
    o.rotation.set(0, p.ry, 0)
    o.scale.set(p.sx, p.sy, p.sz)
    c.setRGB(...p.tint)
  }
  const city = new Group()
  city.name = 'Drift City buildings'
  const forms = {
    // Bake sizes chosen for the instance counts of a district (docs/titan-world-20261214.md, measurements).
    crystal: bakeGeometry(bakeTitanForm('crystal', 36)),
    organic: bakeGeometry(bakeTitanForm('organic', 28)),
    pagoda: bakeGeometry(bakeTitanForm('pagoda')),
  }
  const meshOf = {
    wall: [S.box, facade],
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
  for (const [name, list] of Object.entries(byMesh)) {
    const [geometry, material] = meshOf[name]
    city.add(instanced(geometry, material, list, place, 'Drift ' + name))
  }
  // park trees (Drift's broadleaf crown, ported in nature-forms.js), the level 1 bake
  if (plan.trees.length) {
    const tree = formGeometry(bakeForm(FORMS[0], 1))
    city.add(
      instanced(tree, baked, plan.trees, (o, t, c) => {
        const k = (t.h / 11.6) * 0.8
        o.position.set(t.x, -drop(t.x, t.z), t.z)
        o.rotation.set(0, t.s * 6.28, 0)
        o.scale.set(k, k, k)
        // Drift's park trees are violet in #expedition; a tint on the green bake only warms them (a Titan palette is a later step)
        c.setRGB(0.95, 0.6, 1.3)
      }, 'Drift park trees'),
    )
  }
  // the night markets: Drift's tea stall, baked, in rows
  if (plan.stalls.length) {
    const stall = bakeGeometry(bakeTitanForm('teaStall', 28))
    city.add(
      instanced(stall, baked, plan.stalls, (o, s, c) => {
        o.position.set(s.x, -drop(s.x, s.z), s.z)
        o.rotation.set(0, s.ry, 0)
        o.scale.setScalar(1.6)
        c.setHSL(s.s, 0.25, 0.75)
      }, 'Drift tea stalls'),
    )
  }
  // lanterns over the markets and beacons on the masts
  const lights = []
  for (const s of plan.signs)
    if (s.kind === 'lanterns')
      for (let r = 0; r < 4; r++)
        for (let k = 0; k < 9; k++) lights.push({ x: s.x - 11 + k * 2.75, y: s.y + 0.4 * Math.sin(k * 0.7), z: s.z - 6 + r * 4, w: 0.22, tint: lin(NEON[(k + r) % NEON.length]) })
    else if (s.kind === 'beacon') lights.push({ x: s.x, y: s.y, z: s.z, w: s.w, tint: lin('#ff4a1b') })
  if (lights.length)
    city.add(
      instanced(S.box, glow, lights, (o, l, c) => {
        o.position.set(l.x, l.y - drop(l.x, l.z), l.z)
        o.rotation.set(0, 0, 0)
        o.scale.setScalar(l.w)
        c.copy(l.tint).multiplyScalar(2.2)
      }, 'Drift lights'),
    )
  root.add(city)

  // ---- the sealed traffic tubes, their junction drums and columns, and the pods in them ----
  const tubes = new Group()
  tubes.name = 'Drift traffic tubes'
  const glass = new MeshStandardMaterial({ color: '#c9e4f0', transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.2, depthWrite: false, side: DoubleSide })
  const a = new Vector3(),
    b = new Vector3(),
    zAxis = new Vector3(0, 0, 1),
    q = new Quaternion()
  if (plan.tubes.length) {
    tubes.add(
      instanced(S.tube, glass, plan.tubes, (o, t, c) => {
        a.set(t.a[0], t.a[1] - drop(t.a[0], t.a[2]), t.a[2])
        b.set(t.b[0], t.b[1] - drop(t.b[0], t.b[2]), t.b[2])
        const d = b.clone().sub(a)
        o.position.copy(a)
        o.quaternion.copy(q.setFromUnitVectors(zAxis, d.clone().normalize()))
        o.scale.set(1.7, 1.7, d.length())
        c.setRGB(1, 1, 1)
      }, 'Drift tubes'),
    )
    const metal = new MeshStandardMaterial({ roughness: 0.45, metalness: 0.6 })
    tubes.add(
      instanced(S.drum, metal, plan.junctions, (o, j, c) => {
        o.position.set(j.x, j.y0 - drop(j.x, j.z), j.z)
        o.rotation.set(0, 0, 0)
        o.scale.set(2 * j.r, j.h, 2 * j.r)
        c.set(j.station ? '#7c8c96' : '#3c4248')
      }, 'Drift tube junctions'),
    )
    tubes.add(
      instanced(S.drum, metal, plan.columns, (o, k, c) => {
        o.position.set(k.x, -drop(k.x, k.z), k.z)
        o.rotation.set(0, 0, 0)
        o.scale.set(2 * k.r, k.h, 2 * k.r)
        c.set('#2c3034')
      }, 'Drift tube columns'),
    )
  }
  root.add(tubes)
  // pods: three to a street line lane, at 9 to 15 m/s, inside the network's circle
  const C = gen.C
  const pods = []
  if (plan.tubes.length) {
    const [ox, oz] = DISTRICT.centre,
      R = DISTRICT.tubes
    for (let ax = 0; ax < 2; ax++)
      for (let k = Math.ceil(((ax ? oz : ox) - R) / C); k <= Math.floor(((ax ? oz : ox) + R) / C); k++) {
        const off = k * C - (ax ? oz : ox)
        const half = Math.sqrt(Math.max(0, R * R - off * off))
        if (half < 40) continue
        const mid = ax ? ox : oz
        for (let lane = 0; lane < 2; lane++)
          for (let n = 0; n < 3; n++) {
            const h = gen.hsh(k, ax * 7 + lane * 3 + n, 890)
            pods.push({ ax, k, kid: ax === 0 ? k : k + 7777, lane, lo: mid - half, span: 2 * half, at: h * 2 * half, v: (9 + 6 * gen.hsh(k, n, 891)) * (lane ? 1 : -1), tint: NEON[Math.floor(h * 6)] })
          }
      }
  }
  const podMesh = pods.length ? instanced(S.pod, plain, pods, (o, p, c) => c.set(p.tint), 'Drift pods') : null
  if (podMesh) tubes.add(podMesh)

  // ---- signs ----
  let signs = null
  if (options.signs && globalThis.document?.createElement && plan.signs.length) {
    const geo = signGeometry(plan, (x, z) => groundAt(x, z))
    signs = new Mesh(geo, new MeshBasicMaterial({ map: drawAtlas(globalThis.document), side: DoubleSide, toneMapped: false }))
    signs.name = 'Drift signs'
    root.add(signs)
  }

  // ---- the far skyline: one box per lot (Drift's farInfo), the facade shader ----
  if (plan.far.length) {
    const far = instanced(S.box, facade, plan.far, (o, f, c) => {
      o.position.set(f.x, -drop(f.x, f.z), f.z)
      o.rotation.set(0, 0, 0)
      o.scale.set(2 * f.wx, Math.max(2, f.h), 2 * f.wz)
      c.setRGB(...f.tint)
    }, 'Drift skyline')
    root.add(far)
  }

  // ---- people: each with a home and a workplace, walking the pavements ----
  const people = options.people ? residents(gen, plan.lots, options.lite ? 60 : 160) : []
  const graph = cityGraph(plan, people)
  let walkers = null
  if (people.length) {
    walkers = new InstancedMesh(bakeGeometry(bakeTitanForm('walker', 18)), baked, people.length)
    walkers.name = 'Drift walkers'
    const c = new Color()
    people.forEach((p, i) => walkers.setColorAt(i, c.setHSL(p.tint, 0.35, 0.72)))
    walkers.count = 0
    walkers.frustumCulled = false
    root.add(walkers)
  }
  world.add('titanCity', root, null, 'Drift City (engine)')

  // ---- sky and time (titan-utc), lights ----
  const key = new DirectionalLight(0xffd0a0, 2)
  const fill = new HemisphereLight(0xf0b27a, 0x4a3024, 1.3)
  world.scene.add(key, fill)
  world.cleanup(() => world.scene.remove(key, fill))
  const clock = { time_system: 'titan-utc', value: options.time, instant: null, look: 'day' }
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
    }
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

  // ---- views: Drift's addresses in the district, and a few of the engine's own ----
  const ground = (x, z) => groundAt(x, z)
  const fromPlace = (pl) => {
    const f = [Math.cos(pl.yaw) * Math.cos(pl.pitch), Math.sin(pl.pitch), Math.sin(pl.yaw) * Math.cos(pl.pitch)]
    const eye = [pl.x, pl.y - drop(pl.x, pl.z), pl.z]
    const d = pl.y < 10 ? 40 : 90
    return {
      camera: eye.map((v) => v * SCALE),
      target: [eye[0] + f[0] * d, eye[1] + f[1] * d, eye[2] + f[2] * d].map((v) => v * SCALE),
    }
  }
  const near = { min: 0.15, max: 2600, near: 0.05, far: 8000, ground: -9, fov: 55, portraitZoom: 30, free: true }
  const inDistrict = (p) => Math.hypot(p.x - DISTRICT.centre[0], p.z - DISTRICT.centre[1]) < DISTRICT.radius - 30
  const places = PLACES.filter((p) => !p.room)
  const viewpoints = [
    { label: 'Night market', id: 'market_1', ...fromPlace(places.find((p) => p.id === 'market_1')), ...near },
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
  for (const p of places.filter(inDistrict))
    world.pin({ title: p.name, detail: p.blurb, layer: 'titanCity', position: [p.x * SCALE, (p.y + 4 - drop(p.x, p.z)) * SCALE, p.z * SCALE] })

  // ---- glides for go_to (the shared camera; no camera of its own) ----
  let trip = null
  const tmp = new Vector3()
  function glideTo(eye, target, seconds = 4) {
    const player = globalThis.player
    const cam = player?.camera,
      ctl = player?.controls
    if (!cam || !ctl || seconds <= 0) {
      if (cam && ctl) {
        cam.position.fromArray(eye)
        ctl.target.fromArray(target)
        cam.lookAt(ctl.target)
      }
      return
    }
    trip = { from: cam.position.toArray(), fromT: ctl.target.toArray(), eye, target, t: 0, T: seconds }
  }

  // ---- per frame: terrain detail, walkers, pods, haze with height, glides ----
  let clockT = 0
  const o = new Object3D(),
    tintOf = new Color()
  world.animate((t, dt) => {
    clockT += dt ?? 0
    if (walkers) {
      let n = 0
      for (const p of people) {
        const w = walkerAt(p, clockT)
        if (!w.walking) continue
        const bob = 0.04 * Math.abs(Math.sin((w.walked / 1.6) * Math.PI))
        o.position.set(w.x, groundAt(w.x, w.z) + bob, w.z)
        o.rotation.set(0, w.heading, 0)
        o.scale.setScalar(1)
        o.updateMatrix()
        walkers.setMatrixAt(n++, o.matrix)
        walkers.setColorAt(n - 1, tintOf.setHSL(p.tint, 0.35, 0.72))
      }
      walkers.count = n
      walkers.instanceMatrix.needsUpdate = true
      if (walkers.instanceColor) walkers.instanceColor.needsUpdate = true
    }
    if (podMesh) {
      pods.forEach((p, i) => {
        const along = p.lo + ((((p.at + p.v * clockT) % p.span) + p.span) % p.span)
        const line = p.k * C
        const off = tubeOff(gen, p.kid, p.ax, p.lane, along)
        const y = off[1] - 0.3
        if (p.ax === 0) o.position.set(line + off[0], y, along)
        else o.position.set(along, y, line + off[0])
        o.position.y -= drop(o.position.x, o.position.z)
        o.rotation.set(0, p.ax === 0 ? 0 : Math.PI / 2, 0)
        o.scale.setScalar(1)
        o.updateMatrix()
        podMesh.setMatrixAt(i, o.matrix)
      })
      podMesh.instanceMatrix.needsUpdate = true
    }
  })
  world.stream = {
    update(camera, controls, dt) {
      const fov = (camera.fov ?? 50) * DEG
      const K = (globalThis.innerHeight || 800) / (2 * Math.tan(fov / 2))
      const p = camera.position
      terrain.update([p.x / SCALE, p.y / SCALE, p.z / SCALE], K)
      // Titan's haze thins with height: the fog reaches further from higher up (Drift's fogParts, exp(-y b)).
      const alt = Math.max(0, p.y / SCALE - groundAt(p.x / SCALE, p.z / SCALE))
      const fog = world.scene.fog
      if (fog) {
        const L = clock.look === 'night' ? 0.55 : 1
        fog.near = (20 + 0.5 * alt) * SCALE
        fog.far = Math.min(40000, (2200 + 9 * alt) * L) * SCALE
      }
      if (trip && controls) {
        trip.t += dt || 0.016
        const u = Math.min(1, trip.t / trip.T),
          s = u * u * (3 - 2 * u)
        camera.position.fromArray(trip.from).lerp(tmp.fromArray(trip.eye), s)
        controls.target.fromArray(trip.fromT).lerp(tmp.fromArray(trip.target), s)
        camera.lookAt(controls.target)
        if (u >= 1) trip = null
      }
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
  function where() {
    const player = globalThis.player
    const cam = player?.camera
    if (!cam) return null
    const x = cam.position.x / SCALE,
      z = cam.position.z / SCALE
    const y = cam.position.y / SCALE + drop(x, z)
    const f = cam.getWorldDirection(new Vector3())
    const g = toTitan(gen, x, z)
    return {
      crs: TITAN_CRS,
      lat: Math.round(g.lat * 1e6) / 1e6,
      lon: Math.round(g.lon * 1e6) / 1e6,
      alt: Math.round(y * 10) / 10,
      view: { az: Math.round((((Math.atan2(f.x, -f.z) / DEG) + 360) % 360) * 100) / 100, el: Math.round((Math.asin(Math.max(-1, Math.min(1, f.y))) / DEG) * 100) / 100 },
      local: { x, y: cam.position.y / SCALE, z },
    }
  }
  function lotAt(x, z) {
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
        description: 'Glide to a place (find_places) or to a point (lat, lon east; IAU_2015:60600) within the slice\'s 26 km square. Set instant for a direct jump.',
        inputSchema: { type: 'object', properties: { place: { type: 'string' }, lat: { type: 'number', minimum: -90, maximum: 90 }, lon: { type: 'number', minimum: -360, maximum: 360 }, alt_m: { type: 'number', minimum: 1, maximum: 20000 }, instant: { type: 'boolean' } } },
      },
      { name: 'features_at', readOnly: true, description: 'What is at a point (lat, lon east; IAU_2015:60600) or under the view: district, the lot and its building, who lives and works there, the ground and any liquid.', inputSchema: { type: 'object', properties: { lat: { type: 'number', minimum: -90, maximum: 90 }, lon: { type: 'number', minimum: -360, maximum: 360 } } } },
      {
        name: 'set_time',
        description: 'A lighting look (day, dusk, night) or, from the titan-utc time system, the Sun direction sun_iau in Titan body-fixed axes with its look and instant.',
        inputSchema: { type: 'object', properties: { time: { type: 'string', enum: ['day', 'dusk', 'night', 'snow'] }, sun_iau: { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3 }, look: { type: 'string', enum: ['day', 'dusk', 'night'] }, instant: { type: 'string' } } },
      },
    ],
    call(name, args = {}) {
      if (name === 'get_view') {
        const at = where()
        const nearest = at ? [...places].sort((a, b) => Math.hypot(a.x - at.local.x, a.z - at.local.z) - Math.hypot(b.x - at.local.x, b.z - at.local.z))[0] : null
        return { world: 'titancity', at, local: at ? { ...at.local, anchor: 'Drift City centre (58 N, 42 E)' } : null, district: at ? districtAt(at.local.x, at.local.z) : null, nearest: nearest ? { id: nearest.id, name: nearest.name } : null, time: clock.look, clock: { value: clock.value, instant: clock.instant }, arriving: !!trip }
      }
      if (name === 'describe_view') {
        const at = where()
        if (!at) return { text: 'No camera yet.' }
        const player = globalThis.player
        const t = player.controls.target
        const tx = t.x / SCALE,
          tz = t.z / SCALE
        const lots = plan.lots
          .map((l) => ({ l, d: Math.hypot(l.x - tx, l.z - tz) }))
          .filter((e) => e.d < 120 && e.l.h > 0)
          .sort((a, b) => a.d - b.d)
          .slice(0, 6)
          .map(({ l, d }) => ({ ...describeLot(graph.buildings.get(l.id)), distance_m: Math.round(d) }))
        const walking = people.filter((p) => {
          const w = walkerAt(p, clockT)
          return w.walking && Math.hypot(w.x - tx, w.z - tz) < 150
        }).length
        const sky = clock.look === 'night' ? 'at night' : clock.look === 'dusk' ? 'at dusk' : 'by day, Saturn low in the south-west'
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
          ...places.map((p) => ({ id: p.id, name: p.name, kind: inDistrict(p) ? 'city (in this slice)' : 'city (outside the slice: buildings as skyline only)' })),
        ]
        return { places: q ? all.filter((p) => p.id.includes(q) || p.name.toLowerCase().includes(q)) : all }
      }
      if (name === 'go_to') {
        const seconds = args.instant ? 0 : 4
        if (args.place != null) {
          const v = findPlace(args.place)
          if (!v) throw new Error('Unknown place ' + args.place + '; use find_places.')
          const view = v.camera ? v : fromPlace(v)
          glideTo(view.camera, view.target, seconds)
          return { going_to: v.id, name: v.label ?? v.name, instant: !seconds }
        }
        if (args.lat != null && args.lon != null) {
          const xz = fromTitan(gen, args.lon, args.lat)
          if (!xz || Math.max(Math.abs(xz[0]), Math.abs(xz[1])) > 12500)
            throw new Error('That point is outside this slice (a 26 km square round Drift City). The planet-wide flight is still in #expedition.')
          const alt = args.alt_m ?? 120
          const g = ground(xz[0], xz[1])
          const eye = [xz[0], g + alt, xz[1] + alt * 0.8]
          const target = [xz[0], g, xz[1]]
          glideTo(eye.map((v) => v * SCALE), target.map((v) => v * SCALE), seconds)
          return { going_to: { lat: args.lat, lon: args.lon, crs: TITAN_CRS }, local: { x: xz[0], z: xz[1] }, ground_m: Math.round(g * 10) / 10, instant: !seconds }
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
          const t = globalThis.player?.controls.target
          if (!t) throw new Error('No view yet.')
          x = t.x / SCALE
          z = t.z / SCALE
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
        const look = args.time === 'snow' ? 'day' : args.time
        if (!LOOKS[look]) throw new Error('Use day, dusk or night.')
        const el = look === 'day' ? 30 : look === 'dusk' ? 1 : -20
        applySky({ sun: azElToLocal(120, el), saturn: skyAt(gen, DEFAULT_INSTANT).saturn, look })
        clock.instant = null
        clock.value = look
        return { look, note: args.time === 'snow' ? 'Methane snow is not in this slice yet; day light.' : undefined }
      }
      throw new Error('Unknown tool ' + name)
    },
  }
  world.titanCity = {
    gen,
    plan,
    terrain,
    people,
    graph,
    api,
    clock,
    setInstant,
    where,
    stats: () => ({
      plan: plan.stats,
      plan_ms: Math.round(planMs),
      terrain: { ...terrain.stats },
      walking: walkers?.count ?? 0,
      pods: pods.length,
      signs: signs ? signs.geometry.attributes.position.count / 6 : 0,
    }),
  }
  world.cleanup(() => {
    for (const g of Object.values(S)) g.dispose()
    for (const g of Object.values(forms)) g.dispose()
  })
  world.cleanup(
    creditLine(
      'Drift City and its landscape: procedural, from Drift (drift-city/), drawn by the engine. Titan regions after ' +
        'Cassini maps (names: IAU). Coordinates IAU_2015:60600 (sphere 2,575 km); sky from titan-utc ' +
        sky0.instant +
        '.',
    ),
  )
  return { ...start, viewpoints }
}

function creditLine(text) {
  const doc = globalThis.document
  if (!doc?.body) return () => {}
  const el = doc.createElement('div')
  el.className = 'moglob-credit'
  el.style.cssText =
    'position:fixed;left:1.1rem;top:4.4rem;max-width:min(30rem,70vw);font:10px/1.25 system-ui,sans-serif;color:#f4f6f8;text-shadow:0 1px 2px #000a;z-index:5;pointer-events:none'
  el.textContent = text
  doc.body.append(el)
  return () => el.remove()
}
