// Writes public/characters/ana-clothes-start.bin: how the clothes go with the body that Ana starts with (src/engine/ana/clothes-follow.js). node scripts/garments/start-file.mjs [out.bin]
// Run it again after scripts/start-body.mjs, mesh-file.mjs, the outfit file or a new tissue volume; tests/clothes-follow.test.js fails until then.
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'
import { pathToFileURL } from 'node:url'
import './figure-node.mjs'

const at = (path) => new URL('../../' + path, import.meta.url), bytes = (name, zip) => { const b = readFileSync(at('public/characters/' + name)), u = Uint8Array.from(zip ? gunzipSync(b) : b); return u.buffer }
/** shapes: another body than the one of the start. */
export async function startWaysNow(shapes = null, volume = null) {
  const [{ readHeadSdf }, { skinOf }, { surface }, { skinShapes }, { startShapes }, follow, mesh, outfit] = await Promise.all(['characters/skin-shell', 'characters/soft-bind', 'characters/body-tape', 'characters/skin-shapes', 'ana/start-body', 'ana/clothes-follow', 'ana/clothes-mesh', 'ana/outfit'].map((f) => import(at('src/engine/' + f + '.js'))))
  const data = await readHeadSdf(volume ? Uint8Array.from(readFileSync(volume)).buffer : bytes('ana-tissue.bin')), skin = skinOf(data), a = surface(skinShapes(), skin.at), b = surface(shapes ?? startShapes(), skin.at), out = a.map((d, j) => (d - b[j]) / 1000), normal = follow.outward(data.a, skin.node)
  const clothes = (real) => mesh.arraysOf(mesh.open(bytes('ana-clothes-mesh.bin', true)), real)
  return [clothes(false), outfit.open(bytes('ana-orchard.bin', true)), clothes(true)].map((o) => follow.clothWay(follow.clothBind(skin, o.n, o.pos, follow.armOf(o), o), normal, out))
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { pack } = await import(at('src/engine/ana/clothes-follow.js')), ways = await startWaysNow(), small = gzipSync(pack(ways), { level: 9 })
  writeFileSync(process.argv[2] ?? at('public/characters/ana-clothes-start.bin'), small)
  for (const w of ways) { let most = 0; for (let i = 0; i < w.length; i += 3) most = Math.max(most, Math.hypot(w[i], w[i + 1], w[i + 2])); console.log(w.length / 3, 'points, longest way', (1000 * most).toFixed(1), 'mm') } console.log(small.length, 'bytes')
}
