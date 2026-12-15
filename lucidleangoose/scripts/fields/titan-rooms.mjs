// Drift City's four rooms (the Cold Tap, the Low Orbit, the Lantern Cellar, the Warmhouse club) as Lucid field
// scenes (fieldVersion 1), drawn by the field renderer in #titancity under each room's place (titan-rooms.js).
//   node scripts/fields/titan-rooms.mjs        write public/places/titan-room-<id>.json and .sexpr
// The sizes, positions and colours are Drift's (src/expedition/rooms/*.wgsl, the maps rmColdTap, rmLowOrbit,
// rmCellar, rmClub; rooms.wgsl rmSurface for the albedos, rmLight0 for the lamps). Drift's room axes: x forward
// along the place's heading, z to the right, y up from the floor; the camera starts at x = 0, 1.7 m up. Each room
// is a solid block with the room cut out of it (the camera is inside), then the furniture. Kept: the walls, floor
// and ceiling, the bars, tables, stools, the stand and the band's things, lamps and windows as emitters. Not kept
// (Drift draws them in its shader): the fan and its shadows, the glitterball's spots, lasers, smoke, the textures
// (planks, brick, rivets, the painted sky), the bottles one by one. docs/titan-world-20261214.md section 11.11.
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { ball, bone, mat, union } from './kit.mjs'
import { compileField } from '../../src/engine/field-program.js'
import { sceneToSexpr } from '../../src/engine/lucid-sexpr.js'

const plain = (c, emit = 0) => mat('plain', c, emit)
const box = (center, half, paint, round = 0) => ({ type: 'box', params: { size: half, ...(round ? { round } : {}) }, material: paint, transform: { translate: center } })
const cyl = (x, z, r, y0, y1, paint) => ({ type: 'cylinder', params: { start: [x, y0, z], end: [x, y1, z], r1: r }, material: paint })
const cutAll = (base, ...holes) => ({ type: 'smoothSubtract', k: 0.02, children: [base, ...holes] })
// Drift's rmRep(x, start, step, count): the copies' centres
const rep = (start, step, count) => Array.from({ length: count }, (_, i) => start + step * i)

// rmSurface albedos (the mean of each pattern) and emitters
const C = {
  planks: plain([0.155, 0.085, 0.05]),
  flags: plain([0.19, 0.16, 0.14]),
  tread: plain([0.17, 0.18, 0.19]),
  parquet: plain([0.25, 0.14, 0.065]),
  oxblood: plain([0.2, 0.07, 0.05]),
  panelGreen: plain([0.3, 0.33, 0.31]),
  panelDark: plain([0.12, 0.14, 0.13]),
  tin: plain([0.17, 0.13, 0.09]),
  ceilSteel: plain([0.07, 0.075, 0.09]),
  domeSky: plain([0.04, 0.04, 0.08]),
  brick: plain([0.26, 0.12, 0.08]),
  darkWood: plain([0.1, 0.05, 0.027]),
  wood: plain([0.08, 0.04, 0.022]),
  slats: plain([0.1, 0.05, 0.03]),
  brass: plain([0.5, 0.36, 0.14]),
  steel: plain([0.3, 0.31, 0.32]),
  frame: plain([0.18, 0.19, 0.2]),
  leather: plain([0.2, 0.04, 0.03]),
  leatherBlue: plain([0.08, 0.14, 0.16]),
  leatherBrown: plain([0.12, 0.05, 0.03]),
  stand: plain([0.2, 0.11, 0.06]),
  rug: plain([0.28, 0.12, 0.06]),
  cloth: plain([0.7, 0.68, 0.62]),
  checked: plain([0.5, 0.29, 0.25]),
  curtain: plain([0.2, 0.015, 0.03]),
  amp: plain([0.02, 0.018, 0.02]),
  bottles: plain([0.25, 0.2, 0.12], 0.6),
  posters: plain([0.3, 0.2, 0.12]),
  gilt: plain([0.55, 0.4, 0.12]),
  mirrorBall: plain([0.3, 0.3, 0.3], 0.6),
  // emitters (rmSurface s.emi): lamp bulbs 8, candle flames 26, the porthole 24, the departures board 28,
  // the neon glass 18, the jukebox 19, the club's table lamps 21, the window on the pads 7, lanterns 22
  bulb: plain([1, 0.78, 0.5], 4),
  bulbClub: plain([1, 0.7, 0.4], 3),
  flame: plain([1, 0.65, 0.25], 8),
  porthole: plain([0.25, 0.45, 0.9], 1.6),
  departures: plain([0.25, 1, 0.45], 1.3),
  neon: plain([1, 0.18, 0.1], 2.2),
  jukebox: plain([1, 0.55, 0.35], 1.6),
  tableLamp: plain([0.35, 0.03, 0.03], 1.2),
  window: plain([0.35, 0.4, 0.5], 1.4),
  lantern: plain([1, 0.3, 0.1], 0.6),
  heater: plain([1, 0.32, 0.06], 1.3),
}

// rmTable: a round table, a pedestal and a foot (cloth: a white cloth to the floor's edge)
function table(x, z, paint = C.darkWood, cloth = null) {
  return [cyl(x, z, 0.42, 0.72, 0.76, cloth ?? paint), cyl(x, z, 0.04, 0, 0.72, C.steel), cyl(x, z, 0.24, 0, 0.03, C.steel)]
}
// rmStool: a round seat on a post
const stool = (x, z) => [cyl(x, z, 0.19, 0.72, 0.78, C.leather), cyl(x, z, 0.03, 0, 0.72, C.brass)]
// rmPendant: a green-shaded lamp on a cord (top y0 to the shade at y)
const pendant = (x, y, z, top) => [bone([x, top, z], [x, y + 0.1, z], 0.008, 0.008, C.amp), { type: 'cone', params: { start: [x, y + 0.12, z], end: [x, y - 0.04, z], r1: 0.05, r2: 0.2 }, material: plain([0.05, 0.18, 0.1]) }, ball([x, y - 0.03, z], 0.05, C.bulb)]
// rmDrums and rmBass, as their main volumes
const drums = (x, y, z) => [cyl(x, z, 0.28, y, y + 0.55, C.amp), cyl(x - 0.45, z - 0.35, 0.18, y + 0.35, y + 0.6, C.amp), cyl(x - 0.45, z + 0.4, 0.2, y + 0.45, y + 0.47, C.brass)]
const bass = (x, y, z) => [{ type: 'ellipsoid', params: { radii: [0.32, 0.6, 0.18] }, material: C.slats, transform: { translate: [x, y + 0.6, z] } }, bone([x, y + 1.1, z], [x, y + 1.85, z], 0.03, 0.025, C.amp)]

function coldTap() {
  const shell = box([3.75, 1.5, 0], [5.55, 1.5, 3.5], C.oxblood)
  const parts = [
    cutAll(box([3.75, 1.5, 0], [6.2, 2.2, 4.2], C.oxblood), shell),
    // floor, panelling to the dado, the tin ceiling (thin slabs on the shell's faces)
    box([3.75, 0.01, 0], [5.55, 0.01, 3.5], C.planks),
    box([3.75, 2.99, 0], [5.55, 0.01, 3.5], C.tin),
    box([3.75, 0.52, -3.48], [5.55, 0.52, 0.02], C.wood),
    box([3.75, 0.52, 3.48], [5.55, 0.52, 0.02], C.wood),
    box([3.75, 1.07, -3.46], [5.55, 0.028, 0.04], C.darkWood),
    // the bar: slatted front, a thick top with a brass bullnose, the foot rail
    box([4.6, 0.52, 2.35], [3.6, 0.52, 0.4], C.slats),
    box([4.6, 1.09, 2.2], [3.72, 0.035, 0.5], C.darkWood, 0.005),
    bone([0.9, 1.08, 1.72], [8.3, 1.08, 1.72], 0.04, 0.04, C.brass),
    bone([0.9, 0.22, 1.66], [8.3, 0.22, 1.66], 0.022, 0.022, C.brass),
    ...rep(3.2, 0.36, 4).map((x) => cyl(x, 2.3, 0.028, 1.12, 1.4, C.brass)),
    // the back bar: cabinet, three shelves of bottles lit from below
    box([4.6, 0.5, 3.25], [3.8, 0.5, 0.25], C.darkWood),
    ...[1.45, 1.85, 2.25].flatMap((y) => [box([4.6, y, 3.28], [3.6, 0.014, 0.2], C.darkWood), box([4.6, y + 0.13, 3.3], [3.5, 0.12, 0.06], C.bottles)]),
    // stools along the bar
    ...rep(0.95, 1.7, 5).flatMap((x) => stool(x, 1.3)),
    // booths on the left: tables, benches against the panelling, photographs above
    ...rep(2.2, 3.2, 2).flatMap((x) => [...table(x, -2.75), box([x, 0.24, -3.22], [1.1, 0.24, 0.26], C.leather, 0.03), box([x, 0.75, -3.42], [1.1, 0.34, 0.06], C.leather, 0.03)]),
    ...rep(0.6, 0.72, 11).map((x, i) => box([x, 1.72 + 0.1 * ((i * 37) % 7) / 7, -3.49], [0.2, 0.18 + 0.12 * ((i * 53) % 5) / 5, 0.02], C.posters)),
    // the price board, the neon glass, the heater, the jukebox
    box([4.0, 2.05, -3.47], [0.9, 0.34, 0.03], plain([0.035, 0.04, 0.038])),
    box([7.2, 1.95, -3.43], [0.18, 0.3, 0.012], C.neon),
    box([9.15, 0.8, -2.3], [0.12, 0.45, 0.5], C.heater, 0.02),
    box([8.85, 0.62, 2.95], [0.3, 0.62, 0.33], C.jukebox, 0.02),
    // the airlock: ring, door, porthole
    { type: 'torus', params: { major: 0.86, minor: 0.075 }, material: C.frame, transform: { translate: [9.3, 1.12, 0.3], rotate: [0, 0, 90] } },
    { type: 'cylinder', params: { start: [9.25, 1.12, 0.3], end: [9.31, 1.12, 0.3], r1: 0.8 }, material: C.frame },
    { type: 'cylinder', params: { start: [9.23, 1.4, 0.3], end: [9.26, 1.4, 0.3], r1: 0.17 }, material: C.porthole },
    // pipes along the ceiling, three lamps
    bone([-1.8, 2.78, -3.1], [9.3, 2.78, -3.1], 0.06, 0.06, C.steel),
    bone([-1.8, 2.78, -2.84], [9.3, 2.78, -2.84], 0.06, 0.06, C.steel),
    ...pendant(3.0, 2.3, 1.55, 3.0),
    ...pendant(6.2, 2.3, 1.55, 3.0),
    ...pendant(3.8, 2.2, -2.7, 3.0),
    // the fan under the lightwell (its hub; Drift draws the blades and their shadows)
    { type: 'ellipsoid', params: { radii: [0.1, 0.05, 0.1] }, material: C.brass, transform: { translate: [4.6, 2.6, -0.7] } },
    bone([4.6, 2.6, -0.7], [4.6, 3.0, -0.7], 0.013, 0.013, C.brass),
  ]
  return { parts, lights: [[3.0, 2.34, 1.55], [4.6, 3.34, -0.7]] }
}

function lowOrbit() {
  const shell = box([9.15, 2.1, 0], [10.95, 2.1, 4.8], C.panelGreen)
  const parts = [
    cutAll(box([9.15, 2.1, 0], [11.6, 2.8, 5.5], C.panelGreen), shell),
    box([9.15, 0.01, 0], [10.95, 0.01, 4.8], C.tread),
    box([9.15, 4.19, 0], [10.95, 0.01, 4.8], C.ceilSteel),
    box([9.15, 0.55, 4.78], [10.95, 0.55, 0.02], C.panelDark),
    box([9.15, 0.45, -4.78], [10.95, 0.45, 0.02], C.panelDark),
    // the long window on the pads
    box([9.5, 2.15, -4.79], [7.6, 1.25, 0.02], C.window),
    ...rep(2.0, 3.0, 6).map((x) => box([x, 2.15, -4.72], [0.07, 1.3, 0.08], C.frame)),
    box([9.5, 3.43, -4.72], [7.6, 0.06, 0.1], C.frame),
    box([9.5, 0.87, -4.72], [7.6, 0.06, 0.1], C.frame),
    // ribbed frames every three metres
    ...rep(0.5, 3.0, 7).flatMap((x) => [box([x, 4.08, 0], [0.1, 0.08, 4.8], C.frame), box([x, 2.1, 4.72], [0.1, 2.1, 0.08], C.frame)]),
    // a duct and a cable tray
    bone([-1.8, 3.75, 3.2], [20.1, 3.75, 3.2], 0.34, 0.34, C.steel),
    box([9.15, 3.95, -1.5], [10.95, 0.05, 0.25], C.frame),
    // tables along the window, benches, mugs
    ...rep(3.5, 3.0, 5).flatMap((x) => [
      box([x, 0.74, -3.5], [0.55, 0.025, 0.42], C.steel, 0.01),
      box([x, 0.37, -3.5], [0.05, 0.37, 0.05], C.steel),
      box([x - 0.95, 0.45, -3.5], [0.2, 0.03, 0.45], C.leatherBlue, 0.02),
      box([x + 0.95, 0.45, -3.5], [0.2, 0.03, 0.45], C.leatherBlue, 0.02),
      cyl(x + 0.15, -3.4, 0.045, 0.765, 0.865, plain([0.75, 0.72, 0.65])),
    ]),
    // the bar across the far end, bottles, the departures screen
    box([17.6, 0.55, 0.9], [0.35, 0.55, 3.2], C.steel),
    box([17.55, 1.12, 0.9], [0.45, 0.035, 3.3], C.darkWood, 0.005),
    bone([17.2, 1.02, -2.3], [17.2, 1.02, 4.1], 0.06, 0.06, C.leatherBlue),
    ...[1.45, 1.85, 2.25].flatMap((y) => [box([19.9, y, 0.9], [0.18, 0.014, 3.0], C.frame), box([19.95, y + 0.13, 0.9], [0.06, 0.12, 2.9], C.bottles)]),
    box([20.05, 3.0, 0.9], [0.04, 0.45, 1.5], C.departures),
    // caged lamps down the middle
    ...rep(3.0, 4.0, 4).flatMap((x) => [ball([x, 3.25, -0.6], 0.07, C.bulb), bone([x, 3.35, -0.6], [x, 4.2, -0.6], 0.006, 0.006, C.steel)]),
  ]
  return { parts, lights: [[15.0, 3.25, -0.6], [9.0, 2.2, -4.4]] }
}

function cellar() {
  // Drift: max(box, vault): a box 15.5 m long, 3.2 m high, 10.4 m wide under a barrel vault of radius 11.87 m
  // whose axis is 8.67 m under the floor (the crown 3.2 m up)
  const room = box([5.95, 1.6, 0], [7.75, 1.6, 5.2], C.brick)
  const vault = { type: 'cylinder', params: { start: [-1.8, -8.67, 0], end: [13.7, -8.67, 0], r1: 11.87 }, material: C.brick }
  const parts = [
    // the solid round the room: the room is the box AND the vault, so the solid is (block - box) + (block - vault)
    cutAll(box([5.95, 1.6, 0], [8.4, 2.4, 5.9], C.brick), room),
    cutAll(box([5.95, 1.6, 0], [8.4, 2.4, 5.9], C.brick), vault),
    box([5.95, 0.01, 0], [7.75, 0.01, 5.2], C.flags),
    // the stand, a rug, the band's things
    box([12.2, 0.15, 0], [1.6, 0.15, 4.6], C.stand),
    box([12.3, 0.305, 0.4], [1.1, 0.006, 1.6], C.rug),
    ...drums(12.6, 0.3, 1.0),
    ...bass(12.4, 0.3, -1.3),
    box([13.2, 0.62, -2.3], [0.22, 0.32, 0.3], C.amp, 0.02),
    bone([11.4, 0.3, -0.2], [11.4, 1.55, -0.2], 0.01, 0.01, C.steel),
    // tables with checked cloths, a candle in a bottle on each
    ...rep(2.0, 2.8, 3).flatMap((x) =>
      [-3, 3].flatMap((z) => [...table(x, z, C.darkWood, C.checked), cyl(x - 0.1, z + 0.05, 0.035, 0.765, 0.93, plain([0.06, 0.12, 0.05])), ball([x - 0.1, 1.035, z + 0.05], 0.018, C.flame)]),
    ),
    // lanterns through the vault (Drift's grid, x 1.6 + 2.2 i, z 2.1 j, the middle one left out)
    ...rep(1.6, 2.2, 5).flatMap((x, i) =>
      [-2, -1, 0, 1, 2].filter((j) => !(i === 0 && j === 0)).map((j) => {
        const h = ((i * 7 + j * 13 + 20) % 11) / 11
        return { type: 'ellipsoid', params: { radii: [0.14 + 0.1 * h, 0.18 + 0.12 * h, 0.14 + 0.1 * h] }, material: C.lantern, transform: { translate: [x, 2.0 + 0.5 * ((h * 7) % 1), j * 2.1] } }
      }),
    ),
    // gig posters either side of the stand
    ...rep(3.0, 2.6, 3).flatMap((x) => [box([x, 1.45, 5.12], [0.32, 0.45, 0.012], C.posters), box([x, 1.45, -5.12], [0.32, 0.45, 0.012], C.posters)]),
  ]
  return { parts, lights: [[10.6, 2.8, 0.2], [3.8, 2.2, -2.1]] }
}

function club() {
  // Drift: inside a sphere of radius 16.57 m centred 5 m under the floor at x = 12 (the dome)
  const dome = { type: 'sphere', params: { r: 16.57 }, material: C.domeSky, transform: { translate: [12, -5, 0] } }
  const parts = [
    cutAll(box([12, 5, 0], [18, 8, 18], C.domeSky), dome),
    { type: 'cylinder', params: { start: [12, -0.02, 0], end: [12, 0.01, 0], r1: 15.8 }, material: C.parquet },
    // gilt ribs up the dome, every 20 degrees
    ...Array.from({ length: 18 }, (_, i) => {
      const a = (i * 20 * Math.PI) / 180
      return { type: 'torus', params: { major: 16.5, minor: 0.07 }, material: C.gilt, transform: { translate: [12, -5, 0], rotate: [90, (-a * 180) / Math.PI, 0] } }
    }),
    // the glitterball on its cord
    ball([12, 7.4, 0], 0.38, C.mirrorBall),
    bone([12, 7.4, 0], [12, 11.6, 0], 0.008, 0.008, C.brass),
    // the stand (a disc cut flat at the front), footlights, the band's things, the curtain behind
    cutAll(cyl(24, 0, 6.2, 0, 0.7, C.stand), box([17.6, 0.35, 0], [4, 1, 7], C.stand)),
    ...Array.from({ length: 25 }, (_, i) => {
      const a = ((i - 12) * 0.12)
      return ball([24 - 6.15 * Math.cos(a), 0.72, 6.15 * Math.sin(a)], 0.035, C.bulbClub)
    }),
    box([25.0, 1.25, -2.8], [0.35, 0.55, 0.8], C.amp, 0.01),
    ...drums(24.8, 0.7, 2.6),
    ...bass(23.4, 0.7, 0.9),
    bone([21.3, 0.7, -0.5], [21.3, 2.2, -0.5], 0.01, 0.01, C.steel),
    { type: 'cylinder', params: { start: [28.2, 0, 0], end: [28.2, 6.5, 0], r1: 0.3 }, material: C.curtain },
    box([27.6, 3.25, 0], [0.15, 3.25, 7], C.curtain),
    // tables in two rings, white cloths, small red lamps
    ...Array.from({ length: 10 }, (_, i) => i - 5)
      .filter((i) => Math.abs(i) >= 1.5)
      .flatMap((i) => {
        const a = (i / 10) * 2 * Math.PI
        return ring(12 + 7.8 * Math.cos(a), 7.8 * Math.sin(a))
      }),
    ...Array.from({ length: 14 }, (_, i) => i - 7 + 0.5)
      .filter((i) => Math.abs(i) >= 2)
      .flatMap((i) => {
        const a = (i / 14) * 2 * Math.PI
        return ring(12 + 12 * Math.cos(a), 12 * Math.sin(a))
      }),
  ]
  function ring(x, z) {
    return [...table(x, z, C.darkWood, C.cloth), cyl(x, z, 0.012, 0.76, 0.95, C.brass), { type: 'cone', params: { start: [x, 1.02, z], end: [x, 0.9, z], r1: 0.04, r2: 0.12 }, material: C.tableLamp }]
  }
  return { parts, lights: [[19.0, 6.5, 0], [18.5, 0.9, 0]] }
}

/** Drift's four rooms: id (the place), Drift's kind, the scene. */
export const TITAN_ROOMS = Object.freeze([
  { id: 'cold_tap', kind: 1, file: 'titan-room-coldtap', name: 'The Cold Tap', build: coldTap },
  { id: 'low_orbit_bar', kind: 2, file: 'titan-room-loworbit', name: 'The Low Orbit', build: lowOrbit },
  { id: 'lantern_cellar', kind: 3, file: 'titan-room-cellar', name: 'The Lantern Cellar', build: cellar },
  { id: 'warmhouse_club', kind: 4, file: 'titan-room-club', name: 'The Warmhouse club', build: club },
])

export function roomDoc(r) {
  const { parts, lights } = r.build()
  return {
    title: r.name,
    version: '1.0',
    fieldVersion: 1,
    description: r.name + ', a room of Drift City (src/expedition/rooms), in metres: x forward from the door, z to the right, y up from the floor.',
    camera: { distance: 12, theta: 0.6, phi: 1.2, target: [4, 1.2, 0] },
    params: {},
    // the lamps Drift's shader lights the room with first (rmLight0, lights 0 and 1): the field's cave light
    lights,
    root: union(...parts),
  }
}

if (process.argv[1]?.endsWith('titan-rooms.mjs')) {
  mkdirSync('public/places', { recursive: true })
  for (const r of TITAN_ROOMS) {
    const doc = roomDoc(r)
    const program = compileField(doc)
    assert.ok(program.count > 10, 'shapes ' + program.count)
    writeFileSync('public/places/' + r.file + '.json', JSON.stringify(doc, null, 2) + '\n')
    writeFileSync('public/places/' + r.file + '.sexpr', sceneToSexpr(doc) + '\n')
    console.log(r.file + ': ' + program.count + ' shapes in ' + program.groups.length + ' regions')
  }
}
