import {
  createElement,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Focus,
  Search,
  Undo2,
} from 'lucide'
import './scene-layers.css'

const sessions = new WeakMap()
const glyph = (shape) => createElement(shape, { 'aria-hidden': 'true' })
const text = (value) =>
  String(value)
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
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

// A field can be attached to the layer itself or nested under a moving actor.
// Walk only into unregistered children. Another layer owns its own subtree.
function layersOf(world, names) {
  const owners = new Map()
  for (const [id, members] of world.layers) for (const object of members) owners.set(object, id)
  const roots = [],
    rows = [],
    programs = new Set()
  for (const [id, members] of world.layers) {
    const fallback = { donkey: 'Bramble', squibb: 'Squibb' }
    const name = Object.hasOwn(names, id)
      ? names[id]
      : Object.hasOwn(fallback, id)
        ? fallback[id]
        : text(id)
    const root = {
      name,
      id,
      key: JSON.stringify([id]),
      children: [],
      visible: () => [...members].some((object) => object.visible !== false),
    }
    roots.push(root)
    rows.push(root)
    const seen = new Set()
    function visit(object) {
      if (seen.has(object) || (owners.has(object) && owners.get(object) !== id)) return
      seen.add(object)
      const program = object.program?.layerTree ? object.program : object.definitionLayers
      if (program?.layerTree?.length && !programs.has(program)) {
        programs.add(program)
        const instance = programs.size
        function add(parent, part) {
          const row = {
            parent,
            program,
            root,
            id: part.id,
            name: text(part.name),
            cutterOnly: part.cutterOnly,
            children: [],
            key: JSON.stringify([id, instance, part.id]),
            visible: () => part.visible !== false,
          }
          rows.push(row)
          parent.children.push(row)
          for (const child of part.children ?? []) add(row, child)
        }
        for (const part of program.layerTree) add(root, part)
      }
      for (const child of object.children ?? []) visit(child)
    }
    for (const object of members) visit(object)
  }
  // Put expandable definitions in reach even when the city has many
  // environment layers and the phone sheet can only show three rows.
  roots.sort((a, b) => Number(!!b.children.length) - Number(!!a.children.length))
  return { roots, rows, programs }
}
function contains(parent, row) {
  for (let node = row; node; node = node.parent) if (node === parent) return true
  return false
}

// A normal toggle leaves descendant preferences untouched. Revealing a deep
// selection reopens its ancestors. Solo is a reversible scene-wide operation.
function visibility(world, { rows, programs }, changed) {
  let solo = null,
    saved
  function apply(states) {
    const batches = new Map()
    for (const [row, value] of states) {
      if (row.visible() === value) continue
      if (!row.program) world.show(row.id, value)
      else {
        if (!batches.has(row.program)) batches.set(row.program, new Map())
        batches.get(row.program).set(row.id, value)
      }
    }
    for (const [program, batch] of batches) {
      if (program.setLayerVisibility) program.setLayerVisibility(batch)
      else for (const [id, value] of batch) program.setLayerVisible(id, value)
    }
  }
  function restore() {
    if (!solo) return
    solo.program?.setLayerSolo?.(null)
    apply(saved)
    solo = saved = null
  }
  return {
    get solo() {
      return solo
    },
    restore,
    visible(row) {
      if (solo && !contains(solo, row) && !contains(row, solo)) return false
      for (let n = row; n; n = n.parent) if (!n.visible()) return false
      return true
    },
    toggle(row, value) {
      restore()
      const edits = new Map([[row, value]])
      if (value) for (let n = row.parent; n; n = n.parent) edits.set(n, true)
      apply(edits)
      changed()
    },
    isolate(row) {
      const same = row === solo
      restore()
      if (!same) {
        saved = new Map(rows.map((n) => [n, n.visible()]))
        solo = row
        const states = new Map()
        for (const n of rows) {
          if (!n.parent) states.set(n, n === (row.root ?? row))
          else if (contains(row, n) || contains(n, row)) states.set(n, true)
          else if (row.program && (!row.program.setLayerSolo || row.program !== n.program))
            states.set(n, false)
        }
        apply(states)
        row.program?.setLayerSolo?.(row.id)
      }
      changed()
    },
    reset() {
      if (solo) restore()
      else {
        for (const program of programs) program.setLayerSolo?.(null)
        apply(rows.map((row) => [row, true]))
      }
      changed()
    },
  }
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
