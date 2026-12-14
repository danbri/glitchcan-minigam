import {
  createElement,
  Undo2,
  Redo2,
  X,
  Copy,
  Download,
  Search,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
} from 'lucide'
import { scrubNumber } from './scalar-scrub.js'
import { createSexprView } from './sexpr-view.js'
import './live-panel.css'

const pageSize = 24
const paramPath = '/scene/params/*/value'
const icon = (shape) => createElement(shape, { 'aria-hidden': true })

function element(tag, cls, content) {
  const el = document.createElement(tag)
  el.className = cls
  if (content != null) el.textContent = content
  return el
}

function action(shape, title, click) {
  const button = element('button', 'lv-icon')
  button.type = 'button'
  button.title = title
  button.setAttribute('aria-label', title)
  button.append(icon(shape))
  button.onclick = click
  return button
}

function slotName(path) {
  const parts = path.replace(/\/value(?:\/item(\[\d+\]))?$/, '$1').split('/')
  const name = parts.pop()
  return (/^item\[\d+\]$/.test(name) ? parts.pop() + ' ' + name : name)
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
}

// The panel and browser tools share a single versioned edit session. Every
// input is bound to the revision that supplied it, even when another client edits the model.
export function livePanel(api, webmcp) {
  const panel = element('aside', 'glass')
  panel.id = 'live-panel'
  panel.hidden = true
  panel.setAttribute('aria-label', 'Live edit')
  panel.innerHTML = `
    <div class="lv-head">
      <h2>Live edit <span id="live-revision"></span></h2>
      <div class="lv-actions"></div>
    </div>
    <div class="lv-meta">
      <strong id="live-name"></strong>
      <button id="live-webmcp" aria-expanded="false" aria-controls="live-info"></button>
    </div>
    <p id="live-info" hidden></p>
    <div class="lv-tabs">
      <button id="live-values">Slots</button>
      <button id="live-source">S-expression</button>
      <div class="lv-actions"></div>
    </div>
    <div class="lv-tools">
      <div class="lv-find">
        <input id="live-search" type="search" autocomplete="off" autocapitalize="none" spellcheck="false" />
      </div>
      <select id="live-jump" aria-label="Jump to section, definition or parameter" hidden></select>
      <button id="live-params" title="Show only named scalar parameters">Params</button>
    </div>
    <div id="live-slots" class="lv-scroll"></div>
    <pre id="live-code" class="lv-scroll" tabindex="0" aria-label="S-expression source" hidden></pre>
    <div class="lv-pages">
      <span id="live-count"></span>
      <span class="lv-gesture">↕ Drag numbers</span>
    </div>
    <div id="live-empty" hidden>
      <p>This view has no editable Lucid model.</p>
      <button>Open Squibb</button>
    </div>
    <div id="live-status" role="status" hidden></div>`
  document.body.append(panel)

  const get = (s) => panel.querySelector(s)
  const modelName = get('#live-name'),
    rev = get('#live-revision')
  const tools = get('.lv-tools'),
    tabs = get('.lv-tabs'),
    pages = get('.lv-pages')
  const search = get('#live-search'),
    params = get('#live-params')
  const slots = get('#live-slots'),
    code = get('#live-code')
  const status = get('#live-status'),
    count = get('#live-count')
  const empty = get('#live-empty'),
    info = get('#live-info'),
    connection = get('#live-webmcp')
  const valuesTab = get('#live-values'),
    sourceTab = get('#live-source')
  const undo = action(Undo2, 'Undo edit', () => write('/undo'))
  const redo = action(Redo2, 'Redo edit', () => write('/redo'))
  const exit = action(X, 'Close live edit', close)
  undo.id = 'live-undo'
  redo.id = 'live-redo'
  exit.id = 'live-close'
  get('.lv-head .lv-actions').append(undo, redo, exit)
  const copySource = action(Copy, 'Copy S-expression', () => exportText(true))
  const download = action(Download, 'Download .sexpr', () => exportText(false))
  copySource.id = 'live-copy-source'
  download.id = 'live-download'
  get('.lv-tabs .lv-actions').append(copySource, download)
  get('.lv-find').prepend(icon(Search))
  const prev = action(ChevronLeft, 'Previous page', () => move(-1))
  const next = action(ChevronRight, 'Next page', () => move(1))
  pages.append(prev, next)
  const jump = get('#live-jump')
  const back = action(ChevronLeft, 'Back to previous location')
  back.id = 'live-back'
  back.hidden = true
  jump.before(back)
  const view = createSexprView({
    code,
    jump,
    back,
    bindNumber(el, slot) {
      enableScrub(el, slot, sourceRevision, true)
    },
  })
  let sourceRevision, startInCode
  const queries = ['', '']
  let unsubscribe,
    model,
    showCode = false,
    filtered = true,
    offset = 0,
    requestId = 0
  let source = '',
    folded = '',
    match = -1,
    toast,
    delay,
    activeScrub,
    writing = false

  function notify(message = '', error = false) {
    clearTimeout(toast)
    status.hidden = !message
    status.textContent = message
    status.classList.toggle('lv-error', error)
    if (message && !error) toast = setTimeout(() => notify(), 2400)
  }

  async function copy(text, label) {
    try {
      await navigator.clipboard.writeText(text)
      notify(label + ' copied')
    } catch {
      // Some embedded browsers deny asynchronous clipboard access.
      const field = element('textarea', 'lv-clipboard')
      field.readOnly = true
      field.value = text
      panel.append(field)
      field.select()
      try {
        if (!document.execCommand('copy')) throw Error()
        notify(label + ' copied')
      } catch {
        notify('Clipboard unavailable. Select the text to copy it manually.', true)
      } finally {
        field.remove()
      }
    }
  }

  async function exportText(toClipboard) {
    try {
      const { source } = await api.request('GET', '/source', { limit: 2097152 })
      if (toClipboard) return copy(source, 'S-expression')
      const link = document.createElement('a')
      link.download = (model.name || 'model').replace(/[^a-z0-9_-]/gi, '-') + '.sexpr'
      link.href = URL.createObjectURL(new Blob([source], { type: 'text/plain;charset=utf-8' }))
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    } catch (e) {
      notify(e.message, true)
    }
  }

  async function write(route, data = {}) {
    if (writing) return
    writing = true
    try {
      await api.request(route === '/slot' ? 'PUT' : 'POST', route, { revision: model.revision, ...data })
      notify(
        route === '/slot'
          ? 'Saved ' + slotName(data.path)
          : route === '/undo'
            ? 'Edit undone'
            : route === '/redo'
              ? 'Edit restored'
              : 'Model opened',
      )
    } catch (e) {
      notify(e.message, true)
    } finally {
      writing = false
    }
  }

  function enableScrub(input, slot, revision, literal = false) {
    const { path, value, parameter, step } = slot
    const label = slotName(path)
    let drag
    function start() {
      if (!drag) activeScrub = drag = api.beginScrub(path, revision)
      return drag
    }
    function finish() {
      if (activeScrub === drag) activeScrub = undefined
      drag = undefined
      input.removeAttribute('aria-invalid')
      if (!literal) input.oninput()
    }
    scrubNumber(input, {
      literal,
      min: slot.min,
      max: slot.max,
      tap() {
        queries[0] = path
        display(false)
      },
      label,
      interval: 90,
      step: step ?? (/(count|octaves|iterations|steps)$/i.test(parameter ?? path) ? 1 : undefined),
      preview(next) {
        if (!input.isConnected) return
        try {
          start().preview(next)
          input.removeAttribute('aria-invalid')
        } catch {
          // Leave the last valid frame in place. Wait until release to display
          // errors so the status bar cannot move a row out from under a finger.
          input.setAttribute('aria-invalid', 'true')
        }
      },
      commit(next) {
        if (!input.isConnected) return
        writing = true
        try {
          const transaction = start()
          activeScrub = undefined
          transaction.commit(next)
          if (next !== value) notify('Saved ' + label)
        } catch (error) {
          if (!literal) input.value = String(value)
          notify(error.message, true)
        } finally {
          writing = false
          finish()
        }
      },
      cancel() {
        drag?.cancel()
        finish()
      },
    })
  }

  function row(slot, revision) {
    const { path, type, value, min, max, description, driven } = slot
    const form = element('form', 'lv-row')
    const title = element('span', 'lv-property')
    title.append(element('strong', '', slotName(path)), element('code', '', path))
    title.title = path
    const copyPath = action(Copy, 'Copy XPath ' + path, () => copy(path, 'XPath'))
    const input = element(
      type === 'boolean' ? 'select' : type === 'string' ? 'textarea' : 'input',
      'lv-value',
    )
    input.setAttribute('aria-label', path)
    input.spellcheck = false
    if (type === 'number') {
      input.type = 'number'
      input.step = 'any'
      input.required = true
      input.readOnly = slot.pointer === '/fieldVersion' || slot.pointer === '/meridianLayout/version'
      if (Number.isFinite(min)) input.min = min
      if (Number.isFinite(max)) input.max = max
    } else if (type === 'boolean') {
      input.add(new Option('true', 'true'))
      input.add(new Option('false', 'false'))
    } else if (type === 'null') input.readOnly = true
    else input.rows = 1
    input.value = type === 'null' ? 'nil' : String(value)
    const save = action(Check, 'Apply ' + path, null)
    save.type = 'submit'
    save.classList.add('lv-save')
    save.hidden = true
    const note = [
      driven ? 'Live input overrides this preview.' : '',
      description,
      Number.isFinite(min) && Number.isFinite(max) ? min + ' to ' + max : '',
    ]
      .filter(Boolean)
      .join(' ')
    form.append(title, input, copyPath, save)
    if (note) form.append(element('small', '', note))
    title.onclick = () => input.focus()
    input.oninput = () => {
      copyPath.hidden = input.value !== String(value)
      save.hidden = !copyPath.hidden
    }
    if (type === 'number' && !input.readOnly) enableScrub(input, slot, revision)
    input.onkeydown = (e) => {
      if (e.key === 'Enter' && type === 'string' && !e.shiftKey) {
        e.preventDefault()
        form.requestSubmit()
      }
    }
    form.onsubmit = (e) => {
      e.preventDefault()
      if (save.hidden || type === 'null') return
      const val =
        type === 'number'
          ? input.valueAsNumber
          : type === 'boolean'
            ? input.value === 'true'
            : input.value
      write('/slot', { path, value: val, revision })
    }
    return form
  }

  // Highlight one match at a time without replacing interactive tokens.
  function findText(direction = 0, scroll = true) {
    const query = search.value.toLowerCase()
    const start = direction === 0 ? (scroll ? 0 : Math.max(0, match)) : match + direction
    match = !query ? -1 : direction < 0 ? folded.lastIndexOf(query, start) : folded.indexOf(query, start)
    if (query && (direction || !scroll) && (start < 0 || match < 0))
      match = direction < 0 ? folded.lastIndexOf(query) : folded.indexOf(query)
    prev.disabled = next.disabled = match < 0
    view.mark(match, match + query.length, scroll)
    count.textContent =
      match < 0
        ? query
          ? 'No matches'
          : source.split('\n').length.toLocaleString() + ' lines'
        : 'Line ' + source.slice(0, match).split('\n').length.toLocaleString()
  }

  async function refresh(reset = false) {
    activeScrub?.cancel()
    activeScrub = undefined
    const token = ++requestId
    clearTimeout(delay)
    if (!model?.editable || panel.hidden) return
    notify()
    if (reset) {
      offset = 0
      slots.scrollTop = code.scrollTop = code.scrollLeft = 0
    }
    const query = search.value.trim()
    const showingParams = filtered && !query
    params.setAttribute('aria-pressed', String(showingParams))
    try {
      if (showCode) {
        const data = await api.request('GET', '/source', { limit: 2097152 })
        if (token !== requestId) return
        source = data.source
        sourceRevision = data.revision
        folded = source.toLowerCase()
        view.render(source, api.sourceNumbers())
        findText(0, reset)
        return
      }
      const filter = query.startsWith('/')
        ? { xpath: query }
        : query
          ? { search: query }
          : showingParams
            ? { xpath: paramPath }
            : {}
      const {
        revision,
        slots: results,
        total,
      } = await api.request('GET', '/slots', { ...filter, offset, limit: pageSize })
      if (token !== requestId) return
      if (!total && showingParams) {
        filtered = false
        return refresh(true)
      }
      if (offset >= total && offset) return refresh(true)
      // Values overridden by the live pose are useful in a standalone
      // preview. Prefer controls with a visible effect on the actor here.
      if (showingParams) results.sort((a, b) => Number(!!a.driven) - Number(!!b.driven))
      slots.replaceChildren(...results.map((slot) => row(slot, revision)))
      if (!total)
        slots.append(element('p', 'lv-message', 'No slots found. Try a name or an XPath like //r.'))
      count.textContent =
        total > pageSize
          ? offset + 1 + '–' + (offset + results.length) + ' of ' + total.toLocaleString()
          : total + ' slot' + (total === 1 ? '' : 's')
      prev.disabled = offset === 0
      next.disabled = offset + results.length >= total
    } catch (e) {
      if (token !== requestId) return
      slots.replaceChildren()
      code.textContent = count.textContent = ''
      prev.disabled = next.disabled = true
      notify(e.message, true)
    }
  }

  function move(direction) {
    if (showCode) return findText(direction)
    offset = Math.max(0, offset + direction * pageSize)
    slots.scrollTop = 0
    refresh()
  }

  function display(asCode, reset = true) {
    const fromSource = showCode && !asCode
    showCode = asCode
    panel.classList.toggle('lv-source', asCode)
    back.hidden = jump.hidden = !asCode
    valuesTab.setAttribute('aria-pressed', String(!asCode))
    sourceTab.setAttribute('aria-pressed', String(asCode))
    slots.hidden = params.hidden = asCode || !model.editable
    code.hidden = !asCode || !model.editable
    search.placeholder = asCode ? 'Find in S-expression' : 'Search or XPath'
    search.setAttribute('aria-label', search.placeholder)
    search.value = queries[Number(asCode)]
    for (const [button, label] of [
      [prev, 'Previous'],
      [next, 'Next'],
    ]) {
      button.title = label + (asCode ? ' match' : ' page')
      button.setAttribute('aria-label', button.title)
    }
    if (fromSource && reset) {
      slots.scrollTop = 0
      offset = 0
      refresh()
    } else refresh(reset)
  }
  function update(current) {
    if (panel.hidden) return
    const switched = current.id !== model?.id || !model
    model = current
    rev.textContent = 'r' + model.revision
    modelName.textContent = model.name
    undo.disabled = !model.canUndo
    redo.disabled = !model.canRedo
    tabs.hidden = tools.hidden = pages.hidden = !model.editable
    empty.hidden = model.editable
    if (switched) {
      view.reset()
      filtered = true
      queries.fill('')
    }
    display(switched ? startInCode : showCode, switched)
    startInCode = false
    if (!switched && !writing) notify('Updated to revision ' + model.revision)
  }

  valuesTab.onclick = () => display(false)
  sourceTab.onclick = () => display(true, !source)
  search.oninput = () => {
    queries[Number(showCode)] = search.value
    clearTimeout(delay)
    delay = setTimeout(() => (showCode ? findText() : refresh(true)), 130)
  }
  search.onkeydown = (event) => {
    if (event.key === 'Enter') {
      clearTimeout(delay)
      if (showCode) findText(event.shiftKey ? -1 : 1)
      else refresh(true)
    }
  }
  params.onclick = () => {
    filtered = !!search.value || !filtered
    queries[0] = search.value = ''
    refresh(true)
  }
  get('#live-empty button').onclick = () => write('/models/open', { id: 'dragon' })
  panel.onkeydown = (event) => {
    event.stopPropagation()
    if (event.key === 'Escape') close()
  }
  connection.onclick = () => {
    info.hidden = !info.hidden
    connection.setAttribute('aria-expanded', String(!info.hidden))
  }
  function capability() {
    connection.classList.toggle('lv-ready', webmcp.available)
    connection.replaceChildren(
      webmcp.available ? 'WebMCP ready' : 'WebMCP unavailable',
      icon(CircleHelp),
    )
    info.textContent = webmcp.available
      ? 'A WebMCP-compatible assistant with access to this tab can inspect and edit the current model. Keep this tab open.'
      : 'Agent edits need a WebMCP-compatible browser and assistant connected to this tab. Local edits work here.'
  }
  capability()
  Promise.resolve(webmcp.ready).then(capability, capability)
  // Mobile keyboards shrink the visual viewport but can leave dvh alone.
  // Lift the edit sheet and its Apply button above the keyboard on phones.
  const viewport = window.visualViewport
  function fit() {
    if (!viewport || panel.hidden) return
    const inset = innerHeight - viewport.height - viewport.offsetTop
    panel.classList.toggle('lv-keyboard', inset > 110)
    panel.style.setProperty('--lv-bottom', Math.max(0, inset) + 'px')
  }
  async function open(asCode = false) {
    if (!panel.hidden) return
    startInCode = asCode
    panel.hidden = false
    viewport?.addEventListener('resize', fit)
    viewport?.addEventListener('scroll', fit)
    fit()
    unsubscribe = api.subscribe(update)
    try {
      const current = await api.request('GET', '/model')
      if (!model || model.revision < current.revision) update(current)
    } catch (e) {
      notify(e.message, true)
    }
  }
  function close() {
    unsubscribe?.()
    activeScrub?.cancel()
    activeScrub = undefined
    viewport?.removeEventListener('resize', fit)
    viewport?.removeEventListener('scroll', fit)
    unsubscribe = null
    panel.hidden = info.hidden = true
    connection.setAttribute('aria-expanded', 'false')
    ++requestId
    model = null
    clearTimeout(delay)
    slots.replaceChildren()
    view.reset()
    source = folded = ''
    notify()
  }
  return { open, close }
}
