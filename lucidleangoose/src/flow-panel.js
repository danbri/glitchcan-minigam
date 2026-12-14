import { createLucidFlow } from './engine/lucid-flow.js'
import './flow-panel.css'

// Explore a single operation and its direct dependencies at a time. This
// keeps shared definitions and cycles in a physics solver navigable on phones.
export function flowPanel(doc, start) {
  const { root, nodes, edges } = createLucidFlow(doc)
  function el(tag, cls, text = '') {
    const e = document.createElement(tag)
    e.className = cls
    e.textContent = text
    return e
  }
  const panel = el('div', 'lc-flow')
  const bar = el('div', 'lf-bar')
  const back = el('button', 'lf-back', '← Back')
  const home = el('button', 'lf-home', 'Root')
  const menu = el('select', 'lf-menu')
  menu.id = 'lucid-flow-node'
  menu.setAttribute('aria-label', 'Inspect a node')
  const counter = el('span', 'lf-count', nodes.size + ' nodes · ' + edges.length + ' links')
  bar.append(back, home, menu, counter)
  const groups = new Map()
  for (const n of nodes.values()) {
    if (!groups.has(n.kind)) {
      const group = el('optgroup', '')
      group.label = n.kind
      groups.set(n.kind, group)
      menu.append(group)
    }
    const label =
      n.id === root
        ? 'Root · ' + n.op
        : n.kind === 'Field' || n.kind === 'Expression'
          ? n.name + ' · ' + n.id
          : n.name
    groups.get(n.kind).append(new Option(label, n.id))
  }
  const board = el('div', 'lf-board')
  panel.append(bar, board)
  let active
  const history = []
  const kind = (n) =>
    n.kind === 'Field' || n.kind === 'Definition'
      ? 'shape'
      : n.kind === 'Physics' || n.kind === 'Constraint'
        ? 'sim'
        : n.kind === 'Rig' || n.kind === 'Clock'
          ? 'rig'
          : 'input'
  function show(id, remember = true) {
    if (active === id) return
    if (active && remember) history.push(active)
    active = id
    menu.value = id
    back.disabled = !history.length
    home.disabled = id === root
    const node = nodes.get(id)
    const focus = el('div', 'lf-focus')
    focus.dataset.kind = kind(node)
    focus.setAttribute('aria-live', 'polite')
    focus.append(el('small', 'lf-cap', node.kind), el('strong', '', node.name), el('code', '', node.id))
    if (node.op !== node.name) focus.append(el('span', 'lf-op', node.op))
    const fields = Object.entries(node.data ?? {}).filter(
      ([key, x]) =>
        ![
          'type',
          'comment',
          'description',
          'notes',
          'glsl',
          'id',
          'child',
          'children',
          'followers',
          'coupling',
        ].includes(key) && typeof x !== 'object',
    )
    if (node.kind === 'Parameter') focus.append(el('code', 'lf-value', JSON.stringify(node.data.value)))
    else if (node.op === 'argument') focus.append(el('code', 'lf-value', JSON.stringify(node.data)))
    else if (node.kind !== 'Binding')
      for (const [key, x] of fields.slice(0, 5)) focus.append(el('code', 'lf-value', key + ' = ' + x))
    for (const [key, x] of Object.entries(node.data?.params ?? {})) {
      if (typeof x === 'number' || (Array.isArray(x) && x.every(Number.isFinite)))
        focus.append(el('code', 'lf-value', key + ' = ' + JSON.stringify(x)))
    }
    if (node.data?.comment || node.data?.description)
      focus.append(el('p', '', node.data.comment || node.data.description))
    const centre = el('div', 'lf-centre')
    centre.append(el('h3', 'lf-title', 'Selected node'), focus)
    function column(dir) {
      const upstream = dir === 'inputs'
      const list = el('div', 'lf-list ' + dir)
      list.append(el('h3', 'lf-title', (upstream ? 'Inputs' : 'Outputs') + ' · ' + node[dir].length))
      for (const e of node[dir]) {
        const other = nodes.get(upstream ? e.from : e.to)
        const b = el('button', 'lf-link')
        b.dataset.kind = kind(other)
        b.dataset.node = other.id
        b.title = other.id + ' · ' + e.port
        const caption = e.kind === 'definition' && !upstream ? other.id : e.port
        b.append(
          el('small', 'lf-cap', other.kind),
          el('strong', '', other.name),
          el('code', '', caption),
        )
        b.onclick = () => show(other.id)
        list.append(b)
      }
      if (!node[dir].length)
        list.append(
          el(
            'p',
            'lf-empty',
            upstream ? 'No incoming links' : id === root ? 'Scene output' : 'No outgoing links',
          ),
        )
      return list
    }
    board.replaceChildren(column('inputs'), centre, column('outputs'))
    board.scrollTop = 0
  }
  back.onclick = () => show(history.pop(), false)
  home.onclick = () => show(root)
  menu.onchange = () => show(menu.value)
  show(nodes.has(start) ? start : root)
  return panel
}
