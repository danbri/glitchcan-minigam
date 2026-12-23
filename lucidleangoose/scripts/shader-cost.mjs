// Shader work of Ana without a GPU and without a browser: a static cost of each vertex and fragment entry point (worst branch), for one or more folders.
// node scripts/shader-cost.mjs <lucidleangoose folder> [another folder ...]   With two folders it prints only what differs, and the ratio of the last to the first.
// It is a model: use it to compare two versions of one shader, not as a time. The time: scripts/compare-builds.mjs. Lessons: skill frame-rate.
// Needs wgsl_reflect 1.6 (MIT): npm i --no-save wgsl_reflect, or WGSL_REFLECT=<its wgsl_reflect.node.js>.
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { wgslReflect } from './wgsl-reflect.mjs'

const W = await wgslReflect(), roots = (process.argv.length > 2 ? process.argv.slice(2) : [new URL('..', import.meta.url).pathname]).map((r) => resolve(r)), all = {}
// the shader texts: ana-shaders.mjs; in an older folder the first part of check-ana-wgsl.mjs, up to the line that starts its browser
const codesOf = async (R) => {
  if (existsSync(R + '/scripts/ana-shaders.mjs')) return (await import(pathToFileURL(R + '/scripts/ana-shaders.mjs').href)).codes
  const at = pathToFileURL(R + '/scripts/check-ana-wgsl.mjs').href, src = readFileSync(R + '/scripts/check-ana-wgsl.mjs', 'utf8'), end = src.indexOf('const browser = await'); if (end < 0) throw Error('No shader list in ' + at)
  const text = src.slice(0, end).replace("import { chromium } from 'playwright'\n", '').replaceAll("'../", `'${pathToFileURL(R).href}/`).replaceAll('import.meta.url', JSON.stringify(at))
  return (await import('data:text/javascript;base64,' + Buffer.from(text + '\nexport { codes }//' + R).toString('base64'))).codes
}
for (const R of roots) for (const [name, code] of Object.entries(await codesOf(R))) for (const e of W.buildShaderCostTree(code, { branchModel: 'worstCase' }).entries) if (e.stage === 'fragment' || e.stage === 'vertex') (all[name + ' · ' + e.name] ??= {})[R] = [e.costPerInvocation, e.cost.alu, e.cost.sfu, e.cost.texture, e.cost.memory].map(Math.round)
console.log('all (arithmetic, special functions, textures, memory)')
for (const [k, v] of Object.entries(all)) { const l = roots.map((r) => v[r]); if (roots.length > 1 && new Set(l.map((x) => x?.[0])).size < 2) continue; console.log(k.padEnd(42), l.map((x) => (x ? x[0] + ' (' + x.slice(1).join(' ') + ')' : '-').padEnd(30)).join(' '), roots.length > 1 && l[0] && l.at(-1) ? 'ratio ' + (l.at(-1)[0] / l[0][0]).toFixed(2) : '') }
