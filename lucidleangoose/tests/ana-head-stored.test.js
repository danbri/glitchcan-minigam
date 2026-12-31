// The stored form of her head (ana-head-skin.bin) belongs to one shape of the face at rest. A changed face needs a new bake, or every view with bones or part-clear skin fails.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { ANA_FACE } from '../scripts/layers/ana-face.mjs'
import { readHeadSdf } from '../src/engine/characters/skin-shell.js'
const get = (f) => { const b = readFileSync(new URL('../' + f, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }

test('the stored head is that of the face now: else run node scripts/layers/head-sdf.mjs', async t => {
  // Only these study imports need their cache version removed. Preserve
  // asset queries such as ?url&no-inline in the shared test process.
  const hook = registerHooks({ resolve: (s, c, next) => next(s.replace(/\?v=\d+$/, ''), c), load: (u, c, next) => next(u, { ...c, format: u.endsWith('.js') && !u.includes('/node_modules/') ? 'module' : c.format }) })
  t.after(() => hook.deregister())
  const { Face, unpack } = await import('../docs/studies/faces/face.js'), { heal } = await import('../docs/studies/faces/hair.js')
  const face = new Face(unpack(get('docs/studies/faces/face.bin')), unpack(get('docs/studies/faces/ana.bin')), ANA_FACE); heal(face); face.pose()
  const { base } = (await readHeadSdf(get('public/characters/ana-head-skin.bin'))).a; let far = 0; for (let i = 0; i < base.length; i++) far = Math.max(far, Math.abs(base[i] - face.pos[i]))
  assert.ok(base.length > 1000); assert.ok(far < 0.0004, `${(1000 * far).toFixed(2)} mm away`)
})
