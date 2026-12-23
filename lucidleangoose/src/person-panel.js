// The layers of a person as a list from the outside to the inside, over the live picture. Each line is one part node
// of the compositor (engine/person-layers.js); the picture and the node board (compositor-panel.js) show the same graph.
import { Eye, EyeOff, RotateCcw, SlidersHorizontal, Workflow, X } from 'lucide'
import { FIGURES, drawable, GROUPS, LAYERS, PART_OPS, PART_OP_IDS } from './engine/person-layers.js'
import { SOURCES } from './engine/sources.js'
import { button, div, el, icon } from './node-ui-controls.js'
import './person-panel.css'

/** What each quick view takes away. The rest stays as it is at the start. */
const WORN = ['coat', 'outer', 'shirt', 'trousers', 'belt', 'shoes', 'jewellery', 'carried']
const FACE = ['eyes', 'mouth', 'facehair', 'hair', 'wounds', 'tattoos']
const ORGANS = LAYERS.filter((l) => l.group === 'organs').map((l) => l.id)
export const QUICK = Object.freeze({
  Dressed: [],
  Skin: WORN,
  Fat: [...WORN, ...FACE, 'skin'],
  Muscles: [...WORN, ...FACE, 'skin', 'fat'],
  Organs: [...WORN, ...FACE, 'skin', 'fat', 'muscles', 'sinew'],
  Bones: [...WORN, ...FACE, 'skin', 'fat', 'muscles', 'sinew', 'arteries', 'veins', 'nerves', ...ORGANS],
})
/** While a figure has only the bones of the head, the clothes stay on. */
const HEAD_BONES = ['skin', ...FACE]
const ORDER = [...LAYERS].reverse()

export function personPanel(compositor, { openBoard }) {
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
  // The bare body of Ana is held back: these two views would show it.
  for (const k of Object.keys(QUICK).filter((k) => k !== 'Skin' && k !== 'Fat')) quick.append(Object.assign(button('Show from: ' + k, null, () => { if (k === 'Bones') groupsOpen.add('inside'); peel(k === 'Bones' && headOnly() ? HEAD_BONES : QUICK[k]) }, k), { value: k }))
  const headOnly = () => compositor.person(figure).find((l) => l.id === 'bones')?.state === 'part'
  const quickNeeds = { Muscles: ['muscles'], Organs: ORGANS, Bones: ['bones'] } // a view with no data is not offered
  const head = div('person-head')
  head.append(title, button('As at the start', RotateCcw, () => run(() => compositor.clearPerson(figure))), button('Node board', Workflow, () => { close(); openBoard() }), button('Close the layers', X, close))
  sheet.append(head, quick, list, status)
  document.body.append(sheet)

  let figure = 'ana', open = null, back = null, drawn = ''
  const groupsOpen = new Set(['worn', 'surface', 'flesh'])
  const say = (text, bad = false) => { status.textContent = text; status.classList.toggle('bad', bad) }
  function run(fn) {
    try { fn(); say('') } catch (e) { say(String(e?.message || e), true) }
    draw()
  }
  const set = (id, op, values) => run(() => compositor.setPart(figure, id, op, values))
  const start = (id) => (FIGURES[figure].off.includes(id) ? 0 : 1)
  function peel(away) {
    const data = new Set(compositor.person(figure).filter((l) => drawable(l.state)).map((l) => l.id))
    run(() => compositor.showParts(figure, Object.fromEntries(LAYERS.filter((l) => l.id !== 'underwear' && data.has(l.id)).map((l) => [l.id, away.includes(l.id) ? 0 : start(l.id)]))))
  }

  function slider(id, op, key, p, value) {
    const box = el('label', 'person-value'), out = el('output'), name = el('span', '', p.label)
    if (p.type === 'enum') {
      const s = el('select')
      for (const v of p.values) s.append(el('option', '', v))
      s.value = value
      s.onchange = () => set(id, op, { [key]: s.value })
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
    const on = l.clear > 0, fixed = l.id === 'underwear' && figure !== 'character', row = div('person-row' + (on ? '' : ' away')), more = open === l.id
    const spec = LAYERS.find((x) => x.id === l.id)
    const eye = button((on ? 'Take away: ' : 'Show: ') + spec.label, on ? Eye : EyeOff, () => set(l.id, 'show', { clear: on ? 0 : 1 }))
    eye.setAttribute('aria-pressed', String(on))
    if (fixed) { eye.disabled = true; eye.title = 'Underwear stays when skin or fat is shown' }
    const name = el('span', 'person-name', spec.label), clear = el('input'), used = Object.keys(l.ops)
    if (l.id === 'form') name.append(el('small', '', ' where clothes are away; not her body'))
    else if (l.state === 'part') name.append(el('small', '', ' in part'))
    if (l.dropped) name.append(el('small', '', ' too many own pictures'))
    Object.assign(clear, { type: 'range', min: 0, max: 1, step: 0.05, disabled: fixed })
    clear.value = l.clear
    clear.setAttribute('aria-label', spec.label + ': 0 away, 1 solid')
    clear.oninput = () => compositor.setPart(figure, l.id, 'show', { clear: Number(clear.value) }, { quiet: true })
    clear.onchange = () => set(l.id, 'show', { clear: Number(clear.value) })
    const tune = button('Change ' + spec.label, SlidersHorizontal, () => { open = more ? null : l.id; draw() })
    tune.setAttribute('aria-expanded', String(more))
    if (used.length) tune.classList.add('used')
    row.append(eye, name, clear, tune)
    const about = drawable(l.state) && FIGURES[figure].notes?.[l.id], told = []
    if (about) { const s = SOURCES[about.credit], p = el('p', 'person-none', (l.state === 'live' ? about.whole : about.text) + ' Model: '), to = (href, text) => Object.assign(el('a', '', text), { href, target: '_blank', rel: 'noopener' }); p.append(to(s.homepage, s.name), ', ', to(s.licence.url, s.licence.name), '. ', s.attribution); told.push(p) }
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

  function draw() {
    if (sheet.hidden) return
    const people = compositor.people()
    if (!people.length) return close()
    if (!people.includes(figure)) figure = people[0]
    title.textContent = FIGURES[figure].label + ': layers'
    const layers = new Map(compositor.person(figure).map((l) => [l.id, l])), out = []
    for (const b of quick.children) { const need = quickNeeds[b.value]; b.hidden = !!need && !need.some((id) => drawable(layers.get(id)?.state)); if (b.value === 'Bones') { const text = headOnly() ? 'Bones of the head' : 'Bones'; b.lastChild.textContent = text; b.title = 'Show from: ' + text; b.setAttribute('aria-label', b.title) } }
    const groups = ['carried', 'worn', 'surface', 'flesh', 'organs', 'inside']
    for (const g of groups) {
      const mine = ORDER.filter((l) => l.group === g).map((l) => layers.get(l.id)), have = mine.filter((l) => drawable(l.state)), held = mine.filter((l) => l.state === 'held'), none = mine.filter((l) => l.state === 'none')
      const shown = groupsOpen.has(g), h = el('button', 'person-group')
      h.type = 'button'
      h.setAttribute('aria-expanded', String(shown))
      h.append(el('span', '', GROUPS[g]), el('small', '', have.length ? have.length + (none.length ? ', no data for ' + none.length : '') : 'no data'))
      h.onclick = () => { shown ? groupsOpen.delete(g) : groupsOpen.add(g); draw() }
      out.push(h)
      if (!shown) continue
      for (const l of have) out.push(...line(l))
      const names = (rows) => rows.map((l) => LAYERS.find((x) => x.id === l.id).label.toLowerCase()).join(', ')
      if (held.length) out.push(el('p', 'person-none', 'Not shown yet: ' + names(held) + '.'))
      if (none.length) out.push(el('p', 'person-none', 'No data yet: ' + names(none) + '.'))
    }
    const at = list.scrollTop
    list.replaceChildren(...out)
    list.scrollTop = at
    drawn = compositor.key()
  }
  function show() {
    back = document.activeElement
    sheet.hidden = false
    compositor.warmPerson?.()
    document.documentElement.classList.add('person-open')
    draw()
    say('')
    head.querySelector('button:last-child').focus({ preventScroll: true })
  }
  function close() {
    if (sheet.hidden) return
    sheet.hidden = true
    document.documentElement.classList.remove('person-open')
    back?.focus?.({ preventScroll: true })
  }
  sheet.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close() } })
  compositor.onChange(() => { if (!sheet.hidden && compositor.key() !== drawn && !sheet.contains(document.activeElement)) draw() })
  return { open: show, close, get shown() { return !sheet.hidden }, element: sheet }
}
