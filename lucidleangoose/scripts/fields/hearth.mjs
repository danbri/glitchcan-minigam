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
import { bone, egg, mat, smooth, union } from './kit.mjs'
import { compileField } from '../../src/engine/field-program.js'
import { sceneToSexpr } from '../../src/engine/lucid-sexpr.js'

const basalt = mat('plain', [0.1, 0.085, 0.08])
const wall = mat('plain', [0.2, 0.11, 0.07])
const lava = mat('plain', [1, 0.33, 0.05], 3.2)
const ember = mat('plain', [1, 0.55, 0.12], 2.2)
const glow = mat('plain', [1, 0.42, 0.1], 3)
const sub = (...children) => ({ type: 'smoothSubtract', k: 3, children })
const box = (center, size, rotate, paint) => ({ type: 'box', params: { size }, material: paint, transform: { translate: center, rotate } })

/**
 * The ground over the shaft, from the anchor (the floor, 520 m): the GLO-90 level-12 tiles give 736 m at the
 * opening (placed-scenes.js opening.ground_alt_m), so 216 m. Round it the ground is nearly a plane: up 0.32 m a
 * metre to the east (local +z), down 0.26 m a metre to the north (local +x) (fitted at 45 m, within 1 m).
 */
export const GROUND = 216
export const SLOPE = Object.freeze({ x: -0.26, z: 0.32 })
/** The rock stops this far under the ground plane (m): the collar's top, round the crater. */
export const UNDER = 6
/** The collar's radius at its top (m, the taper's end, over the ground) and where it meets the ground plane. */
export const COLLAR_R = 64
export const COLLAR_AT_GROUND = Math.round(22 + ((COLLAR_R - 22) * (GROUND - UNDER - 44)) / (GROUND + 30 - 44))

// The plane's rotation (Euler YXZ, degrees) and a point on it over the shaft.
const normal = new Vector3(-SLOPE.x, 1, -SLOPE.z).normalize()
const tilt = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), normal), 'YXZ')
const tiltDeg = [tilt.x, tilt.y, tilt.z].map((r) => Math.round(((r * 180) / Math.PI) * 1000) / 1000)
const above = (h) => normal.clone().multiplyScalar(h).add(new Vector3(0, GROUND - UNDER, 0)).toArray().map((v) => Math.round(v * 100) / 100)

// the chamber, a side bay where the pool lies, the shaft from the chamber's roof up through the collar
const chamber = () => egg([0, 16, 0], [30, 16, 24], wall)
const bay = () => egg([20, 6, -14], [16, 8, 12], wall)
const shaft = () => bone([2, 26, 1], [-3, GROUND + 10, 4], 9, 15, wall)

export function hearth() {
  return {
    title: "Squibb's home of fire",
    version: '1.0',
    fieldVersion: 1,
    description:
      "Squibb's home of fire: a chamber about 60 m across, 200 m under the crater terrace of Stromboli, with a lava pool and a ring of embers where Squibb rests; a shaft rises from its roof through a collar of rock to a crater in the open ground of the terrace, with a glowing throat. Basalt, metres, the floor at y = 0.",
    camera: { distance: 70, theta: 0.6, phi: 1.2, target: [0, 12, 0] },
    params: {},
    root: union(
      // the rock: a shell round the chamber and a collar up to the terrace (not a 340 m dome: its bounds were
      // most of the cost, docs/multiverse-20261215.md 0c); a cut region takes one shape, so two of them
      sub(egg([3, 14, -1], [52, 36, 46], basalt), chamber(), bay(), shaft()),
      sub(
        bone([1, 44, 2], [-3, GROUND + 30, 4], 22, COLLAR_R, basalt),
        // the air over the terrace: the rock stops UNDER m under the ground plane
        box(above(100), [220, 100, 220], tiltDeg, basalt),
        chamber(),
        shaft(),
        // the crater: the shaft's mouth opens out to the terrace
        bone([-3, GROUND - 46, 4], [-3, GROUND + 10, 4], 15, 36, wall),
      ),
      // the throat's glow, seen from above: a ring of hot rock 40 m down the shaft
      { type: 'torus', params: { major: 14.6, minor: 1.6 }, material: glow, transform: { translate: [-2.3, GROUND - 40, 3.6] } },
      // the lava pool (lit from within: emission)
      egg([20, 0.4, -14], [11, 1.1, 8], lava),
      // the ring of embers round Squibb's resting place
      ...Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * 2 * Math.PI
        return egg([-6 + 9 * Math.cos(a), 0.5, 4 + 7 * Math.sin(a)], [1.4, 0.7, 1.2], ember, [0, (a * 180) / Math.PI, 0])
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
