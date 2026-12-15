// Squibb's home of fire, deep in Stromboli: the cave as a Lucid field scene (fieldVersion 1), drawn by the field
// renderer as a placed scene in #moglob (src/engine/placed-scenes.js 'squibb-hearth', src/worlds/placed.js).
//   node scripts/fields/hearth.mjs        write public/places/stromboli-hearth.json and .sexpr
// Metres, y up, the chamber floor at y = 0 under the anchor. The rock is one solid with the chamber and the
// shaft cut out of it; the shaft rises to the dome's top, which lies under the open ground of the crater
// terrace (the terrain's opening), so the person looks down the shaft and flies in. Design and the choice of a
// cave over a cut-away: docs/multiverse-20261215.md, the placed-scenes skill.
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { bone, egg, mat, union } from './kit.mjs'
import { compileField } from '../../src/engine/field-program.js'
import { sceneToSexpr } from '../../src/engine/lucid-sexpr.js'

const basalt = mat('plain', [0.1, 0.085, 0.08])
const wall = mat('plain', [0.2, 0.11, 0.07])
const lava = mat('plain', [1, 0.33, 0.05], 3.2)
const ember = mat('plain', [1, 0.55, 0.12], 2.2)
const sub = (...children) => ({ type: 'smoothSubtract', k: 3, children })

/** The top of the rock dome above the floor (m): under the opening's lowest ground, kept so in the test. */
export const DOME_TOP = 160
/** The rock dome's radii (m): across, up. */
export const DOME_RADII = Object.freeze([170, 95])

export function hearth() {
  return {
    title: "Squibb's home of fire",
    version: '1.0',
    fieldVersion: 1,
    description:
      "Squibb's home of fire: a chamber about 60 m across, 200 m under the crater terrace of Stromboli, with a lava pool and a ring of embers where Squibb rests; a shaft rises from its roof to the open ground of the terrace. Basalt, metres, the floor at y = 0.",
    camera: { distance: 70, theta: 0.6, phi: 1.2, target: [0, 12, 0] },
    params: {},
    root: union(
      sub(
        // the rock: a dome, its top DOME_TOP m above the floor, wide below, narrow at the top (under the terrace)
        egg([0, DOME_TOP - DOME_RADII[1], 0], [DOME_RADII[0], DOME_RADII[1], DOME_RADII[0]], basalt),
        // the chamber
        egg([0, 16, 0], [30, 16, 24], wall),
        // a side bay where the pool lies
        egg([20, 6, -14], [16, 8, 12], wall),
        // the shaft from the chamber's roof to the dome's top
        bone([2, 26, 1], [-3, DOME_TOP + 6, 4], 9, 15, wall),
      ),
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
