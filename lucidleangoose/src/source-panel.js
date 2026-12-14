import { ArrowLeft, Copy, Download, RotateCcw, X } from 'lucide'
import { sceneToSexpr, sexprToScene } from './engine/lucid-sexpr.js'
import { sourceNumbers } from './engine/live-model.js'
import { flowPanel } from './flow-panel.js'
import { scrubNumber } from './scalar-scrub.js'
import { createSexprView } from './sexpr-view.js'
import './source-panel.css'

// Keep a single draft across tabs. Parse only after edits, so looking at a
// different representation doesn't silently change the original document.
export function sourcePanel({ applyDocument, button, node }) {
  const dialog = node('dialog')
  dialog.id = 'lucid-source-dialog'
  dialog.setAttribute('aria-labelledby', 'lucid-source-title')
  const header = node('div', 'lc-source-head')
  const heading = node('h2', '', 'Scene source')
  heading.id = 'lucid-source-title'
  const name = node('span')
  const close = button('Close source', X, () => dialog.close())
  header.append(heading, name, close)

  const tabs = node('div', 'lc-source-tabs')
  tabs.setAttribute('role', 'tablist')
  tabs.setAttribute('aria-label', 'Scene representation')
  const frame = node('div', 'lc-source-frame')
  frame.id = 'lucid-source-view'
  frame.setAttribute('role', 'tabpanel')
  const nav = node('div', 'lc-source-nav')
  const back = button('Back to previous location', ArrowLeft, null)
  back.id = 'lucid-source-back'
  const jump = node('select')
  jump.id = 'lucid-source-jump'
  jump.setAttribute('aria-label', 'Jump to section')
  const tip = node('span', '', 'Drag a number up or down · Tap to type')
  const toggle = button('Edit text', null, () => toggleText(), true)
  toggle.id = 'lucid-source-edit'
  nav.append(back, jump, tip, toggle)
  const pre = node('pre')
  pre.id = 'lucid-source-pre'
  pre.tabIndex = 0
  pre.setAttribute('aria-label', 'Interactive S-expression source')
  const view = createSexprView({ code: pre, jump, back, bindNumber })
  const code = node('textarea')
  code.id = 'lucid-code'
  code.wrap = 'off'
  code.spellcheck = false
  code.setAttribute('autocorrect', 'off')
  code.setAttribute('autocapitalize', 'none')
  code.setAttribute('autocomplete', 'off')
  const flow = node('div', 'lc-source-flow')
  frame.append(nav, pre, code, flow)
  const feedback = node('div')
  feedback.id = 'lucid-source-error'
  feedback.setAttribute('role', 'alert')
  code.setAttribute('aria-describedby', feedback.id)
  const actions = node('div', 'lc-source-actions')
  const revert = button('Revert source', RotateCcw, () => edit(original))
  const copy = button('Copy', Copy, copyText, true)
  copy.id = 'lucid-copy'
  const download = button('Download .sexpr', Download, save, true)
  download.id = 'lucid-sexpr-download'
  const apply = button('Apply', null, submit, true)
  apply.id = 'lucid-apply'
  actions.append(revert, copy, download, apply)
  dialog.append(header, tabs, frame, feedback, actions)
  document.body.append(dialog)

  let original,
    draft,
    mode,
    basename,
    numbers,
    busy = false,
    edited = false
  const formats = [
    ['sexpr', 'S-expression'],
    ['json', 'JSON'],
    ['flow', 'Flow'],
  ]
  const choices = formats.map(([key, label], i) => {
    const b = button(label, null, () => switchTo(key), true)
    b.id = 'lucid-' + key + '-tab'
    b.setAttribute('role', 'tab')
    b.setAttribute('aria-controls', frame.id)
    b.onkeydown = (e) => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
      if (!step) return
      e.preventDefault()
      const target = choices[(i + step + choices.length) % choices.length]
      target.focus()
      target.click()
    }
    tabs.append(b)
    return b
  })

  function report(error) {
    feedback.textContent = error?.message ?? ''
    code.setAttribute('aria-invalid', String(!!error))
  }
  function commit() {
    if (!edited) return
    const next = mode === 'json' ? JSON.parse(code.value) : sexprToScene(code.value)
    if (typeof next?.root?.type !== 'string') throw Error('A Lucid scene needs a root node with a type.')
    draft = next
    edited = false
  }
  function render(text, doc) {
    numbers = sourceNumbers(text, doc)
    view.render(text, numbers)
  }
  function bindNumber(el, slot) {
    const { start, end } = numbers[el.dataset.literal]
    const integer = /(?:count|octaves)$/i.test(slot.parameter || slot.pointer)
    scrubNumber(el, {
      literal: true,
      label: slot.parameter || slot.path,
      min: slot.min,
      max: slot.max,
      step: slot.step ?? (integer ? 1 : 'any'),
      tap: () => toggleText({ start, end }),
      commit(value) {
        // Preserve manual layout and comments. Re-index after every replacement
        // because the length of a literal can change all following offsets.
        const text = code.value.slice(0, start) + value + code.value.slice(end)
        try {
          const next = sexprToScene(text)
          render(text, next)
          code.value = text
          draft = next
          revert.disabled = false
          report()
        } catch (error) {
          render(code.value, draft)
          report(error)
        }
      },
    })
  }
  function showText(raw) {
    code.hidden = mode === 'flow' || (mode === 'sexpr' && !raw)
    pre.hidden = mode !== 'sexpr' || raw
    nav.hidden = mode !== 'sexpr'
    jump.hidden = back.hidden = tip.hidden = raw
    const label = raw ? 'Done' : 'Edit text'
    toggle.textContent = toggle.title = label
    toggle.setAttribute('aria-label', label)
  }
  function toggleText(selection) {
    const raw = code.hidden
    const from = raw ? pre : code
    const to = raw ? code : pre
    const { scrollLeft, scrollTop } = from
    if (!raw) {
      try {
        commit()
        render(code.value, draft)
        report()
      } catch (error) {
        report(error)
        return
      }
    }
    showText(raw)
    to.focus({ preventScroll: true })
    if (selection) code.setSelectionRange(selection.start, selection.end)
    // Mobile text input is larger to avoid browser zoom. Keep the same lines
    // visible when switching between the two monospaced representations.
    const ratio =
      parseFloat(getComputedStyle(to).lineHeight) / parseFloat(getComputedStyle(from).lineHeight)
    to.scrollTo(scrollLeft * ratio, scrollTop * ratio)
  }
  function switchTo(key, force = false, nodeId) {
    if (mode === key && !force) return
    try {
      commit()
      if (key === 'flow') flow.replaceChildren(flowPanel(draft, nodeId))
      else {
        const text = key === 'sexpr' ? sceneToSexpr(draft) : JSON.stringify(draft, null, 2)
        if (key === 'sexpr') {
          view.reset()
          render(text, draft)
        }
        code.value = text
        code.scrollTop = code.scrollLeft = 0
        code.setSelectionRange(0, 0)
      }
      mode = key
      showText(false)
      copy.hidden = key === 'flow'
      flow.hidden = key !== 'flow'
      pre.scrollTop = pre.scrollLeft = 0
      for (const [i, el] of choices.entries()) {
        const selected = key === formats[i][0]
        el.setAttribute('aria-selected', String(selected))
        el.tabIndex = selected ? 0 : -1
        if (selected) {
          frame.setAttribute('aria-labelledby', el.id)
          code.setAttribute('aria-label', formats[i][1] + ' source')
        }
      }
      report()
    } catch (error) {
      report(error)
    }
  }
  function edit(doc) {
    draft = doc
    edited = false
    revert.disabled = true
    switchTo(mode || 'sexpr', true)
  }
  async function copyText() {
    try {
      await navigator.clipboard.writeText(code.value)
    } catch {
      const interactive = code.hidden
      if (interactive) toggleText()
      code.focus()
      code.select()
      if (!document.execCommand('copy')) {
        report(Error('Text selected. Use your device’s copy command.'))
        return
      }
      if (interactive) toggleText()
    }
    copy.lastChild.textContent = 'Copied'
    setTimeout(() => (copy.lastChild.textContent = 'Copy'), 1500)
  }
  function save() {
    try {
      commit()
      const text = mode === 'sexpr' ? code.value : sceneToSexpr(draft)
      const link = node('a')
      link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
      link.download = basename + '.sexpr'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
      report()
    } catch (error) {
      report(error)
    }
  }
  async function submit() {
    if (busy) return
    try {
      commit()
      report()
      setBusy(true)
      await applyDocument(draft, basename + '.json')
      dialog.close()
    } catch (error) {
      report(error)
    } finally {
      setBusy(false)
    }
  }
  function setBusy(value) {
    busy = value
    frame.inert = tabs.inert = actions.inert = close.disabled = value
    apply.textContent = value ? 'Applying…' : 'Apply'
  }
  code.oninput = () => {
    report()
    edited = true
    revert.disabled = false
  }
  dialog.oncancel = (e) => {
    if (busy) e.preventDefault()
  }
  dialog.onkeydown = (e) => {
    e.stopPropagation()
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      submit()
    }
  }
  return {
    open(doc, path, nodeId) {
      original = doc
      name.textContent = doc.title || path || ''
      basename = (path?.split('/').pop() || 'scene').replace(/\.(json|sexpr)$/i, '') + '-edited'
      mode = null
      edit(doc)
      if (!mode) switchTo('json')
      if (nodeId !== undefined) switchTo('flow', false, nodeId)
      dialog.showModal()
      choices.find((el) => el.tabIndex === 0)?.focus()
    },
    hide() {
      if (!busy) dialog.close()
    },
  }
}
