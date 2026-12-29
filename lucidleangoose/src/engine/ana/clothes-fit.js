// The clothes of Ana, fitted to her body. scripts/garments/fit.py makes one displacement for each point of the clothes mesh (docs/studies/rummage/figure.js), from the skin (characters/skin-shapes.js)
// and the room that each garment has. Here they are added to the rest shape, so cloth pattern, bones and drawing stay as they are. For another body run the script again. Record: docs/people-body/garments.md.
import { ANA_FILES } from './files.js'
import { BELT } from './belt-bone.js'
import { armsInSleeves, endBehindCuff, plugSleeves } from './arm-in-sleeve.js'
import { leanWithNeck, nearNeck, thickEdges } from './collar.js'
import { fitWrists } from './wrist.js'
import { oldHead } from '../../../docs/studies/faces/shirt.js?v=4'

let file
const load = () => (file ??= fetch(ANA_FILES['ana-clothes-fit.bin']).then((r) => { if (!r.ok) throw Error('clothes fit'); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() }))

/** The parts of the file, in the order of scripts/garments/bake.py. The normals are made there. */
function read(data) {
  const [n, moved, points, triangles] = new Uint32Array(data, 0, 4); let o = 16
  const take = (Type, count) => { const v = new Type(data, o, count); o += v.byteLength; return v }
  return { n, points, move: take(Int16Array, 3 * n), at: take(Int16Array, 3 * points), kind: take(Uint16Array, points), tri: take(Uint16Array, 3 * triangles), share: take(Uint16Array, n), nor: take(Int8Array, 3 * moved), shoeNor: take(Int8Array, 3 * points) }
}

const SIZE = { pos: 3, nor: 3, uv: 2, tint: 3, flesh: 1, bone: 6, wt: 6, part: 1, hem: 1, dye: 1 }, SHIRT = 2, SHOES = 5, CHEST = 1, HEAD = 16, LEGS = [11, 14], LEATHER = [[0.03, 0.017, 0.012], [0.013, 0.01, 0.009]]

/** Turn the triangles that are wound against all three neighbours: the shader takes such a triangle for the back of the cloth and turns its normal inward. Points at one place count as one. -> how many. */
export function turnWrong(index, pos) {
  const names = new Map(), id = Array.from(index, (i) => { const k = [0, 1, 2].map((c) => Math.round(5000 * pos[3 * i + c])).join(); return names.get(k) ?? names.set(k, names.size).get(k) }), edges = new Map(), edge = (x, y) => edges.get(x * 65536 + y) ?? 0
  const each = (t, f) => { for (let k = 0; k < 3; k++) f(id[t + k], id[t + ((k + 1) % 3)]) }, wrong = []
  for (let t = 0; t < id.length; t += 3) each(t, (x, y) => edges.set(x * 65536 + y, edge(x, y) + 1))
  for (let t = 0; t < id.length; t += 3) { let against = 0; each(t, (x, y) => { against += x !== y && edge(x, y) > 1 && !edge(y, x) }); if (against === 3) wrong.push(t) }
  for (const t of wrong) [index[t + 1], index[t + 2]] = [index[t + 2], index[t + 1]]
  return wrong.length
}

/** mesh: the result of figure() for this person. Changes places and normals, puts plain low boots in place of those with a heel, and takes the triangles of the old head and hair out (userData.headless). */
export async function fitClothes(mesh, who, rest) {
  const a = mesh.userData, g = mesh.geometry, index = g.index.array, { n, points, move, at, kind, tri, share, nor, shoeNor } = read(await load()); if (n !== a.n) throw Error('The clothes fit belongs to another mesh: run scripts/garments/fit.py')
  const old = oldHead({ uv: a.uv, tint: a.tint, pos: a.pos.slice() }, who) // before the fit moves the cloth
  const unit = (to, i, from, j, side = 1) => { const x = from[3 * j], y = from[3 * j + 1], z = from[3 * j + 2], l = Math.hypot(x, y, z) || 1; to[3 * i] = x / l; to[3 * i + 1] = y / l; to[3 * i + 2] = (side * z) / l }
  for (let i = 0, j = 0; i < n; i++) { if (!move[i] && !move[n + i] && !move[2 * n + i]) continue; for (let k = 0; k < 3; k++) a.pos[3 * i + k] += move[k * n + i] / 20000; unit(a.nor, i, nor, j++) }
  nearNeck(a, SHIRT)
  // ---------- the belt bone: 0 to 1000 thousandths of a point; OUT: a point of the old inner collar, which is not drawn
  const OUT = 65535
  for (let i = 0; i < n; i++) { const s = share[i] === OUT ? 0 : share[i] / 1000; if (!s) continue; let least = 6 * i; for (let k = 6 * i; k < 6 * i + 6; k++) { a.wt[k] *= 1 - s; if (a.wt[k] < a.wt[least]) least = k } a.wt[least] = 0; const sum = a.wt.subarray(6 * i, 6 * i + 6).reduce((v, w) => v + w, 0), k = sum ? (1 - s) / sum : 0; for (let j = 6 * i; j < 6 * i + 6; j++) a.wt[j] *= k; a.bone[least] = BELT; a.wt[least] = s }
  // ---------- the shoes: one from the file, one as its mirror image
  const m = n + 2 * points
  a.tint = g.attributes.color.array; a.hem ??= new Float32Array(n).fill(51)
  for (const [k, size] of Object.entries(SIZE)) { const v = new a[k].constructor(size * m); v.set(a[k]); a[k] = v }
  const shoes = []
  for (const s of [0, 1]) {
    const o = n + s * points
    for (let i = 0; i < points; i++) {
      const p = [0, 1, 2].map((k) => (at[3 * i + k] / 20000) * (k === 2 && s ? -1 : 1)), t = Math.min(1, Math.max(0, (p[1] - 0.075) / 0.05)), shin = t * t * (3 - 2 * t)
      a.pos.set(p, 3 * (o + i)); unit(a.nor, o + i, shoeNor, i, s ? -1 : 1); a.tint.set(LEATHER[kind[i]], 3 * (o + i)); a.bone.set([LEGS[s] + 1, LEGS[s]], 6 * (o + i)); a.wt.set([1 - shin, shin], 6 * (o + i)); a.part[o + i] = SHOES; a.hem[o + i] = 51; a.dye[o + i] = 1 // dye 1: this colour stays
    }
    for (let j = 0; j < tri.length; j += 3) shoes.push(o + tri[j], o + tri[j + 1 + s], o + tri[j + 2 - s])
  }
  // The collar hangs on the shirt and not on the head: the share of the head goes to the chest. Before, the front points of the collar went with the head and the band beside them did not, so the collar opened there.
  for (let i = 0; i < m; i++) if (a.part[i] === SHIRT) { let head = 0, chest = -1; for (let k = 6 * i; k < 6 * i + 6; k++) { if (a.wt[k] && a.bone[k] === HEAD) { head += a.wt[k]; a.wt[k] = 0; a.bone[k] = CHEST; if (chest < 0) chest = k } else if (a.wt[k] && a.bone[k] === CHEST) chest = k } if (head) a.wt[chest] += head }
  // Then the collar leans with the neck by the place alone, so that no seam opens.
  leanWithNeck(a, SHIRT, HEAD)
  // the largest weight first: figure.js skin() stops at the first weight of zero
  for (let i = 0; i < 6 * m; i += 6) for (let k = i + 1; k < i + 6; k++) { const w = a.wt[k], b = a.bone[k]; let j = k; for (; j > i && a.wt[j - 1] < w; j--) { a.wt[j] = a.wt[j - 1]; a.bone[j] = a.bone[j - 1] } a.wt[j] = w; a.bone[j] = b }
  // ---------- triangles: without the old shoes; the new ones go to the group of plain colours
  const lists = g.groups.map(({ start, count, materialIndex }) => { const l = [], plain = a.lists[materialIndex][0] < 0; for (let j = start; j < start + count; j += 3) if (a.part[index[j]] !== SHOES && !(share[index[j]] === OUT && share[index[j + 1]] === OUT && share[index[j + 2]] === OUT)) l.push(index[j], index[j + 1], index[j + 2]); return { l: plain ? l.concat(shoes) : l, materialIndex } })
  for (const { l, materialIndex: k } of lists) { let o = 0; for (let j = 0; j < l.length; j += 3) { const q = [l[j], l[j + 1], l[j + 2]]; if (q.some((i) => i >= n) || !old(a.lists[k][0], q)) { l[o++] = q[0]; l[o++] = q[1]; l[o++] = q[2] } } l.length = o } // the old head and hair
  a.n = m; endBehindCuff(a, lists, SHIRT); plugSleeves(a, lists, SIZE, SHIRT); thickEdges(a, lists, SIZE, SHIRT); armsInSleeves(a, lists, SIZE, rest)
  fitWrists(a, lists, rest)
  const order = new Uint32Array(lists.reduce((v, x) => v + x.l.length, 0)), Attribute = g.attributes.position.constructor; g.clearGroups(); let o = 0; for (const { l, materialIndex } of lists) { order.set(l, o); g.addGroup(o, l.length, materialIndex); o += l.length }
  turnWrong(order, a.pos); a.headless = true
  // Rebuilding the articulated arms consumes the per-material lists.
  // Keep them on the fitted topology, including the removed head shell.
  a.lists = g.groups.map(({ start, count, materialIndex }) =>
    [a.lists[materialIndex][0], order.subarray(start, start + count)])
  g.setIndex(new Attribute(order, 1))
  for (const [name, k, size] of [['position', a.pos.slice(), 3], ['normal', a.nor.slice(), 3], ['uv', a.uv, 2], ['color', a.tint, 3]]) g.setAttribute(name, new Attribute(k, size))
}
