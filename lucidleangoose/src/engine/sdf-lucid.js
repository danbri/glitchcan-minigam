// Lucid stores a tree with reusable defs and named variables. Convert it to
// ordinary JSON so an imported model can be edited, serialized and reloaded.
export function fromLucid(doc, vars = {}) {
  const nodes = Object.create(null)
  const values = new Map()
  const refs = new Map()
  for (const [name, param] of Object.entries(doc.params ?? {})) values.set(name, param.value)
  for (const body of doc.physics?.bodies ?? []) values.set('phys_' + body.name, body.pos)
  for (const [name, value] of Object.entries(vars)) values.set(name, value)

  function resolve(value) {
    if (Array.isArray(value)) return value.map(resolve)
    if (value && typeof value === 'object') {
      if (value.var && values.has(value.var)) return values.get(value.var)
      throw new Error('Unsupported Lucid expression or variable ' + JSON.stringify(value))
    }
    return value
  }

  let next = 0
  function visit(item, inheritedColor) {
    if (++next > 192) throw new Error('Lucid document too large')
    const { type, params = {}, transform = {} } = item
    const { translate, rotate, scale, ...unsupported } = transform
    if (Object.keys(unsupported).length) throw new Error('Unsupported Lucid transform')
    const name = translate?.var
    const id = name?.startsWith('phys_') ? name : 'n' + next
    if (Object.hasOwn(nodes, id)) throw new Error('Duplicate Lucid binding ' + id)
    const n = (nodes[id] = { type })
    if (translate !== undefined) n.position = resolve(translate)
    if (rotate !== undefined) n.rotation = resolve(rotate).map((v) => (v * Math.PI) / 180)
    if (scale !== undefined) n.scale = resolve(scale)
    const color = resolve(params.color) ?? inheritedColor
    const r = resolve(params.r)
    switch (type) {
      case 'material':
      case 'transform':
        n.type = 'union'
        n.inputs = [visit(item.child, color)]
        break
      case 'ref': {
        if (!Object.hasOwn(doc.defs ?? {}, item.id)) throw new Error('Missing Lucid def ' + item.id)
        const key = JSON.stringify([item.id, color])
        if (refs.get(key) === null) throw new Error('Cyclic Lucid def ' + item.id)
        if (!refs.has(key)) {
          refs.set(key, null)
          refs.set(key, visit(doc.defs[item.id], color))
        }
        n.type = 'union'
        n.inputs = [refs.get(key)]
        break
      }
      case 'group':
      case 'union':
      case 'subtract':
      case 'intersect':
      case 'smoothUnion':
        if (type === 'group') n.type = 'union'
        n.inputs = item.children.map((child) => visit(child, color))
        if (type === 'smoothUnion') n.k = resolve(item.k ?? params.k ?? 0.1)
        break
      case 'sphere':
        n.radius = r ?? 1
        break
      case 'ellipsoid':
        n.radii = resolve(params.radii ?? [1, 0.5, 0.5])
        break
      case 'box':
        n.size = resolve(params.size ?? [1, 1, 1]).map((v) => v * 2)
        n.round = resolve(params.round ?? 0)
        break
      case 'torus':
        n.radius = resolve(params.major ?? 1)
        n.tube = resolve(params.minor ?? 0.3)
        break
      case 'capsule':
      case 'cylinder':
        n.radius = r ?? (type === 'capsule' ? 0.25 : 0.5)
        n.height = 2 * resolve(params.h ?? 1)
        break
      default:
        throw new Error('Unsupported Lucid node ' + type)
    }
    if (!n.inputs) n.color = color ?? [0.8, 0.8, 0.8]
    return id
  }
  return { root: visit(doc.root), nodes }
}
