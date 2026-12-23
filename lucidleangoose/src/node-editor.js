import {
  Plus,
  Minus,
  Maximize,
  Scan,
  Search,
  Workflow,
  Network,
  ListTree,
  Undo2,
  Redo2,
  Download,
  X,
  Check,
  PanelRight,
  Ellipsis,
  Pencil,
  Copy,
  Trash2,
  Crosshair,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Shapes,
  Layers,
  Unplug,
  CircleDot,
  Box,
  Blend,
  Move3d,
  SlidersHorizontal,
  Palette,
  FunctionSquare,
  LockKeyhole,
  Activity,
  Clock,
} from 'lucide'
import { createNodeEditor, nodePalette } from './engine/node-editor.js'
import { sceneToSexpr } from './engine/lucid-sexpr.js'
import { nodeSource } from './node-source.js'
import { nodeMap } from './node-map-view.js'
import { nodePreview } from './node-preview.js'
import { div, el, button, icon, colors, cap, valueEditor, parameterStep } from './node-ui-controls.js'
import { scrubNumber } from './scalar-scrub.js'
import {
  branch,
  instinctIds,
  layout,
  width,
  height,
  row,
  top,
  inputY,
  outputY,
  curve,
  flowArrow,
} from './node-ui-layout.js'
import './node-editor.css'

const svg = (name) => document.createElementNS('http://www.w3.org/2000/svg', name)
const title = (n) => (n.name === n.op ? cap(n.op.replace(/([a-z])([A-Z])/g, '$1 $2')) : n.name)
function style(n) {
  if (n.kind === 'Parameter') return [SlidersHorizontal, colors[n.output]]
  if (n.kind === 'Definition') return [Layers, '#64dbc8']
  if (n.op === 'ref') return [Shapes, '#79bfff']
  if (n.kind === 'Clock') return [Clock, colors.scalar]
  if (n.kind === 'Expression') return [FunctionSquare, '#f39dce']
  if (n.output !== 'field') return [Activity, '#f5c884']
  if (n.op === 'material') return [Palette, colors.color]
  if (n.ports.some((p) => p.name.startsWith('children['))) return [Blend, '#f9c17d']
  if (n.ports.some((p) => p.type === 'field')) return [Move3d, '#88c4ff']
  return [Box, colors.field]
}
function save(doc, format) {
  const text = format === 'json' ? JSON.stringify(doc, null, 2) : sceneToSexpr(doc)
  const a = el('a')
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
  a.download = String(doc.title || 'scene').replace(/[^\w-]+/g, '-') + '.' + format
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}

export function openNodeEditor(
  doc,
  // stage: the live world draws the preview (ana-stage.js); without it the editor has its own small scene.
  { apply, onClose, startOnInstinct = false, startOnMap = false, economy = false, note = '', stage = null },
) {
  const editor = createNodeEditor(doc)
  const dialog = el('dialog')
  dialog.id = 'node-editor'
  dialog.setAttribute('aria-label', 'Node editor')
  const header = div('ne-header')
  const brand = div('ne-brand')
  brand.append(
    icon(Workflow),
    el('strong', '', 'Node editor'),
    el('span', 'ne-title', doc.title || 'Lucid scene'),
  )
  const undo = button('Undo', Undo2, () => history(false), null, 'undo')
  const redo = button('Redo', Redo2, () => history(true), null, 'redo')
  const previewToggle = button(
    'Live preview',
    PanelRight,
    () => togglePreview(side.hidden),
    'Preview',
    'preview-toggle',
  )
  const download = button(
    'Download',
    Download,
    () =>
      menu(download, [
        ['Download JSON', () => save(documentCopy(), 'json'), 'json'],
        ['Download .sexpr', () => save(documentCopy(), 'sexpr'), 'sexpr'],
      ]),
    null,
    'export',
  )
  const submit = button('Apply', Check, applyScene, 'Apply', 'apply')
  const close = button('Close node editor', X, () => dialog.close(), null, 'close')
  header.append(brand, undo, redo, div('ne-divider'), previewToggle, download, submit, close)
  const workspace = div('ne-workspace'),
    pane = div('ne-pane'),
    board = div('ne-board'),
    world = div('ne-world')
  board.tabIndex = -1
  board.setAttribute('aria-label', 'Node graph')
  const wires = svg('svg')
  wires.setAttribute('class', 'ne-wires')
  const draft = svg('path')
  draft.setAttribute('class', 'ne-draft')
  world.append(wires)
  board.append(world)
  const tools = div('ne-tools ne-tray')
  const fixed = !editor.palette.length // only the numbers of this tree can change (field-dialects.js)
  const add = button('Add node', Plus, () => picker(true), 'Add node', 'add')
  const find = button('Find node', Search, () => picker(false), null, 'find')
  const instincts = doc.meridianWorld === 'dragon'
  const scoped = doc.fieldVersion === 1
  const hasModes = instincts && scoped
  const output = button(
    hasModes ? 'Show anatomy' : 'Show output',
    hasModes ? Layers : Crosshair,
    () => focus(editor.root),
    hasModes ? 'Anatomy' : 'Output',
    'root',
  )
  add.hidden = fixed
  tools.append(add, find, div('ne-divider'), button('Auto arrange', Network, arrange, null, 'arrange'))
  const instinct = button('Show instinct', Activity, showInstincts, 'Instinct', 'instinct')
  const guide = div('ne-instinct-guide')
  guide.hidden = true
  if (hasModes) {
    const modes = div('ne-graph-modes')
    modes.setAttribute('role', 'group')
    modes.setAttribute('aria-label', 'Squibb graph')
    modes.append(output, instinct)
    tools.append(modes)
    pane.append(guide)
  } else {
    tools.append(output)
    if (instincts) tools.append(instinct)
  }
  const shelf = div('ne-shelf')
  const previous = button('Previous view', ChevronLeft, back, null, 'back')
  const templates = button(
    'Browse templates',
    Shapes,
    () => picker(false, null, 'Definition'),
    'Templates',
    'templates',
  )
  const parameters = button(
    'Browse parameters',
    SlidersHorizontal,
    () => picker(false, null, 'Parameter'),
    'Parameters',
    'parameters',
  )
  parameters.hidden = fixed
  const context = div('ne-context')
  const pager = div('ne-pages')
  const overview = nodeMap(editor, style, focus)
  tools.prepend(overview.controls)
  const mapButton = button('Show node map', ListTree, () => setMap(true), 'Map', 'map')
  const graphButton = button('Show graph', Workflow, () => setMap(false), 'Graph', 'graph')
  const views = div('ne-views')
  const source = nodeSource({
    commit: (pointer, value) => edit(() => editor.setLiteral(pointer, value)),
    preview(pointer, value) {
      if (side.hidden || !dialog.open) return
      try {
        present(pointer ? editor.previewLiteral(pointer, value) : editor.toDocument())
      } catch (e) {
        message(e)
      }
    },
    report: message,
  })
  const sourceButton = button('Show S-expression', null, showSource, 'S-expr', 'source')
  views.append(mapButton, graphButton, sourceButton)
  shelf.append(views)
  if (scoped) pane.classList.add('ne-scoped')
  if (scoped) shelf.append(previous, templates, parameters, div('ne-divider'), context, pager)
  pane.append(shelf, overview.view, source.box)
  const key = div('ne-flow-key')
  key.append(
    el('span', '', 'Inputs'),
    el('span', 'ne-flow-op', '→ Operation'),
    el('span', '', '→ Result'),
  )
  pane.append(key)
  const zoomBar = div('ne-zoom ne-tray')
  const zoomLabel = button('Reset zoom', null, () => zoomAt(1))
  zoomBar.append(
    button('Zoom out', Minus, () => zoomAt(scale / 1.25)),
    zoomLabel,
    button('Zoom in', Plus, () => zoomAt(scale * 1.25)),
    div('ne-divider'),
    button('Fit graph', Maximize, () => fit(), null, 'fit'),
  )
  const status = div('ne-status')
  const counts = div('ne-counts'),
    hint = div('ne-hint')
  status.append(counts, hint)
  const report = div('ne-report')
  report.setAttribute('role', 'alert')
  const pop = div('ne-pop')
  pop.hidden = true
  pane.append(board, tools, zoomBar, report)
  const side = div('ne-side')
  const previewBox = div('ne-preview')
  previewBox.id = 'node-preview'
  const previewTitle = div('ne-preview-title', 'Live preview')
  const rate = el('span', 'ne-rate')
  rate.id = 'node-fps'
  rate.title = 'Average rendered frames per second'
  function onRate(fps) {
    rate.textContent = fps === 0 ? 'Static' : fps > 0 ? fps.toFixed(fps < 10 ? 1 : 0) + ' FPS' : ''
  }
  const inspector = div('ne-inspector')
  side.append(previewTitle, previewBox, rate, ...(note ? [div('ne-note', note)] : []), inspector)
  workspace.append(pane, side)
  dialog.append(header, workspace, status, pop)
  document.body.append(dialog)
  dialog.showModal()

  const positions = new Map(),
    expanded = new Set(),
    cards = new Map(),
    portInfo = new WeakMap()
  const trail = []
  const extras = new Set()
  let center = editor.root,
    page = 0,
    seeingInstinct = false
  let nodes,
    selected = editor.root,
    links,
    pending,
    preview,
    signature,
    invalid,
    busy = false
  let scale = 1,
    tx = 0,
    ty = 0,
    gesture,
    hover,
    timer
  const mobile = matchMedia('(max-width:760px)')
  side.hidden = mobile.matches && innerHeight < 490
  previewToggle.setAttribute('aria-pressed', String(!side.hidden))
  function message(error) {
    clearTimeout(timer)
    report.hidden = !error && !invalid
    report.textContent = error?.message ?? error ?? invalid ?? ''
    if (error) timer = setTimeout(() => message(), 5000)
  }
  let live = false
  function updateGuide() {
    guide.hidden = !seeingInstinct
    if (!seeingInstinct) return
    const cue = side.hidden ? 'Open Preview' : live ? 'Cast a lure' : 'Choose World'
    guide.textContent = cue + ' to test reactions. Patrol paths run separately.'
  }
  function publish(signals) {
    if (!instincts) return
    if (live !== !!signals) {
      live = !!signals
      updateGuide()
    }
    for (const id of instinctIds) {
      const cell = cards.get(id)?.querySelector('.ne-signal')
      if (!cell) continue
      const value = signals?.[editor.nodes.get(id)?.name]
      const label = Number.isFinite(value) ? value.toFixed(2) : ''
      if (cell.textContent !== label) cell.textContent = label
      if (seeingInstinct && id === '/rig/derived/fury') {
        const status = label ? 'Fury ' + label : 'Instinct'
        if (context.textContent !== status) context.textContent = status
      }
    }
  }
  function showSource() {
    if (!source.box.hidden || sourceButton.disabled) return
    pop.hidden = overview.view.hidden = true
    pane.classList.remove('ne-map-active')
    pane.classList.add('ne-source-active')
    mapButton.setAttribute('aria-pressed', 'false')
    graphButton.setAttribute('aria-pressed', 'false')
    sourceButton.setAttribute('aria-pressed', 'true')
    source.box.hidden = false
    source.render(editor.toDocument())
  }
  function setMap(show) {
    if (!source.box.hidden) {
      source.box.hidden = true
      pane.classList.remove('ne-source-active')
      graphButton.removeAttribute('aria-pressed')
      mapButton.removeAttribute('aria-pressed')
    }
    sourceButton.setAttribute('aria-pressed', 'false')
    if (show === !overview.view.hidden && mapButton.hasAttribute('aria-pressed')) return
    pop.hidden = true
    overview.view.hidden = !show
    pane.classList.toggle('ne-map-active', show)
    mapButton.setAttribute('aria-pressed', String(show))
    graphButton.setAttribute('aria-pressed', String(!show))
    if (show) {
      overview.refresh(selected)
      mapButton.focus({ preventScroll: true })
    } else board.focus({ preventScroll: true })
  }
  function refresh() {
    if (!overview.view.hidden) overview.refresh(selected)
    undo.disabled = !editor.canUndo
    redo.disabled = !editor.canRedo
    const count = (n, label) => n + ' ' + label + (n === 1 ? '' : 's')
    counts.textContent = count(editor.nodes.size, 'node') + ' · ' + count(editor.edges.length, 'link')
    tools.querySelector('#node-root').disabled = !editor.root
    invalid = null
    let scene
    try {
      scene = editor.toDocument()
    } catch (e) {
      invalid = e.message
    }
    sourceButton.disabled = download.disabled = submit.disabled = !!invalid
    if (!source.box.hidden) {
      if (scene) source.render(scene)
      else setMap(false)
    }
    message()
    if (scene && !side.hidden) present(scene)
  }
  // A scrub must keep the input under the pointer. Never redraw the graph
  // or touch its undo/redo stacks until the gesture commits.
  function previewInput(id, name, value) {
    if (side.hidden || !dialog.open) return
    try {
      present(value === undefined ? editor.toDocument() : editor.previewValue(id, name, value))
    } catch (e) {
      message(e)
    }
  }
  function present(scene) {
    try {
      const next = JSON.stringify({ ...scene, meridianLayout: undefined })
      if (next === signature) return
      if (!preview && stage) {
        preview = stage(previewBox, reveal)
        preview.select(selected)
      }
      preview ??= nodePreview(previewBox, publish, message, onRate, economy)
      preview.update(scene)
      signature = next
    } catch (e) {
      message(e)
    }
  }
  // A tap on the live picture chose this node: show it in the view that is open.
  function reveal(id) {
    if (!editor.nodes.has(id)) return
    if (overview.view.hidden && source.box.hidden) return focus(id)
    select(id)
    if (!overview.view.hidden) overview.refresh(id)
  }
  function togglePreview(show) {
    side.hidden = !show
    updateGuide()
    previewToggle.setAttribute('aria-pressed', String(show))
    if (!show) {
      preview?.dispose()
      preview = signature = null
      previewBox.replaceChildren()
      onRate()
    }
    refresh()
  }
  // Once a layout has been edited, persist the positions of untouched cards
  // as well. Otherwise a different output can reflow them over a placed node.
  function documentCopy() {
    const scene = editor.toDocument()
    if (!scoped && scene.meridianLayout?.version === 1) {
      scene.meridianLayout.positions = Object.fromEntries(positions)
    }
    return scene
  }
  async function applyScene() {
    if (busy) return
    try {
      busy = dialog.inert = true
      await apply(documentCopy())
      dialog.close()
    } catch (e) {
      message(e)
    } finally {
      busy = dialog.inert = false
    }
  }
  dialog.oncancel = (e) => {
    if (busy) e.preventDefault()
  }
  dialog.onclose = () => {
    resize.disconnect()
    clearTimeout(timer)
    preview?.dispose()
    dialog.remove()
    onClose?.()
  }
  function edit(fn, redraw = true) {
    try {
      fn()
      if (redraw) draw()
      refresh()
      return true
    } catch (e) {
      message(e)
      return false
    }
  }
  function history(forward) {
    if (forward ? editor.canRedo : editor.canUndo) edit(() => (forward ? editor.redo() : editor.undo()))
  }
  function arrange() {
    const next = scoped
      ? new Map([...nodes.keys()].map((id) => [id, { x: 0, y: 0 }]))
      : layout({ nodes, root: editor.root })
    edit(() => editor.moveMany(next))
    fit()
  }

  // Screen transforms are entirely local to the graph pane.
  function transform() {
    world.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + scale + ')'
    const spacing = scale * 24 * 2 ** Math.max(0, Math.ceil(Math.log2(11 / (24 * scale))))
    board.style.backgroundSize = spacing + 'px ' + spacing + 'px'
    board.style.backgroundPosition = tx + 'px ' + ty + 'px'
    zoomLabel.textContent = Math.round(scale * 100) + '%'
    if (pending) trace()
  }
  function local(e) {
    const r = board.getBoundingClientRect()
    return {
      x: ((e.clientX - r.left) * board.clientWidth) / r.width,
      y: ((e.clientY - r.top) * board.clientHeight) / r.height,
    }
  }
  const graph = ({ x, y }) => ({ x: (x - tx) / scale, y: (y - ty) / scale })
  const centre = () => ({ x: board.clientWidth / 2, y: board.clientHeight / 2 })
  function zoomAt(next, p = centre()) {
    const anchor = graph(p)
    scale = Math.max(0.025, Math.min(2.4, next))
    tx = p.x - anchor.x * scale
    ty = p.y - anchor.y * scale
    transform()
  }
  function frame(x, y, s) {
    scale = s
    tx = centre().x - x * s
    ty = centre().y + guide.offsetHeight / 2 - y * s
    transform()
  }
  function fit(initial = false) {
    if (!nodes.size) return frame(0, 0, 1)
    let x = Infinity,
      y = Infinity,
      r = -Infinity,
      b = -Infinity
    for (const n of nodes.values()) {
      const p = positions.get(n.id)
      x = Math.min(x, p.x)
      y = Math.min(y, p.y)
      r = Math.max(r, p.x + width)
      b = Math.max(b, p.y + height(n))
    }
    const s = Math.min(
      1.16,
      (board.clientWidth - 55) / (r - x),
      Math.max(60, board.clientHeight - 145 - guide.offsetHeight) / (b - y),
    )
    if (scoped && initial && s < (mobile.matches ? 0.58 : 0.64) && nodes.has(center)) {
      const p = positions.get(center)
      // On a small screen put the editable value and its live result
      // on screen together, with space for the connecting wire.
      const result = seeingInstinct && positions.get('/rig/derived/fury')
      if (
        result &&
        center === '/params/temper' &&
        Math.abs(result.y - p.y) < 185 &&
        Math.abs(result.x - p.x) < 360 &&
        board.clientHeight > 320
      ) {
        const zoom = Math.min(
          1,
          (board.clientWidth - 24) / (width + Math.abs(result.x - p.x)),
          (board.clientHeight - 140) / (height(nodes.get(center)) + Math.abs(result.y - p.y)),
        )
        return frame(
          (result.x + p.x + width) / 2,
          (result.y + p.y + height(nodes.get(center))) / 2,
          Math.max(0.56, zoom),
        )
      }
      const z = seeingInstinct ? 1 : mobile.matches ? 0.82 : 0.85
      return frame(
        p.x + width / 2,
        p.y +
          Math.min(height(nodes.get(center)) / 2, Math.max(95, (board.clientHeight - 165) / (2 * z))),
        z,
      )
    }
    if (!scoped && initial && editor.root && s < 0.48) {
      const p = positions.get(editor.root)
      const z = mobile.matches ? 0.73 : 0.74
      return frame(
        p.x + width + 50 - board.clientWidth / (2 * z),
        p.y + Math.min(height(nodes.get(editor.root)) / 2, 180),
        z,
      )
    }
    frame((x + r) / 2, (y + b) / 2, Math.max(0.003, s))
  }
  function showInstincts() {
    const id = ['/params/temper', '/rig/derived/fury', ...instinctIds].find((id) => editor.nodes.has(id))
    if (!id) return message('This document has no instinct signals.')
    if (scoped) return navigate(id, 0, true)
    focus(id)
    // Leave room above the controls for both live sensor cards.
    const heat = positions.get('/params/senseHeat')
    if (!mobile.matches && heat && board.clientHeight > 500) {
      const gap = heat.y * scale + ty
      ty += Math.min(120, Math.max(0, 84 - gap))
      transform()
    }
  }
  function navigate(id, nextPage = 0, instinct = false, push = true) {
    if (!editor.nodes.has(id)) return
    setMap(false)
    if (push && (id !== center || instinct !== seeingInstinct)) {
      trail.push({ center, page, seeingInstinct })
      if (trail.length > 64) trail.shift()
    }
    const link = pending
    extras.clear()
    if (link) extras.add(link.id)
    center = selected = id
    page = nextPage
    seeingInstinct = instinct
    draw()
    fit(true)
    if (link) {
      const pin = [...(cards.get(link.id)?.querySelectorAll('.ne-pin') ?? [])].find(
        (p) => portInfo.get(p)?.port === link.port,
      )
      if (pin) choose(pin)
    }
  }
  function back() {
    while (trail.length) {
      const state = trail.pop()
      if (editor.nodes.has(state.center))
        return navigate(state.center, state.page, state.seeingInstinct, false)
    }
    previous.disabled = true
  }
  function focus(id) {
    setMap(false)
    if (scoped) return navigate(id)
    if (!nodes.has(id)) return
    select(id)
    const p = positions.get(id)
    const s = Math.max(0.8, Math.min(1.22, scale))
    frame(
      p.x + width / 2,
      p.y + Math.min(height(nodes.get(id)) / 2, Math.max(70, (board.clientHeight - 130) / (2 * s))),
      s,
    )
  }
  let lastSize
  const resize = new ResizeObserver(() => {
    const next = centre()
    if (lastSize) {
      tx += next.x - lastSize.x
      ty += next.y - lastSize.y
      transform()
    }
    lastSize = next
  })
  resize.observe(board)

  // The palette doubles as a searchable navigator for large documents.
  function showPop(anchor, ...children) {
    pop.replaceChildren(...children)
    pop.hidden = false
    const r = anchor.getBoundingClientRect()
    const d = dialog.getBoundingClientRect(),
      factor = dialog.offsetWidth / d.width
    pop.style.left =
      Math.max(8, Math.min((r.left - d.left) * factor, dialog.clientWidth - pop.offsetWidth - 8)) + 'px'
    pop.style.top =
      Math.max(
        8,
        Math.min((r.bottom - d.top) * factor + 6, dialog.clientHeight - pop.offsetHeight - 8),
      ) + 'px'
  }
  function menu(anchor, items) {
    showPop(
      anchor,
      ...items.map(([label, action, id, glyph]) =>
        button(
          label,
          glyph,
          () => {
            pop.hidden = true
            try {
              action()
            } catch (e) {
              message(e)
            }
          },
          label,
          id,
        ),
      ),
    )
  }
  function freePosition(at, size = 315) {
    // Try the nearest open space in this column or either adjacent column.
    let best,
      distance = Infinity
    for (const x of [at.x, at.x + width + 90, at.x - width - 90]) {
      const blocked = []
      for (const [id, p] of positions) {
        if (Math.abs(p.x - x) < width + 40)
          blocked.push([p.y - size - 38, p.y + height(nodes.get(id)) + 38])
      }
      blocked.sort((a, b) => a[0] - b[0])
      let below = at.y,
        above = at.y
      for (const [a, b] of blocked) if (below > a && below < b) below = b
      for (const [a, b] of blocked.reverse()) if (above > a && above < b) above = a
      for (const y of [below, above]) {
        const d = Math.hypot(x - at.x, y - at.y)
        if (d < distance) {
          distance = d
          best = { x, y }
        }
      }
    }
    return best
  }
  function addHere(fn) {
    return edit(() => {
      selected = fn()
      if (scoped) extras.add(selected)
    })
  }
  function showAdded() {
    if (scoped) return fit()
    if (nodes.size <= 6 && !mobile.matches) fit()
    else focus(selected)
  }
  function picker(adding, at, kind) {
    if (adding) setMap(false)
    const search = el('input')
    search.type = 'search'
    search.placeholder = adding
      ? 'Search nodes to add'
      : kind === 'Definition'
        ? 'Find a template'
        : kind === 'Parameter'
          ? 'Find a parameter'
          : 'Find by name or operation'
    search.setAttribute('aria-label', search.placeholder)
    const list = div('ne-list')
    function filter() {
      const term = search.value.trim().toLowerCase()
      list.replaceChildren()
      let last
      let items = adding
        ? (editor.palette ?? nodePalette)
        : [...editor.nodes.values()]
            .filter((n) => !kind || n.kind === kind)
            .map((n) => ({ id: n.id, op: n.op, group: n.kind, label: title(n) }))
      if (adding && scoped) {
        const templates = [...editor.nodes.values()].filter((n) => n.kind === 'Definition')
        items = [
          ...items,
          ...templates.map((n) => ({
            template: n.name,
            id: n.id,
            op: 'ref',
            group: 'Templates',
            label: n.name,
          })),
        ]
      }
      const filtered = items.filter(({ label, op, group, id }) =>
        [label, op, group, id].join(' ').toLowerCase().includes(term),
      )
      if (term && scoped && !adding && !kind) {
        const priority = (item) =>
          (item.label.toLowerCase() === term ? 2 : 0) +
          Number(item.group === 'Definition' || item.group === 'Parameter')
        filtered.sort((a, b) => priority(b) - priority(a))
      }
      let pos = 0
      function more() {
        for (const { id, op, group, label, template } of filtered.slice(pos, pos + 55)) {
          if (group !== last)
            list.append(div('ne-caption', group === 'Definition' && scoped ? 'Templates' : group))
          last = group
          const choice = button(
            label,
            adding
              ? Plus
              : kind === 'Definition'
                ? Layers
                : kind === 'Parameter'
                  ? SlidersHorizontal
                  : Scan,
            () => {
              pop.hidden = true
              if (!adding) return focus(id)
              const point = at ?? graph(centre())
              const place = positions.get(selected)
              const pos = freePosition(
                !at && place
                  ? {
                      x: place.x + (group === 'Inputs' ? -1 : 1) * (width + 90),
                      y: place.y,
                    }
                  : { x: point.x - width / 2, y: point.y - 78 },
              )
              if (
                addHere(() => editor.add(op, scoped ? null : pos, template ? { template } : undefined))
              )
                showAdded()
            },
            label,
          )
          choice.className = 'ne-choice'
          choice.dataset.op = op
          if (!adding) {
            choice.dataset.target = id
            const n = editor.nodes.get(id)
            choice.title = n.data?.description ?? id
            if (kind === 'Parameter' && n.output === 'color') {
              const swatch = el('small', 'ne-swatch')
              swatch.style.backgroundColor =
                'rgb(' +
                n.data.value.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255)).join(' ') +
                ')'
              choice.append(swatch)
            } else
              choice.append(
                el('small', '', kind === 'Parameter' && n.output === 'scalar' ? n.data.value : op),
              )
          }
          list.append(choice)
        }
        pos += 55
        if (pos < filtered.length) {
          const next = button(
            'Show more results',
            null,
            () => {
              next.remove()
              more()
            },
            'Show more results',
          )
          list.append(next)
        }
      }
      more()
      if (!list.childElementCount) list.append(div('ne-empty', 'No matching nodes'))
      list.scrollTop = 0
    }
    search.oninput = filter
    search.onkeydown = (e) => {
      if (e.key === 'Enter') list.querySelector('button')?.click()
    }
    filter()
    showPop(
      adding ? add : kind === 'Definition' ? templates : kind === 'Parameter' ? parameters : find,
      search,
      list,
    )
    // On phones the search keyboard would cover the list and can cause
    // the browser to zoom the entire editor before a template is chosen.
    if (!mobile.matches) search.focus({ preventScroll: true })
  }
  dialog.addEventListener(
    'pointerdown',
    (e) => {
      if (!pop.contains(e.target)) pop.hidden = true
    },
    true,
  )

  function actions(n) {
    const list = [['Frame node', () => focus(n.id), null, Scan]]
    if (scoped && n.kind === 'Definition') {
      list.push([
        'New instance',
        () => {
          if (addHere(() => editor.add('ref', null, { template: n.name }))) showAdded()
        },
        null,
        Layers,
      ])
    }
    if (n.id !== editor.root && n.output === 'field')
      list.push(['Set as output', () => edit(() => editor.setRoot(n.id)), null, CircleDot])
    if (n.renamable && (mobile.matches || side.hidden)) {
      list.push([
        'Rename',
        () => {
          const name = el('input')
          name.value = n.name
          name.setAttribute('aria-label', 'Node name')
          const saveName = button(
            'Rename node',
            Check,
            () => {
              if (edit(() => editor.rename(n.id, name.value))) pop.hidden = true
            },
            'Rename',
          )
          name.onkeydown = (e) => {
            if (e.key === 'Enter') saveName.click()
          }
          showPop(cards.get(n.id).querySelector('.ne-head'), name, saveName)
          name.select()
        },
        null,
        Pencil,
      ])
    }
    if (n.duplicable) {
      const p = positions.get(n.id)
      list.push([
        'Duplicate',
        () => {
          if (
            addHere(() =>
              editor.duplicate(
                n.id,
                scoped ? { x: 0, y: 0 } : freePosition({ x: p.x, y: p.y + height(n) + 38 }, height(n)),
              ),
            )
          )
            showAdded()
        },
        null,
        Copy,
      ])
    }
    if (n.removable) list.push(['Delete', () => edit(() => editor.remove(n.id)), null, Trash2])
    return list
  }
  function select(id) {
    cards.get(selected)?.classList.remove('ne-selected')
    selected = id
    cards.get(id)?.classList.add('ne-selected')
    for (const { path, edge } of links)
      path.classList.toggle('ne-active', edge.to === id || edge.from === id)
    preview?.select?.(id)
    const n = editor.nodes.get(id)
    inspector.replaceChildren()
    inspector.scrollTop = 0
    if (!n) return
    inspector.append(div('ne-caption', n.kind + ' · ' + n.op))
    const name = div('ne-name', title(n))
    if (n.renamable) {
      const rename = el('input')
      rename.value = n.name
      rename.setAttribute('aria-label', 'Node name')
      rename.title = 'Rename node'
      rename.onkeydown = (e) => {
        if (e.key === 'Enter') rename.blur()
      }
      rename.onchange = () => {
        if (!edit(() => editor.rename(n.id, rename.value))) rename.value = n.name
      }
      name.replaceChildren(rename)
    }
    const ops = div('ne-ops')
    for (const [label, action, , glyph] of actions(n))
      if (label !== 'Rename')
        ops.append(
          button(
            label,
            glyph,
            action,
            label === 'Set as output' || label === 'New instance' ? label : null,
          ),
        )
    inspector.append(name, ops)
    const desc = n.data?.description || n.data?.comment
    if (desc) inspector.append(div('ne-note', desc))
    if (n.locked)
      inspector.append(
        div(
          'ne-note',
          n.kind === 'Channel' ? 'Live input from the simulation.' : 'Managed by the scene source.',
        ),
      )
    if (scoped && n.kind === 'Parameter' && n.output === 'scalar' && n.data.min < n.data.max) {
      const range = el('input', 'ne-range')
      range.type = 'range'
      range.setAttribute('aria-label', 'Adjust ' + n.name)
      range.min = n.data.min
      range.max = n.data.max
      const step = parameterStep(n)
      range.step = step === 'any' ? (n.data.max - n.data.min) / 200 : step
      range.value = n.data.value
      const port = n.ports.find((p) => p.name === 'value')
      const cardValue = cards.get(id)?.querySelector('[data-port="value"] .ne-values')
      function showValue(value = editor.nodes.get(id).data.value) {
        range.value = value
        current.updateValue(value)
        cardValue?.updateValue(value)
      }
      function commit(value) {
        const accepted = edit(() => editor.set(id, 'value', value), false)
        showValue()
        return accepted
      }
      function previewValue(value) {
        showValue(value)
        previewInput(id, 'value', value)
      }
      const current = valueEditor(n, port, commit, previewValue, 'Inspector · ' + n.name)
      current.classList.add('ne-reading')
      current.prepend(el('span', '', n.name))
      range.oninput = () => showValue(range.valueAsNumber)
      range.onchange = () => commit(range.valueAsNumber)
      scrubNumber(range, {
        interval: 90,
        preview: previewValue,
        commit,
        cancel: () => previewValue(),
      })
      inspector.append(current, range)
    }
    for (const [group, by] of [
      ['Inputs', 'from'],
      ['Outputs', 'to'],
    ]) {
      const edges = by === 'from' ? n.inputs : n.outputs
      if (!edges.length) continue
      inspector.append(div('ne-caption', group + ' · ' + edges.length))
      let index = 0
      function appendEdges() {
        for (const e of edges.slice(index, index + 32)) {
          const item = button(
            'Go to ' + title(editor.nodes.get(e[by])),
            null,
            () => focus(e[by]),
            title(editor.nodes.get(e[by])),
          )
          item.append(el('small', '', e.port), icon(ChevronRight))
          inspector.append(item)
        }
        index += 32
        if (index < edges.length) {
          const next = button(
            'Show more links',
            null,
            () => {
              next.remove()
              appendEdges()
            },
            'Show more links',
          )
          inspector.append(next)
        }
      }
      appendEdges()
    }
  }

  function socket(n, p, index) {
    const type = p ? p.type : n.output
    const label = p ? 'Connect ' + p.name + ' input' : 'Connect ' + title(n) + ' output'
    const pin = button(label, null, (e) => {
      if (!e.detail) choose(pin)
    })
    pin.className = p ? 'ne-pin ne-in' : 'ne-pin ne-out'
    pin.style.setProperty('--pin', colors[type] ?? '#a8bfd5')
    pin.classList.toggle('ne-used', !!(p ? p.from : n.outputs.length))
    pin.disabled = p ? !p.connectable : !type
    portInfo.set(pin, { id: n.id, port: p?.name, index, type, pin })
    return pin
  }
  function makeCard(n) {
    const [glyph, tone] = style(n)
    const card = div('ne-node')
    card.style.setProperty('--tone', tone)
    card.dataset.node = n.id
    card.dataset.op = n.op
    const head = div('ne-head')
    const label = el('strong', '', title(n))
    label.title = n.name + ' · ' + n.op + ' · ' + n.id
    const more = button('Node actions', Ellipsis, () => menu(more, actions(n)))
    head.append(icon(glyph), label)
    if (n.locked) head.append(icon(LockKeyhole))
    if (scoped) {
      const def = n.op === 'ref' && n.inputs.find((e) => e.kind === 'definition')
      // First open a ref's editable arguments. From the instance the same
      // control then follows the link to the template it calls.
      const target = def && center === n.id ? def.from : n.id
      const open = () => focus(target)
      head.ondblclick = open
      if (target !== center || seeingInstinct)
        head.append(button('Explore ' + title(editor.nodes.get(target)), ChevronRight, open))
    }
    head.append(more)
    const output = div('ne-output')
    if (n.id === editor.root) {
      const marker = div('ne-root', 'Output')
      marker.prepend(icon(CircleDot))
      output.append(marker)
      card.classList.add('ne-result')
    } else
      output.append(
        el(
          'small',
          '',
          n.kind === 'Parameter'
            ? n.kind
            : n.name === n.op && n.output === 'field'
              ? 'Geometry'
              : n.name === n.op
                ? n.kind
                : n.op,
        ),
      )
    if (instincts && instinctIds.includes(n.id)) {
      const meter = el('span', 'ne-signal')
      meter.title = 'Live signal in preview'
      output.append(meter)
    }
    output.append(el('span', '', cap(n.output || 'link')), socket(n))
    card.append(head, output)
    for (const [i, p] of n.ports.entries()) {
      const slot = div('ne-slot')
      slot.dataset.port = p.name
      let name = p.name
        .replace(/^(params|transform|material)\./, '')
        .replace(/^children\[(\d+)\]$/, (_, num) => 'Shape ' + (Number(num) + 1))
        .replace(/^args\[(\d+)\]$/, (_, num) => String.fromCharCode(65 + Number(num)))
      if (p.type === 'field' && !p.required && !p.from) name = '+ Shape'
      if (name === 'r') name = 'Radius'
      if (name === 'h') name = 'Height'
      const portName = el('span', 'ne-port-name', cap(name))
      portName.title = p.name + ' · ' + p.type
      if (p.connectable || p.from) slot.append(socket(n, p, i))
      slot.append(portName)
      if (p.from) {
        const other = editor.nodes.get(p.from)
        const jump = button('Go to ' + title(other), null, () => focus(p.from), title(other))
        jump.className = 'ne-linked'
        slot.append(jump)
        if (p.connectable) {
          const unlink = button('Disconnect ' + p.name, Unplug, () =>
            edit(() => editor.disconnect(n.id, p.name)),
          )
          unlink.className = 'ne-unlink'
          slot.append(unlink)
        }
      } else if (p.type !== 'field') {
        if (n.vectors.has(p.name)) {
          const key = n.id + '|' + p.name
          const show = expanded.has(key)
          const toggle = button('Component inputs', show ? ChevronDown : ChevronRight, () => {
            if (show) expanded.delete(key)
            else expanded.add(key)
            draw()
          })
          toggle.className = 'ne-expand'
          slot.insertBefore(toggle, portName)
        }
        slot.append(
          valueEditor(
            n,
            p,
            (v) => {
              const accepted = edit(() => editor.set(n.id, p.name, v), false)
              if (accepted && scoped && n.kind === 'Parameter' && n.id === selected) select(n.id)
              if (accepted && (n.vectors.size || n.kind === 'Parameter')) {
                // Keep components and the latest authored parameter bounds in sync.
                const latest = editor.nodes.get(n.id)
                for (const controls of card.querySelectorAll('.ne-values')) {
                  const name = controls.parentElement.dataset.port
                  if (name !== p.name)
                    controls.updateValue?.(latest.ports.find((t) => t.name === name)?.value, latest.data)
                }
              }
              return accepted
            },
            (value) => previewInput(n.id, p.name, value),
          ),
        )
      } else
        slot.append(el('small', p.required ? 'ne-required' : '', p.required ? 'Required' : 'Optional'))
      card.append(slot)
    }
    cards.set(n.id, card)
    return card
  }
  function compact(n) {
    const vectors = new Set()
    for (const p of n.ports)
      if (['vector', 'color'].includes(p.type) && n.ports.some((x) => x.name === p.name + '[0]'))
        vectors.add(p.name)
    const ports = n.ports.filter((p) => {
      const base = p.name.replace(/\[\d+\]$/, '')
      if (scoped && n.id !== center && !extras.has(n.id) && !seeingInstinct) {
        // A neighbour is a compact link to the same editable node. Keep
        // connected sockets in the visible branch and the template call.
        if (
          !nodes.has(p.from) &&
          p.name !== 'definition' &&
          n.kind !== 'Parameter' &&
          !(n.op === 'mirror' && p.name === 'axis')
        )
          return false
      }
      if (
        scoped &&
        n.id === center &&
        p.from &&
        !nodes.has(p.from) &&
        (p.name.startsWith('children[') || n.kind === 'Binding')
      )
        return false
      return (
        base === p.name ||
        !vectors.has(base) ||
        expanded.has(n.id + '|' + base) ||
        n.inputs.some((e) => e.port.startsWith(base + '['))
      )
    })
    return { ...n, ports, vectors }
  }
  function anchor({ id, port, index }) {
    const pos = positions.get(id)
    return port ? { x: pos.x, y: pos.y + inputY(index) } : { x: pos.x + width, y: pos.y + outputY }
  }
  function place(id) {
    const p = positions.get(id)
    cards.get(id).style.transform = 'translate(' + p.x + 'px,' + p.y + 'px)'
  }
  function route(moved) {
    for (const { edge: e, path, arrow, index } of links) {
      if (moved && e.from !== moved && e.to !== moved) continue
      const a = anchor({ id: e.from })
      const b = anchor({ id: e.to, port: e.port, index })
      path.setAttribute('d', curve(a, b))
      arrow.setAttribute('transform', flowArrow(a, b))
    }
  }
  const defaults = new Map()
  function draw() {
    cancelLink()
    cards.clear()
    if (scoped) {
      if (!editor.nodes.has(center)) {
        center =
          (seeingInstinct && instinctIds.find((id) => editor.nodes.has(id))) ||
          editor.root ||
          editor.nodes.keys().next().value
        if (center === editor.root) seeingInstinct = false
      }
      if (hasModes) {
        output.setAttribute('aria-pressed', String(!seeingInstinct))
        instinct.setAttribute('aria-pressed', String(seeingInstinct))
        pane.classList.toggle('ne-instinct-view', seeingInstinct)
        updateGuide()
      }
      const section = branch(editor.nodes, center, page, extras, seeingInstinct)
      page = section.page
      nodes = new Map([...section.ids].map((id) => [id, editor.nodes.get(id)]))
      previous.disabled = !trail.length
      context.textContent = !nodes.size
        ? 'Empty graph'
        : seeingInstinct
          ? 'Instinct'
          : center === editor.root
            ? instincts
              ? 'Anatomy'
              : 'Output'
            : title(nodes.get(center))
      context.title = seeingInstinct ? 'Live fury in the encounter preview' : context.textContent
      pager.replaceChildren()
      if (section.pages > 1) {
        const left = button('Previous connections', ChevronLeft, () => navigate(center, page - 1))
        const right = button('Next connections', ChevronRight, () => navigate(center, page + 1))
        left.disabled = page === 0
        right.disabled = page === section.pages - 1
        pager.append(left, el('span', '', String(page + 1) + ' / ' + section.pages), right)
      }
      defaults.clear()
    } else nodes = editor.nodes
    nodes = new Map([...nodes.values()].map((n) => [n.id, compact(n)]))
    if (!defaults.size) {
      const visible = scoped
        ? new Map(
            [...nodes].map(([id, n]) => [
              id,
              {
                ...n,
                inputs: n.inputs.filter((e) => nodes.has(e.from)),
                outputs: n.outputs.filter((e) => nodes.has(e.to)),
              },
            ]),
          )
        : nodes
      layout({ nodes: visible, root: scoped ? center : editor.root }).forEach((p, id) =>
        defaults.set(id, p),
      )
    }
    positions.clear()
    const fragment = document.createDocumentFragment()
    for (const n of nodes.values()) {
      const base = defaults.get(n.id)
      positions.set(
        n.id,
        scoped && n.position
          ? { x: base.x + n.position.x, y: base.y + n.position.y }
          : (n.position ?? base ?? graph(centre())),
      )
      fragment.append(makeCard(n))
      place(n.id)
    }
    links = editor.edges
      .filter((edge) => nodes.has(edge.from) && nodes.has(edge.to))
      .map((edge) => {
        const path = svg('path')
        const index = nodes
          .get(edge.to)
          .ports.findIndex((p) => p.name === edge.port && p.from === edge.from)
        path.style.stroke = colors[nodes.get(edge.from).output] ?? '#8199b5'
        const arrow = svg('polygon')
        arrow.setAttribute('points', '-6,-5 6,0 -6,5 -4,0')
        arrow.style.fill = path.style.stroke
        return { path, edge, index, arrow }
      })
    wires.replaceChildren(...links.map((l) => l.path), ...links.map((l) => l.arrow), draft)
    world.replaceChildren(wires, fragment)
    route()
    select(nodes.has(selected) ? selected : scoped ? center : (editor.root ?? nodes.keys().next().value))
  }

  // Tap two sockets or drag between them. Incoming links are replaced in one
  // transaction, so rejecting a cycle never loses the previous connection.
  function cancelLink() {
    pending?.pin.classList.remove('ne-armed')
    pending = null
    draft.removeAttribute('d')
    board.classList.remove('ne-linking')
    board.querySelectorAll('.ne-match').forEach((pin) => pin.classList.remove('ne-match'))
    hint.textContent = fixed
      ? 'Tap the head or a node · Drag numbers to change them'
      : scoped
      ? 'Use › to explore · Drag sockets to connect · Scroll to zoom'
      : 'Drag sockets to connect · Scroll to zoom · Shift A to add'
  }
  function choose(pin) {
    const target = portInfo.get(pin)
    if (!target || pin.disabled) return cancelLink()
    if (pending && !!pending.port !== !!target.port) {
      const [from, to] = pending.port ? [target, pending] : [pending, target]
      cancelLink()
      edit(() => editor.connect(from.id, to.id, to.port))
    } else if (pending?.pin === pin) cancelLink()
    else {
      cancelLink()
      pending = target
      pin.classList.add('ne-armed')
      board.classList.add('ne-linking')
      // On modest graphs show all valid destinations, including occupied
      // sockets that would be safely rewired. Large scenes validate on drop.
      if (editor.nodes.size < 60) {
        for (const other of board.querySelectorAll(target.port ? '.ne-out:enabled' : '.ne-in:enabled')) {
          const candidate = portInfo.get(other)
          const [from, to] = target.port ? [candidate, target] : [target, candidate]
          if (editor.canConnect(from.id, to.id, to.port)) other.classList.add('ne-match')
        }
      }
      draft.style.stroke = colors[target.type]
      hint.textContent = 'Choose ' + (target.port ? 'an output' : 'an input') + ' · Esc to cancel'
    }
  }
  function trace() {
    if (!pending || !hover) return
    const a = anchor(pending),
      b = graph(hover)
    draft.setAttribute('d', pending.port ? curve(b, a) : curve(a, b))
  }
  const touches = new Map()
  function pinch() {
    const [a, b] = [...touches.values()]
    return {
      distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      point: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    }
  }
  board.onpointerdown = (e) => {
    if (e.button > 1) return
    const card = e.target.closest('.ne-node')
    if (card && selected !== card.dataset.node) select(card.dataset.node)
    if (!touches.size && e.target.closest('input,select,button:not(.ne-pin)')) return
    e.preventDefault()
    board.focus({ preventScroll: true })
    const p = local(e)
    touches.set(e.pointerId, p)
    board.setPointerCapture(e.pointerId)
    if (touches.size > 1) {
      if (gesture?.id && gesture.moved) draw()
      if (gesture?.pin) cancelLink()
      gesture = { pinch: pinch() }
      return
    }
    const pin = e.target.closest('.ne-pin')
    const id = card?.dataset.node
    if (pin && !pin.disabled) {
      const prior = pending
      if (!prior) choose(pin)
      gesture = { pin, prior, p }
      hover = p
    } else if (id && !e.button) {
      cancelLink()
      gesture = { id, p, start: positions.get(id) }
    } else gesture = { p, x: tx, y: ty }
  }
  board.onpointermove = (e) => {
    hover = local(e)
    if (pending) trace()
    if (!gesture || !touches.has(e.pointerId)) return
    touches.set(e.pointerId, hover)
    const g = gesture
    if (g.pinch) {
      if (touches.size < 2) return
      const next = pinch()
      zoomAt((scale * next.distance) / g.pinch.distance, g.pinch.point)
      tx += next.point.x - g.pinch.point.x
      ty += next.point.y - g.pinch.point.y
      transform()
      g.pinch = next
      return
    }
    const dx = hover.x - g.p.x,
      dy = hover.y - g.p.y
    if (!g.moved && Math.hypot(dx, dy) < 3) return
    g.moved = true
    if (g.pin) return
    if (g.id) {
      positions.set(g.id, { x: g.start.x + dx / scale, y: g.start.y + dy / scale })
      place(g.id)
      route(g.id)
    } else {
      tx = g.x + dx
      ty = g.y + dy
      transform()
    }
  }
  board.onpointerup = board.onpointercancel = (e) => {
    if (!touches.delete(e.pointerId)) return
    const g = gesture
    if (g?.pinch && touches.size === 1) {
      gesture = { p: touches.values().next().value, x: tx, y: ty }
      return
    }
    if (touches.size || !g) return
    gesture = null
    if (g.pinch) return
    if (e.type === 'pointercancel') return draw()
    if (g.pin) {
      const end = document.elementFromPoint(e.clientX, e.clientY)?.closest('.ne-pin')
      if (g.prior) choose(g.pin)
      else if (end && end !== g.pin) choose(end)
      else if (g.moved) cancelLink()
    } else if (g.id && g.moved) {
      try {
        const p = positions.get(g.id),
          base = defaults.get(g.id)
        editor.move(g.id, scoped ? { x: p.x - base.x, y: p.y - base.y } : p)
        undo.disabled = !editor.canUndo
        redo.disabled = !editor.canRedo
      } catch (error) {
        draw()
        message(error)
      }
    } else if (!g.moved) cancelLink()
  }
  board.onwheel = (e) => {
    e.preventDefault()
    zoomAt(scale * Math.exp(-Math.sign(e.deltaY) * Math.min(0.32, Math.abs(e.deltaY) * 0.002)), local(e))
  }
  board.oncontextmenu = (e) => {
    if (e.target.closest('input')) return
    e.preventDefault()
    const card = e.target.closest('.ne-node')
    if (card) {
      select(card.dataset.node)
      menu(card.querySelector('.ne-head button'), actions(nodes.get(selected)))
    } else if (!fixed) picker(true, graph(local(e)))
  }
  dialog.onkeydown = (e) => {
    e.stopPropagation()
    if (!source.box.hidden) {
      const mod = e.ctrlKey || e.metaKey
      const key = e.key.toLowerCase()
      if (key === 'escape') setMap(false)
      else if (mod && key === 'f') source.search.focus()
      else if (mod && key === 'z' && !e.target.matches('input')) history(e.shiftKey)
      else if (mod && key === 'y' && !e.target.matches('input')) history(true)
      else return
      e.preventDefault()
      return
    }
    if (!overview.view.hidden && pop.hidden) {
      if (e.key === 'Escape') {
        e.preventDefault()
        setMap(false)
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault()
        overview.search.focus()
      }
      return
    }
    if (e.key === 'Escape' && (!pop.hidden || pending || e.target.matches('input,select'))) {
      e.preventDefault()
      pop.hidden = true
      cancelLink()
      board.focus({ preventScroll: true })
      return
    }
    if (e.target.matches('input,select') || gesture) return
    const key = e.key.toLowerCase(),
      mod = e.metaKey || e.ctrlKey
    if (mod && key === 'z') history(e.shiftKey)
    else if (mod && key === 'y') history(true)
    else if (key === 'a' && e.shiftKey && !fixed) picker(true)
    else if (mod && key === 'f') picker(false)
    else if (key === 'f') focus(selected)
    else if (key === 'home') fit()
    else if (selected && (key === 'delete' || key === 'backspace')) edit(() => editor.remove(selected))
    else if (selected && key === 'd' && (mod || e.shiftKey))
      actions(nodes.get(selected)).find((a) => a[0] === 'Duplicate')?.[1]()
    else return
    e.preventDefault()
  }
  dialog.style.setProperty('--node-width', width + 'px')
  dialog.style.setProperty('--node-row', row + 'px')
  dialog.style.setProperty('--node-top', top + 'px')
  draw()
  fit(true)
  if (instincts && (startOnInstinct || !scoped) && editor.nodes.has('/params/temper')) showInstincts()
  refresh()
  setMap(startOnMap && !startOnInstinct)
  return dialog
}
