// The list of skin shapes in the rest pose as JSON for the CPU pictures: node scripts/sdf-body/shapes.mjs <out.json>
import { writeFileSync } from 'node:fs'
import { countNumbers, skinShapes } from '../../src/engine/characters/skin-shapes.js'
const s = skinShapes(); writeFileSync(process.argv[2], JSON.stringify(s)); console.log(s.trunk.length, s.limbs.map((l) => l.parts.length), countNumbers(s))
