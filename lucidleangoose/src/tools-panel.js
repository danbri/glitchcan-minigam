// The Tools panel (development): every world tool of lucidGoose.tools, with its
// description and a form built from its inputSchema; Run calls it as the person
// (webmcp-world.js call()), the result shows as JSON to read and copy, and the
// last calls can be run again or edited. In place of the browser console on a
// phone. Opened by a long press on the clock button, or the Tools button of the
// Time and place sheet with ?dev. docs/controls-20261215.md.
import { createElement, Play, X } from 'lucide'
import { scrubNumber } from './scalar-scrub.js'
import { callText, formFields, formValues, readForm } from './tool-form.js'

const HISTORY_KEY = 'lucidGoose.toolHistory'
const HISTORY_MAX = 20

function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue
    if (k === 'text') e.textContent = v
    else e.setAttribute(k, v === true ? '' : v)
  }
  e.append(...children.filter((c) => c != null))
  return e
}
const message = (e) => String(e?.message || e)

function loadHistory() {
  try {
    const h = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]')
    return Array.isArray(h) ? h.slice(0, HISTORY_MAX) : []
  } catch {
    return []
  }
}
function saveHistory(h) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(h.slice(0, HISTORY_MAX)))
  } catch {}
}

/** One form control for a field (formFields), with its label and description. */
export function fieldControl(f, value = '') {
  const id = 'tool-arg-' + f.name
  let input
  if (f.kind === 'enum' || f.kind === 'boolean') {
    input = el('select', { id })
    const options = f.kind === 'boolean' ? ['true', 'false'] : f.options
    input.append(el('option', { value: '', text: f.required ? 'Choose' : '(not set)' }))
    for (const o of options) input.append(el('option', { value: o, text: o }))
    input.value = value
  } else if (f.kind === 'json') {
    input = el('textarea', { id, rows: '2', spellcheck: 'false', placeholder: f.placeholder, autocapitalize: 'off' })
    input.value = value
  } else {
    const number = f.kind === 'number' || f.kind === 'integer'
    input = el('input', {
      id,
      type: number ? 'number' : 'text',
      ...(number ? { step: f.kind === 'integer' ? '1' : 'any', min: f.min, max: f.max } : {}),
      inputmode: number ? (f.kind === 'integer' && !(f.min < 0) ? 'numeric' : 'decimal') : 'text',
      autocomplete: 'off',
      autocapitalize: 'off',
      spellcheck: 'false',
      placeholder: number && (f.min != null || f.max != null) ? (f.min ?? '') + ' to ' + (f.max ?? '') : '',
    })
    input.value = value
  }
  input.name = f.name
  if (f.required) input.setAttribute('aria-required', 'true')
  // Numbers take typing or a drag up and down, as the node editor's Value, Min and Max (scalar-scrub.js).
  // A field with no value starts the drag from 0 (or its minimum).
  if (f.kind === 'number' || f.kind === 'integer') {
    input.addEventListener('pointerdown', () => {
      if (input.value === '') input.value = String(Math.max(f.min ?? 0, Math.min(f.max ?? 0, 0)))
    }, true)
    scrubNumber(input, { label: f.name, ...(f.kind === 'integer' ? { step: 1 } : {}), ...(Math.abs((f.max ?? 0) - (f.min ?? 0)) > 1e5 ? { span: 100 } : {}) })
  }
  const descId = id + '-desc'
  if (f.description) input.setAttribute('aria-describedby', descId)
  return el(
    'div',
    { class: 'tool-field' + (f.kind === 'json' ? ' wide' : '') },
    el('label', { for: id }, el('code', { text: f.name }), f.required ? el('span', { class: 'req', text: ' required' }) : null, el('small', { text: ' ' + f.kind })),
    input,
    f.description ? el('p', { id: descId, class: 'tool-desc', text: f.description }) : null,
  )
}

/**
 * Mount the panel. tools() gives the world tools (lucidGoose.tools); titanTools()
 * Drift City's own tool list when it is open (their names get the titan_ prefix).
 */
export function toolsPanel({ tools, titanTools = () => null }) {
  const close = el('button', { type: 'button', class: 'tp-icon', 'aria-label': 'Close tools', title: 'Close' })
  close.append(createElement(X, { 'aria-hidden': 'true' }))
  // Run sits in the bar, where the node editor has Apply, so it stays in reach while the form scrolls.
  const barRun = el('button', { type: 'button', class: 'tp-apply', 'aria-label': 'Run the tool' })
  barRun.append(createElement(Play, { 'aria-hidden': 'true' }), el('span', { text: 'Run' }))
  const select = el('select', { id: 'tool-name', 'aria-label': 'Tool' })
  const desc = el('p', { class: 'tool-about' })
  const fields = el('div', { class: 'tool-fields' })
  const runBtn = el('button', { type: 'submit', class: 'tool-run', text: 'Run' })
  barRun.onclick = () => form.requestSubmit()
  const codeBtn = el('button', { type: 'button', text: 'Copy as code' })
  const toolName = el('span', { class: 'tool-card-name' })
  const form = el('form', { class: 'tool-form tp-card', 'aria-label': 'Arguments' }, el('div', { class: 'tp-card-head' }, toolName, el('small', { class: 'tool-kind' })), fields, el('div', { class: 'tool-actions' }, runBtn, codeBtn))
  const resultHead = el('h3', { id: 'tool-result-title', text: 'Result' })
  const result = el('pre', { class: 'tool-result', tabindex: '0', 'aria-labelledby': 'tool-result-title' })
  const copyBtn = el('button', { type: 'button', text: 'Copy result' })
  const resultBox = el('section', { class: 'tool-result-box', hidden: true }, el('div', { class: 'tool-row' }, resultHead, copyBtn), result)
  const historyList = el('ol', { class: 'tool-history' })
  const historyBox = el('section', {}, el('h3', { text: 'Recent calls' }), historyList)
  const live = el('p', { class: 'tp-status', role: 'status', 'aria-live': 'polite' })
  const dialog = el(
    'dialog',
    { id: 'tools-panel', class: 'tp-sheet tools-sheet', 'aria-labelledby': 'tools-title' },
    el('div', { class: 'tp-bar' }, el('h2', { id: 'tools-title', text: 'Tools' }), barRun, close),
    el('div', { class: 'tool-body' }, el('label', { class: 'tool-pick' }, el('span', { text: 'Tool' }), select), desc, form, live, resultBox, historyBox),
  )
  document.body.append(dialog)

  let list = []
  let current = null
  let currentFields = []
  let history = loadHistory()
  let returnTo = null

  function allTools() {
    const own = tools()?.tools ?? []
    const titan = (titanTools() ?? []).map((t) => ({ ...t, name: 'titan_' + t.name, readOnly: !!t.readOnly }))
    return [...own, ...titan]
  }
  function drawList(keep) {
    list = allTools()
    const groups = [
      ['Look (read only)', list.filter((t) => t.readOnly)],
      ['Change', list.filter((t) => !t.readOnly)],
    ]
    select.replaceChildren(
      ...groups
        .filter(([, l]) => l.length)
        .map(([label, l]) => el('optgroup', { label }, ...l.map((t) => el('option', { value: t.name, text: t.name })))),
    )
    if (keep && list.some((t) => t.name === keep)) select.value = keep
    choose(select.value)
  }
  function choose(name, values) {
    current = list.find((t) => t.name === name) ?? null
    desc.textContent = current?.description ?? ''
    toolName.textContent = current?.name ?? ''
    form.querySelector('.tool-kind').textContent = current ? (current.readOnly ? 'Look' : 'Change') : ''
    currentFields = formFields(current?.inputSchema)
    const raw = values ? formValues(currentFields, values) : {}
    fields.replaceChildren(
      ...currentFields.map((f) => fieldControl(f, raw[f.name] ?? '')),
      ...(currentFields.length ? [] : [el('p', { class: 'tool-desc', text: 'No arguments.' })]),
    )
  }
  select.onchange = () => choose(select.value)
  function raw() {
    const out = {}
    for (const f of currentFields) out[f.name] = form.elements[f.name]?.value ?? ''
    return out
  }
  function show(text, bad = false) {
    resultBox.hidden = false
    result.textContent = text
    result.classList.toggle('bad', bad)
  }
  async function run(name, args) {
    live.textContent = 'Running ' + name + '…'
    runBtn.disabled = barRun.disabled = true
    const entry = { name, args, at: new Date().toISOString().slice(11, 19), ok: true }
    try {
      const r = await tools().call(name, args)
      show(JSON.stringify(r ?? null, null, 2))
      live.textContent = name + ': done'
    } catch (e) {
      entry.ok = false
      show(message(e), true)
      live.textContent = name + ': refused'
    } finally {
      runBtn.disabled = barRun.disabled = false
      resultBox.scrollIntoView({ block: 'nearest' })
    }
    history = [entry, ...history.filter((h) => !(h.name === name && JSON.stringify(h.args) === JSON.stringify(args)))].slice(0, HISTORY_MAX)
    saveHistory(history)
    drawHistory()
  }
  form.onsubmit = (e) => {
    e.preventDefault()
    if (!current) return
    const { args, errors } = readForm(currentFields, raw())
    if (errors.length) {
      show(errors.join('\n'), true)
      live.textContent = 'Check the arguments'
      return
    }
    run(current.name, args)
  }
  codeBtn.onclick = () => {
    const { args } = readForm(currentFields, raw())
    copy(callText(current?.name ?? '', args), 'Call copied')
  }
  copyBtn.onclick = () => copy(result.textContent, 'Result copied')
  async function copy(text, done) {
    try {
      await navigator.clipboard.writeText(text)
      live.textContent = done
    } catch {
      const sel = getSelection()
      const range = document.createRange()
      range.selectNodeContents(result)
      sel.removeAllRanges()
      sel.addRange(range)
      live.textContent = 'Select and copy'
    }
  }
  function drawHistory() {
    historyList.replaceChildren(
      ...history.map((h) => {
        const again = el('button', { type: 'button', text: 'Run again', 'aria-label': 'Run ' + h.name + ' again' })
        again.onclick = () => run(h.name, h.args)
        const edit = el('button', { type: 'button', text: 'Edit', 'aria-label': 'Edit ' + h.name })
        edit.onclick = () => {
          if (!list.some((t) => t.name === h.name)) {
            live.textContent = h.name + ' is not available in this world'
            return
          }
          select.value = h.name
          choose(h.name, h.args)
          select.focus()
        }
        return el(
          'li',
          { class: h.ok ? '' : 'bad' },
          el('div', { class: 'tool-call' }, el('code', { text: h.name }), el('small', { text: h.at + (h.ok ? '' : ' · refused') }), el('code', { class: 'tool-args', text: JSON.stringify(h.args) })),
          el('div', { class: 'tool-row' }, again, edit),
        )
      }),
    )
    if (!history.length) historyList.replaceChildren(el('li', { class: 'tool-desc', text: 'No calls yet.' }))
  }

  function open(from) {
    returnTo = from ?? document.activeElement
    drawList(select.value)
    drawHistory()
    if (!dialog.open) dialog.showModal()
    select.focus()
  }
  close.onclick = () => dialog.close()
  // A click on the backdrop closes, only when the press also began there (not the release of the long press that opened it).
  let downOnBackdrop = false
  dialog.addEventListener('pointerdown', (e) => (downOnBackdrop = e.target === dialog))
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog && downOnBackdrop) dialog.close()
    downOnBackdrop = false
  })
  dialog.addEventListener('close', () => returnTo?.focus?.())
  return { open, close: () => dialog.close(), dialog, run }
}
