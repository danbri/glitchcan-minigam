// The layers of a person: names, numbers, state of the data, and the operations that compositor nodes do on one layer.
// Pure data and rules: no DOM and no GPU. The nodes are in compositor.js (part, the operations, join); the picture is
// src/engine/ana/look.js. Record: docs/one-platform.md, "Every layer of a person is a compositor node".

import { DRESSED } from './shipped.js'

/** From the inside to the outside. `n` is the layer number of a pixel; 0 is "no person here". Never use a number again. */
const row = (n, id, label, group, more = {}) => Object.freeze({ n, id, label, group, ...more })
/** The list of layers for a person: clothes are never part of the body. holds: the groups of the rows below. */
export const GROUPS = Object.freeze({ carried: { label: 'Carried', holds: ['carried'] }, worn: { label: 'Worn', holds: ['worn'] }, body: { label: 'Body', holds: ['surface', 'flesh', 'organs', 'inside'] } })
export const LAYERS = Object.freeze([
  row(1, 'bones', 'Bones', 'inside'),
  row(2, 'joints', 'Joints and discs', 'inside'),
  row(3, 'sinew', 'Sinew', 'inside'),
  row(4, 'brain', 'Brain', 'organs'),
  row(5, 'heart', 'Heart', 'organs'),
  row(6, 'lungs', 'Lungs', 'organs'),
  row(58, 'diaphragm', 'Diaphragm', 'organs'),
  row(7, 'airway', 'Windpipe and larynx', 'organs'),
  row(8, 'liver', 'Liver', 'organs'),
  row(9, 'gallbladder', 'Gall bladder', 'organs'),
  row(10, 'gullet', 'Gullet', 'organs'),
  row(11, 'stomach', 'Stomach', 'organs'),
  row(12, 'smallbowel', 'Small bowel', 'organs'),
  row(13, 'largebowel', 'Large bowel', 'organs'),
  row(14, 'pancreas', 'Pancreas', 'organs'),
  row(15, 'spleen', 'Spleen', 'organs'),
  row(16, 'kidneys', 'Kidneys', 'organs'),
  row(17, 'bladder', 'Bladder', 'organs'),
  row(18, 'glands', 'Thyroid and adrenal glands', 'organs'),
  row(19, 'arteries', 'Arteries', 'inside'),
  row(20, 'veins', 'Veins', 'inside'),
  row(21, 'nerves', 'Nerves', 'inside'),
  row(22, 'muscles', 'Muscles', 'flesh'),
  row(23, 'fat', 'Fat', 'flesh'),
  row(24, 'skin', 'Skin', 'surface'),
  row(25, 'wounds', 'Wounds and scars', 'surface'),
  row(26, 'tattoos', 'Tattoos', 'surface'),
  row(27, 'eyes', 'Eyes', 'surface'),
  row(28, 'mouth', 'Teeth and gums', 'surface'),
  row(29, 'facehair', 'Lashes and brows', 'surface'),
  row(30, 'hair', 'Hair', 'surface'),
  row(31, 'jewellery', 'Jewellery', 'worn'),
  row(32, 'underwear', 'Underwear', 'worn'),
  row(33, 'shirt', 'Shirt', 'worn'),
  row(34, 'trousers', 'Trousers', 'worn'),
  row(39, 'belt', 'Belt', 'worn'),
  row(35, 'outer', 'Outer clothes', 'worn'),
  row(36, 'shoes', 'Shoes', 'worn'),
  row(37, 'coat', 'Coat', 'worn'),
  row(38, 'carried', 'Items carried', 'carried'),
])
/** Parts of a layer. A part looks like its parent until a node for the part says something else. The names are ours: the source of the muscles has none. */
const part = (n, id, label, parent) => row(n, id, label, 'flesh', { parent })
export const LAYER_PARTS = Object.freeze([
  part(41, 'muscleneck', 'Neck muscles', 'muscles'),
  part(42, 'muscleshoulder', 'Shoulder muscles', 'muscles'),
  part(43, 'musclechest', 'Chest muscles', 'muscles'),
  part(44, 'muscleupperback', 'Upper back muscles', 'muscles'),
  part(45, 'musclebroadback', 'Broad back muscle', 'muscles'),
  part(46, 'muscleabdomen', 'Abdominal muscles', 'muscles'),
  part(47, 'musclearmfront', 'Front of the upper arm', 'muscles'),
  part(48, 'musclearmback', 'Back of the upper arm', 'muscles'),
  part(49, 'muscleforearm', 'Forearm muscles', 'muscles'),
  part(50, 'musclehand', 'Hand muscles', 'muscles'),
  part(51, 'muscleseat', 'Seat and hip muscles', 'muscles'),
  part(52, 'musclethighfront', 'Front of the thigh', 'muscles'),
  part(53, 'musclethighinner', 'Inner side of the thigh', 'muscles'),
  part(54, 'musclethighback', 'Back of the thigh', 'muscles'),
  part(55, 'musclecalf', 'Calf muscles', 'muscles'),
  part(56, 'muscleshin', 'Shin muscles', 'muscles'),
  part(57, 'musclefoot', 'Foot muscles', 'muscles'),
])
export const LAYER_COUNT = 59
/** Layers that the app had before, with their nodes in old addresses and saved looks: these are left out without an error. Row 40 stays free. 'form' was a plain suit in place of her body. */
export const RETIRED = Object.freeze(['form'])
/** The organs that ana-organs.bin has (scripts/layers/organs.py). */
export const ORGANS = Object.freeze(['brain', 'lungs', 'heart', 'diaphragm', 'liver', 'stomach', 'kidneys', 'smallbowel', 'largebowel'])
/** Every id that a part node can have: the layers, then the parts of layers. */
export const LAYER_IDS = Object.freeze([...LAYERS, ...LAYER_PARTS].map((l) => l.id))
const byId = new Map([...LAYERS, ...LAYER_PARTS].map((l) => [l.id, l]))
export const layer = (id) => byId.get(id) ?? null
/** In a shipped app: drawn when realistic skin can be seen, and nothing can take it away or change it then. In development it is a layer as any other. */
export const ALWAYS_WITH_SKIN = 'underwear'
/** What skin and fat cannot do there while clothes are away: a push goes over the garment, and a picture of their own (glow, blur) is drawn over it. A cut takes skin, fat and garment in one plane (suit-body.js, bared). */
export const NOT_WHILE_OPEN = Object.freeze(['push', 'glow', 'blur'])
const COVERS = ['shirt', 'trousers', 'shoes'], openIn = (parts, id) => !((parts[id]?.show?.clear ?? 1) >= 1) || !!parts[id]?.cut
/** The one rule for the garment, for every way in: the list, the address, a saved look, tools and scripts all go through resolveFigure(). */
function withGarment(parts) {
  const { [ALWAYS_WITH_SKIN]: garment, ...out } = parts
  if (garment?.grade) out[ALWAYS_WITH_SKIN] = { grade: garment.grade }
  if (COVERS.some((id) => openIn(parts, id))) for (const id of ['skin', 'fat']) if (out[id]) out[id] = Object.fromEntries(Object.entries(out[id]).filter(([op]) => !NOT_WHILE_OPEN.includes(op)))
  return out
}

/**
 * Figures. state: 'live' (drawn), 'part' (some of it is drawn), 'held' (there is data, but it is not shown yet),
 * 'none' (no data: nothing is drawn, nothing stands in for it). A world can report other states at run time (world.personLayers). off: layers that are not drawn before a
 * node asks for them. ops: the operations that the renderer of the figure can do.
 */
export const FIGURES = Object.freeze({
  // notes: what a person must know about a layer (text: while only the head has bones; whole: all of them); credit: an id of sources.js.
  ana: { label: 'Ana', state: {}, off: ['coat', 'outer', ...ORGANS], notes: { fat: { whole: 'The trunk and limbs show estimated depth down to the first muscle or bone. Head and hands use simplified surfaces.' }, bones: { whole: 'A general anatomy model fitted to this figure, not its own bones.', text: 'Skull, jaw and neck. A general anatomy model fitted to this figure, not its own bones. The hands keep their skin: no bones there yet.', credit: 'bodyparts3d' }, ...Object.fromEntries(['muscles', 'sinew'].map((k) => [k, { whole: 'A general anatomy model fitted to this figure, not its own muscles. The broad muscle of the back is made by us. Shown when skin and clothes are away.', credit: 'bodyparts3d' }])), ...Object.fromEntries(ORGANS.map((k) => [k, { whole: 'Simple shapes made by us, sizes not checked.' }])) }, ops: ['show', 'grade', 'light', 'outline', 'cut', 'push', 'glow', 'blur', 'scatter', 'contact', 'wet', 'uneven', 'form', 'slice'] },
  // The character of the anatomy panel (characters/anatomy-xray.js): SDF fields with a solid, ghost or hidden skin.
  character: { label: 'Character of the anatomy panel', state: Object.fromEntries(['bones', 'joints', 'sinew', 'muscles', 'fat', 'skin'].map((k) => [k, 'live'])), off: ['bones', 'joints', 'sinew', 'muscles', 'fat'], ops: ['show'] },
})
/** Can the figure draw this layer now? */
export const drawable = (state) => state === 'live' || state === 'part'
export const FIGURE_IDS = Object.freeze(Object.keys(FIGURES))
/** A part with no state of its own has the state of its parent. */
export const stateOf = (figure, id, live = null) => live?.[id] ?? FIGURES[figure]?.state[id] ?? (layer(id)?.parent ? stateOf(figure, layer(id).parent, live) : 'none')

/** The operations on one layer. passes: extra full-screen passes for each layer that uses it. unit: digits in the short form. */
const num = (min, max, value, label, scale = 100) => ({ type: 'number', min, max, default: value, label, scale })
export const PART_OPS = Object.freeze({
  show: { label: 'Show or clear', key: 'c', passes: 0, note: 'How solid the layer is: 1 solid, 0 taken away.', params: { clear: num(0, 1, 1, 'Solid (0: away)') } },
  grade: { label: 'Colour', key: 'g', passes: 0, note: 'Colour of the layer only: brightness, colour strength, warm or cool, turn of the hue.', params: { bright: num(0.2, 3, 1, 'Brightness'), colour: num(0, 2, 1, 'Colour strength'), warm: num(-1, 1, 0, 'Warm (+) or cool (-)'), hue: num(-180, 180, 0, 'Hue, degrees', 1) } },
  light: { label: 'Light', key: 'l', passes: 0, note: 'More light on the layer only: from the viewer, and along its rim.', params: { front: num(0, 2, 0.4, 'From the viewer'), rim: num(0, 2, 0, 'Along the rim') } },
  outline: { label: 'Outline', key: 'o', passes: 0, note: 'A line where the layer ends, in the screen.', params: { width: num(0, 4, 1.5, 'Width, px', 10), tone: num(0, 1, 0.9, 'Dark (0) to light (1)') } },
  cut: { label: 'Cut plane', key: 'x', passes: 0, note: 'Takes away one side of a plane in the rest shape of the body: height, front or side, in metres.', params: { axis: { type: 'enum', values: ['height', 'front', 'side'], default: 'height', label: 'Plane' }, at: num(-1, 2, 1.2, 'Place, m', 1000), keep: { type: 'enum', values: ['below', 'above'], default: 'below', label: 'Keep' } } },
  push: { label: 'Push outwards', key: 'p', passes: 0, note: 'Moves the surface along its normal, in mm.', params: { mm: num(-20, 60, 10, 'Distance, mm', 1) } },
  glow: { label: 'Glow', key: 'w', passes: 0.5, note: 'Light of the layer that goes over its edge. Needs a picture of its own.', params: { amount: num(0, 2, 0.6, 'Glow') } },
  scatter: { label: 'Light through', key: 's', passes: 0, only: ['skin'], note: 'Light that goes under the skin and comes out beside it, red farthest: 1 as at the start, 0 none.', params: { amount: num(0, 2, 0, 'Light through') } },
  contact: { label: 'Contact shade', key: 'k', passes: 0, note: 'Shade on this layer from a layer that lies on it: 0 none, as at the start.', params: { amount: num(0, 2, 1, 'Contact shade') } },
  wet: { label: 'Wet', key: 'e', passes: 0, only: ['eyes'], note: 'Tears along the lower lid, reflection of the window, vessels: 1 as at the start, 0 none.', params: { amount: num(0, 2, 0, 'Wet') } },
  form: { label: 'Source of the shape', key: 'f', passes: 0, only: ['skin'], note: 'Where the shape of the head and neck comes from: 0 the usual one, 1 distance functions (engine/ana/analytic-head.js).', params: { analytic: num(0, 1, 1, 'Distance functions', 1), parts: num(0, 1, 0, 'A colour for each part', 1) } },
  slice: { label: 'Distance on a plane', key: 'q', passes: 0, only: ['skin'], note: 'A plane through the body with lines of equal distance, 5 mm apart, from the stored distance field (engine/ana/suit-body.js). It is stored only near the surface, so the middle stays empty. Skin and underwear go away between the plane and the viewer. It shows where clothes are away.', params: { axis: { type: 'enum', values: ['height', 'front', 'side'], default: 'side', label: 'Plane' }, at: num(0, 1, 0.5, 'Place') } },
  uneven: { label: 'Uneven skin', key: 'u', passes: 0, only: ['skin'], note: 'Patches of blood and pigment, pores, a slow swell and small marks on the face: 1 as at the start, 0 smooth.', params: { amount: num(0, 2, 0, 'Uneven') } },
  blur: { label: 'Blur', key: 'b', passes: 0.5, note: 'The layer is soft. Needs a picture of its own.', params: { radius: num(0, 24, 6, 'Radius, px', 1) } },
})
export const PART_OP_IDS = Object.freeze(Object.keys(PART_OPS))
/** Layers that can have a picture of their own (glow, blur) on each tier. */
export const OWN_PICTURES = Object.freeze({ desktop: 4, mac: 4, 'desktop-low': 2, 'ios-tablet': 2, 'ios-phone': 1, phone: 1, 'phone-low': 0, quest: 0 })

const opDefaults = (op) => Object.fromEntries(Object.entries(PART_OPS[op].params).map(([k, p]) => [k, p.default]))
/** True when the operation changes nothing. */
export function isIdle(op, v) {
  if (op === 'show') return v.clear === 1
  if (op === 'grade') return v.bright === 1 && v.colour === 1 && v.warm === 0 && v.hue === 0
  if (op === 'light') return v.front === 0 && v.rim === 0
  if (op === 'outline') return v.width === 0
  if (op === 'push') return v.mm === 0
  if (op === 'glow') return v.amount === 0
  if (op === 'form') return v.analytic < 0.5
  if (op === 'blur') return v.radius === 0
  if (op === 'scatter' || op === 'wet' || op === 'uneven') return v.amount === 1
  if (op === 'contact') return v.amount === 0
  return false
}

/**
 * What a figure draws: one entry for each layer { id, n, state, clear, ops }, then one for each part of a layer (with `parent`) that has a node of its own. parts: { [layer]: { [op]: values } }.
 * The rules of the owner are here: dressed at the start; in a shipped app the underwear is as at the start when realistic skin can be seen
 * (without its data, or without that of her skin, her clothes stay on: stuck); and a layer with no data is reported and not drawn.
 */
export function resolveFigure(figure, parts = {}, { tier = 'desktop', live = null, shipped = DRESSED } = {}) {
  const f = FIGURES[figure]
  if (!f) throw Error('Unknown figure ' + figure + '. Figures: ' + FIGURE_IDS.join(', ') + '.')
  const flesh = !(parts.skin?.show?.clear <= 0) && stateOf(figure, 'skin', live) !== 'held', locked = figure !== 'character' && shipped && flesh
  if (locked) parts = withGarment(parts)
  let pictures = OWN_PICTURES[tier] ?? OWN_PICTURES.desktop
  const out = LAYERS.map((l) => {
    const set = parts[l.id] ?? {}, ops = {}, dropped = []
    for (const op of PART_OP_IDS) {
      if (!set[op] || op === 'show') continue
      const v = { ...opDefaults(op), ...set[op] }
      if (isIdle(op, v) || !f.ops.includes(op) || (PART_OPS[op].only && !PART_OPS[op].only.includes(l.id))) continue
      if (PART_OPS[op].passes && !ops.glow && pictures <= 0) dropped.push(op)
      else { if (PART_OPS[op].passes && !ops.glow) pictures--; ops[op] = v }
    }
    return { id: l.id, n: l.n, state: stateOf(figure, l.id, live), clear: set.show?.clear ?? (f.off.includes(l.id) ? 0 : 1), ops, ...(dropped.length ? { dropped } : {}) }
  })
  const at = (id) => out.find((x) => x.id === id)
  if (figure !== 'character') {
    // A part goes with the thing that holds it, unless a person asked for it alone: the belt with the trousers; hair with the skin; eyes, mouth and jewellery with skin and bones.
    const alone = (id) => parts[id]?.show?.clear > 0, gone = (...ids) => ids.every((id) => !(at(id).clear > 0))
    if (gone('trousers') && !alone('belt')) at('belt').clear = 0
    if (gone('skin') && !alone('hair')) at('hair').clear = 0 // on a skull it looks like a wig; brows and lashes go below
    if (gone('skin', 'bones')) for (const id of ON_BODY) if (!alone(id)) at(id).clear = 0
  }
  // The clothes stay on while there is nothing to show under them: live.body 'none': the file of her skin did not load.
  if (figure !== 'character' && live && (live.body === 'none' || (locked && !drawable(at(ALWAYS_WITH_SKIN).state)))) for (const id of [...COVERS, 'belt']) { delete at(id).ops.cut; Object.assign(at(id), { clear: 1, stuck: true }) }
  if (figure !== 'character' && !flesh && !(parts[ALWAYS_WITH_SKIN]?.show?.clear > 0)) at(ALWAYS_WITH_SKIN).clear = 0 // it does not lie over bones, unless a person asks for it alone
  if (figure !== 'character') at('facehair').clear = Math.min(at('facehair').clear, at('skin').clear) // brows and lashes grow in the skin
  // Teeth belong to the skull. The eyes follow the visible facial surface.
  if (figure !== 'character' && at('skin').clear < 1 && drawable(at('bones').state) && at('bones').clear > 0) {
    at('mouth').clear = 0
    const surface = at('skin').clear || Math.max(at('fat').clear, at('muscles').clear)
    at('eyes').clear = Math.min(at('eyes').clear, surface)
  }
  for (const p of LAYER_PARTS) {
    const set = parts[p.id]; if (!set) continue
    // Glow and blur of the parent are in the picture of the parent, and the part is there with it.
    const from = at(p.parent), ops = Object.fromEntries(Object.entries(from.ops).filter(([op]) => !PART_OPS[op].passes)), dropped = []; let own = false
    for (const op of PART_OP_IDS) {
      if (!set[op] || op === 'show' || !f.ops.includes(op) || (PART_OPS[op].only && !PART_OPS[op].only.includes(p.id))) continue
      const v = { ...opDefaults(op), ...set[op] }
      if (isIdle(op, v)) delete ops[op]
      else if (PART_OPS[op].passes && !own && pictures <= 0) dropped.push(op)
      else { if (PART_OPS[op].passes && !own) { pictures--; own = true } ops[op] = v }
    }
    out.push({ id: p.id, n: p.n, parent: p.parent, state: stateOf(figure, p.id, live), clear: set.show?.clear ?? from.clear, ops, ...(dropped.length ? { dropped } : {}) })
  }
  return out
}
/** How solid an entry of resolveFigure() is before a node changes it. */
export const startClear = (figure, l) => (FIGURES[figure].off.includes(l.parent ?? l.id) ? 0 : 1)
/** True when the nodes of a figure give the same picture as no nodes, for example after "Dressed". */
export const sameAsStart = (figure, parts) => resolveFigure(figure, parts).every((l) => l.clear === startClear(figure, l) && !l.dropped && !Object.keys(l.ops).length)
/** The figures that look different from the start, for the worlds. */
export const changedFigures = (figures) => Object.fromEntries(Object.entries(figures ?? {}).filter(([k, parts]) => FIGURES[k] && !sameAsStart(k, parts)))
const pictured = (l) => !!(l.ops.blur || l.ops.glow)
/** The numbers of the rows that are in the picture of l: its own, and those of its parts that have no picture of their own. */
export const numbersOf = (l, list) => [l.n, ...LAYER_PARTS.filter((p) => p.parent === l.id && !list.some((x) => x.id === p.id && pictured(x))).map((p) => p.n)]
/** { id: clear } of a resolved figure for all layers and all parts. */
export const clearOf = (list) => { const on = Object.fromEntries(list.map((l) => [l.id, l.clear])); for (const p of LAYER_PARTS) on[p.id] ??= on[p.parent]; return on }

export const ROW_FLOATS = 16
const ON_BODY = ['eyes', 'mouth', 'jewellery']
/** The rows of the uniform table that look.js reads: 16 floats for each layer number. */
export function packFigure(list, out = new Float32Array(ROW_FLOATS * LAYER_COUNT)) {
  for (let n = 0; n < LAYER_COUNT; n++) out.set([1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0], ROW_FLOATS * n)
  out[15] = list.find((l) => l.id === 'skin')?.ops.uneven?.amount ?? 1 // row 0 belongs to no layer: numbers of the whole picture
  for (const l of list) {
    const { grade: g, light, outline, cut, push, scatter, contact, wet } = l.ops, sign = cut?.keep === 'above' ? -1 : 1
    const axis = cut ? { height: [0, 1, 0], front: [1, 0, 0], side: [0, 0, 1] }[cut.axis].map((v) => v * sign) : [0, 0, 0]
    const more = l.id === 'bones' && l.state === 'part' ? 2 : 1 // 2: only the head has bones (look.js, hand)
    out.set([l.clear, g?.bright ?? 1, g?.colour ?? 1, g?.warm ?? 0, ((g?.hue ?? 0) * Math.PI) / 180, light?.front ?? 0, light?.rim ?? 0, (push?.mm ?? 0) / 1000,
      ...axis, cut ? cut.at * sign : 0, outline?.width ?? 0, outline?.tone ?? 0, scatter?.amount ?? wet?.amount ?? more, contact?.amount ?? 0], ROW_FLOATS * l.n)
  }
  for (const p of LAYER_PARTS) if (!list.some((l) => l.id === p.id)) { const from = ROW_FLOATS * layer(p.parent).n; out.copyWithin(ROW_FLOATS * p.n, from, from + ROW_FLOATS) }
  return out
}

// ---------- the short form of a link: P.<figure>.<layer>[:<op>]..., for example P.ana.shirt:c0.skin:c35:l120_40
const AXES = { h: 'height', f: 'front', s: 'side' }
const int = (v, p) => String(Math.round(v * p.scale))
export function opToShort(op, v) {
  const { key, params } = PART_OPS[op]
  if (op === 'cut') return key + v.axis[0] + int(v.at, params.at) + (v.keep === 'above' ? 'a' : '')
  if (op === 'slice') return key + v.axis[0] + int(v.at, params.at)
  const all = Object.entries(params).map(([k, p]) => int(v[k], p)), base = Object.entries(params).map(([, p]) => int(p.default, p))
  while (all.length > 1 && all.at(-1) === base[all.length - 1]) all.pop()
  return key + all.join('_')
}
export function opFromShort(text) {
  const op = PART_OP_IDS.find((k) => PART_OPS[k].key === text[0])
  if (!op) throw Error('Unknown layer operation ' + text + '. Operations: ' + PART_OP_IDS.map((k) => PART_OPS[k].key + ' ' + k).join(', ') + '.')
  const { params } = PART_OPS[op]
  if (op === 'cut') {
    const m = /^x([hfs])(-?\d+)(a?)$/.exec(text)
    if (!m) throw Error('A cut is xh<mm>, xf<mm> or xs<mm>, with a at the end to keep the other side: not ' + text + '.')
    return [op, { axis: AXES[m[1]], at: Number(m[2]) / params.at.scale, keep: m[3] ? 'above' : 'below' }]
  }
  if (op === 'slice') {
    const m = /^q([hfs])(\d+)$/.exec(text)
    if (!m) throw Error('A plane is qh<0 to 100>, qf<0 to 100> or qs<0 to 100>, not ' + text + '.')
    return [op, { axis: AXES[m[1]], at: Number(m[2]) / params.at.scale }]
  }
  if (!/^[a-z]-?\d+(_-?\d+)*$/.test(text)) throw Error('Layer operation ' + text + ': a letter and whole numbers.')
  const values = text.slice(1).split('_').map(Number), keys = Object.keys(params)
  if (values.length > keys.length) throw Error('Layer operation ' + text + ' has too many numbers.')
  return [op, { ...opDefaults(op), ...Object.fromEntries(values.map((v, i) => [keys[i], v / params[keys[i]].scale])) }]
}

/**
 * What the renderer draws of her body for a list of resolveFigure(). bones, muscles: these files are loaded.
 * -> { on: clearOf(list), inside: a layer of the inside shows; skin, fat, linen: where her skin, her fat, her underwear are drawn, or null; shade: the stored form that gives the shadow, or null }.
 * Dressed: all of them are null, so no form loads and nothing runs for one (tests/ana-speed.test.js).
 */
export function planOf(list, { bones = false, muscles = false } = {}) {
  const on = clearOf(list), at = (id) => list.find((l) => l.id === id), open = (id) => at(id).clear < 1 || !!at(id).ops.cut
  const inside = bones && (on.bones > 0 || on.joints > 0 || (muscles && (on.sinew > 0 || ORGANS.some((k) => on[k] > 0) || LAYER_PARTS.some((p) => p.parent === 'muscles' && on[p.id] > 0)))) && (on.skin < 1 || !!at('skin').ops.cut)
  // Under a shoe the shader cuts the leg along one level; the last triangles alone would end in points.
  const need = { top: open('shirt'), legs: open('trousers'), feet: open('shoes') || open('trousers'), under: { top: on.shirt > 0, legs: on.trousers > 0 }, slice: at('skin').ops.slice ?? null }, gaps = need.top || need.legs || need.feet
  // The fat lies under the skin: it is drawn only where the skin is open.
  const fat = drawable(at('fat').state) && on.fat > 0 && open('skin')
  // Where clothes are away: her own skin and her underwear. A part of what she wears has the shadow of the whole body.
  // The hands have one continuous outer surface. The fitted bones can
  // protrude from this surface, so only submit them when it is open.
  const handSurface = ['skin', 'fat', 'muscles'].find((id) => on[id] > 0)
  const closedHands = !!handSurface && !open(handSurface)
  return { on, inside, closedHands, skin: gaps && on.skin > 0 ? need : null, fat: gaps && fat ? need : null, linen: gaps && on.underwear > 0 && at('underwear').state !== 'none' ? need : null,
    shade: gaps && Math.max(on.skin, fat ? on.fat : 0, on.underwear, on.shirt, on.trousers, on.shoes) >= 0.5 ? 'skin' : null }
}
