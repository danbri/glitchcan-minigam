// The clothes mesh of Ana in Node, without a browser: figure() of docs/studies/rummage and fitClothes() of the app. The picture of the clothes is not read, so the colours of the shirt patches are not right here.
import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'

const root = new URL('../../', import.meta.url), fit = new URL('public/characters/ana-clothes-fit.bin', root).href
// files.js holds the table of the bundler; here one address is sufficient.
registerHooks({ load: (url, context, next) => (url.endsWith('/engine/ana/files.js') ? { format: 'module', source: `export const ANA_FILES = { 'ana-clothes-fit.bin': ${JSON.stringify(fit)} }`, shortCircuit: true } : next(url, context)) })
const web = globalThis.fetch
globalThis.fetch = async (url, ...more) => (String(url).startsWith('file:') ? new Response(readFileSync(new URL(url))) : web(url, ...more))
globalThis.createImageBitmap ??= async () => null
const { figure } = await import(new URL('docs/studies/rummage/figure.js', root)), { PEOPLE } = await import(new URL('docs/studies/rummage/people.js', root)), { fitClothes } = await import(new URL('src/engine/ana/clothes-fit.js', root))
const solver = async (file) => (await WebAssembly.instantiate(readFileSync(new URL(file, root)), {})).instance.exports, joints = (f, n) => Array.from({ length: n }, (_, b) => [0, 1, 2].map((k) => f(b, k)))

export const who = PEOPLE[0]
/** The rest joints of the solver: body 2 (push), or body 3 with real hands. */
export async function rest(real = false) {
  if (real) { const w = await solver('docs/studies/hands/hands.wasm'); w.hand_who(0); return joints(w.hand_rest, 49) }
  const w = await solver('docs/studies/ana-push/ana.wasm'); w.ana_who(0); w.ana_stand(1); return joints(w.ana_rest, 17)
}
/** The mesh before the fit, and after it. */
export const plain = async (real = false) => figure(who, await rest(real), real)
export const dressed = async (real = false) => { const mesh = await plain(real); await fitClothes(mesh); return mesh }
