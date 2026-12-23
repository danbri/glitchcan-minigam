// The clothes of Ana, fitted to her body. scripts/garments/fit.py makes one displacement for each point of the clothes mesh (docs/studies/rummage/figure.js), from the skin (characters/skin-shapes.js)
// and the room that each garment has. Here they are added to the rest shape, so cloth pattern, bones and drawing stay as they are. For another body run the script again. Record: docs/people-body/garments.md.
import { ANA_FILES } from './files.js'
import { BELT } from './belt-bone.js'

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

const SIZE = { pos: 3, nor: 3, uv: 2, tint: 3, flesh: 1, bone: 6, wt: 6, part: 1, hem: 1, dye: 1 }, SHOES = 5, LEGS = [11, 14], LEATHER = [[0.03, 0.017, 0.012], [0.013, 0.01, 0.009]]

/** mesh: the result of figure(). Changes places and normals, and puts plain low boots in place of those with a heel. */
export async function fitClothes(mesh) {
  const a = mesh.userData, g = mesh.geometry, index = g.index.array, data = await load(), [n, points, triangles] = new Uint32Array(data, 0, 3); if (n !== a.n) throw Error('The clothes fit belongs to another mesh: run scripts/garments/fit.py')
  const move = new Int16Array(data, 12), old = normals(a.pos, index, a.part), moved = new Uint8Array(n)
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const d = move[k * n + i]; if (d) { moved[i] = 1; a.pos[3 * i + k] += d / 20000 } }
  // ---------- the belt bone: 0 to 1000 thousandths of a point; OUT: a point of the old inner collar, which is not drawn
  const share = new Uint16Array(data, 12 + 2 * (3 * n + 4 * points + 3 * triangles), n), OUT = 65535
  for (let i = 0; i < n; i++) { const s = share[i] === OUT ? 0 : share[i] / 1000; if (!s) continue; let least = 6 * i; for (let k = 6 * i; k < 6 * i + 6; k++) { a.wt[k] *= 1 - s; if (a.wt[k] < a.wt[least]) least = k } a.wt[least] = 0; const sum = a.wt.subarray(6 * i, 6 * i + 6).reduce((v, w) => v + w, 0), k = sum ? (1 - s) / sum : 0; for (let j = 6 * i; j < 6 * i + 6; j++) a.wt[j] *= k; a.bone[least] = BELT; a.wt[least] = s }
  const now = normals(a.pos, index, a.part)
  for (let i = 0; i < n; i++) if (moved[i]) { const v = [0, 1, 2].map((k) => a.nor[3 * i + k] + now(i, k) - old(i, k)), l = Math.hypot(...v) || 1; for (let k = 0; k < 3; k++) a.nor[3 * i + k] = v[k] / l }
  // ---------- the shoes: one from the file, one as its mirror image
  const at = 6 * n, kind = new Uint16Array(data, 12 + 2 * (at / 2 + 3 * points), points), tri = new Uint16Array(data, 12 + 2 * (at / 2 + 4 * points), 3 * triangles), m = n + 2 * points
  a.tint = g.attributes.color.array; a.hem ??= new Float32Array(n).fill(51)
  for (const [k, size] of Object.entries(SIZE)) { const v = new a[k].constructor(size * m); v.set(a[k]); a[k] = v }
  const shoes = []
  for (const s of [0, 1]) {
    const o = n + s * points
    for (let i = 0; i < points; i++) {
      const p = [0, 1, 2].map((k) => (move[3 * n + 3 * i + k] / 20000) * (k === 2 && s ? -1 : 1)), t = Math.min(1, Math.max(0, (p[1] - 0.075) / 0.05)), shin = t * t * (3 - 2 * t)
      a.pos.set(p, 3 * (o + i)); a.tint.set(LEATHER[kind[i]], 3 * (o + i)); a.bone.set([LEGS[s] + 1, LEGS[s]], 6 * (o + i)); a.wt.set([1 - shin, shin], 6 * (o + i)); a.part[o + i] = SHOES; a.hem[o + i] = 51; a.dye[o + i] = 1 // dye 1: this colour stays
    }
    for (let j = 0; j < tri.length; j += 3) shoes.push(o + tri[j], o + tri[j + 1 + s], o + tri[j + 2 - s])
  }
  // the largest weight first: figure.js skin() stops at the first weight of zero
  for (let i = 0; i < m; i++) { const l = [0, 1, 2, 3, 4, 5].map((k) => [a.wt[6 * i + k], a.bone[6 * i + k]]); if (l.every((v, k) => !k || l[k - 1][0] >= v[0])) continue; l.sort((u, v) => v[0] - u[0]).forEach(([w, b], k) => { a.wt[6 * i + k] = w; a.bone[6 * i + k] = b }) }
  const own = normals(a.pos, shoes, a.part); for (let i = n; i < m; i++) for (let k = 0; k < 3; k++) a.nor[3 * i + k] = own(i, k)
  // ---------- triangles: without the old shoes; the new ones go to the group of plain colours
  const lists = g.groups.map(({ start, count, materialIndex }) => { const l = [], plain = a.lists[materialIndex][0] < 0; for (let j = start; j < start + count; j += 3) if (a.part[index[j]] !== SHOES && !(share[index[j]] === OUT && share[index[j + 1]] === OUT && share[index[j + 2]] === OUT)) l.push(index[j], index[j + 1], index[j + 2]); return { l: plain ? l.concat(shoes) : l, materialIndex } })
  const order = new Uint32Array(lists.reduce((v, x) => v + x.l.length, 0)), Attribute = g.attributes.position.constructor; g.clearGroups(); let o = 0; for (const { l, materialIndex } of lists) { order.set(l, o); g.addGroup(o, l.length, materialIndex); o += l.length }
  g.setIndex(new Attribute(order, 1)); a.n = m
  for (const [name, k, size] of [['position', a.pos.slice(), 3], ['normal', a.nor.slice(), 3], ['uv', a.uv, 2], ['color', a.tint, 3]]) g.setAttribute(name, new Attribute(k, size))
}
