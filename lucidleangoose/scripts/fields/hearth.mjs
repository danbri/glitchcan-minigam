// Squibb's home of fire, deep in Stromboli: the cave as a Lucid field scene (fieldVersion 1), drawn by the field
// renderer as a placed scene in #moglob (src/engine/placed-scenes.js 'squibb-hearth', src/worlds/placed.js).
//   node scripts/fields/hearth.mjs        write public/places/stromboli-hearth.json and .sexpr
// Metres, y up (local x north, z east), the chamber floor at y = 0 under the anchor. The rock is a shell round
// the chamber and a collar up to just under the ground of the crater terrace, with the chamber, the shaft and a
// crater cut out of it; the terrain's opening shows the crater and the glowing throat from above, and the person
// flies down the shaft. Design and the choice of a
// cave over a cut-away: docs/multiverse-20261215.md, the placed-scenes skill.
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { Euler, Quaternion, Vector3 } from 'three'
import { bone, egg, mat, op, union, v } from './kit.mjs'
import { compileField } from '../../src/engine/field-program.js'
import { sceneToSexpr } from '../../src/engine/lucid-sexpr.js'

// the rock (a cut region takes its first shape's paint: the cave's walls and the crater bowl too) and the cutters'
// own paint (unused by the cut; kept for the editor), in the scoria finish (materials.js: blotches, ash, pits)
const basalt = mat('scoria', [0.11, 0.075, 0.06])
const wall = mat('scoria', [0.2, 0.11, 0.07])
// scoria of the crater's rampart: dark, reddish where oxidised
const scoria = mat('scoria', [0.13, 0.075, 0.055])
// Light: the channels are radiances (engine linear light) of emissive.js kinds this frame, set by the placed scene
// (worlds/placed.js): glow, the lava's; ember, the embers'. HDR emitters: the finish rolls them off and glows.
const lava = mat('plain', [1, 0.33, 0.05], v('glow'))
const ember = mat('plain', [1, 0.22, 0.03], op('mul', 0.35, v('ember')))
const throat = mat('plain', [1, 0.12, 0.02], op('mul', 0.7, v('glow')))
const sub = (...children) => ({ type: 'smoothSubtract', k: 3, children })
const box = (center, size, rotate, paint) => ({ type: 'box', params: { size }, material: paint, transform: { translate: center, rotate } })
const ring = (center, major, minor, paint, rotate) => ({ type: 'torus', params: { major, minor }, material: paint, transform: { translate: center, ...(rotate ? { rotate } : {}) } })

/**
 * The ground over the shaft, from the anchor (the floor, 520 m): the GLO-90 level-12 tiles give 736 m at the
 * opening (placed-scenes.js opening.ground_alt_m), so 216 m. Round it the ground is nearly a plane: up 0.32 m a
 * metre to the east (local +z), down 0.26 m a metre to the north (local +x) (fitted at 45 m, within 1 m).
 */
export const GROUND = 216
export const SLOPE = Object.freeze({ x: -0.26, z: 0.32 })
/** The rock stops this far under the ground plane (m), except the rampart round the crater. */
export const UNDER = 10
/** The rock: one round cone from under the chamber to over the ground (radii at its ends, m). */
const ROCK = Object.freeze({ start: [2, -30, 0], end: [-3, GROUND + 30, 4], r1: 58, r2: 66 })
/** The rock's radius where it meets the ground plane (m): the test checks its top is under the ground to here. */
export const ROCK_AT_GROUND = Math.round(ROCK.r1 + ((ROCK.r2 - ROCK.r1) * (GROUND - ROCK.start[1])) / (ROCK.end[1] - ROCK.start[1]))
/** The rampart round the crater (a torus in the ground plane): its ring, its tube and its centre under the plane. */
export const RAMPART = Object.freeze({ major: 50, minor: 12, sunk: 5 })
/** Where the rampart meets the ground plane (m from the shaft): its inner and outer feet. */
export const RAMPART_FEET = Object.freeze(
  [-1, 1].map((s) => Math.round((RAMPART.major + s * Math.sqrt(RAMPART.minor ** 2 - RAMPART.sunk ** 2)) * 10) / 10),
)

// The plane's rotation (Euler YXZ, degrees) and a point on it over the shaft.
const normal = new Vector3(-SLOPE.x, 1, -SLOPE.z).normalize()
const tilt = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), normal), 'YXZ')
const tiltDeg = [tilt.x, tilt.y, tilt.z].map((r) => Math.round(((r * 180) / Math.PI) * 1000) / 1000)
const above = (h) => normal.clone().multiplyScalar(h).add(new Vector3(0, GROUND - UNDER, 0)).toArray().map((v) => Math.round(v * 100) / 100)
const onGround = (h) => normal.clone().multiplyScalar(h).add(new Vector3(-3, GROUND, 4)).toArray().map((v) => Math.round(v * 100) / 100)

// The air: the chamber, a side bay where the pool lies, the shaft (an upright ellipsoid from the chamber's roof to
// over the ground) and the crater bowl (in the ground's plane). Every cut is convex (ellipsoids and a sharp box), so
// a ray that starts in the air skips to where it leaves it (field-shader.js airExit) and the march starts at the wall.
const chamber = () => egg([0, 16, 0], [30, 16, 24], wall)
const bay = () => egg([20, 6, -14], [16, 8, 12], wall)
const shaft = () => egg([-3, 121, 4], [12, 120, 12], wall)
const crater = () => egg(onGround(6), [44, 30, 44], scoria, tiltDeg)

export function hearth() {
  return {
    title: "Squibb's home of fire",
    version: '1.1',
    fieldVersion: 1,
    description:
      "Squibb's home of fire: a chamber about 60 m across, 200 m under the crater terrace of Stromboli, with a lava pool and a ring of embers where Squibb rests; a shaft rises from its roof to a crater in the terrace, ringed by a rampart of scoria, with a glowing throat. Basalt, metres, the floor at y = 0.",
    camera: { distance: 70, theta: 0.6, phi: 1.2, target: [0, 12, 0] },
    params: {},
    // the radiances of the lava and the embers (engine linear light; worlds/placed.js sets them each frame)
    channels: { glow: 3.2, ember: 16 },
    // level of detail by screen size (field-gpu.js): a region whose bounds cover under this many pixels is not drawn
    lod: { minPixels: 1.5 },
    root: union(
      // the rock: one round cone, cut by the air over the terrace (UNDER m under the ground plane), the chamber, the
      // bay, the shaft and the crater (a cut region takes one shape as its first operand)
      sub(bone(ROCK.start, ROCK.end, ROCK.r1, ROCK.r2, basalt), box(above(100), [220, 100, 220], tiltDeg, basalt), chamber(), bay(), shaft(), crater()),
      // the rampart round the crater, out of the ground: a crater reads from above
      ring(onGround(-RAMPART.sunk), RAMPART.major, RAMPART.minor, scoria, tiltDeg),
      // the throat's glow, seen from above: hot rock where the crater bowl meets the shaft, and again lower down
      ring([-3, GROUND - 22, 4], 10.6, 1.4, throat),
      ring([-3, GROUND - 45, 4], 11.8, 1.6, throat),
      // the lava pool (lit from within: emission)
      egg([20, 0.4, -14], [11, 1.1, 8], lava),
      // the embers round Squibb's resting place: coals about 70 cm across
      ...Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * 2 * Math.PI
        return egg([-6 + 9 * Math.cos(a), 0.12, 4 + 7 * Math.sin(a)], [0.36, 0.16, 0.3], ember, [0, (a * 180) / Math.PI, 0])
      }),
      // basalt columns
      bone([-24, 0, -10], [-21, 13, -9], 3.2, 1.6, basalt),
      bone([-18, 0, 16], [-17, 9, 15], 2.6, 1.2, basalt),
      bone([12, 30, 10], [10, 20, 9], 2.2, 0.6, basalt),
    ),
  }
}

if (process.argv[1]?.endsWith('hearth.mjs')) {
  const doc = hearth()
  const program = compileField(doc)
  assert.ok(program.count > 10, 'shapes ' + program.count)
  mkdirSync('public/places', { recursive: true })
  writeFileSync('public/places/stromboli-hearth.json', JSON.stringify(doc, null, 2) + '\n')
  writeFileSync('public/places/stromboli-hearth.sexpr', sceneToSexpr(doc) + '\n')
  console.log('stromboli-hearth: ' + program.count + ' shapes in ' + program.groups.length + ' regions')
}
