// Writes public/characters/ana-clothes-mesh.bin, the finished clothes mesh of Ana for both bodies: node scripts/garments/mesh-file.mjs [out.bin]. No browser. Run it again after each change of the clothes
// (also after bake.py), the hands or figure.js; tests/clothes-mesh.test.js fails until then.
import { readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { dressed, rest, root } from './figure-node.mjs'

const { pack } = await import(new URL('src/engine/ana/clothes-mesh.js', root)), [two, three] = [await dressed(), await dressed(true)]
const source = readFileSync(new URL('docs/studies/picture-house/heath-human-F.bin', root)), at = 16 + 24 * source.readUInt32LE(4) + 4 * source.readUInt32LE(8), picture = new Uint8Array(source.subarray(at + 4, at + 4 + source.readUInt32LE(at)))
const bytes = pack(two, three, [await rest(), await rest(true)], picture), small = gzipSync(bytes, { level: 9 })
writeFileSync(process.argv[2] ?? new URL('public/characters/ana-clothes-mesh.bin', root), small); console.log(two.userData.n, 'points,', bytes.length, 'bytes,', small.length, 'compressed, of them the picture', picture.length)
