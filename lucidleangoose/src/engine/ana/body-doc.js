// The body of Ana below the neck as nodes of her document (head-doc.js), and edited nodes back to the shapes of skin-shapes.js. No GPU and no DOM.
// Hands and toes have their own forms and are not here. Record: docs/people-body/body-tree.md.
import { SEAM } from '../characters/foot-form.js'

const HAND = /^(palm|index|middle|ring|little|thumb)/
/** The parts that the picture of the body reads (sorted() of suit-body.js), without the front of the foot (feet.js). */
const mine = (p) => !p.bake && !p.bones.some((b) => HAND.test(b)) && p.n !== 'foot' && !(p.bones.at(-1) === 'foot' && p.v[0] > SEAM - 20)
/** Places along an outline where its girth can change. */
export const GIRTHS = 9
/** The greatest way of a place from its first one, mm; the shares of a first size; the greatest change of a height, mm. */
export const FREE = Object.freeze({ move: 25, size: [0.6, 1.5], girth: [0.8, 1.25], height: 8 })
const GROUPS = { trunk: 'Neck to pelvis', leg: 'Hip to ankle, both legs', arm: 'Shoulder to wrist, both arms' }
const lists = (body) => [['trunk', body.trunk], ...body.limbs.map((l) => [l.n, l.parts])]
const soft = (u) => u * u * (3 - 2 * u)

function nodeOf(p) {
  if (p.t === 's') return { type: 'outline', id: p.n, comment: 'Girth at places from the upper to the lower end of the outline: 1 is the present body.', params: Object.fromEntries(Array.from({ length: GIRTHS }, (_, i) => ['girth' + i, 1])) }
  if (p.t === 'c') return { type: 'round-cone', id: p.n, params: { from: p.v.slice(0, 3), to: p.v.slice(3, 6), r1: p.v[6], r2: p.v[7], blend: p.k } }
  if (p.t === 'e') return { type: 'mass', id: p.n, params: { at: p.v.slice(0, 3), radii: p.v.slice(3, 6), turn: p.v.slice(6, 9), blend: p.k } }
  return { type: 'relief', id: p.n, comment: 'A soft hill (more than 0) or hollow (less than 0) on the skin.', params: { at: p.v.slice(0, 3), radii: p.v.slice(3, 6), turn: p.v.slice(6, 9), height: p.high } }
}
function shapeOf({ params: q }, p) {
  const say = (what, v, lo, hi) => { if (!(v >= lo - 1e-9 && v <= hi + 1e-9)) throw Error(`${p.n} · ${what}: ${+v.toFixed(3)} is outside ${+lo.toFixed(2)} to ${+hi.toFixed(2)}.`); return v }
  const moved = (what, v, was) => v.map((x, k) => say(what + ' ' + 'xyz'[k], x, was[k] - FREE.move, was[k] + FREE.move)), sized = (what, v, was) => say(what, v, was * FREE.size[0], was * FREE.size[1])
  if (p.t === 's') {
    const g = Array.from({ length: GIRTHS }, (_, i) => say('girth' + i, q['girth' + i], ...FREE.girth)); if (g.every((v) => v === 1)) return p
    const n = p.tab.rows.length, low = p.v[4] < 0 // rows run along the line: down a limb, up the trunk
    const rows = p.tab.rows.map((r, i) => { const at = ((low ? i : n - 1 - i) / (n - 1)) * (GIRTHS - 1), j = Math.min(GIRTHS - 2, Math.floor(at)), f = g[j] + (g[j + 1] - g[j]) * soft(at - j); return [r[0], r[1], ...r.slice(2, 6).map((v) => v * f), r[6]] })
    return { ...p, tab: { ...p.tab, rows } }
  }
  if (p.t === 'c') return { ...p, v: [...moved('from', q.from, p.v), ...moved('to', q.to, p.v.slice(3)), sized('r1', q.r1, p.v[6]), sized('r2', q.r2, p.v[7])], k: sized('blend', q.blend, p.k) }
  const v = [...moved('at', q.at, p.v), ...q.radii.map((x, i) => sized('radii ' + 'xyz'[i], x, p.v[3 + i])), ...q.turn.map((x, i) => say('turn ' + 'xyz'[i], x, p.v[6 + i] - 0.6, p.v[6 + i] + 0.6))]
  return p.t === 'e' ? { ...p, v, k: sized('blend', q.blend, p.k) } : { ...p, v, high: say('height', q.height, p.high - FREE.height, p.high + FREE.height) }
}

/** The nodes in the form of items() of head-doc.js; the shapes are data.body. */
export function bodyItems(body) {
  return lists(body).flatMap(([group, parts], l) => parts.flatMap((p, i) => (mine(p) ? [{ group, pair: p.pair !== false, node: nodeOf(p), mark: { body: [group, i] }, read(node, d) {
    const next = shapeOf(node, p); if (next === p || JSON.stringify(next) === JSON.stringify(p)) return
    if (l === 0) d.body = { ...d.body, trunk: d.body.trunk.with(i, next) }
    else { const limb = d.body.limbs[l - 1]; d.body = { ...d.body, limbs: d.body.limbs.with(l - 1, { ...limb, parts: limb.parts.with(i, next) }) } }
  } }] : [])))
}
export const BODY_NOTES = Object.freeze(GROUPS)
