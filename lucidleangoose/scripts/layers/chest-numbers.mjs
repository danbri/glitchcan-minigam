// The places of the discs of her spine at rest, for the breath of skin, underwear and suit: they need the movement of the ribs before the bones are loaded. And points on the back of the lower shoulder blade, for the broad back muscle that slides over it (broad-back.js).
// node scripts/layers/chest-numbers.mjs: reads public/characters/ana-body-bones.bin, writes src/engine/characters/ana-chest.json. Run it after body-bones.mjs; tests/breathing.test.js compares the two.
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { readBricks } from '../../src/engine/brick-sdf.js'
import { readHeadSdf } from '../../src/engine/characters/skin-shell.js'
const d = gunzipSync(readFileSync(new URL('../../public/characters/ana-body-bones.bin', import.meta.url))), { rest } = JSON.parse(d.subarray(8, 8 + d.readUInt32LE(4)))
const disc = rest.disc.map((p) => p.map((v) => +v.toFixed(5)))
const file = await readHeadSdf(readFileSync(new URL('../../public/characters/ana-body-bones.bin', import.meta.url))), bone = file.bodies.find((b) => b.name === 'scapula'), blade = []
for (let y = Math.ceil(bone.lo[1] / 0.014) * 0.014; y < 1.33; y += 0.014) for (let z = Math.ceil(bone.lo[2] / 0.014) * 0.014; z < 0.16; z += 0.014) for (let x = bone.lo[0]; x < 0; x += 0.0005) if (readBricks(bone, [x, y, z]) < 0) { blade.push([x, y, z].map((v) => +v.toFixed(4))); break }
writeFileSync(new URL('../../src/engine/characters/ana-chest.json', import.meta.url), JSON.stringify({ about: 'Discs of the spine at rest from the pelvis up, and points on the back of the lower part of the right shoulder blade, m. Made by scripts/layers/chest-numbers.mjs from ana-body-bones.bin (BodyParts3D 4.0, CC BY 4.0, fitted to her joints)', disc, blade }) + '\n')
console.log(disc.length, 'discs', blade.length, 'points of the blade')
