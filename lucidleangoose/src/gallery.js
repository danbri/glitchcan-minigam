// A native dialog keeps the gallery's focus and shortcuts separate from the
// world behind it. Only the scene browser is modal. The inspector and camera
// can both be used while tuning a parameter.
import { Color } from 'three'
import {
  createElement,
  Check,
  CodeXml,
  ChevronDown,
  Download,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide'
import './gallery.css'
import { scrubNumber } from './scalar-scrub.js'
import { sourcePanel } from './source-panel.js'

function node(tag, className = '', text = '') {
  const el = document.createElement(tag)
  el.className = className
  el.textContent = text
  return el
}

const icon = (name) => createElement(name, { 'aria-hidden': true })

function button(label, symbol, action, showText = false) {
  const el = node('button')
  el.type = 'button'
  el.title = label
  el.setAttribute('aria-label', label)
  if (symbol) el.append(icon(symbol))
  if (showText) el.append(label)
  el.onclick = action
  return el
}

function library({ catalog, select, close, image }) {
  const dialog = node('dialog')
  dialog.id = 'lucid-gallery'
  dialog.setAttribute('aria-labelledby', 'lucid-heading')
  const top = node('div', 'lucid-top')
  const heading = node('h2', '', 'Lucid gallery')
  heading.id = 'lucid-heading'
  const count = node('span', 'lucid-count')
  count.setAttribute('role', 'status')
  const exit = button('Close gallery', X, dismiss)
  top.append(heading, count, exit)
  const filters = node('div', 'lucid-filters')
  const search = node('input')
  search.id = 'lucid-search'
  search.type = 'search'
  search.placeholder = 'Search scenes'
  search.setAttribute('aria-label', 'Search scenes')
  const query = node('label')
  query.append(icon(Search), search)
  const group = node('select')
  group.id = 'lucid-category'
  group.setAttribute('aria-label', 'Category')
  group.add(new Option('All categories', ''))
  for (const name of [...new Set(catalog.map((item) => item.category))].sort()) {
    group.add(new Option(name, name))
  }
  const category = node('div', 'lucid-category')
  category.append(group, icon(ChevronDown))
  filters.append(query, category)
  const scroller = node('div', 'lucid-scroll')
  const grid = node('div')
  grid.id = 'lucid-grid'
  const empty = node('div', 'lucid-empty', 'No scenes match these filters.')
  empty.append(
    button(
      'Clear filters',
      null,
      () => {
        search.value = group.value = ''
        filter()
        search.focus()
      },
      true,
    ),
  )
  scroller.append(grid, empty)
  dialog.append(top, filters, scroller)
  document.body.append(dialog)

  const entries = catalog.map((entry) => {
    const card = button(entry.title, null, () => {
      dialog.close()
      select(entry)
    })
    card.dataset.path = entry.path
    card.title = entry.subtitle || entry.title
    const thumb = new Image()
    thumb.alt = ''
    thumb.loading = 'lazy'
    thumb.decoding = 'async'
    thumb.src = image(entry)
    const check = node('span', 'lucid-active')
    check.append(icon(Check))
    card.append(thumb, check, node('strong', '', entry.title), node('span', '', entry.category))
    grid.append(card)
    return {
      entry,
      card,
      terms: [entry.title, entry.path, entry.subtitle, entry.category].join(' ').toLowerCase(),
    }
  })

  function filter() {
    const terms = search.value.toLowerCase().trim().split(/\s+/)
    let visible = 0
    for (const { entry, card, terms: text } of entries) {
      card.hidden =
        (group.value && group.value !== entry.category) || !terms.every((term) => text.includes(term))
      if (!card.hidden) visible++
    }
    empty.hidden = visible > 0
    count.textContent = visible + (visible === 1 ? ' scene' : ' scenes')
    scroller.scrollTop = 0
  }
  search.oninput = group.onchange = filter
  filter()

  function dismiss() {
    dialog.close()
    close()
  }
  dialog.oncancel = (e) => {
    e.preventDefault()
    dismiss()
  }
  dialog.onclick = (e) => {
    if (e.target !== dialog) return
    const rect = dialog.getBoundingClientRect()
    if (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    )
      dismiss()
  }
  dialog.onkeydown = (e) => {
    e.stopPropagation()
    if (e.target === search && e.key === 'Enter') {
      grid.querySelector('button:not([hidden])')?.click()
    } else if (grid.contains(e.target) && e.key.startsWith('Arrow')) {
      e.preventDefault()
      const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length
      const delta = { ArrowDown: columns, ArrowUp: -columns, ArrowLeft: -1, ArrowRight: 1 }[e.key]
      const cards = [...grid.querySelectorAll('button:not([hidden])')]
      cards[cards.indexOf(e.target) + delta]?.focus()
    }
  }

  return {
    open() {
      search.autofocus = !matchMedia('(pointer: coarse)').matches
      dialog.showModal()
    },
    hide: () => dialog.close(),
    isOpen: () => dialog.open,
    mark(current) {
      for (const { entry, card } of entries) {
        if (current?.path === entry.path) card.setAttribute('aria-current', 'true')
        else card.removeAttribute('aria-current')
      }
    },
  }
}

function labelText(key) {
  const text = key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .toLowerCase()
  return text.charAt(0).toUpperCase() + text.slice(1)
}

// The source can declare knobs which it never connects to any node. Include
// named phase drivers, constraints, nested definitions and physics bindings.
function references(doc) {
  const names = new Set()
  function visit(item, keys = false) {
    if (typeof item === 'string') names.add(item)
    if (item && typeof item === 'object') {
      for (const [key, value] of Object.entries(item)) {
        if (keys) names.add(key)
        visit(value, keys)
      }
    }
  }
  visit(doc.root)
  visit(doc.defs)
  visit(doc.rig, true)
  visit(doc.physics, true)
  if (doc.physics?.enabled) {
    names.add('gravity')
    names.add('restitution')
  }
  return names
}

function snapshot(doc, values) {
  const output = structuredClone(doc)
  for (const [name, value] of values) output.params[name].value = value
  return output
}

function save(output, path) {
  const blob = new Blob([JSON.stringify(output, null, 2) + '\n'], { type: 'application/json' })
  const a = node('a')
  a.href = URL.createObjectURL(blob)
  a.download = (path?.split('/').pop() || 'scene.json').replace(/\.json$/i, '') + '-edited.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}

// XYZ edits and color changes affect the scene immediately. Export only
// authorable inputs, never the current simulated positions or derived values.
function parameter(row, name, spec, get, set) {
  const title = spec.label || labelText(name)
  const label = node('span', '', title)
  row.append(label)
  row.dataset.param = name
  row.title = spec.description || name
  function input(type, suffix = '') {
    const el = node('input')
    el.type = type
    el.setAttribute('aria-label', title + suffix)
    if (spec.description) el.setAttribute('aria-description', spec.description)
    return el
  }
  const step = spec.step ?? (/count$|octaves$/i.test(name) ? 1 : 'any')
  function scrubbable(el, submit, increment) {
    scrubNumber(el, {
      step: increment,
      preview: submit,
      commit: submit,
      cancel: submit,
    })
  }
  function numeric(el, submit, component) {
    for (const key of ['min', 'max']) {
      const value = Array.isArray(spec[key]) ? spec[key][component] : spec[key]
      if (Number.isFinite(value)) el[key] = value
    }
    scrubbable(el, submit, step)
    el.step = 'any'
    el.oninput = () => {
      if (el.validity.valid && Number.isFinite(el.valueAsNumber)) submit(el.valueAsNumber)
    }
    el.onchange = () => {
      if (el.validity.rangeUnderflow) submit(+el.min)
      if (el.validity.rangeOverflow) submit(+el.max)
    }
    el.onkeydown = (e) => {
      if (e.key === 'Enter') el.blur()
    }
  }
  if (spec.type === 'color3') {
    const picker = input('color')
    const code = node('span', 'lucid-hex')
    row.append(code, picker)
    picker.oninput = () => set(new Color(picker.value).toArray())
    return () => {
      picker.value = '#' + new Color().fromArray(get()).getHexString()
      code.textContent = picker.value
    }
  }
  if (Array.isArray(spec.value)) {
    const axes = node('div', 'lucid-axes')
    const inputs = ['X', 'Y', 'Z'].map((axis, i) => {
      const el = input('number', ' ' + axis)
      const axisLabel = node('label', '', axis)
      axisLabel.append(el)
      axes.append(axisLabel)
      numeric(
        el,
        (n) => {
          const vector = [...get()]
          vector[i] = n
          set(vector)
        },
        i,
      )
      el.onblur = () => {
        el.value = get()[i]
      }
      return el
    })
    row.append(axes)
    return () =>
      inputs.forEach((el, i) => {
        if (document.activeElement !== el) el.value = get()[i]
      })
  }
  const field = input('number', ' value')
  row.append(field)
  numeric(field, set)
  field.onblur = () => {
    field.value = get()
  }
  const range = input('range')
  if (Number.isFinite(spec.min) && Number.isFinite(spec.max) && spec.min < spec.max) {
    field.min = range.min = spec.min
    field.max = range.max = spec.max
    range.step =
      spec.step ||
      (/count$|octaves$/i.test(name) ? 1 : 10 ** Math.floor(Math.log10((spec.max - spec.min) / 100)))
    range.oninput = () => set(range.valueAsNumber)
    scrubbable(range, set, range.step)
    row.append(range)
  }
  return () => {
    range.value = get()
    if (document.activeElement !== field) field.value = get()
  }
}

export function createGallery(options) {
  const browser = library(options)
  const panel = node('section', 'glass')
  panel.id = 'lucid-editor'
  panel.setAttribute('aria-label', 'Lucid parameters')
  const toggle = button('Parameters', SlidersHorizontal, () => show(panel.hidden), true)
  toggle.id = 'lucid-toggle'
  toggle.setAttribute('aria-controls', panel.id)
  toggle.className = 'glass'
  const heading = node('div', 'lucid-top')
  const exit = button('Close parameters', X, () => show(false))
  const source = sourcePanel({ button, node, applyDocument: options.applyDocument })
  let openFlow
  const inspect = button('Source', CodeXml, null, true)
  inspect.id = 'lucid-source'
  inspect.setAttribute('aria-haspopup', 'dialog')
  inspect.setAttribute('aria-controls', 'lucid-source-dialog')
  heading.append(node('h2', '', 'Parameters'), inspect, exit)
  const fields = node('div', 'lucid-fields')
  const message = node('div', 'lucid-error')
  message.setAttribute('role', 'alert')
  const actions = node('div', 'lucid-actions')
  const reset = button('Reset parameters', RotateCcw, null)
  reset.id = 'lucid-reset'
  reset.append('Reset')
  const download = button('Download JSON', Download, null, true)
  download.id = 'lucid-export'
  actions.append(reset, download)
  panel.append(heading, fields, message, actions)
  document.body.append(toggle, panel)

  function show(on) {
    if (!on && panel.hidden) return
    const restoreFocus = panel.contains(document.activeElement)
    panel.hidden = !on
    toggle.hidden = on
    toggle.setAttribute('aria-expanded', String(on))
    if (on) exit.focus({ preventScroll: true })
    else if (restoreFocus) toggle.focus({ preventScroll: true })
  }
  panel.onkeydown = (e) => {
    e.stopPropagation()
    if (e.key === 'Escape') show(false)
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !browser.isOpen()) show(false)
  })
  document.querySelector('.tools')?.addEventListener('click', (e) => {
    if (e.target.closest('#settings,#layers')) show(false)
  })

  function clear() {
    openFlow = null
    show(false)
    browser.mark(null)
    fields.replaceChildren()
    toggle.hidden = true
    message.textContent = ''
    source.hide()
    reset.onclick = download.onclick = inspect.onclick = null
  }
  clear()

  function edit(doc, state, entry) {
    clear()
    browser.mark(entry)
    toggle.hidden = false
    const values = new Map()
    const updates = []
    function refresh() {
      for (const [key] of values) {
        if (Number.isFinite(state.values[key])) values.set(key, state.values[key])
      }
      updates.forEach((fn) => fn())
    }
    function apply(action) {
      message.textContent = ''
      try {
        action()
        options.onEdit?.()
      } catch (error) {
        message.textContent = error.message
      }
      refresh()
    }
    const linked = references(doc)
    let group
    for (const [name, spec] of Object.entries(doc.params ?? {})) {
      if (typeof spec === 'string' && name.startsWith('_')) {
        group = spec.replace(/=/g, '').trim()
        continue
      }
      const v = spec?.value
      if (!Number.isFinite(v) && !(Array.isArray(v) && v.length === 3 && v.every(Number.isFinite)))
        continue
      if (group) fields.append(node('h3', '', group))
      group = null
      values.set(name, state.params?.[name] ?? v)
      const row = node('div', 'lucid-row')
      fields.append(row)
      updates.push(
        parameter(
          row,
          name,
          spec,
          () => values.get(name),
          (value) =>
            apply(() => {
              state.set(name, value)
              values.set(name, value)
            }),
        ),
      )
      if (!spec.physics && !linked.has(name)) {
        const reason = 'This field is saved in the JSON, but the source scene does not use it.'
        const badge = node('small', 'lucid-unused', 'Unused')
        row.firstChild.append(badge)
        row.title = reason
        for (const input of row.querySelectorAll('input')) input.setAttribute('aria-description', reason)
      }
    }
    if (!values.size) fields.append(node('p', '', 'This scene has no editable parameters.'))
    reset.hidden = !values.size
    reset.onclick = () =>
      apply(() => {
        state.reset()
        for (const [name] of values) values.set(name, doc.params[name].value)
      })
    download.onclick = () => save(snapshot(doc, values), entry?.path)
    inspect.onclick = () => source.open(snapshot(doc, values), entry?.path)
    openFlow = (id) => source.open(snapshot(doc, values), entry?.path, id)
    fields.scrollTop = 0
    refresh()
  }

  return {
    open: browser.open,
    hide: browser.hide,
    isOpen: browser.isOpen,
    edit,
    clear,
    openFlow: (id) => openFlow?.(id),
  }
}
