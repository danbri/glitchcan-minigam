// Do small bones stay in one piece in a small picture? Counts the picture points and the pieces of each finger bone, seen from the front and from the side, for three widths of the ray.
// Run: node scripts/layers/bone-pixels.mjs [size of a picture point, mm 2.4]. A column: width 0, 0.3 and 0.5 of a picture point, each from the front and from the side. Record: docs/people-body/body-sdf.md, Bones of the whole body.
import { readFileSync } from 'node:fs'
import { readBricks } from '../../src/engine/brick-sdf.js'
import { readHeadSdf } from '../../src/engine/characters/skin-shell.js'
const d = await readHeadSdf(readFileSync(new URL('../../public/characters/ana-body-bones.bin', import.meta.url)))
const list = d.bodies.filter((b) => b.name.startsWith('finger'))
const pitch = +(process.argv[2] ?? 2.4) / 1000
for (const b of list) {
  const hi = b.lo.map((v, k) => v + b.size[k] * b.h * 8), out = []
  for (const cone of [0, 0.3, 0.5]) for (const [axis, u, w] of [[0, 2, 1], [2, 0, 1]]) {
    const nu = Math.ceil((hi[u] - b.lo[u]) / pitch) + 1, nw = Math.ceil((hi[w] - b.lo[w]) / pitch) + 1, on = new Uint8Array(nu * nw)
    for (let i = 0; i < nu; i++) for (let j = 0; j < nw; j++) { const p = []; p[u] = b.lo[u] + (i + 0.37) * pitch; p[w] = b.lo[w] + (j + 0.61) * pitch; let least = 9; for (let x = b.lo[axis]; x < hi[axis]; x += b.h / 2) { p[axis] = x; least = Math.min(least, readBricks(b, p)) } if (least < Math.max(0.00005, cone * pitch)) on[i + nu * j] = 1 }
    let parts = 0, n = 0; const seen = new Uint8Array(on.length); for (let k = 0; k < on.length; k++) if (on[k]) { n++; if (!seen[k]) { parts++; const q = [k]; seen[k] = 1; while (q.length) { const c = q.pop(), x = c % nu, y = (c / nu) | 0; for (const [a, e] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + e, m = X + nu * Y; if (X >= 0 && X < nu && Y >= 0 && Y < nw && on[m] && !seen[m]) { seen[m] = 1; q.push(m) } } } } }
    out.push(`${n}px/${parts}`)
  }
  console.log(b.name.padEnd(14), hi.map((v, k) => Math.round(1000 * (v - b.lo[k]))).join('x').padEnd(12), out.join('  '))
}
