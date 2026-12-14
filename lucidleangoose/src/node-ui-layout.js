// Graph coordinates are in CSS pixels at 100%. These metrics also position
// sockets without a forced DOM layout for every link on every pointer move.
export const width = 232
export const row = 32
export const top = 46
export const outputY = top + row / 2
export const inputY = (i) => outputY + row * (i + 1)
export const height = (node) => top + (node.ports.length + 1) * row + 8

// Walk backwards from the output. Shared producers go in the column to the
// left of their earliest consumer. Ignore feedback only for ranking, never
// for rendering. Preserve input order for the initial ordering of siblings.
export function layout({ nodes, root }) {
  const seen = new Set(),
    visiting = new Set(),
    order = [],
    links = new Map()
  function visit(id) {
    if (seen.has(id) || !nodes.has(id)) return
    seen.add(id)
    visiting.add(id)
    const inputs = nodes
      .get(id)
      .inputs.map((e) => e.from)
      .filter((from) => !visiting.has(from))
    links.set(id, inputs)
    inputs.forEach(visit)
    visiting.delete(id)
    order.push(id)
  }
  visit(root)
  for (const n of nodes.values()) if (!n.outputs.length) visit(n.id)
  nodes.forEach((n) => visit(n.id))
  const rank = new Map(),
    columns = []
  for (const id of order.reverse()) {
    const level = rank.get(id) ?? 0
    ;(columns[level] ??= []).unshift(nodes.get(id))
    for (const from of links.get(id)) rank.set(from, Math.max(level + 1, rank.get(from) ?? 0))
  }
  const positions = new Map()
  columns.forEach((column, i) => {
    const gap = 38
    let y = -(column.reduce((sum, n) => sum + height(n) + gap, 0) - gap) / 2
    for (const n of column) {
      positions.set(n.id, { x: -i * (width + 90), y })
      y += height(n) + gap
    }
  })
  // Centre branches on their neighbours, resolving collisions symmetrically.
  function align(column, upstream) {
    const targets = column.map((n) => {
      const by = upstream ? n.inputs : n.outputs
      const ys = by.map((e) => {
        const other = nodes.get(upstream ? e.from : e.to)
        return positions.get(other.id).y + height(other) / 2
      })
      return {
        n,
        y: ys.length ? ys.reduce((a, b) => a + b) / ys.length - height(n) / 2 : positions.get(n.id).y,
      }
    })
    let bottom = -Infinity,
      correction = 0
    for (const { n, y } of targets) {
      const actual = Math.max(y, bottom)
      correction += actual - y
      positions.get(n.id).y = actual
      bottom = actual + height(n) + 38
    }
    for (const n of column)
      positions.get(n.id).y = Math.round(positions.get(n.id).y - correction / column.length)
  }
  for (let i = columns.length - 2; i >= 0; i--) align(columns[i], true)
  for (let i = 1; i < columns.length; i++) align(columns[i], false)
  return positions
}

const handle = (a, b) => Math.max(48, Math.abs(a.x - b.x) * 0.46)

// Symmetric cubic handles put the arrow exactly halfway along the wire.
// Its orientation follows the cubic derivative there, including backwards links.
export function flowArrow(a, b) {
  const angle = (Math.atan2(b.y - a.y, b.x - a.x - handle(a, b)) * 180) / Math.PI
  return `translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2}) rotate(${angle})`
}

export function curve(a, b) {
  const distance = handle(a, b)
  return (
    'M ' +
    a.x +
    ' ' +
    a.y +
    ' C ' +
    (a.x + distance) +
    ' ' +
    a.y +
    ' ' +
    (b.x - distance) +
    ' ' +
    b.y +
    ' ' +
    b.x +
    ' ' +
    b.y
  )
}

// Stable runtime names are shared by the sensor preview and the graph.
// Keep the named controls visible even while a socket is disconnected.
export const instinctIds = [
  '/params/senseHeat',
  '/params/senseImpact',
  '/rig/derived/stimulus',
  '/params/temper',
  '/rig/derived/fury',
  '/params/wings',
  '/rig/derived/display',
  '/params/intensity',
  '/rig/derived/flame',
]

// A field can contain thousands of nodes. Show a local slice of the graph,
// retaining full input and output records in the model for navigation and export.
// Restrict only the set of cards and wires drawn in the current frame.
export function branch(nodes, center, page, extras, instinct) {
  const core = nodes.get(center)
  if (!core) return { ids: new Set(), page: 0, pages: 1 }
  const ids = new Set([center])
  const incoming = [...new Set(core.inputs.map((e) => e.from))]
  const outgoing = [...new Set(core.outputs.map((e) => e.to))]
  const all = incoming.concat(outgoing)
  // Keep even the busiest built-in control's entire neighbourhood together.
  const limit = 64
  const pages = instinct ? 1 : Math.max(1, Math.ceil(all.length / limit))
  page = Math.max(0, Math.min(page, pages - 1))
  if (instinct) {
    for (const id of instinctIds) if (nodes.has(id)) ids.add(id)
    // Follow additional signal inputs introduced by the author. The set
    // grows during iteration and visits shared producers only once.
    for (const id of ids) {
      for (const { from } of nodes.get(id).inputs) {
        const source = nodes.get(from)
        if (source && source.output !== 'field') ids.add(from)
      }
    }
  } else {
    for (const id of all.slice(page * limit, page * limit + limit)) ids.add(id)
    // Give an overview of the templates behind direct references, without
    // traversing into the potentially very large bodies of those templates.
    if (all.length <= 24) {
      for (const id of incoming) {
        const def = nodes.get(id).inputs.find((e) => e.kind === 'definition')
        if (def) ids.add(def.from)
      }
    }
  }
  for (const id of extras) if (nodes.has(id)) ids.add(id)
  return { ids, page, pages }
}
