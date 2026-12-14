export function validateDocument(doc) {
  if (!doc?.root?.type) throw Error('Expected a Lucid document with a root node')
  let budget = doc.fieldVersion === 1 ? 240000 : 48000
  function check(item, depth) {
    if (--budget < 0 || depth > 100) throw Error('Lucid document exceeds the complexity limit')
    if (typeof item === 'number' && !Number.isFinite(item)) throw Error('Expected a finite Lucid number')
    if (item && typeof item === 'object')
      for (const [key, value] of Object.entries(item)) {
        if (key === '__proto__' || key === 'constructor' || key === 'prototype')
          throw Error('Invalid Lucid key')
        check(value, depth + 1)
      }
  }
  check(doc, 0)
}

// Index the authored graph before shader expansion. IDs are JSON pointers into
// the document. Shared definitions have one producer and a separate ref node
// for each call site. A constraint can feed back into a simulated body.
const ptr = (name) => String(name).replaceAll('~', '~0').replaceAll('/', '~1')
const entries = (x) => Object.entries(x ?? {})

export function createLucidFlow(source) {
  validateDocument(source)
  const document = structuredClone(source)
  const fieldGraph = document.fieldVersion === 1
  const nodes = new Map(),
    edges = [],
    symbols = new Map(),
    bodies = new Map()
  function put(id, kind, op, name, data) {
    if (nodes.has(id)) return nodes.get(id)
    const node = { id, kind, op, name, data, inputs: [], outputs: [] }
    nodes.set(id, node)
    return node
  }
  function edge(from, to, port, kind = 'value') {
    if (!from || !to) return
    const e = { from: from.id, to: to.id, port, kind }
    edges.push(e)
    from.outputs.push(e)
    to.inputs.push(e)
  }
  function named(id, kind, op, name, data) {
    const n = put(id, kind, op, name, data)
    symbols.set(name, n)
    return n
  }
  // Primitive values live on their owning node. Nested operators receive
  // their own input slots, preserving argument order and repeated operands.
  function value(v, id, target, port, scope = null) {
    if (Array.isArray(v)) {
      v.forEach((item, i) => value(item, id + '/' + i, target, port + '[' + i + ']', scope))
      return
    }
    const key = typeof v === 'string' ? v : (v?.var ?? (v?.type === 'var' ? v.name : null))
    if (typeof key === 'string') {
      if (key === 'time' && !symbols.has(key)) named('@time', 'Clock', 'time', 'time', null)
      edge(scope?.get(key) ?? symbols.get(key), target, port)
      return
    }
    if (!v || typeof v !== 'object') return
    const op = v.expr ?? v.op
    if (typeof op === 'string' && Array.isArray(v.args)) {
      const first = !nodes.has(id)
      const n = put(id, 'Expression', op, op, v)
      if (first) v.args.forEach((arg, i) => value(arg, id + '/args/' + i, n, 'args[' + i + ']', scope))
      edge(n, target, port)
    } else {
      for (const [k, x] of entries(v)) value(x, id + '/' + ptr(k), target, port + '.' + k, scope)
    }
  }
  for (const [key, spec] of entries(document.params)) {
    if (spec?.value !== undefined)
      named('/params/' + ptr(key), 'Parameter', spec.type ?? 'scalar', key, spec)
  }
  if (fieldGraph) {
    // Runtime inputs remain named ports even when the camera or animation
    // controller has not yet published a pose.
    for (const [key, initial] of entries(document.channels))
      named(
        '/channels/' + ptr(key),
        'Channel',
        Array.isArray(initial) ? 'vector' : 'scalar',
        key,
        initial,
      )
  }
  const rig = document.rig ?? {}
  for (const [k, d] of entries(rig.derived)) named('/rig/derived/' + ptr(k), 'Rig', 'derive', k, d)
  for (const [k, d] of entries(rig.derived)) {
    const n = symbols.get(k)
    if (typeof d?.expr === 'string' && Array.isArray(d.args)) {
      n.op = d.expr
      d.args.forEach((a, i) => value(a, n.id + '/args/' + i, n, 'args[' + i + ']'))
    } else if (d?.expr) value(d.expr, n.id + '/expr', n, 'expr')
    else if (d?.value !== undefined) value(d.value, n.id + '/value', n, 'value')
  }
  for (const field of ['animation', 'phase'])
    for (const [k, group] of entries(rig[field])) {
      const base = '/rig/' + field + '/' + ptr(k)
      const driver = put(base, 'Rig', field, k, group)
      value(group.driver, base + '/driver', driver, 'driver')
      const list = group.followers ? 'followers' : 'coupling'
      for (const [name, s] of entries(group[list])) {
        const n = named(
          base + '/' + list + '/' + ptr(name),
          'Rig',
          s.waveform ?? 'sin',
          k + '_' + name,
          s,
        )
        edge(driver, n, 'phase driver')
        for (const key of ['phase', 'amplitude', 'offset']) value(s[key], n.id + '/' + key, n, key)
      }
    }
  for (const [name, chain] of entries(rig.chains)) {
    for (const [i, joint] of (chain.joints ?? []).entries()) {
      const n = named(
        '/rig/chains/' + ptr(name) + '/joints/' + i,
        'Rig',
        'joint',
        name + '_joint' + i,
        joint,
      )
      value(chain.bend, '/rig/chains/' + ptr(name) + '/bend', n, 'bend')
    }
  }
  for (const field of ['bounds', 'constraints', 'conserved'])
    for (const [k, s] of entries(rig[field])) {
      const n = put('/rig/' + field + '/' + ptr(k), 'Constraint', s.type ?? field, k, s)
      if (s.type === 'coupled') {
        edge(symbols.get(s.driver), n, 'driver')
        edge(n, symbols.get(s.follower), 'limit', 'constraint')
      } else if (field === 'conserved') {
        for (const key of s.params ?? []) edge(symbols.get(key), n, key)
        edge(n, symbols.get(s.adjust), 'adjust', 'constraint')
      } else edge(symbols.get(k), n, 'value')
    }
  const physics = document.physics
  function body(id, spec, key) {
    const n = named(id, 'Physics', 'body', 'phys_' + key, spec)
    bodies.set(key, n)
    for (const [name, def] of entries(document.params)) {
      if (def?.physics?.body === key && def.physics.property === 'position') {
        edge(n, symbols.get(name), 'position', 'simulation')
      }
    }
    edge(symbols.get('restitution'), n, 'restitution')
    return n
  }
  if (physics?.enabled) {
    for (const [i, s] of (physics.bodies ?? []).entries())
      body('/physics/bodies/' + i, s, s.name ?? 'body_' + i)
    for (const type of ['position', 'distance']) {
      const list = type + 'Constraints'
      for (const [i, s] of (physics[list] ?? []).entries()) {
        const n = put(
          '/physics/' + list + '/' + i,
          'Constraint',
          type,
          type === 'position' ? s.body + ' · ' + (s.axis ?? 'y') : s.bodyA + ' ↔ ' + s.bodyB,
          s,
        )
        if (type === 'position') {
          edge(symbols.get(s.rigTarget), n, 'rigTarget')
          edge(n, bodies.get(s.body), 'target', 'constraint')
        } else {
          for (const key of ['bodyA', 'bodyB']) {
            const b = bodies.get(s[key])
            edge(b, n, key, 'simulation')
            edge(n, b, 'distance', 'constraint')
          }
        }
      }
    }
  }
  const references = [],
    scopes = new Map()
  // Keep a separate binding per call and one named input on the definition.
  // This lets a reader compare six different overrides without expanding six
  // copies of a quadruped. @ IDs denote implicit ports, not source paths.
  function collectBindings(s, id) {
    if (!s || typeof s !== 'object') return
    if (s.type === 'ref' && s.params && typeof s.id === 'string') {
      if (!scopes.has(s.id)) scopes.set(s.id, new Map())
      const scope = scopes.get(s.id)
      for (const key of Object.keys(s.params)) {
        const port = put(
          '@input/' + ptr(s.id) + '/' + ptr(key),
          'Binding',
          'input',
          s.id + '.' + key,
          fieldGraph ? { definition: s.id, argument: key } : null,
        )
        if (!scope.has(key)) edge(symbols.get(key), port, 'default')
        scope.set(key, port)
        const arg = put('@argument' + id + '/' + ptr(key), 'Binding', 'argument', key, s.params[key])
        edge(arg, port, id, 'binding')
      }
    }
    if (Array.isArray(s.children))
      s.children.forEach((child, i) => collectBindings(child, id + '/children/' + i))
    for (const k of ['child', 'a', 'b']) if (s[k]) collectBindings(s[k], id + '/' + k)
  }
  collectBindings(document.root, '/root')
  for (const [key, def] of entries(document.defs)) collectBindings(def, '/defs/' + ptr(key))
  function field(s, id, scope = new Map(), label) {
    if (!s?.type || typeof s.type !== 'string') throw Error('Expected a Lucid field at ' + id)
    const n = put(
      id,
      label ? 'Definition' : 'Field',
      s.type,
      label ?? (s.type === 'ref' ? 'ref · ' + s.id : (s.id ?? s.type)),
      s,
    )
    if (s.type === 'ref') references.push(n)
    if (physics?.enabled && !physics.bodies && s.physics) {
      const b = body(id + '/physics', s.physics, s.id ?? 'body_' + bodies.size)
      value(s.params?.r, id + '/params/r', b, 'radius', scope)
    }
    for (const [k, item] of entries(s).sort(([a], [b]) => a.localeCompare(b))) {
      const childId = id + '/' + ptr(k)
      if (k === 'children')
        item.forEach((arg, i) =>
          edge(field(arg, childId + '/' + i, scope), n, 'children[' + i + ']', 'field'),
        )
      else if (k === 'child' || (s.type === 'select' && (k === 'a' || k === 'b'))) {
        let inner = scope
        if (s.type === 'repeat' && s.exposeId) {
          inner = new Map(scope)
          inner.set(s.exposeId, put(id + '/exposeId', 'Binding', 'cell', s.exposeId, s.exposeId))
        }
        edge(field(item, childId, inner), n, k, 'field')
      } else if (k === 'params' && s.type === 'ref') {
        for (const [key, arg] of entries(item)) {
          const binding = nodes.get('@argument' + id + '/' + ptr(key))
          if (!binding) continue
          value(arg, childId + '/' + ptr(key), binding, 'value', scope)
          edge(binding, n, 'params.' + key, 'binding')
        }
      } else if (fieldGraph && k === 'material' && item && typeof item === 'object') {
        // A surface finish is a literal enum, even if an identically named
        // input exists. Material colour and emission can be expressions.
        for (const [key, x] of entries(item))
          if (key !== 'finish') value(x, childId + '/' + ptr(key), n, 'material.' + key, scope)
      } else if (
        !['type', 'id', 'axis', 'comment', 'notes', 'glsl', 'physics', 'exposeId', 'noiseType'].includes(
          k,
        )
      ) {
        value(item, childId, n, k, scope)
      }
    }
    if (s.animate === true || (s.type === 'customExpr' && /\bu_time\b/.test(atob(s.glsl))))
      value('time', id, n, 'time')
    return n
  }
  const root = field(document.root, '/root')
  for (const [key, def] of entries(document.defs)) {
    const scope = scopes.get(key) ?? new Map()
    const n = field(def, '/defs/' + ptr(key), scope, key)
    // Legacy Lucid also overrides root shape params by matching keys. Field
    // templates bind only explicit variable occurrences in the definition.
    if (!fieldGraph)
      for (const [name, port] of scope)
        if (def.params && Object.hasOwn(def.params, name)) edge(port, n, 'params.' + name, 'binding')
  }
  for (const n of references) edge(nodes.get('/defs/' + ptr(n.data.id)), n, 'definition', 'definition')
  return { document, root: root.id, nodes, edges }
}
