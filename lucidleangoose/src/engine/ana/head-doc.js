// The head of Ana (public/characters/ana-head.json) as a Lucid document, and an edited document back to the same numbers. No GPU and no DOM.
// One node for each shape, in groups by feature. What Lucid has no node for stays a node with its own type: turn as an axis times an angle, 'bump',
// 'eyeball', 'curve' (edges of lids and lips) and 'tube' (round cones from end to end). Record: docs/people-body/head-tree.md.
import { FEATURES, LID, featureOf } from './analytic-head-data.js'
import { registerDialect } from '../field-dialects.js'
import { toeNode, toeOf } from './foot-doc.js'
import { BODY_NOTES, bodyItems } from './body-doc.js'

export const HEAD = 'ana'
const LIDS = { up: ['upper lid edge', 'Height of the edge over the eyeball, rad: a polynomial of the place from -1 (nose) to 1 (ear).'], low: ['lower lid edge', 'Height of the edge over the eyeball, rad: a polynomial of the place from -1 to 1.'], shell: ['lid shell', 'Thickness of the lid over the eyeball, mm: a polynomial of the place, then three terms with the height.'], crease: ['lid crease', 'Height of the crease, rad: a polynomial of the place.'], fold: ['lid fold', 'The fold at the crease: height mm, width rad, place, spread.'], k: ['lid blend', 'Soft join to the face and soft edge of the opening, mm.'] }
const NAMES = { fold: ['height', 'width', 'place', 'spread'], k: ['join', 'opening'] }
const key = (part, i) => NAMES[part]?.[i] ?? 'c' + i
const curve = (part, v) => Object.fromEntries(v.map((x, i) => [key(part, i), x]))
const mirrored = (pair, node) => (pair ? { type: 'mirror', axis: 'z', child: node } : node)
const joint = (name) => name.replace(/ \d+$/, '')

/** Every node with the way back to its numbers: [{ group, node, read(node, data), mark }]. mark: what the picture shows when the node is chosen. */
function items(data) {
  const list = [], features = featureOf(data), { shapes } = data
  for (let i = 0; i < shapes.length; i++) {
    const s = shapes[i], group = features[i] ?? s.g ?? 'other', pair = s.s === 'pair'; let last = i
    while (shapes[last + 1]?.link) last++
    if (last > i) {
      const run = shapes.slice(i, last + 1), params = { p0: s.v.slice(0, 3), r0: s.v[6] }, first = i
      run.forEach((x, j) => { params['p' + (j + 1)] = x.v.slice(3, 6); params['r' + (j + 1)] = x.v[7]; params['k' + (j + 1)] = x.k })
      params.cut = shapes[last].o === '-'
      list.push({ group, pair, node: { type: 'tube', id: joint(s.n), step: i + 1, comment: 'Round cones from end to end, mm. k: soft join of each part.', params }, mark: { shapes: run.map((_, j) => first + j) }, read: ({ params: p }, d) => run.forEach((x, j) => { d.shapes[first + j] = { ...x, k: p['k' + (j + 1)], v: [...p['p' + j], ...p['p' + (j + 1)], p['r' + j], p['r' + (j + 1)]], ...(first + j === last ? { o: p.cut ? '-' : '+' } : {}) } }) })
      i = last; continue
    }
    const own = { k: s.k, cut: s.o === '-' }, base = { id: s.n, step: i + 1 }
    const node = s.t === 'e' ? { type: 'ellipsoid', ...base, params: { radii: s.v.slice(3, 6), turn: s.v.slice(6, 9), ...own }, transform: { translate: s.v.slice(0, 3) } } : { type: 'taper', ...base, params: { start: s.v.slice(0, 3), end: s.v.slice(3, 6), r1: s.v[6], r2: s.v[7], ...own } }
    list.push({ group, pair, node, mark: { shapes: [i] }, read: ({ params: p, transform: t }, d) => { d.shapes[i] = { ...s, o: p.cut ? '-' : '+', k: p.k, v: s.t === 'e' ? [...t.translate, ...p.radii, ...p.turn] : [...p.start, ...p.end, p.r1, p.r2] } } })
  }
  const back = (part, count, set) => ({ params }, d) => set(d, Array.from({ length: count }, (_, i) => params[key(part, i)]))
  list.push({ group: 'lids', node: { type: 'eyeball', id: 'eyeball', comment: 'The ball under the lids, mm. The eye that you see is a mesh and does not change.', params: { side: data.eyes.at, radius: data.eyes.r } }, mark: { lids: true }, read: ({ params: p }, d) => { d.eyes = { ...data.eyes, at: p.side, r: p.radius } } })
  for (const [part] of LID) list.push({ group: 'lids', node: { type: 'curve', id: LIDS[part][0], comment: LIDS[part][1], params: curve(part, data.lids[part]) }, mark: { lids: true }, read: back(part, data.lids[part].length, (d, v) => { d.lids[part] = v }) })
  for (const [part, id] of [['up', 'upper lip line'], ['low', 'lower lip line']]) list.push({ group: 'mouth', node: { type: 'curve', id, comment: 'Height of the edge of the lip, mm: a polynomial of the place across the mouth.', params: curve(part, data.mouth[part]) }, mark: { mouth: true }, read: back(part, data.mouth[part].length, (d, v) => { d.mouth[part] = v }) })
  list.push({ group: 'mouth', node: { type: 'curve', id: 'mouth opening', comment: 'Soft edge of the opening, mm.', params: { k: data.mouth.k } }, mark: { mouth: true }, read: ({ params }, d) => { d.mouth.k = params.k } })
  data.toes?.forEach((t, i) => list.push({ group: 'toes', pair: true, node: toeNode(t), mark: { toe: i }, read: (node, d) => { d.toes = d.toes.with(i, toeOf(node, data.toes[i])) } }))
  if (data.body) list.push(...bodyItems(data.body))
  let first = 0
  data.bumps.forEach((b, i) => {
    const pair = b.s === 'pair', from = first; first += pair ? 2 : 1
    list.push({ group: 'bumps', pair, node: { type: 'bump', id: 'bump ' + (i + 1) + ' ' + nearest(data, b.v), comment: 'A soft hill (more than 0) or hollow (less than 0) added to the distance.', params: { radii: b.v.slice(3, 6), turn: b.v.slice(6, 9), amount: b.a }, transform: { translate: b.v.slice(0, 3) } }, mark: { bumps: [from, first - from] }, read: ({ params: p, transform: t }, d) => { d.bumps[i] = { ...b, v: [...t.translate, ...p.radii, ...p.turn], a: p.amount } } })
  })
  return list
}
function nearest(data, v) {
  let best = Infinity, name = ''
  for (const s of data.shapes) { const m = s.t === 'e' ? s.v : [0, 1, 2].map((k) => (s.v[k] + s.v[3 + k]) / 2), r = s.t === 'e' ? Math.max(...s.v.slice(3, 6)) : 10, d = Math.hypot(m[0] - v[0], m[1] - v[1], Math.abs(m[2]) - Math.abs(v[2])) / r; if (d < best) { best = d; name = joint(s.n) } }
  return name
}
const NOTES = { ...BODY_NOTES, lids: 'Two lids on each eye: a shell round the eyeball with an opening between two curves.', mouth: 'The opening between the lips, cut last.', bumps: 'Small soft hills and hollows for the likeness.', toes: 'Five free toes of each foot, in mm from the ankle on the floor: x forward, y up, z to the right side of the figure. See them with the shoes off.' }

/** data -> { doc, places }. places: address of a node in the document -> { shapes, bumps, lids, mouth } to mark in the picture. */
export function headTree(data) {
  const groups = new Map(Object.keys(FEATURES).map((f) => [f, []])), places = new Map()
  for (const it of items(data)) { if (!groups.has(it.group)) groups.set(it.group, []); groups.get(it.group).push(it) }
  const defs = {}, children = []
  for (const [name, list] of groups) {
    if (!list.length) continue
    const at = '/defs/' + name, all = { shapes: [], bumps: null, lids: false, mouth: false }
    defs[name] = { type: 'group', ...(NOTES[name] ? { comment: NOTES[name] } : {}), children: list.map((it) => mirrored(it.pair, it.node)) }
    list.forEach(({ mark, pair }, i) => {
      places.set(at + '/children/' + i, mark); if (pair) places.set(at + '/children/' + i + '/child', mark)
      if (mark.shapes) all.shapes.push(...mark.shapes); if (mark.lids) all.lids = true; if (mark.mouth) all.mouth = true
      if (mark.bumps) all.bumps = all.bumps ? [all.bumps[0], all.bumps[1] + mark.bumps[1]] : mark.bumps
    })
    places.set(at, all); places.set('/root/children/' + children.length, all); children.push({ type: 'ref', id: name })
  }
  return { doc: structuredClone({ title: data.body ? 'Ana · head and body' : data.toes ? 'Ana · head and toes' : 'Ana · head', version: '2.0', meridianWorld: HEAD, fieldVersion: 1, notes: 'Lengths in mm from the middle between the eyes: x forward, y up, z to the right side of the figure. step: the order in which the shapes are joined or cut.', defs, root: { type: 'group', children } }), places }
}

// The smallest and largest value of each number by its name. A number of the file itself is always allowed.
const LIMITS = { at: [-1600, 1600], from: [-1600, 1600], to: [-1600, 1600], height: [-30, 30], translate: [-400, 400], start: [-400, 400], end: [-400, 400], p: [-400, 400], radii: [0.4, 250], r: [0.4, 250], r1: [0.4, 250], r2: [0.4, 250], radius: [5, 30], side: [20, 50], turn: [-6.3, 6.3], k: [0.05, 100], amount: [-20, 20], width: [0.02, 5], spread: [0.02, 5], join: [0.05, 40], opening: [0.05, 40] }
const limit = (name) => LIMITS[name] ?? LIMITS[/^([prk])\d+$/.exec(name)?.[1]] ?? [-300, 300]
const show = (v) => (typeof v === 'string' ? '"' + v.slice(0, 40) + '"' : JSON.stringify(v)?.slice(0, 40) ?? 'nothing')

/** The rest of the document may differ in these places only: they do not change the picture. */
const FREE = new Set(['materials', 'meridianLayout', 'title', 'notes', 'comment'])
function compare(now, was, where, name) {
  if (typeof was === 'number') {
    if (typeof now !== 'number' || !Number.isFinite(now)) throw Error(where + ': a number is necessary, not ' + show(now) + '.')
    const [lo, hi] = limit(name)
    if (!Object.is(now, was) && (now < lo || now > hi)) throw Error(where + ': ' + now + ' is outside ' + lo + ' to ' + hi + '.')
    return
  }
  if (typeof was === 'boolean') { if (typeof now !== 'boolean') throw Error(where + ': true or false is necessary, not ' + show(now) + '.'); return }
  if (was === null || typeof was !== 'object') { if (now !== was) throw Error(where + ' cannot change: ' + show(was) + ' is necessary, not ' + show(now) + '.'); return }
  if (now === null || typeof now !== 'object' || Array.isArray(now) !== Array.isArray(was)) throw Error(where + ' is missing or has another form.')
  for (const k of new Set([...Object.keys(was), ...Object.keys(now)])) {
    if (FREE.has(k)) continue
    const label = now.id && typeof now.id === 'string' ? now.id : where, next = Array.isArray(was) ? where + ' ' + (+k + 1) : k === 'params' || k === 'transform' || k === 'child' ? label : label + ' · ' + k
    if (!Object.hasOwn(was, k)) throw Error(label + ': ' + k + ' is not part of the head of Ana. Only the numbers of the present shapes can change.')
    if (!Object.hasOwn(now, k)) throw Error(label + ': ' + k + ' is missing. Shapes of the head cannot be taken away; make the shape small, or change cut.')
    if (k === 'step' && now[k] !== was[k]) throw Error(label + ': the order of the shapes cannot change.')
    compare(now[k], was[k], next, Array.isArray(was) ? name : k)
  }
}

/** An edited document -> the numbers for pack(). base: the list that the document was made from. Throws and changes nothing when the document cannot be drawn. */
export function headData(doc, base) {
  compare(doc, headTree(base).doc, 'The document', '')
  const next = { ...base, shapes: base.shapes.slice(), bumps: base.bumps.slice(), lids: { ...base.lids }, mouth: { ...base.mouth } }, groups = new Map()
  for (const it of items(base)) {
    const i = groups.get(it.group) ?? 0, found = doc.defs[it.group].children[i]; groups.set(it.group, i + 1)
    it.read(structuredClone(it.pair ? found.child : found), next)
  }
  return next
}

let known = null
/** The node editor and the gallery check a document of the head against this list. */
export function useHead(base) { known = base; registerDialect(HEAD, { validate: (doc) => { headData(doc, known) } }) }
