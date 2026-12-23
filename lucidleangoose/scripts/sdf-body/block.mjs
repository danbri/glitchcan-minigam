// A block of a stored form as a plain grid, for the check of distance.py: node scripts/sdf-body/block.mjs <suit | skin | underwear> <lowest height, mm> <highest height, mm> <out.f32>
// Written: five numbers (corners in x, y, z; step, mm; band, mm), then the distance of each corner, mm, x fastest.
import { readFileSync, writeFileSync } from 'node:fs'
import { readHeadSdf } from '../../src/engine/characters/skin-shell.js'

const [kind, low, high, out] = process.argv.slice(2), { bodies: [b] } = await readHeadSdf(readFileSync(new URL((kind === 'suit' ? '' : '../../public/characters/') + `ana-${kind}.bin`, import.meta.url))), at = (h) => Math.max(0, Math.min(b.size[1], Math.round((h / 1000 - b.lo[1]) / (8 * b.h)))), [y0, y1] = [at(+low), at(+high)], n = [8 * b.size[0] + 1, 8 * (y1 - y0) + 1, 8 * b.size[2] + 1], grid = new Float32Array(5 + n[0] * n[1] * n[2])
grid.set([...n, 1000 * b.h, 1000 * b.band])
for (let z = 0; z < b.size[2]; z++) for (let y = y0; y < y1; y++) for (let x = 0; x < b.size[0]; x++) { const id = b.map[x + b.size[0] * (y + b.size[1] * z)], v = id < 2 ? null : b.kept[id - 2]; for (let i = 0; i < 729; i++) grid[5 + 8 * x + (i % 9) + n[0] * (8 * (y - y0) + (Math.floor(i / 9) % 9) + n[1] * (8 * z + Math.floor(i / 81)))] = 1000 * b.band * (v ? v[i] / 127 : id ? -1 : 1) }
writeFileSync(out, grid); console.log(kind, 'corners', n.join(' '), 'from', Math.round(1000 * b.lo[1] + 8000 * b.h * y0), 'mm')
