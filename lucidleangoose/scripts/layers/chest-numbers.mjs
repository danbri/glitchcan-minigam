// The places of the discs of her spine at rest, for the breath of skin, underwear and suit: they need the movement of the ribs before the bones are loaded.
// node scripts/layers/chest-numbers.mjs: reads public/characters/ana-body-bones.bin, writes src/engine/characters/ana-chest.json. Run it after body-bones.mjs; tests/breathing.test.js compares the two.
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
const d = gunzipSync(readFileSync(new URL('../../public/characters/ana-body-bones.bin', import.meta.url))), { rest } = JSON.parse(d.subarray(8, 8 + d.readUInt32LE(4)))
const disc = rest.disc.map((p) => p.map((v) => +v.toFixed(5)))
writeFileSync(new URL('../../src/engine/characters/ana-chest.json', import.meta.url), JSON.stringify({ about: 'Discs of the spine at rest from the pelvis up, m. Made by scripts/layers/chest-numbers.mjs from ana-body-bones.bin (BodyParts3D 4.0, CC BY 4.0, fitted to her joints)', disc }) + '\n')
console.log(disc.length, 'discs')
