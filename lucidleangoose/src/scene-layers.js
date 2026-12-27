import {
  createElement,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Focus,
  Search,
  Undo2,
} from 'lucide'
import { layersOf, visibility } from './layer-tree.js'
import './scene-layers.css'

const sessions = new WeakMap()
const glyph = (shape) => createElement(shape, { 'aria-hidden': 'true' })
const fold = (value) =>
  String(value)
    .toLowerCase()
    .replace(/[\s_-]+/g, '')
function element(tag, cls, label) {
  const node = document.createElement(tag)
  node.className = cls
  if (label != null) node.textContent = label
  return node
}
function action(cls, shape, title, fn) {
  const b = element('button', cls)
  b.type = 'button'
  b.title = title
  b.setAttribute('aria-label', title)
  b.append(glyph(shape))
  b.onclick = fn
  return b
}

// Call after loading a world or replacing a character graph. onChange is
// responsible for invalidating the host's frame, including paused scenes.
export function renderLayers(container, world, names = {}, onChange = () => {}) {
  const previous = sessions.get(container)
  const same = previous?.world === world
  const tree = layersOf(world, names)
  const { rows, roots } = tree
  if (
    same &&
    previous.rows.length === rows.length &&
    rows.every(
      (n, i) =>
        n.key === previous.rows[i].key &&
        n.name === previous.rows[i].name &&
        n.program === previous.rows[i].program,
    )
  ) {
    previous.sync()
    return
  }
  if (same) previous.view.restore()
  const branches = rows.filter((n) => n.children.length)
  const expanded = same
    ? previous.expanded
    : new Set(
        roots
          .filter(
            (n) => n.children.length && (!world.wildlife?.actors[n.id] || n.id === world.wildlife.focus),
          )
          .map((n) => n.key),
      )
  const view = visibility(world, tree, () => {
    sync()
    onChange()
  })
  const list = element('div', 'sl-list')
  list.setAttribute('role', 'list')
  list.setAttribute('aria-label', 'Scene layers')
  const tools = element('div', 'sl-tools')
  const search = element('input', 'sl-search')
  search.id = 'layer-search'
  search.type = 'search'
  search.placeholder = 'Find a layer or part'
  search.setAttribute('aria-label', search.placeholder)
  if (same) search.value = previous.search.value
  const searchBox = element('div', 'sl-search-box')
  searchBox.append(glyph(Search), search)
  const all = action('sl-all', ChevronsUpDown, 'Expand all', () => {
    const open = branches.some((n) => !expanded.has(n.key))
    search.value = ''
    expanded.clear()
    if (open) for (const n of branches) expanded.add(n.key)
    draw()
    list.scrollTop = 0
  })
  all.hidden = !branches.length
  tools.append(searchBox, all)
  tools.hidden = !branches.length && rows.length < 7
  const status = element('div', 'sl-status')
  const info = element('span', 'sl-info')
  info.setAttribute('role', 'status')
  const reset = action('sl-restore', Undo2, 'Restore', () => view.reset())
  reset.id = 'layer-restore'
  const resetLabel = element('span', '')
  reset.append(resetLabel)
  status.append(info, reset)
  container.replaceChildren(...(tools.hidden ? [] : [tools]), list, status)
  container.classList.add('sl-layers')
  container.classList.toggle('sl-nested', !!branches.length)
  const controls = new Map()
  function sync() {
    let hidden = 0
    for (const row of rows) if (!row.visible()) hidden++
    const active = view.solo
    status.hidden = !active && !hidden
    info.textContent = active ? 'Solo · ' + active.name : hidden + ' hidden'
    resetLabel.textContent = active ? 'Restore' : 'Show all'
    reset.title = active ? 'Restore previous visibility' : 'Show all layers'
    reset.setAttribute('aria-label', reset.title)
    for (const [row, { line, input, solo }] of controls) {
      input.checked = view.visible(row)
      input.disabled = !!active
      line.classList.toggle('sl-muted', !input.checked)
      line.classList.toggle('sl-active', active === row)
      solo.setAttribute('aria-pressed', String(active === row))
      solo.title = row.cutterOnly
        ? 'A cut needs its surrounding surface'
        : active === row
          ? 'Restore previous visibility'
          : 'Solo ' + row.name
    }
  }
  function draw() {
    const query = fold(search.value)
    const matches = new Set()
    if (query)
      for (const row of rows) {
        if (!fold(row.name).includes(query)) continue
        for (let n = row; n; n = n.parent) matches.add(n)
      }
    const collapsed = branches.some((n) => !expanded.has(n.key))
    all.title = collapsed ? 'Expand all' : 'Collapse all'
    all.setAttribute('aria-label', all.title)
    all.replaceChildren(glyph(collapsed ? ChevronsUpDown : ChevronsDownUp))
    const scroll = list.scrollTop
    controls.clear()
    const fragment = document.createDocumentFragment()
    function append(row, level) {
      if (query && !matches.has(row)) return
      const line = element('div', 'sl-row')
      line.setAttribute('role', 'listitem')
      line.dataset.layer = row.root?.id ?? row.id
      if (row.program) line.dataset.definition = row.id
      line.style.setProperty('--nest', Math.min(level, 6))
      const hasChildren = row.children.length > 0
      const open = query ? row.children.some((n) => matches.has(n)) : expanded.has(row.key)
      const title = element('span', 'sl-name', row.name)
      title.title = row.name
      const input = element('input', 'sl-switch')
      input.type = 'checkbox'
      input.setAttribute('aria-label', row.name)
      input.onchange = () => view.toggle(row, input.checked)
      if (hasChildren) {
        const expand = action(
          'sl-expand',
          ChevronRight,
          (open ? 'Collapse ' : 'Expand ') + row.name,
          () => {
            if (query) {
              search.value = ''
              for (let n = row.parent; n; n = n.parent) expanded.add(n.key)
            }
            if (open) expanded.delete(row.key)
            else expanded.add(row.key)
            draw()
            const target = controls.get(row).line.querySelector('.sl-expand')
            target.focus({ preventScroll: true })
            target.scrollIntoView({ block: 'nearest' })
          },
        )
        expand.setAttribute('aria-expanded', String(open))
        expand.append(title, element('span', 'sl-count', row.children.length))
        line.append(expand)
      } else {
        const label = element('label', 'sl-leaf')
        input.id = 'sl-visible-' + controls.size
        label.htmlFor = input.id
        label.append(title)
        line.append(label)
      }
      const solo = action('sl-solo', Focus, 'Solo ' + row.name, () => view.isolate(row))
      if (row.cutterOnly) {
        solo.disabled = true
        solo.setAttribute('aria-label', 'Subtractive cut · ' + row.name)
      }
      const toggle = element('label', 'sl-toggle')
      toggle.append(input)
      line.append(solo, toggle)
      controls.set(row, { line, input, solo })
      fragment.append(line)
      if (open) for (const child of row.children) append(child, level + 1)
    }
    for (const root of roots) append(root, 0)
    if (!controls.size)
      fragment.append(element('div', 'sl-empty', query ? 'No matching layers' : 'No layers'))
    list.replaceChildren(fragment)
    list.scrollTop = scroll
    sync()
  }
  search.oninput = () => {
    draw()
    list.scrollTop = 0
  }
  search.onkeydown = (e) => {
    if (e.key === 'Escape' && search.value) {
      e.stopPropagation()
      e.preventDefault()
      search.value = ''
      draw()
    }
  }
  sessions.set(container, { world, rows, expanded, view, sync, search })
  draw()
}
