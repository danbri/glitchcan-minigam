// The design of a body for people who judge it by eye: words and tape measures, no numbers of the inside. What can be changed comes from the figure (world.bodyDesign), so this file names no part of a body.
import { ArrowLeft, Columns2, RotateCcw, Undo2, X } from 'lucide'
import { button, div, el } from './node-ui-controls.js'

/** design(): the object of the figure or null. back, close: the ways out. */
export function designView({ design, back, close }) {
  const head = div('person-head'), presets = div('person-quick'), list = div('person-list'), title = el('strong', '', 'Design the body'), tiles = div('design-facts'), rows = []
  let past = [], built = null, waiting = null
  const step = (fn) => { const d = design(); past.push(d.value); if (past.length > 100) past.shift(); fn(d); refresh() }
  const compare = button('Compare: show the first body', Columns2, () => { const d = design(); d.compare(!d.comparing); refresh() }), undo = button('Undo', Undo2, () => { if (past.length) { design().replace(past.pop()); refresh() } })
  head.append(button('Back to the layers', ArrowLeft, back), title, undo, compare, button('As at the start', RotateCcw, () => step((d) => d.replace(d.start ?? {}))), button('Close', X, close))
  presets.setAttribute('role', 'group'); presets.setAttribute('aria-label', 'Body types to start from')

  /** One picture for one step of the slider, however fast the finger moves. */
  function live(id, v) { if (!waiting) requestAnimationFrame(() => { const w = waiting; waiting = null; if (w) { design().change(w.id, w.v, true); refresh(w.id) } }); waiting = { id, v } }
  function row(c) {
    const look = c.kind === 'look', box = el('label', 'design-row'), name = el('span', 'design-name', c.label), out = el('output'), input = el('input')
    Object.assign(input, { type: 'range', min: c.min, max: c.max, step: c.step }); if (c.about) box.title = c.about
    const words = (v) => (look ? (v ? c[v < 0 ? 'low' : 'high'] + ' ' + Math.round((100 * v) / (v < 0 ? c.min : c.max)) + ' %' : 'As at the start') : Math.round(v / 10) + ' cm')
    let from = null
    input.oninput = () => { from ??= design().value; out.textContent = words(+input.value); live(c.id, +input.value) }
    input.onchange = () => { waiting = null; past.push(from ?? design().value); from = null; design().change(c.id, +input.value); refresh() }
    box.append(name, out, input); if (look) { const ends = div('design-ends'); ends.append(el('small', '', c.low), el('small', '', c.high)); box.append(ends) }
    rows.push({ id: c.id, read() { const v = design().read(c.id); input.value = v; out.textContent = words(look ? v : Math.round(v)); input.setAttribute('aria-valuetext', out.textContent) } })
    return box
  }
  function build(d) {
    built = d; past = []; rows.length = 0; list.replaceChildren(); presets.replaceChildren()
    for (const [name, values] of Object.entries(d.presets)) presets.append(button('Body type: ' + name, null, () => step((x) => x.replace(values)), name))
    for (const g of d.controls) list.append(el('h3', 'design-group', g.label), ...g.controls.map(row)); list.append(el('p', 'person-none', d.note))
  }
  /** moving: the control under the finger keeps its own place. */
  function refresh(moving) {
    const d = design(); if (!d) return; if (built !== d) build(d)
    for (const r of rows) if (r.id !== moving) r.read()
    undo.disabled = !past.length; compare.setAttribute('aria-pressed', String(d.comparing)); const text = JSON.stringify(d.value); presets.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(!d.comparing && text === JSON.stringify(Object.values(d.presets)[i]))))
    if (moving) return // the weight needs more time than a step of a slider has
    tiles.replaceChildren(...d.facts().map((f) => { const t = div('design-fact'); t.append(el('small', '', f.label), el('b', '', f.value + (f.unit ? ' ' + f.unit : '')), el('small', 'design-change', f.change ? (f.change > 0 ? '+' : '−') + Math.abs(f.change) : '=')); return t }))
  }
  return { parts: [head, presets, tiles, list], refresh }
}
