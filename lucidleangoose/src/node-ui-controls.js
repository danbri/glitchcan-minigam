import { allFinishes } from './engine/field-program.js'
import { createElement } from 'lucide'
import { scrubNumber } from './scalar-scrub.js'

export function el(tag, cls, text) {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  if (text != null) e.textContent = text
  return e
}
export const div = (cls, text) => el('div', cls, text)
export const icon = (glyph) => createElement(glyph, { 'aria-hidden': true })
export function button(title, glyph, click, label, id) {
  const b = el('button')
  b.type = 'button'
  b.title = title
  b.setAttribute('aria-label', title)
  if (id) b.id = 'node-' + id
  if (glyph) b.append(icon(glyph))
  if (label) b.append(el('span', '', label))
  b.onclick = click
  return b
}

export const colors = {
  field: '#80ead4',
  scalar: '#c2acff',
  vector: '#76bfef',
  color: '#ffb178',
  boolean: '#f595bc',
  text: '#f1d486',
}
export const cap = (str) => str[0]?.toUpperCase() + str.slice(1)
const display = (value) =>
  Array.isArray(value)
    ? value.join(', ')
    : typeof value === 'object'
      ? JSON.stringify(value)
      : String(value ?? '')

export function parameterStep(node) {
  if (node.data.step > 0) return node.data.step
  if (node.data.units === 'count' || /(?:count|octaves)$/i.test(node.name)) return 1
  return 'any'
}

/** A number for a narrow field: at most 4 digits, and 3 where 4 do not fit. */
export function short(x) {
  if (!Number.isFinite(x)) return x
  const four = Number(x.toPrecision(4))
  return String(four).length > 6 && Math.abs(four) < 1000 ? Number(x.toPrecision(3)) : Math.abs(x) >= 1000 ? Math.round(x) : four
}
export function valueEditor(node, port, commit, preview, name = node.name + ' · ' + port.name) {
  const box = div('ne-values')
  const { value, type } = port
  if (!port.editable) {
    const text = display(value)
    box.textContent = text
    box.title = text
    return box
  }
  function input(kind, suffix = '') {
    const control = el('input')
    control.type = kind
    control.setAttribute('aria-label', name + suffix)
    control.title = name + suffix
    control.onkeydown = (e) => {
      if (e.key === 'Enter') control.blur()
      if (e.key === 'Escape') {
        e.preventDefault()
        sync()
        control.blur()
      }
    }
    box.append(control)
    return control
  }
  let saved = value,
    data = node.data
  function change(next) {
    if (commit(next)) saved = next
    else preview()
    sync()
  }
  let sync
  if (type === 'boolean') {
    const check = input('checkbox')
    check.onchange = () => change(check.checked)
    sync = () => (check.checked = Boolean(saved))
  } else if (port.name === 'material.finish' || (node.op === 'mirror' && port.name === 'axis')) {
    const select = el('select')
    select.setAttribute('aria-label', name)
    const options =
      port.name === 'material.finish' ? [...allFinishes] : ['x', 'y', 'z', 'xy', 'xz', 'yz', 'xyz']
    if (!options.includes(saved)) options.unshift(saved)
    for (const option of options) select.append(el('option', '', option))
    select.onchange = () => change(select.value)
    box.append(select)
    sync = () => (select.value = saved)
  } else if (type === 'text') {
    const text = input('text')
    text.onchange = () => change(text.value)
    sync = () => (text.value = saved ?? '')
  } else {
    const vector = Array.isArray(value)
    const picker = type === 'color' && vector && value.length === 3 ? input('color') : null
    const parameter = node.kind === 'Parameter' && port.name === 'value'
    const integer = ['count', 'octaves'].includes(port.name)
    if (picker)
      picker.onchange = () =>
        change([1, 3, 5].map((i) => parseInt(picker.value.slice(i, i + 2), 16) / 255))
    const whole = (i) => (vector ? saved[i] : saved)
    const controls = (vector ? value : [value]).map((v, i) => {
      const suffix = vector ? ' ' + ((type === 'color' ? 'RGBA' : 'XYZW')[i] ?? String(i + 1)) : ''
      const number = input('number', suffix)
      number.step = 'any'
      // short in the field, the whole number while a person edits it
      number.addEventListener('focus', () => {
        if (Number(number.value) !== short(whole(i))) return
        number.value = whole(i) ?? ''
        number.select()
      })
      number.addEventListener('blur', () => {
        if (Number(number.value) === whole(i)) number.value = short(whole(i))
      })
      function withComponent(x) {
        if (!vector) return x
        const next = saved.slice()
        next[i] = x
        return next
      }
      number.onchange = () =>
        Number.isFinite(number.valueAsNumber) ? change(withComponent(number.valueAsNumber)) : sync()
      scrubNumber(number, {
        value: () => whole(i),
        min: integer ? 1 : undefined,
        step: parameter ? parameterStep(node) : integer ? 1 : 'any',
        interval: 90,
        preview: (x) => preview(withComponent(x)),
        commit: (x) => change(withComponent(x)),
        cancel() {
          sync()
          preview()
        },
      })
      // Native step="any" preserves arbitrary precision but has no arrows.
      number.addEventListener('keydown', (e) => {
        if (!['ArrowUp', 'ArrowDown'].includes(e.key)) return
        e.preventDefault()
        const delta = (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 1 : e.altKey ? 0.01 : 0.1)
        number.value = Number((Number(number.value) + delta).toFixed(8))
        number.onchange()
      })
      return number
    })
    sync = () => {
      controls.forEach((c, i) => {
        c.value = (c === document.activeElement ? whole(i) : short(whole(i))) ?? ''
        // Only the value follows authored limits. Min and max are themselves editable.
        if (parameter)
          for (const key of ['min', 'max']) {
            const bound = Array.isArray(data[key]) ? data[key][i] : data[key]
            c[key] = Number.isFinite(bound) ? bound : ''
          }
      })
      if (picker)
        picker.value =
          '#' +
          saved
            .map((x) =>
              Math.round(Math.min(1, Math.max(0, x)) * 255)
                .toString(16)
                .padStart(2, '0'),
            )
            .join('')
    }
  }
  box.updateValue = (v, latest = data) => {
    data = latest
    saved = v
    sync()
  }
  sync()
  return box
}
