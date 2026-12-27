// Trace input edges from the active result. A shared template has one subtree and
// a jump back to it at every other call site. Keep the graph itself untouched.
export function nodeTree(nodes, root) {
  const locations = new Map()
  const roots = []
  function visit(id, parent, edge) {
    const node = nodes.get(id)
    if (!node) return
    const entry = { node, parent, edge, output: id === root, children: [], shared: locations.get(id) }
    if (entry.shared) return entry
    locations.set(id, entry)
    for (const input of node.inputs) {
      const child = visit(input.from, entry, input)
      if (child) entry.children.push(child)
    }
    return entry
  }
  if (nodes.has(root)) roots.push(visit(root))
  // Independent signal outputs, unused definitions and unfinished edits.
  for (const n of nodes.values()) if (!n.outputs.length && !locations.has(n.id)) roots.push(visit(n.id))
  for (const n of nodes.values()) if (!locations.has(n.id)) roots.push(visit(n.id))
  return { locations, roots }
}

const words = (name) => name.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase())
export function nodeLabel({ node, children, shared }) {
  if (node.op === 'ref') return words(node.name.replace(/^ref · /, ''))
  if (node.name !== node.op) return words(node.name)
  // Give wrappers a subject, e.g. "Transform Skull", "Mirror Foreleg" or "Mirror Breast".
  const fields = (shared?.children ?? children).filter((c) => c.edge.kind === 'field')
  const child = fields.length === 1 && fields[0].node
  const subject = child && (child.op === 'ref' || child.name !== child.op) ? ' ' + nodeLabel(fields[0]) : ''
  return words(node.op) + subject
}

export function trailNames(entry) {
  const names = []
  for (let part = entry; part; part = part.parent) {
    const label = part.output ? 'Output' : nodeLabel(part)
    if (label !== names[0]) names.unshift(label)
  }
  return names
}

export function searchTree(tree, query) {
  const key = (s) => s.toLowerCase().replace(/\s/g, '')
  const term = key(query)
  const results = []
  for (const entry of tree.locations.values()) {
    const { name, op, kind, id } = entry.node
    const text = key(
      [
        entry.output ? 'Output' : nodeLabel(entry),
        name,
        op,
        kind === 'Definition' ? 'template' : kind,
        entry.edge?.port,
        id,
      ].join('|'),
    )
    if (text.includes(term)) results.push(entry)
  }
  const priority = ({ node }) => 2 * Number(key(node.name) === term) + Number(node.kind === 'Definition')
  return results.sort((a, b) => priority(b) - priority(a))
}
