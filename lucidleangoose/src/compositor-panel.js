// The Compositor sheet: the node graph from cameras to outputs, in the Lucid node editor's look (ne-* classes,
// node-ui-layout sizes). Touch first: drag the board to pan, pinch or wheel to zoom, tap an output pin and then
// an input pin to connect. Every edit applies at once; a graph the runtime refuses keeps the last good one and
// shows why. Opened by the top-bar button or ?comp in the address. Design: docs/compositor-20261215.md
import { Blend, Camera, Link, Plus, Trash2, Workflow, X } from 'lucide'
import { drawable, layer } from './engine/person-layers.js'
import { NODE_TYPES } from './engine/compositor.js'
import { withAllParts } from './engine/compositor.js'
import { personPanel } from './person-panel.js'
import { button, div, el, icon } from './node-ui-controls.js'
import { curve, row, top, width } from './node-ui-layout.js'
import './compositor-panel.css'

const TONES = { part: '#f1d486', 'part-op': '#f595bc', join: '#80ead4', source: '#80ead4', 'camera-op': '#76bfef', 'image-op': '#c2acff', output: '#ffb178' }
const COLUMN = { part: 0, 'part-op': 1, join: 2, source: 3, 'camera-op': 4, 'image-op': 5, output: 6 }
const GAP_X = 72
const GAP_Y = 26

export function compositorPanel(compositor) {
  // ---- the opener in the top bar, before Settings
  const opener = el('button', 'glass')
  opener.type = 'button'
  opener.id = 'comp-open'
  opener.title = 'Compositor: looks, cameras and panels'
  opener.setAttribute('aria-label', 'Compositor')
  opener.setAttribute('aria-haspopup', 'dialog')
  opener.append(icon(Blend))
  document.querySelector('#scene-header .tools')?.insertBefore(opener, document.querySelector('#settings'))

  const dialog = el('dialog')
  dialog.id = 'comp-editor'
  dialog.setAttribute('aria-label', 'Compositor')
  dialog.style.setProperty('--node-width', width + 'px')
  dialog.style.setProperty('--node-row', row + 'px')
  dialog.style.setProperty('--node-top', top + 'px')

  const presets = el('select', 'ce-presets')
  presets.setAttribute('aria-label', 'Preset')
  for (const p of compositor.presets()) {
    const o = el('option', '', p.label)
    o.value = p.id
    o.title = p.note
    presets.append(o)
  }
  const custom = el('option', '', 'Custom')
  custom.value = ''
  custom.disabled = true
  presets.append(custom)
  presets.onchange = () => presets.value && apply({ preset: presets.value })

  const adder = el('select', 'ce-add')
  adder.setAttribute('aria-label', 'Add a node')
  adder.append(Object.assign(el('option', '', '+ Node'), { value: '' }))
  for (const [type, t] of Object.entries(NODE_TYPES)) adder.append(Object.assign(el('option', '', t.label), { value: type, title: t.note }))
  adder.onchange = () => {
    if (adder.value) addNode(adder.value)
    adder.value = ''
  }

  /** The graph of the board: with a node for every layer of the person that has data. A node that changes nothing is not in the link. */
  const boardGraph = () => {
    const [who] = compositor.people()
    return who ? withAllParts(compositor.graph(), who, compositor.person(who).filter((l) => drawable(l.state)).map((l) => l.id)) : compositor.graph()
  }

  const status = el('p', 'ce-status')
  status.setAttribute('role', 'status')
  status.setAttribute('aria-live', 'polite')
  const header = div('ne-header')
  const brand = div('ne-brand')
  brand.append(icon(Workflow), el('strong', '', 'Compositor'))
  header.append(
    brand,
    presets,
    adder,
    button('Copy the link to this look', Link, copyLink),
    button('Close', X, close),
  )
  const board = div('ne-board')
  board.tabIndex = 0
  const world = div('ne-world')
  const wires = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  wires.classList.add('ne-wires')
  world.append(wires)
  board.append(world)
  const pane = div('ne-pane')
  pane.append(board)
  dialog.append(header, pane, status)
  document.body.append(dialog)

  // ---- state
  let graph = null
  let pos = new Map()
  let armed = null // the node id whose output pin was tapped
  let view = { x: 16, y: 16, k: 0.8 }
  let columns = 4
  const place = () => (world.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.k})`)

  function say(text, bad = false) {
    status.textContent = text
    status.classList.toggle('bad', bad)
  }
  function apply(x) {
    try {
      compositor.set(x)
      const s = compositor.get()
      say('Look: ' + (s.preset ?? 'custom') + ' · comp=' + s.short)
    } catch (e) {
      say(String(e?.message || e), true)
    }
    draw()
  }
  const edit = (fn) => {
    const g = structuredClone(boardGraph())
    delete g.preset
    try {
      fn(g)
    } catch (e) {
      return say(String(e?.message || e), true)
    }
    apply({ graph: g })
  }

  function addNode(type) {
    edit((g) => {
      let n = 1
      while (g.nodes.some((x) => x.id === type + n)) n++
      const node = { id: type + n, type, in: [] }
      // Put a new operation just before the main output, so it shows at once.
      const kind = NODE_TYPES[type].kind
      if (kind === 'camera-op' || kind === 'image-op') {
        const main = g.nodes.find((x) => x.type === 'main')
        node.in = main.in.slice()
        main.in = [node.id]
      } else if (type === 'join') {
        for (const n of g.nodes) if (n.type === 'camera' || n.type === 'drone') n.in = [...n.in, node.id]
      } else if (kind === 'part' || kind === 'part-op') {
        const join = g.nodes.find((x) => x.type === 'join')
        if (kind === 'part-op') { if (!join?.in.length) throw Error('Add a layer of a person first.'); node.in = [join.in.pop()] }
        if (join) join.in.push(node.id)
        else {
          g.nodes.push({ id: 'people', type: 'join', in: [node.id] })
          for (const n of g.nodes) if (n.type === 'camera' || n.type === 'drone') n.in = [...n.in, 'people']
        }
      } else if (kind === 'output') {
        const cam = g.nodes.find((x) => x.type === 'camera')
        if (cam) node.in = [cam.id]
      } else if (type === 'camera' || type === 'drone') {
        const layers = g.nodes.find((x) => x.type === 'layers')
        if (layers) node.in = [layers.id]
      }
      g.nodes.push(node)
    })
  }
  function removeNode(id) {
    edit((g) => {
      const gone = g.nodes.find((n) => n.id === id)
      // A layer goes away with the operations that follow it.
      if (gone.type === 'part') {
        const chain = new Set([id])
        for (let more = true; more; ) {
          more = false
          for (const n of g.nodes) if (NODE_TYPES[n.type].kind === 'part-op' && !chain.has(n.id) && chain.has(n.in[0])) more = !!chain.add(n.id)
        }
        g.nodes = g.nodes.filter((n) => !chain.has(n.id))
        for (const n of g.nodes) n.in = n.in.filter((x) => !chain.has(x))
        return
      }
      g.nodes = g.nodes.filter((n) => n.id !== id)
      // Bridge over a removed operation: its downstream takes its input.
      for (const n of g.nodes) n.in = n.in.flatMap((x) => (x === id ? (gone.in ?? []) : [x]))
    })
  }
  function connect(from, to) {
    edit((g) => {
      const n = g.nodes.find((x) => x.id === to)
      n.in = NODE_TYPES[n.type].inputs === 'any' ? [...new Set([...n.in, from])] : [from]
    })
  }

  // ---- layout: columns by kind, rows in graph order
  function layoutNodes(nodes) {
    const cols = [0, 0, 0, 0, 0, 0, 0]
    const out = new Map()
    // Only the kinds in the graph take a column (no empty column on a phone).
    const used = [...new Set(nodes.map((n) => COLUMN[NODE_TYPES[n.type].kind]))].sort()
    columns = used.length
    for (const n of nodes) {
      const c = used.indexOf(COLUMN[NODE_TYPES[n.type].kind])
      const h = top + (Object.keys(NODE_TYPES[n.type].params).length + 1) * row + 8
      out.set(n.id, { x: c * (width + GAP_X), y: cols[c], h })
      cols[c] += h + GAP_Y
    }
    return out
  }

  function paramEditor(node, key, p) {
    const label = p.label ?? key
    let control
    if (p.type === 'enum') {
      control = el('select')
      for (const v of p.values) control.append(Object.assign(el('option', '', v), { value: v }))
      control.value = String(node[key])
    } else if (p.type === 'boolean') {
      control = el('input')
      control.type = 'checkbox'
      control.checked = !!node[key]
    } else if (p.type === 'number') {
      control = el('input')
      control.type = 'number'
      control.min = p.min
      control.max = p.max
      control.step = p.max - p.min > 20 ? 1 : 0.05
      control.value = node[key]
    } else {
      control = el('input')
      control.type = 'text'
      control.value = node[key]
      control.maxLength = 64
    }
    control.setAttribute('aria-label', node.id + ' · ' + label)
    control.onchange = () =>
      edit((g) => {
        const n = g.nodes.find((x) => x.id === node.id)
        n[key] = p.type === 'boolean' ? control.checked : p.type === 'number' ? Number(control.value) : control.value
      })
    const slot = div('ne-slot')
    const name = el('span', 'ne-port-name', label)
    name.title = label
    const values = div('ne-values')
    values.append(control)
    slot.append(name, values)
    return slot
  }

  function draw() {
    graph = boardGraph()
    const state = compositor.get()
    presets.value = state.preset ?? ''
    pos = layoutNodes(graph.nodes)
    world.replaceChildren(wires)
    const paths = []
    for (const n of graph.nodes) {
      const t = NODE_TYPES[n.type]
      const p = pos.get(n.id)
      const box = div('ne-node')
      box.style.setProperty('--tone', TONES[t.kind])
      box.style.transform = `translate(${p.x}px, ${p.y}px)`
      box.dataset.id = n.id
      box.title = t.note
      const head = div('ne-head')
      head.append(icon(t.kind === 'source' ? Camera : t.kind === 'output' ? Workflow : Blend), el('strong', '', n.type === 'part' ? layer(n.layer)?.label ?? t.label : t.label), el('small', 'ce-id', n.id))
      if (!(n.type === 'main')) head.append(button('Remove ' + n.id, Trash2, () => removeNode(n.id)))
      const outRow = div('ne-output')
      outRow.append(el('small', '', t.kind))
      if (t.inputs !== 0) {
        const pin = el('button', 'ne-pin ne-in' + (n.in.length ? ' ne-used' : ''))
        pin.type = 'button'
        pin.style.setProperty('--pin', TONES[t.kind])
        pin.setAttribute('aria-label', 'Input of ' + n.id + (armed ? ': connect ' + armed + ' here' : ''))
        pin.onclick = (e) => {
          e.stopPropagation()
          if (armed && armed !== n.id) {
            const from = armed
            armed = null
            board.classList.remove('ne-linking')
            connect(from, n.id)
          }
        }
        outRow.append(pin)
      }
      if (t.kind !== 'output') {
        const pin = el('button', 'ne-pin ne-out' + (armed === n.id ? ' ne-armed' : ''))
        pin.type = 'button'
        pin.style.setProperty('--pin', TONES[t.kind])
        pin.setAttribute('aria-label', 'Output of ' + n.id + ': tap, then tap an input')
        pin.onclick = (e) => {
          e.stopPropagation()
          armed = armed === n.id ? null : n.id
          board.classList.toggle('ne-linking', !!armed)
          say(armed ? 'Now tap the input pin of a node to connect ' + armed + '.' : '')
          draw()
        }
        outRow.append(pin)
      }
      box.append(head, outRow, ...Object.entries(t.params).map(([k, spec]) => paramEditor(n, k, spec)))
      world.append(box)
      for (const from of n.in) {
        const a = pos.get(from)
        if (a) paths.push({ d: curve({ x: a.x + width, y: a.y + top + row / 2 }, { x: p.x, y: p.y + top + row / 2 }), tone: TONES[NODE_TYPES[graph.nodes.find((x) => x.id === from).type].kind] })
      }
    }
    wires.replaceChildren(
      ...paths.map(({ d, tone }) => {
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
        path.setAttribute('d', d)
        path.setAttribute('stroke', tone)
        path.setAttribute('stroke-width', '2.2')
        return path
      }),
    )
    place()
  }

  // ---- pan and zoom (one finger pans, two pinch, wheel zooms)
  const pointers = new Map()
  let pinch = null
  board.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.ne-node')) return
    board.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()]
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), k: view.k }
    }
  })
  board.addEventListener('pointermove', (e) => {
    const was = pointers.get(e.pointerId)
    if (!was) return
    const now = { x: e.clientX, y: e.clientY }
    pointers.set(e.pointerId, now)
    if (pointers.size === 2 && pinch) {
      const [a, b] = [...pointers.values()]
      view.k = Math.min(2, Math.max(0.3, (pinch.k * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.d))
    } else {
      view.x += now.x - was.x
      view.y += now.y - was.y
    }
    place()
  })
  const up = (e) => {
    pointers.delete(e.pointerId)
    if (pointers.size < 2) pinch = null
  }
  board.addEventListener('pointerup', up)
  board.addEventListener('pointercancel', up)
  board.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      view.k = Math.min(2, Math.max(0.3, view.k * Math.exp(-e.deltaY / 400)))
      place()
    },
    { passive: false },
  )
  board.addEventListener('click', (e) => {
    if (armed && !e.target.closest('.ne-node')) {
      armed = null
      board.classList.remove('ne-linking')
      draw()
    }
  })

  async function copyLink() {
    const link = location.href
    try {
      await navigator.clipboard.writeText(link)
      say('Link copied: ' + link)
    } catch {
      say(link)
    }
  }
  function open() {
    if (!dialog.open) dialog.showModal()
    opener.setAttribute('aria-expanded', 'true')
    draw()
    view.k = Math.min(1, Math.max(compositor.people().length ? 0.6 : 0.3, (innerWidth - 24) / (columns * width + (columns - 1) * GAP_X)))
    place()
    const s = compositor.get()
    say(s.error ? s.error : (compositor.people().length ? 'First column: the layers of the person · ' : '') + 'Look: ' + (s.preset ?? 'custom') + ' · tap a preset, or edit a node', !!s.error)
  }
  function close() {
    dialog.close()
    opener.setAttribute('aria-expanded', 'false')
  }
  const layers = personPanel(compositor, { openBoard: open })
  // In a world with a person the button opens the list of layers; the node board is one tap further.
  opener.onclick = () => (dialog.open ? close() : layers.shown ? layers.close() : compositor.people().length ? layers.open() : open())
  compositor.onChange(() => dialog.open && draw())
  return { open, close, layers, dialog, addNode: (t) => addNode(t) }
}
