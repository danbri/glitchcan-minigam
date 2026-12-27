// The random values of the skin at the whole places of a cube of 32: the same rule as sm_hash() in skin-material.js. The light group carries them as a texture (light.js), for sm_value().
/** One value 0 to 1 for whole numbers 0 to 31. */
export function noiseAt(x, y, z) { let h = (Math.imul(x, 0x8da6b343) ^ Math.imul(y, 0xd8163841) ^ Math.imul(z, 0xcb1ab31f)) >>> 0; h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x27d4eb2d) >>> 0; return ((h ^ (h >>> 16)) & 0xffffff) / 16777215 }
export function noiseGrid() { const out = new Uint8Array(32 ** 3); for (let z = 0, i = 0; z < 32; z++) for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) out[i++] = Math.round(255 * noiseAt(x, y, z)); return out }
