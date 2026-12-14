import { ChevronsDownUp, ChevronDown, ChevronRight, CornerLeftUp, ArrowUpRight, Search } from 'lucide'
import { button, div, el, icon } from './node-ui-controls.js'
import { nodeTree, nodeLabel, searchTree, trailNames } from './node-map.js'

export function nodeMap(editor, style, navigate) {
  const view = div('ne-map')
  view.hidden = true
  const controls = div('ne-map-controls')
  const search = el('input')
  search.id = 'node-map-search'
  search.type = 'search'
  search.placeholder = 'Search all nodes'
  search.setAttribute('aria-label', search.placeholder)
  const collapse = button(
    'Collapse to output',
    ChevronsDownUp,
    () => {
      search.value = ''
      expanded.clear()
      expanded.add(editor.root)
      render()
      list.scrollTop = 0
    },
    null,
    'map-collapse',
  )
  controls.append(icon(Search), search, collapse)
  const meta = div('ne-map-meta')
  const count = el('span')
  count.setAttribute('aria-live', 'polite')
  const location = el('span', 'ne-map-route')
  meta.append(location, count)
  const list = div('ne-map-list')
  list.setAttribute('aria-label', 'Node hierarchy')
  list.setAttribute('role', 'list')
  view.append(meta, list)
  const expanded = new Set()
  let tree, current
  function refresh(id) {
    const first = !tree
    tree = nodeTree(editor.nodes, editor.root)
    if (first) {
      expanded.add(editor.root)
      // Expose the main anatomical branches, including a transformed head.
      for (const entry of tree.roots[0]?.children ?? []) {
        if (entry.node.op === 'transform' || entry.node.op === 'ref') expanded.add(entry.node.id)
        if (entry.node.op === 'transform') {
          for (const child of entry.children) if (child.node.op === 'ref') expanded.add(child.node.id)
        }
      }
    }
    current = id
    reveal(tree.locations.get(id))
  }

  function reveal(entry) {
    search.value = ''
    for (let p = entry?.parent; p; p = p.parent) expanded.add(p.node.id)
    render(entry)
  }

  function row(entry, depth, filtered) {
    const { node, children, shared } = entry
    const { id, op, kind } = node
    const label = id === editor.root ? 'Output' : nodeLabel(entry)
    const [glyph, tone] = style(node)
    const item = div('ne-map-row')
    item.dataset.id = id
    item.setAttribute('role', 'listitem')
    if (current === id && !shared) item.setAttribute('aria-current', 'true')
    item.style.setProperty('--depth', Math.min(7, depth))
    item.style.setProperty('--tone', tone)
    const open = expanded.has(id)
    if (shared || filtered) {
      const jump = button('Locate ' + label + ' in hierarchy', CornerLeftUp, () =>
        reveal(shared || entry),
      )
      jump.className = 'ne-map-jump'
      item.append(jump)
    } else if (children.length) {
      const toggle = button(
        (open ? 'Collapse ' : 'Expand ') + label,
        open ? ChevronDown : ChevronRight,
        () => {
          if (open) expanded.delete(id)
          else expanded.add(id)
          render(entry, true)
        },
      )
      toggle.className = 'ne-map-expand'
      toggle.setAttribute('aria-expanded', String(open))
      item.append(toggle)
    } else item.append(div('ne-map-end'))
    const target = button('Open ' + label + ' in graph', glyph, () => navigate(id))
    target.className = 'ne-map-open'
    const path = trailNames(entry).join(' › ')
    target.title = path + ' · ' + id
    const name = div('ne-map-name', label)
    if (filtered && entry.parent) name.append(el('small', '', trailNames(entry.parent).join(' › ')))
    const shape = /^children\[(\d+)\]$/.exec(entry.edge?.port)
    const detail =
      id === editor.root
        ? op
        : kind === 'Definition'
          ? 'Template · ' + op
          : op === 'ref'
            ? 'Instance'
            : kind === 'Field'
              ? shape
                ? 'Shape ' + (Number(shape[1]) + 1)
                : node.output
              : kind
    target.append(name, el('span', 'ne-map-type', shared ? 'Shared' : detail), icon(ArrowUpRight))
    item.append(target)
    return item
  }

  function render(focus, toggled = false) {
    const term = search.value.trim()
    const entries = []
    function visible(entry, depth) {
      entries.push({ entry, depth })
      if (expanded.has(entry.node.id)) for (const child of entry.children) visible(child, depth + 1)
    }
    if (term) {
      for (const entry of searchTree(tree, term)) entries.push({ entry, depth: 0 })
    } else {
      let section = false
      for (const root of tree.roots) {
        if (root.node.id !== editor.root && !section) {
          section = true
          entries.push({})
        }
        visible(root, 0)
      }
    }
    if (term) {
      location.textContent = 'Locate a match or open it in Graph'
    } else if (focus && !focus.output) {
      const trail = trailNames(focus)
      location.textContent = (trail.length > 3 ? '… › ' : '') + trail.slice(-3).join(' › ')
      location.title = trail.join(' › ')
    } else {
      location.textContent = 'Expand inputs or open a node in Graph'
    }
    count.textContent =
      (term ? entries.length : editor.nodes.size).toLocaleString() + (term ? ' found' : ' nodes')
    const index = focus ? entries.findIndex((e) => e.entry === focus) : -1
    const scroll = list.scrollTop
    list.replaceChildren()
    if (!entries.length) list.append(div('ne-empty', term ? 'No matching nodes' : 'No nodes yet'))
    let cursor = 0
    function more(end) {
      const fragment = document.createDocumentFragment()
      for (; cursor < Math.min(end, entries.length); cursor++) {
        const { entry, depth } = entries[cursor]
        fragment.append(entry ? row(entry, depth, term) : div('ne-map-section', 'Other branches'))
      }
      list.append(fragment)
    }
    // Render long searches in batches, keeping an uninterrupted scroll surface.
    more(Math.max(index + 32, Math.ceil(scroll / 40) + 60))
    list.onscroll = () => {
      if (cursor < entries.length && list.scrollTop + list.clientHeight > list.scrollHeight - 350)
        more(cursor + 60)
    }
    list.scrollTop = toggled ? scroll : 0
    if (index < 0) return
    const item = list.children[index]
    if (toggled) {
      item.querySelector('button').focus({ preventScroll: true })
      if (item.offsetTop + 2 * item.offsetHeight > list.scrollTop + list.clientHeight) {
        list.scrollTop = item.offsetTop - list.clientHeight / 3
      }
    } else {
      if (index > 0) list.scrollTop = item.offsetTop - list.clientHeight / 3
      if (focus.node.id !== current) {
        item.classList.add('ne-located')
        item.querySelector('.ne-map-open').focus({ preventScroll: true })
      }
    }
  }

  search.oninput = () => {
    list.scrollTop = 0
    render()
  }
  search.onkeydown = (e) => {
    if (e.key === 'Enter') list.querySelector('.ne-map-open')?.click()
  }
  return { view, controls, refresh, search }
}
