// The layers of a person as a list from the outside to the inside, over the live picture. Each line is one part node
// of the compositor (engine/person-layers.js); the picture and the node board (compositor-panel.js) show the same graph.
import { Eye, EyeOff, PersonStanding, RotateCcw, SlidersHorizontal, Workflow, X } from 'lucide'
import { FIGURES, drawable, GROUPS, LAYERS, LAYER_PARTS, PART_OPS, PART_OP_IDS } from './engine/person-layers.js'
import { FACE_MUSCLES, faceMusclePart } from './engine/ana/face-muscle-list.js'
import { SOURCES } from './engine/sources.js'
import { designView } from './design-panel.js'
import { button, div, el, icon } from './node-ui-controls.js'
import './person-panel.css'

/** What each quick view takes away. The rest stays as it is at the start. */
const WORN = ['coat', 'outer', 'shirt', 'trousers', 'belt', 'shoes', 'jewellery', 'carried', 'underwear']
const FACE = ['eyes', 'mouth', 'facehair', 'hair', 'wounds', 'tattoos']
const ORGANS = LAYERS.filter((l) => l.group === 'organs').map((l) => l.id)
export const QUICK = Object.freeze({
  Dressed: [],
  Skin: WORN,
  Fat: [...WORN, ...FACE, 'skin'],
  Muscles: [...WORN, ...FACE.filter((id) => id !== 'eyes'), 'skin', 'fat'], // the eyes stay: the ring muscles of the lids lie round them
  Voice: [...WORN, ...FACE, 'skin', 'fat', 'sinew'],
  Organs: [...WORN, ...FACE, 'skin', 'fat', 'muscles', 'voice', 'sinew'],
  Bones: [...WORN, ...FACE, 'skin', 'fat', 'muscles', 'voice', 'sinew', 'arteries', 'veins', 'nerves', ...ORGANS],
})
/** What a quick view shows that is away or whole at the start. */
const QUICK_SHOWS = { Fat: { eyes: 1 }, Muscles: { eyes: 1 }, Voice: Object.fromEntries(['muscles', 'voice', 'airway', 'bones', 'joints'].map((k) => [k, 1])), Organs: { ...Object.fromEntries(ORGANS.map((k) => [k, 1])), bones: 0.5, joints: 0.5 } }
/** The view Voice: her left half is cut away in the middle of head and larynx; its bones and cartilages stay partly clear. */
export const QUICK_CUTS = Object.freeze({ Voice: { muscles: { axis: 'side', at: -0.013, keep: 'above' }, bones: { axis: 'side', at: -0.013, keep: 'above', solid: 0.25 }, airway: { axis: 'side', at: -0.009, keep: 'above', solid: 0.3 } } })
/** While a figure has only the bones of the head, the clothes stay on. */
const HEAD_BONES = ['skin', ...FACE]
/** The list goes from the outside in: her skin, the fat, the muscles, the bones, the organs; then what is on the face. */
const FIRST = ['skin', 'fat', 'muscles', 'voice', 'sinew', 'bones', 'joints'], place = (l) => (FIRST.includes(l.id) ? FIRST.indexOf(l.id) : l.group === 'organs' ? 10 : l.group === 'inside' ? 11 : 12)
export const ORDER = [...LAYERS].reverse().sort((a, b) => (GROUPS.body.holds.includes(a.group) && GROUPS.body.holds.includes(b.group) ? place(a) - place(b) : 0))

export function personPanel(compositor, { openBoard, openScene }) {
  const sheet = el('section', 'person-sheet')
  sheet.id = 'person-layers'
  sheet.setAttribute('aria-label', 'Layers of the person')
  sheet.hidden = true
  const title = el('strong'), list = div('person-list'), status = el('p', 'person-status')
  status.setAttribute('role', 'status')
  status.setAttribute('aria-live', 'polite')
  const quick = div('person-quick')
  quick.setAttribute('role', 'group')
  quick.setAttribute('aria-label', 'Quick views')
  function chooseLayer(k) {
    if (k !== 'Dressed') groupsOpen.add('body')
    peel(k === 'Bones' && headOnly() ? HEAD_BONES : QUICK[k], QUICK_SHOWS[k], QUICK_CUTS[k])
    compositor.viewPerson?.(k === 'Organs' ? 'trunk' : k === 'Voice' ? 'voice' : 'whole')
  }
  for (const k of Object.keys(QUICK)) quick.append(Object.assign(button('Show from: ' + k, null, () => chooseLayer(k), k), { value: k }))
  quick.append(button('Node board: the layers as nodes', null, () => { close(); openBoard() }, 'Node board'))
  const headOnly = () => compositor.person(figure).find((l) => l.id === 'bones')?.state === 'part'
  const quickNeeds = { Skin: ['skin'], Fat: ['fat'], Muscles: ['muscles'], Voice: ['voice'], Organs: ORGANS, Bones: ['bones'] } // a view with no data is not offered
  const head = div('person-head')
  head.append(title, ...(openScene ? [button('Scene layers: the place, labels and files', null, () => { close(); openScene() }, 'Scene')] : []), button('As at the start', RotateCcw, () => run(() => compositor.clearPerson(figure))), button('Close the layers', X, close))
  const design = designView({ design: () => compositor.bodyDesign?.(), back: () => mode(false), close: () => close() }), listed = [head, quick, list]
  sheet.append(...listed, ...design.parts, status); for (const e of design.parts) e.hidden = true
  /** The sheet has two sides: the list of layers, and the design of the body. */
  let designing = false
  const mode = (on) => { if (designing && !on) wearAgain(); designing = on; for (const e of listed) e.hidden = on; for (const e of design.parts) e.hidden = !on; sheet.setAttribute('aria-label', on ? 'Design of the body' : 'Layers of the person'); if (on) design.refresh(); else draw(); (on ? design.parts : listed)[0].querySelector('button').focus({ preventScroll: true }) }
  // What she wears before an editor takes it away, and the operations of the skin that peel() ends: leaving the editor gives them back.
  const HELD = [...WORN.map((id) => [id, 'show']), ['skin', 'slice'], ['skin', 'form'], ['fat', 'cut']]
  let worn = null
  const keepWorn = () => { const all = compositor.person(figure); worn ??= { figure, set: HELD.filter(([id]) => drawable(all.find((l) => l.id === id)?.state)).map(([id, op]) => [id, op, all.find((l) => l.id === id).set[op] ?? null]) } }
  function wearAgain() { const w = worn; worn = null; if (w && compositor.people().includes(w.figure)) run(() => { for (const [id, op, values] of w.set) compositor.setPart(w.figure, id, op, values) }); const told = compositor.bodyDesign?.()?.dressed; if (w && told) say(told) }
  /** The full editor covers this list; the clothes come back when it closes. */
  async function editPart(p, away) { keepWorn(); peel(away); compositor.viewPerson?.(p.view); close(); try { await compositor.editPerson(p.id); const d = document.getElementById('node-editor'); if (d?.open) d.addEventListener('close', wearAgain, { once: true }); else wearAgain() } catch (e) { wearAgain(); throw e } }
  async function openDesign() {
    if (!compositor.canDesignPerson?.()) return
    if (sheet.hidden) show()
    try { await compositor.openDesign(); keepWorn(); peel(QUICK.Skin); compositor.viewPerson?.('whole'); mode(true); say('') } catch (e) { say(String(e?.message || e), true) }
  }
  document.body.append(sheet)

  let figure = 'ana', open = null, back = null, drawn = '', noted = new Set() // notes that the list has already
  const groupsOpen = new Set(['sdf', 'worn', 'body'])
  const say = (text, bad = false) => { status.textContent = text; status.classList.toggle('bad', bad) }
  function run(fn) {
    try { fn(); say('') } catch (e) { say(String(e?.message || e), true) }
    draw()
  }
  const set = (id, op, values) => run(() => compositor.setPart(figure, id, op, values))
  const start = (id) => (FIGURES[figure].off.includes(id) ? 0 : 1)
  function peel(away, shows = {}, cuts = {}) {
    const data = new Set(compositor.person(figure).filter((l) => drawable(l.state)).map((l) => l.id))
    // A quick view also ends the views of the group SDF and the cuts of other quick views.
    for (const [id, op] of [['skin', 'slice'], ['skin', 'form'], ['fat', 'cut'], ...Object.keys(QUICK_CUTS.Voice).map((id) => [id, 'cut'])]) if (compositor.person(figure).find((l) => l.id === id)?.set[op]) compositor.setPart(figure, id, op, null)
    run(() => compositor.showParts(figure, Object.fromEntries(LAYERS.filter((l) => data.has(l.id)).map((l) => [l.id, shows[l.id] ?? (away.includes(l.id) ? 0 : start(l.id))]))))
    for (const [id, cut] of Object.entries(cuts)) if (data.has(id)) run(() => compositor.setPart(figure, id, 'cut', cut))
  }

  function slider(id, op, key, p, value) {
    const box = el('label', 'person-value'), out = el('output'), name = el('span', '', p.label)
    if (p.type === 'enum') {
      const s = el('select')
      for (const v of p.values) s.append(el('option', '', v))
      s.value = value
      s.onchange = () => { set(id, op, { [key]: s.value }); if (op === 'slice') compositor.viewPerson?.(s.value === 'height' ? 'above' : 'whole') } // a level plane is seen from above
      box.append(name, s)
      return box
    }
    const input = el('input')
    Object.assign(input, { type: 'range', min: p.min, max: p.max, step: 1 / p.scale })
    input.value = value
    const show = () => (out.textContent = String(Math.round(input.value * 100) / 100))
    show()
    // The picture follows the finger; the list is drawn again when the finger lifts.
    input.oninput = () => { show(); try { compositor.setPart(figure, id, op, { [key]: Number(input.value) }, { quiet: true }) } catch (e) { say(String(e?.message || e), true) } }
    input.onchange = () => set(id, op, { [key]: Number(input.value) })
    box.append(name, input, out)
    return box
  }

  function line(l) {
    const on = l.clear > 0, row = div('person-row' + (on ? '' : ' away')), more = open === l.id
    const spec = LAYERS.find((x) => x.id === l.id)
    const eye = button((on ? 'Take away: ' : 'Show: ') + spec.label, on ? Eye : EyeOff, () => set(l.id, 'show', { clear: on ? 0 : 1 }))
    eye.setAttribute('aria-pressed', String(on))
    const name = el('span', 'person-name', spec.label), clear = el('input'), used = Object.keys(l.ops)
    if (l.stuck) name.append(el('small', '', ' stays on: a file of the body did not load'))
    else if (l.state === 'part') name.append(el('small', '', ' in part'))
    if (l.kind) name.append(el('small', 'person-kind', l.kind))
    if (l.dropped) name.append(el('small', '', ' too many own pictures'))
    Object.assign(clear, { type: 'range', min: 0, max: 1, step: 0.05 })
    clear.value = l.clear
    clear.setAttribute('aria-label', spec.label + ': 0 away, 1 solid')
    clear.oninput = () => compositor.setPart(figure, l.id, 'show', { clear: Number(clear.value) }, { quiet: true })
    clear.onchange = () => set(l.id, 'show', { clear: Number(clear.value) })
    const tune = button('Change ' + spec.label, SlidersHorizontal, () => { open = more ? null : l.id; draw() })
    tune.setAttribute('aria-expanded', String(more))
    if (used.length) tune.classList.add('used')
    row.append(eye, name, clear, tune)
    const about = drawable(l.state) && FIGURES[figure].notes?.[l.id], told = []
    if (about) { const s = SOURCES[about.credit], p = el('p', 'person-none', (l.state === 'live' ? about.whole : about.text ?? about.whole) + (s ? ' Model: ' : '')), to = (href, text) => Object.assign(el('a', '', text), { href, target: '_blank', rel: 'noopener' }); if (s) p.append(to(s.homepage, s.name), ', ', to(s.licence.url, s.licence.name), '. ', s.attribution); if (!noted.has(p.textContent)) { noted.add(p.textContent); told.push(p) } }
    told.push(...muscles(l))
    if (!more) return [row, ...told]
    const extra = div('person-more'), chips = div('person-chips')
    for (const op of PART_OP_IDS.filter((k) => k !== 'show' && FIGURES[figure].ops.includes(k) && (!PART_OPS[k].only || PART_OPS[k].only.includes(l.id)))) {
      const has = !!l.set[op], chip = button(PART_OPS[op].note, null, () => set(l.id, op, has ? null : {}), PART_OPS[op].label)
      chip.setAttribute('aria-label', PART_OPS[op].label)
      chip.setAttribute('aria-pressed', String(has))
      chips.append(chip)
    }
    extra.append(chips)
    for (const op of PART_OP_IDS) if (op !== 'show' && l.set[op]) for (const [k, p] of Object.entries(PART_OPS[op].params)) extra.append(slider(l.id, op, k, p, l.set[op][k]))
    return [row, ...told, extra]
  }

  // The muscles by name, under the row of their layer while it is in the picture: a switch for each one, face and jaw first.
  function muscles(l) {
    const parts = figure === 'ana' && ['muscles', 'voice'].includes(l.id) && l.clear > 0 ? LAYER_PARTS.filter((p) => p.parent === l.id) : [], out = [], now = parts.length ? compositor.person(figure) : [], own = new Set(FACE_MUSCLES.map(([, id]) => faceMusclePart(id)))
    for (const [g, label, mine] of (l.id === 'voice' ? [['voicemuscles', 'Tongue, palate and larynx', parts]] : [['facemuscles', 'Face and jaw muscles', parts.filter((p) => own.has(p.id))], ['bodymuscles', 'Neck and body muscles', parts.filter((p) => !own.has(p.id))]])) {
      if (!mine.length) continue
      const shown = groupsOpen.has(g), h = el('button', 'person-group person-parts'); h.type = 'button'; h.setAttribute('aria-expanded', String(shown)); h.append(el('span', '', label), el('small', '', String(mine.length))); h.onclick = () => { shown ? groupsOpen.delete(g) : groupsOpen.add(g); draw() }; out.push(h)
      if (shown) for (const p of mine) { const on = (now.find((x) => x.id === p.id)?.clear ?? l.clear) > 0, r = div('person-row person-part' + (on ? '' : ' away')), b = button((on ? 'Take away: ' : 'Show: ') + p.label, on ? Eye : EyeOff, () => set(p.id, 'show', on ? { clear: 0 } : null)); b.setAttribute('aria-pressed', String(on)); r.append(b, el('span', 'person-name', p.label)); out.push(r) }
    }
    return out
  }
  // The shapes that are signed distances: a switch, an editor or both for each entry of the table of the figure (shapeParts). The address keeps the switches, as all of the list.
  function distances(layers) {
    const out = [], fail = (e) => { show(); say(String(e?.message || e), true) }
    const may = (op) => { const l = [...layers.values()].find((l) => PART_OPS[op].only?.includes(l.id) ?? true); return l && drawable(l.state) && FIGURES[figure].ops.includes(op) }
    const away = (p) => (p.off ?? []).flatMap((id) => (id === '*worn' ? WORN : [id])).filter((id) => !p.keep?.includes(id))
    for (const p of compositor.shapeParts?.() ?? []) {
      if (!may(p.needs)) continue
      const { on } = p, now = on?.op && layers.get(on.layer)?.set[on.op], more = div('person-more')
      const is = on?.bare ? on.bare.every((id) => (layers.get(id)?.set.show?.clear ?? 1) < 0.5) : !!now && Object.entries(on.set).every(([k, v]) => (now[k] >= 0.5) === (v >= 0.5))
      if (on) {
        const r = div('person-row person-sdf' + (is ? '' : ' away')), n = el('span', 'person-name', p.label)
        const b = button((is ? 'Take away: ' : 'Show: ') + p.label, is ? Eye : EyeOff, () => { peel(is ? [] : away(p)); if (on.op) set(on.layer, on.op, is ? on.unset ?? null : on.set); compositor.viewPerson?.(is && p.back ? p.back : p.view) })
        b.setAttribute('aria-pressed', String(is)); n.append(el('small', 'person-kind', p.about)); r.append(b, n); out.push(r)
      }
      if (is && p.sliders) for (const [k, q] of Object.entries(PART_OPS[on.op].params)) more.append(slider(on.layer, on.op, k, q, now[k]))
      if (p.edit && compositor.canEditPerson?.()) more.append(button(p.edit.title, Workflow, () => editPart(p, away(p)).catch(fail), p.edit.label))
      if (more.childNodes.length) out.push(more)
    }
    return out
  }
  function draw() {
    if (sheet.hidden || designing) return
    const people = compositor.people()
    if (!people.length) return close()
    if (!people.includes(figure)) figure = people[0]
    title.textContent = FIGURES[figure].label + ' · Anatomy'
    noted.clear()
    const layers = new Map(compositor.person(figure).map((l) => [l.id, l])), out = []
    for (const b of quick.querySelectorAll('[value]')) { const need = quickNeeds[b.value]; b.hidden = !!need && !need.some((id) => drawable(layers.get(id)?.state)); if (b.value === 'Bones') { const text = headOnly() ? 'Bones of the head' : 'Bones'; b.lastChild.textContent = text; b.title = 'Show from: ' + text; b.setAttribute('aria-label', b.title) } }
    if (figure === 'ana' && layers.get('skin')?.clear < 1 && layers.get('fat')?.clear)
      out.push(el('p', 'person-none', 'Yellow shows fat. Adjust Fat to see deeper layers. The head and hands use simplified tissue surfaces.'))
    if (figure === 'ana' && layers.get('skin')?.clear && ['shirt', 'trousers'].some(id => layers.get(id)?.clear < 1))
      out.push(el('p', 'person-none', 'Skin shows the body surface in illustration colours. Choose clothing under Worn.'))
    const group = (g, label, count) => { const shown = groupsOpen.has(g), h = el('button', 'person-group'); h.type = 'button'; h.setAttribute('aria-expanded', String(shown)); h.append(el('span', '', label), el('small', '', String(count))); h.onclick = () => { shown ? groupsOpen.delete(g) : groupsOpen.add(g); draw() }; out.push(h); return shown }
    if (compositor.canDesignPerson?.()) { const b = button('Design the body: build, body fat, muscle, waist, hips', PersonStanding, openDesign, 'Design the body'); b.classList.add('person-design'); out.push(b) }
    const sdf = distances(layers)
    if (sdf.length && group('sdf', 'SDF', sdf.filter((r) => r.classList.contains('person-sdf')).length)) out.push(...sdf)
    for (const [g, { label, holds }] of Object.entries(GROUPS)) {
      const mine = ORDER.filter((l) => holds.includes(l.group)).map((l) => layers.get(l.id)), have = mine.filter((l) => drawable(l.state)), held = mine.filter((l) => l.state === 'held') // a layer without data has no row
      if (!have.length && !held.length) continue
      if (!group(g, label, have.length)) continue
      for (const l of have) out.push(...line(l))
      if (held.length) out.push(el('p', 'person-none', 'Not shown yet: ' + held.map((l) => LAYERS.find((x) => x.id === l.id).label.toLowerCase()).join(', ') + '.'))
    }
    const at = list.scrollTop
    list.replaceChildren(...out)
    list.scrollTop = at
    drawn = compositor.key()
  }
  /** Some browsers lay their bar over the page: keep that part of the sheet empty. */
  function lift() {
    const v = window.visualViewport
    if (sheet.hidden || !v || v.scale > 1.01) return
    sheet.style.setProperty('--covered', '0px')
    sheet.style.setProperty('--covered', Math.max(0, Math.round(sheet.getBoundingClientRect().bottom - v.offsetTop - v.height)) + 'px')
  }
  window.visualViewport?.addEventListener('resize', lift)
  function show() {
    back = document.activeElement
    sheet.hidden = false
    document.documentElement.classList.add('person-open')
    document.getElementById('layers')?.setAttribute('aria-expanded', 'true')
    draw()
    lift()
    say('')
    head.querySelector('button:last-child').focus({ preventScroll: true })
  }
  function close() {
    if (sheet.hidden) return
    sheet.hidden = true; if (compositor.bodyDesign?.()?.comparing) compositor.bodyDesign().compare(false); mode(false)
    document.documentElement.classList.remove('person-open')
    document.getElementById('layers')?.setAttribute('aria-expanded', 'false')
    back?.focus?.({ preventScroll: true })
  }
  // Shaders for the layers: when a finger goes down on something that changes a layer, not when the list opens.
  sheet.addEventListener('pointerdown', (e) => { if (e.target.closest?.('.person-row :is(button, input), .person-quick [value]')) compositor.warmPerson?.() })
  sheet.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close() } })
  compositor.onChange(() => { if (!sheet.hidden && compositor.key() !== drawn && !sheet.contains(document.activeElement)) draw() })
  return { open: show, openDesign, close, get shown() { return !sheet.hidden }, element: sheet }
}
