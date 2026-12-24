// Loads wgsl_reflect (MIT, brendan-duncan/wgsl_reflect), which reads WGSL and runs compute shaders on the CPU. Its file for Node is CommonJS in a package marked as a module, so import and require both refuse it.
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
export async function wgslReflect() {
  const file = process.env.WGSL_REFLECT ?? ['../node_modules', '../../node_modules'].map((d) => new URL(d + '/wgsl_reflect/wgsl_reflect.node.js', import.meta.url).pathname).find(existsSync)
  if (!file) { console.error('Install it first: npm i --no-save wgsl_reflect@1.6.0   (or set WGSL_REFLECT to its wgsl_reflect.node.js)'); process.exit(2) }
  const m = { exports: {} }; new Function('module', 'exports', 'require', readFileSync(file, 'utf8'))(m, m.exports, createRequire(import.meta.url)); return m.exports
}
