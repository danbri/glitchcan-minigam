import { ArrowLeft, Check, ChevronDown, ChevronUp, X } from 'lucide'
import { sceneToSexpr } from './engine/lucid-sexpr.js'
import { sourceNumbers } from './engine/live-model.js'
import { createSexprView } from './sexpr-view.js'
import { scrubNumber } from './scalar-scrub.js'
import { button, div, el } from './node-ui-controls.js'

// A third projection of the current draft. No separate Live session, file or
// revision is opened when going from graph to code and back.
export function nodeSource({ commit, preview, report }) {
  const box = div('ne-source')
  box.hidden = true
  const bar = div('ne-source-nav')
  const back = button('Back to previous location', ArrowLeft, null, null, 'source-back')
  const jump = el('select')
  jump.id = 'node-source-jump'
  jump.setAttribute('aria-label', 'Jump to section, definition or parameter')
  const search = el('input')
  search.type = 'search'
  search.id = 'node-source-search'
  search.placeholder = 'Find in source'
  search.setAttribute('aria-label', search.placeholder)
  const prev = button('Previous match', ChevronUp, () => find(-1))
  const next = button('Next match', ChevronDown, () => find(1))
  bar.append(back, jump, search, prev, next)
  const code = el('pre')
  code.id = 'node-code'
  code.tabIndex = 0
  code.setAttribute('aria-label', 'S-expression draft')
  const entry = div('ne-source-entry')
  const hint = el('span', '', 'Drag a number up or down · Tap to type')
  entry.append(hint)
  box.append(bar, code, entry)
  let last,
    folded = '',
    match = -1
  const view = createSexprView({ code, jump, back, bindNumber })
  function find(direction = 0, scroll = true) {
    const q = search.value.toLowerCase()
    const at = direction ? match + direction : scroll ? 0 : Math.max(0, match)
    match = !q ? -1 : direction < 0 ? folded.lastIndexOf(q, at) : folded.indexOf(q, at)
    if (q && (match < 0 || at < 0)) match = direction < 0 ? folded.lastIndexOf(q) : folded.indexOf(q)
    next.disabled = prev.disabled = match < 0
    search.setAttribute('aria-invalid', String(!!q && match < 0))
    view.mark(match, match + q.length, scroll)
  }
  search.oninput = () => find()
  search.onkeydown = (e) => {
    if (e.key === 'Enter') find(e.shiftKey ? -1 : 1)
  }
  function controls(slot) {
    const { path, pointer, value, min, max, step, parameter } = slot
    const label = path
      .replace(/^\/scene\//, '')
      .replace('/value', '')
      .replace(/\/item\[(\d+)\]/g, '[$1]')
      .split('/')
      .slice(-2)
      .join(' · ')
    return {
      label,
      min,
      max,
      step: step ?? (/(count|octaves|iterations|steps)$/i.test(parameter ?? path) ? 1 : 'any'),
      interval: 90,
      preview(v) {
        preview(pointer, v)
      },
      cancel() {
        preview()
      },
      commit(v) {
        if (v === value || !commit(pointer, v)) preview()
      },
    }
  }
  function bindNumber(token, slot) {
    const drag = controls(slot)
    scrubNumber(token, {
      ...drag,
      literal: true,
      tap() {
        const name = el('span', '', drag.label)
        name.title = slot.path
        const input = el('input')
        input.type = 'number'
        input.step = 'any'
        input.value = slot.value
        input.required = true
        input.setAttribute('aria-label', slot.path)
        if (Number.isFinite(slot.min)) input.min = slot.min
        if (Number.isFinite(slot.max)) input.max = slot.max
        scrubNumber(input, drag)
        const close = () => entry.replaceChildren(hint)
        const accept = () => {
          if (!input.reportValidity()) return
          if (input.valueAsNumber === slot.value || commit(slot.pointer, input.valueAsNumber)) close()
        }
        input.onkeydown = (e) => {
          if (e.key === 'Enter') accept()
          if (e.key === 'Escape') {
            e.preventDefault()
            e.stopPropagation()
            close()
          }
        }
        entry.replaceChildren(
          name,
          input,
          button('Set value', Check, accept),
          button('Cancel value', X, close),
        )
        input.focus({ preventScroll: true })
        input.select()
      },
    })
  }
  function render(doc) {
    if (box.hidden) return
    try {
      const text = sceneToSexpr(doc)
      if (text === last) return
      view.render(text, sourceNumbers(text, doc))
      entry.replaceChildren(hint)
      folded = text.toLowerCase()
      last = text
      find(0, false)
    } catch (e) {
      view.reset()
      entry.replaceChildren(hint)
      report(e)
      last = undefined
    }
  }
  return { box, render, search }
}
