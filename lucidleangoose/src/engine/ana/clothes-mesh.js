// The finished clothes mesh of Ana from a data file, in place of the work of figure() (docs/studies/rummage) and fitClothes() (clothes-fit.js) at each load. scripts/garments/mesh-file.mjs writes it, tests/clothes-mesh.test.js
// compares it with them. Record: docs/people-body/clothes-mesh.md.
import { arraysOf, open } from './clothes-codec.js'
import { figure, frames, meshOf, texture } from '../../../docs/studies/rummage/figure.js'
import { ANA_FILES } from './files.js'
import { fitClothes } from './clothes-fit.js'
import { clothesBreath } from './clothes-breath.js'
import { swingPatches, swingShares } from './hem-swing.js'

export { arraysOf, open, pack } from './clothes-codec.js'

/** The mesh without the file: about one second of work. way: for each point its way with the breath (clothes-breath.js) and its share of the swing; meet: what the free edges can meet (hem-swing.js). */
export const computed = async (who, rest, real) => { const mesh = await figure(who, rest, real); await fitClothes(mesh, who, rest); const a = mesh.userData; a.way = clothesBreath(a); const share = swingShares(a); for (let i = 0; i < a.n; i++) a.way[4 * i + 3] = share[i]; a.meet = swingPatches(a, mesh.geometry.index.array, share); return mesh }

let loading
const load = () => (loading ??= (async () => { const r = await fetch(ANA_FILES['ana-clothes-mesh.bin']); if (!r.ok) throw Error('clothes mesh'); return open(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) })())
/** The file, when it belongs to this person with these joints. Another body gets its mesh from computed(). */
async function fits(who, rest, real) {
  if (who.name !== 'Ana') return null
  const file = await load(), own = file.rests[+real]; return own.length === rest.length && own.every((r, b) => r.every((v, k) => Math.abs(v - rest[b][k]) < 1e-6)) ? file : null
}

/** The mesh of computed(who, rest, real). */
export async function clothesMesh(who, rest, real = false) {
  const [file] = await Promise.all([fits(who, rest, real), frames()]); if (!file) return computed(who, rest, real)
  return meshOf(who, arraysOf(file, real), [texture(await createImageBitmap(new Blob([file.picture])))], rest, real)
}
/** Only the arrays, for a change of the body. */
export async function clothesArrays(who, rest, real = false) {
  const [file] = await Promise.all([fits(who, rest, real), frames()]); return file ? arraysOf(file, real) : (await computed(who, rest, real)).userData
}
