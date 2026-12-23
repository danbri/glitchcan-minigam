// The clothes of Ana, fitted to her body. scripts/garments/fit.py makes one displacement for each point of the clothes mesh (docs/studies/rummage/figure.js), from the skin (characters/skin-shapes.js)
// and the room that each garment has. Here they are added to the rest shape, so cloth pattern, bones and drawing stay as they are. For another body run the script again. Record: docs/people-body/garments.md.
import { ANA_FILES } from './files.js'

let file
const load = () => (file ??= fetch(ANA_FILES['ana-clothes-fit.bin']).then((r) => { if (!r.ok) throw Error('clothes fit'); return r.arrayBuffer() }))

/** Normals of the triangles, the same for points at one place, so that seams of the picture do not show. */
function normals(pos, index, part) {
  const n = pos.length / 3, at = new Map(), id = new Uint32Array(n), sum = new Float32Array(3 * n)
  for (let i = 0; i < n; i++) { const k = Math.round(pos[3 * i] * 2e4) + '_' + Math.round(pos[3 * i + 1] * 2e4) + '_' + Math.round(pos[3 * i + 2] * 2e4) + '_' + part[i]; if (!at.has(k)) at.set(k, i); id[i] = at.get(k) }
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [3 * index[t], 3 * index[t + 1], 3 * index[t + 2]], u = [0, 1, 2].map((k) => pos[b + k] - pos[a + k]), v = [0, 1, 2].map((k) => pos[c + k] - pos[a + k]), w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    for (const i of [a, b, c]) for (let k = 0; k < 3; k++) sum[3 * id[i / 3] + k] += w[k]
  }
  return (i, k) => { const o = 3 * id[i], l = Math.hypot(sum[o], sum[o + 1], sum[o + 2]) || 1; return sum[o + k] / l }
}

/** a: userData of figure(). index: its triangles. Changes places and normals. */
export async function fitClothes(a, index) {
  const data = await load(), n = new DataView(data).getUint32(0, true); if (n !== a.n) throw Error('The clothes fit belongs to another mesh: run scripts/garments/fit.py')
  const move = new Int16Array(data, 8), old = normals(a.pos, index, a.part), moved = new Uint8Array(n)
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const d = move[k * n + i]; if (d) { moved[i] = 1; a.pos[3 * i + k] += d / 20000 } }
  const now = normals(a.pos, index, a.part)
  for (let i = 0; i < n; i++) if (moved[i]) { const v = [0, 1, 2].map((k) => a.nor[3 * i + k] + now(i, k) - old(i, k)), l = Math.hypot(...v) || 1; for (let k = 0; k < 3; k++) a.nor[3 * i + k] = v[k] / l }
}
