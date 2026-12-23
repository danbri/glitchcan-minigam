import { createLucidFlow, validateDocument } from './lucid-flow.js'
import { createLucidState } from './lucid-rig.js'
import { compileLucid } from './lucid-compiler.js'
import { dialectOf } from './field-dialects.js'
import { compileField, validateField, allFinishes } from './field-program.js'

// Port names match the authored paths shown in Flow. Defaults are only written
// on creation or edit, so opening a scene doesn't fill in absent properties.
const shapes = {
  sphere: { r: 1 },
  box: { size: [1, 1, 1] },
  ellipsoid: { radii: [1, 0.5, 0.5] },
  torus: { major: 1, minor: 0.3 },
  capsule: { h: 1, r: 0.25 },
  cylinder: { h: 1, r: 0.5 },
  cone: { h: 1, r: 0.5 },
  roundCone: { r1: 0.5, r2: 0.2, h: 1 },
  plane: { normal: [0, 1, 0], h: 0 },
}
const fieldShapes = {
  sweep: { start: [0, -0.5, 0], control: [0.42, 0, 0], end: [0, 0.5, 0], radii: [0.21, 0.15, 0.02] },
  taper: { start: [0, -0.5, 0], end: [0, 0.5, 0], r1: 0.25, r2: 0.07 },
  membrane: { a: [-0.5, 0, 0], b: [0.5, 0, 0], c: [0, 1, 0], thickness: 0.035 },
}
const combiners = [
  'union',
  'subtract',
  'intersect',
  'smoothUnion',
  'smoothSubtract',
  'smoothIntersect',
  'group',
]
const tint = [0.29, 0.62, 0.92]
const modifiers = {
  transform: {},
  material: { params: { color: tint, emit: 0 } },
  mirror: { axis: 'x' },
  repeat: { period: [2, 0, 2] },
  radial: { axis: 'y', count: 6 },
  round: { r: 0.05 },
  shell: { thickness: 0.06 },
  displace: { amount: 0.1, scale: 3, octaves: 4, animate: false, noiseType: 'fbm' },
}
const transforms = { translate: [0, 0, 0], rotate: [0, 0, 0], scale: [1, 1, 1] }
const math = {
  add: [0, 1],
  sub: [1, 0],
  mul: [1, 1],
  div: [1, 1],
  sin: [0],
  cos: [0],
  abs: [0],
  neg: [0],
  min: [0, 1],
  max: [0, 1],
  pow: [1, 2],
  sqrt: [1],
  mod: [0, 1],
  mix: [0, 1, 0.5],
  clamp: [0, 0, 1],
  smoothstep: [0, 1, 0.5],
  step: [0.5, 0],
  floor: [0],
  fract: [0],
  hash: [0],
  noise: [0, 0, 0],
}
const labels = {
  parameter: 'Scalar parameter',
  vector: 'Vector parameter',
  color: 'Color parameter',
  ref: 'Reference',
  sub: 'Subtract',
  mul: 'Multiply',
  div: 'Divide',
  neg: 'Negate',
  abs: 'Absolute',
  sqrt: 'Square root',
  mod: 'Modulo',
  pow: 'Power',
}
function group(group, ops) {
  return ops.map((op) => ({
    group,
    op,
    label:
      labels[op] ?? op[0].toUpperCase() + op.slice(1).replace(/[A-Z]/g, (c) => ' ' + c.toLowerCase()),
  }))
}
export const nodePalette = [
  ...group('Shapes', Object.keys(shapes)),
  ...group('Combine', [...combiners, 'select']),
  ...group('Modifiers', [...Object.keys(modifiers), 'ref']),
  ...group('Inputs', ['parameter', 'vector', 'color', 'time']),
  ...group('Math', Object.keys(math)),
]
const fieldOps = new Set([
  'sphere',
  'box',
  'ellipsoid',
  'capsule',
  'torus',
  'roundCone',
  'union',
  'subtract',
  'intersect',
  'smoothUnion',
  'smoothSubtract',
  'smoothIntersect',
  'group',
  'transform',
  'material',
  'mirror',
  'ref',
  'parameter',
  'color',
  'vector',
  'time',
  'add',
  'sub',
  'mul',
  'div',
  'sin',
  'cos',
  'abs',
  'neg',
  'min',
  'max',
  'pow',
  'sqrt',
  'mix',
  'clamp',
])
const fieldPalette = [
  ...group('Shapes', Object.keys(fieldShapes)),
  ...nodePalette.filter(({ op }) => fieldOps.has(op)),
]
export function sphereDocument() {
  return {
    title: 'Parametric sphere',
    version: '2.0',
    camera: { distance: 4.5, theta: 0.4, phi: 1.25, target: [0, 0, 0] },
    params: {
      radius: { type: 'scalar', value: 1, min: 0.1, max: 2 },
      color: { type: 'color3', value: [...tint] },
    },
    root: { type: 'sphere', params: { r: { var: 'radius' }, color: { var: 'color' } } },
  }
}

const copy = (x) => structuredClone(x)
const isField = (n) => n.kind === 'Field' || n.kind === 'Definition'
const fieldName = (n) => (n.op === 'ref' ? 'ref · ' + n.data.id : (n.data.id ?? n.op))
const derived = (n) => n.kind === 'Rig' && n.id.startsWith('/rig/derived/')
const ptr = (k) => String(k).replaceAll('~', '~0').replaceAll('/', '~1')
const keys = (port) => port.split(/[.\[\]]/).filter(Boolean)
const validKey = (s) =>
  typeof s === 'string' && s.length > 0 && !['__proto__', 'prototype', 'constructor'].includes(s)
const vector = (t) => t === 'vector' || t === 'color'
const numeric = (x) => Number.isFinite(x) && Math.abs(x) <= 1e30
const compatible = (a, b) => a === b || (vector(b) && (vector(a) || a === 'scalar'))
const check = (ok, what) => {
  if (!ok) throw Error(what)
}
const position = (p) => {
  if (p == null) return null
  check(Number.isFinite(p.x) && Number.isFinite(p.y), 'Expected a finite position')
  return { x: p.x, y: p.y }
}
function read(data, port) {
  for (const k of keys(port)) {
    if (data == null || !Object.hasOwn(data, k)) return undefined
    data = data[k]
  }
  return data
}
function write(data, port, value) {
  const path = keys(port)
  check(path.length && path.every(validKey), 'Invalid input name')
  const last = path.pop()
  for (const k of path) {
    if (!Object.hasOwn(data, k) || typeof data[k] !== 'object' || !data[k]) data[k] = {}
    data = data[k]
  }
  data[last] = value
}

function row({ id, kind, op, name, data }) {
  // Child fields are represented by wires, never by duplicated subtrees.
  if (kind === 'Definition' || kind === 'Field') {
    data = { ...data }
    for (const key of ['child', 'children', 'a', 'b']) if (Object.hasOwn(data, key)) data[key] = null
  }
  return { id, kind, op, name, data: copy(data) }
}
function output(n) {
  if (isField(n)) return 'field'
  if (n.kind === 'Parameter')
    return Array.isArray(n.data.value) ? (n.op.startsWith('color') ? 'color' : 'vector') : 'scalar'
  if (n.kind === 'Channel') return n.op
  if (n.kind === 'Physics') return 'vector'
  if (n.kind === 'Constraint' || (n.kind === 'Rig' && ['animation', 'phase'].includes(n.op))) return null
  if (n.kind === 'Binding') return n.data?.argument ? n.data.type : null
  return 'scalar'
}
// Width propagates through elementwise math and nested template arguments.
// An operand feeding one vector component does not change its scalar siblings.
function propagateVectors(nodes) {
  const queue = []
  for (const n of nodes.values()) {
    if (n.kind === 'Expression' && n.data?.args?.some(Array.isArray)) n.output = 'vector'
    if (n.kind === 'Binding' && n.op === 'argument' && Array.isArray(n.data)) n.output = 'vector'
    if (vector(n.output)) queue.push(n)
  }
  for (const n of queue)
    for (const edge of n.outputs) {
      const dest = nodes.get(edge.to)
      if (vector(dest.output)) continue
      if (dest.kind === 'Binding' || (dest.kind === 'Expression' && /^args\[\d+\]$/.test(edge.port))) {
        dest.output = 'vector'
        queue.push(dest)
      }
    }
}
function load(doc) {
  const flow = createLucidFlow(doc)
  const fieldGraph = doc.fieldVersion === 1
  if (fieldGraph) {
    for (const n of flow.nodes.values()) n.output = output(n)
    propagateVectors(flow.nodes)
  }
  const layout = doc.meridianLayout?.version === 1 ? doc.meridianLayout : {}
  const nodes = new Map(),
    edges = []
  // Each occurrence in the JSON tree maps back to its producer. Two wires
  // using a single expression should still share that node after reopening.
  const alias = (id) => (Object.hasOwn(layout.ids ?? {}, id) ? layout.ids[id] : id)
  const generated = new Set(layout.generated ?? [])
  const retained = new Set()
  // Flow exposes an implicit argument node per call for dependency traversal.
  // The editor places those sockets directly on the ref, preserving the named
  // input on the shared definition. Fan-out never expands the definition.
  const calls = new Map()
  for (const n of flow.nodes.values()) {
    if (fieldGraph && n.kind === 'Binding') {
      if (n.op === 'argument') {
        calls.set(
          n.id,
          n.outputs.find((e) => e.port.startsWith('params.')),
        )
        continue
      }
      if (n.op === 'input') n.data.type = n.output ?? 'scalar'
    }
    const id = alias(n.id)
    if (nodes.has(id)) continue
    check(validKey(id), 'Invalid editor node ID')
    retained.add(n.id)
    const entry = { ...row(n), id }
    if (n.kind === 'Definition' && generated.has(id)) {
      entry.kind = 'Field'
      entry.name = fieldName(n)
    }
    nodes.set(id, entry)
  }
  for (const e of flow.edges) {
    if (calls.has(e.from)) continue
    const call = calls.get(e.to)
    const target = call?.to ?? e.to
    if (retained.has(target))
      edges.push({
        ...e,
        from: alias(e.from),
        to: alias(target),
        port: call ? call.port + e.port.slice('value'.length) : e.port,
      })
  }
  for (const n of layout.drafts ?? []) {
    check(
      validKey(n.id) &&
        !nodes.has(n.id) &&
        ['Field', 'Definition', 'Expression', 'Clock', 'Binding'].includes(n.kind),
      'Invalid draft node',
    )
    nodes.set(n.id, row(n))
    for (const { from, port, kind } of n.inputs) {
      check(typeof port === 'string' && keys(port).every(validKey), 'Invalid draft port')
      if (kind === 'field') check(/^(child|a|b|children\[\d{1,3}\])$/.test(port), 'Invalid field port')
      edges.push({ from, to: n.id, port, kind })
    }
  }
  for (const [id, n] of nodes) {
    n.position = position(layout.positions?.[id])
    if (n.kind === 'Field' && Object.hasOwn(layout.labels ?? {}, id)) {
      check(typeof layout.labels[id] === 'string', 'Invalid field label')
      n.name = layout.labels[id]
    }
  }
  return { root: alias(flow.root), nodes, edges }
}

function ports(n, nodes, fieldGraph, dialect) {
  const result = []
  const { op, data, inputs } = n
  const wire = (name) => inputs.find((e) => e.port === name)
  // A tree that another evaluator draws (field-dialects.js): its links stay, every number of a node is an input.
  if (dialect) {
    const put = (name, value) => {
      const type = typeof value === 'boolean' ? 'boolean' : typeof value === 'number' ? 'scalar' : Array.isArray(value) && value.length === 3 ? 'vector' : null
      if (type) result.push({ name, type, value, from: null, required: false, editable: true, connectable: false })
    }
    for (const part of ['transform', 'params']) for (const [k, v] of Object.entries(data?.[part] ?? {})) put(part + '.' + k, v)
    for (const e of inputs) result.push({ name: e.port, type: nodes.get(e.from)?.output ?? 'field', from: e.from, editable: false, connectable: false, required: false })
    return result
  }
  const field = (name, required = true) =>
    result.push({
      name,
      required,
      type: 'field',
      from: wire(name)?.from ?? null,
      editable: false,
      connectable: !n.locked,
    })
  function literal(
    name,
    fallback,
    type = Array.isArray(fallback)
      ? name.endsWith('color')
        ? 'color'
        : 'vector'
      : typeof fallback === 'number'
        ? 'scalar'
        : typeof fallback === 'boolean'
          ? 'boolean'
          : 'text',
    connectable = true,
  ) {
    const raw = read(data, name)
    const value = vector(type)
      ? fallback.map((x, i) => (numeric(raw?.[i]) ? raw[i] : numeric(raw) ? raw : x))
      : typeof raw === typeof fallback
        ? raw
        : fallback
    const from = wire(name)?.from ?? null
    const partial = vector(type) && inputs.some((e) => e.port.startsWith(name + '['))
    const socket = !n.locked && connectable && (type === 'scalar' || vector(type))
    result.push({
      name,
      type,
      value,
      from,
      required: false,
      editable: !n.locked && !from && !partial,
      connectable: socket,
    })
    if (vector(type) && socket && !from) value.forEach((x, i) => literal(name + '[' + i + ']', x))
  }
  function valuePort(name, x, fallback = 0) {
    const from = nodes.get(wire(name)?.from)
    const many = Array.isArray(x) || vector(from?.output)
    literal(
      name,
      many ? [0, 0, 0] : fallback,
      from?.output === 'color' ? 'color' : many ? 'vector' : 'scalar',
    )
  }
  if (n.kind === 'Channel') {
    result.push({
      name: 'rest',
      type: n.output,
      value: data,
      from: null,
      editable: false,
      connectable: false,
      required: false,
    })
  } else if (n.kind === 'Parameter') {
    literal('value', data.value, n.output, false)
    if (n.output === 'scalar') {
      literal('min', data.min ?? Math.min(0, data.value), 'scalar', false)
      literal('max', data.max ?? Math.max(1, data.value), 'scalar', false)
    }
  } else if (!n.locked && (n.kind === 'Expression' || derived(n))) {
    if (Array.isArray(data.args))
      data.args.forEach((x, i) => valuePort('args[' + i + ']', x, math[op]?.[i] ?? 0))
    else if (data.expr != null) literal('expr', 0)
    else literal('value', 0)
  } else if (isField(n)) {
    if (combiners.includes(op)) {
      const end = Math.max(
        1,
        ...inputs.filter((e) => e.kind === 'field').map((e) => Number(keys(e.port)[1]) + 1),
      )
      for (let i = 0; i <= end; i++)
        field('children[' + i + ']', i === 0 && !inputs.some((e) => e.kind === 'field'))
      if (op.startsWith('smooth'))
        literal(data.k == null && data.params?.k != null ? 'params.k' : 'k', 0.1)
    } else if (op === 'select') {
      field('a')
      field('b')
      literal('cond', 0)
    } else if (op === 'ref') {
      field('definition')
      if (fieldGraph) {
        for (const [key, arg] of Object.entries(data.params ?? {})) {
          valuePort('params.' + key, arg)
        }
      }
    } else if (Object.hasOwn(modifiers, op)) {
      field('child')
      if (op === 'material') {
        literal('params.color', tint)
        literal(
          data.params?.emission != null && data.params.emit == null ? 'params.emission' : 'params.emit',
          0,
        )
      } else for (const [name, x] of Object.entries(modifiers[op])) literal(name, x)
    } else if (Object.hasOwn(shapes, op) || (fieldGraph && Object.hasOwn(fieldShapes, op))) {
      const rounded = data.params?.r1 != null || data.params?.r2 != null
      const shape = op === 'cone' && rounded ? shapes.roundCone : (shapes[op] ?? fieldShapes[op])
      for (const [key, x] of Object.entries(shape)) {
        literal(
          'params.' +
            (key === 'normal' && data.params?.n != null && data.params.normal == null ? 'n' : key),
          x,
        )
      }
      literal(
        data.params?.color == null && (fieldGraph || data.material?.color != null)
          ? 'material.color'
          : 'params.color',
        Array(3).fill(op === 'plane' ? 0.5 : 0.8),
      )
      if (fieldGraph) {
        if (op === 'sweep')
          literal(
            'material.endColor',
            Array.isArray(data.material?.color) ? data.material.color : tint,
            'color',
          )
        literal('material.finish', 'plain')
        literal('material.emit', 0)
      }
    }
    const tr = data.transform
    if (!tr?.mat4) {
      for (const [key, x] of Object.entries(transforms)) {
        if (key === 'rotate' && (tr?.rotateAxis || tr?.rotateQ)) continue
        literal('transform.' + key, fieldGraph && key === 'scale' && !Array.isArray(tr?.scale) ? 1 : x)
      }
      if (tr?.rotateAxis) {
        literal('transform.rotateAxis.axis', [0, 1, 0])
        literal('transform.rotateAxis.angle', 0)
      }
    }
  }
  // Rig constraints, physics feedback and scoped call bindings are inspected
  // as authored links. They must never be interpreted as arithmetic cycles.
  for (const e of inputs)
    if (!result.some((p) => p.name === e.port && p.from === e.from))
      result.push({
        name: e.port,
        type: nodes.get(e.from)?.output ?? 'scalar',
        from: e.from,
        editable: false,
        connectable: false,
        required: false,
      })
  return result
}

// Compile a graph back into the authored format. The editor extension contains
// only positions, shared IDs and incomplete work outside the rendered scene.
function assemble(source, { nodes, root }, producers) {
  const doc = copy(source)
  const layout = { version: 1 }
  const params = new Set(),
    used = new Set(),
    visiting = new Set(),
    definitions = new Map()
  const required = (id) => {
    check(nodes.has(id), 'Choose a field as the scene output')
    return nodes.get(id)
  }
  const keep = (n, path) => {
    used.add(n.id)
    producers?.set(path, n.id)
    if (path !== n.id) (layout.ids ??= {})[path] = n.id
  }
  for (const [id, n] of nodes) {
    if (n.position) (layout.positions ??= {})[id] = { ...n.position }
    if (n.kind === 'Definition') definitions.set(id, n.name)
    if (n.kind === 'Field' && n.name !== fieldName(n)) (layout.labels ??= {})[id] = n.name
    if (n.kind === 'Parameter') {
      params.add(n.name)
      keep(n, '/params/' + ptr(n.name))
      ;(doc.params ??= {})[n.name] = copy(n.data)
    }
  }
  for (const key of Object.keys(source.params ?? {}))
    if (source.params[key]?.value !== undefined && !params.has(key)) delete doc.params[key]
  const names = new Set(definitions.values())
  function definition(n) {
    if (!definitions.has(n.id)) {
      const base = n.name.replace(/[^\w]/g, '_') || 'shape'
      let name = base,
        i = 1
      while (names.has(name) || !validKey(name)) name = base + '_' + i++
      definitions.set(n.id, name)
      ;(layout.generated ??= []).push(n.id)
      names.add(name)
    }
    return definitions.get(n.id)
  }
  let budget = 16000
  function emit(n, path, old) {
    if (
      n.kind === 'Parameter' ||
      n.kind === 'Clock' ||
      n.kind === 'Rig' ||
      n.kind === 'Physics' ||
      n.kind === 'Channel' ||
      n.kind === 'Binding'
    ) {
      if (n.kind === 'Binding') return n.data?.argument ? { var: n.data.argument } : old
      if (n.kind === 'Clock') keep(n, '@time')
      if (typeof old === 'string') return n.name
      if (old?.type === 'var') return { ...old, name: n.name }
      return old?.var !== undefined ? { ...old, var: n.name } : { var: n.name }
    }
    return body(n, path)
  }
  function body(n, path) {
    check(!visiting.has(n.id), 'Cycle at ' + n.name)
    check(--budget >= 0 && visiting.size < 96, 'Graph exceeds Lucid complexity limit')
    visiting.add(n.id)
    keep(n, path)
    const data = copy(n.data)
    if (isField(n)) {
      for (const p of n.ports)
        if (p.required && !p.from) throw Error(n.name + ' needs a connection to ' + p.name)
      if (combiners.includes(n.op)) {
        const children = n.inputs
          .filter((e) => e.kind === 'field')
          .sort((a, b) => Number(keys(a.port)[1]) - Number(keys(b.port)[1]))
        data.children = children.map((e, i) => body(required(e.from), path + '/children/' + i))
      }
    }
    for (const e of n.inputs) {
      const from = required(e.from)
      if (e.kind === 'definition') data.id = definition(from)
      else if (e.kind === 'field' && !e.port.startsWith('children['))
        data[e.port] = body(from, path + '/' + e.port)
      else if (e.kind === 'value' && n.ports.some((p) => p.name === e.port && p.connectable)) {
        write(
          data,
          e.port,
          emit(from, path + '/' + keys(e.port).map(ptr).join('/'), read(n.data, e.port)),
        )
      }
    }
    visiting.delete(n.id)
    return data
  }
  for (const n of nodes.values()) if (derived(n)) doc.rig.derived[n.name] = body(n, n.id)
  doc.root = body(required(root), '/root')
  if (source.defs || definitions.size)
    doc.defs = Object.fromEntries(
      Array.from(definitions, ([id, name]) => [name, body(required(id), '/defs/' + ptr(name))]),
    )
  // Call arguments and cell indices are implicit in Lucid. Preserve those
  // producers too when an entire instance or repeat leaves the active tree.
  const drafts = new Set()
  let implicit
  function inScene(id) {
    if (used.has(id)) return true
    implicit ??= new Set(
      Array.from(createLucidFlow(doc).nodes.keys(), (path) => layout.ids?.[path] ?? path),
    )
    return implicit.has(id)
  }
  for (const n of nodes.values())
    if (!n.locked && ['Field', 'Expression', 'Clock'].includes(n.kind) && !inScene(n.id)) drafts.add(n)
  for (const n of drafts) {
    for (const e of n.inputs) {
      const from = required(e.from)
      if (!inScene(from.id)) drafts.add(from)
    }
    layout.drafts ??= []
    producers?.set('/meridianLayout/drafts/' + layout.drafts.length + '/data', n.id)
    layout.drafts.push({
      ...row(n),
      inputs: n.inputs.map(({ from, port, kind }) => ({ from, port, kind })),
    })
  }
  if (Object.keys(layout).length > 1) doc.meridianLayout = layout
  else if (source.meridianLayout?.version === 1) delete doc.meridianLayout
  validateDocument(doc)
  return doc
}

export function createNodeEditor(document = sphereDocument()) {
  const source = copy(document)
  const fieldGraph = source.fieldVersion === 1
  const dialect = dialectOf(source)
  const palette = dialect ? [] : fieldGraph ? fieldPalette : nodePalette
  let state = { ...load(source), source },
    serial = 0,
    cache
  const past = [],
    future = []
  function refresh() {
    cache = null
    for (const n of state.nodes.values()) {
      n.inputs = []
      n.outputs = []
      n.output = output(n)
      n.locked =
        !(
          isField(n) ||
          n.kind === 'Parameter' ||
          n.kind === 'Clock' ||
          derived(n) ||
          n.kind === 'Expression'
        ) ||
        (n.kind === 'Expression' && n.id.startsWith('/rig/') && !n.id.startsWith('/rig/derived/'))
    }
    for (const e of state.edges) {
      node(e.from).outputs.push(e)
      node(e.to).inputs.push(e)
    }
    // Expressions consumed by fixed rig or binding records stay read-only.
    for (const n of state.nodes.values())
      if (n.kind === 'Expression' && n.outputs.some((e) => node(e.to).locked)) n.locked = true
    if (fieldGraph) propagateVectors(state.nodes)
    for (const n of state.nodes.values()) n.ports = ports(n, state.nodes, fieldGraph, dialect)
    for (const n of state.nodes.values()) {
      const fixed = dialect || n.locked || derived(n) || n.data?.physics != null
      n.duplicable = !fixed && n.kind !== 'Clock'
      n.removable = !fixed && n.outputs.every((e) => port(e.to, e.port).connectable)
      n.renamable = (!dialect && isField(n)) || (n.kind === 'Parameter' && n.removable)
    }
  }
  const node = (id) => {
    const n = state.nodes.get(id)
    check(n, 'Unknown node ' + id)
    return n
  }
  const port = (id, name) => {
    const p = node(id).ports.find((p) => p.name === name)
    check(p, 'Unknown input ' + name)
    return p
  }
  refresh()
  // Bound the history of a large assembly. Derived ports, input/output lists
  // and indexes can be reconstructed on undo, so snapshots only need authored
  // rows, positions and wires. Values are copied when a row is edited.
  function snapshot({ root, nodes, edges, source }) {
    const saved = new Map()
    for (const [id, { kind, op, name, data, position }] of nodes)
      saved.set(id, { id, kind, op, name, data, position })
    return { root, nodes: saved, edges, source }
  }
  function writeInput(n, name, value) {
    n.data = copy(n.data)
    write(n.data, name, copy(value))
  }
  function edit(fn, verify) {
    const prev = state
    const previousCache = cache
    state = { ...prev, nodes: new Map(), edges: prev.edges.slice() }
    for (const [id, n] of prev.nodes) state.nodes.set(id, { ...n })
    try {
      const result = fn()
      refresh()
      verify?.()
      past.push(snapshot(prev))
      if (past.length > 50) past.shift()
      future.length = 0
      return result
    } catch (e) {
      state = prev
      cache = previousCache
      throw e
    }
  }
  function restore(from, to) {
    if (!from.length) return false
    to.push(snapshot(state))
    state = from.pop()
    refresh()
    return true
  }
  function unique(base) {
    let name = base,
      i = 2
    const taken = new Set(Array.from(state.nodes.values(), (n) => n.name))
    while (taken.has(name) || name === 'time') name = base + i++
    return name
  }
  function checkName(name) {
    check(validKey(name) && name.length <= 128 && name.trim() === name, 'Choose a valid name')
  }
  function fresh() {
    let id
    do id = '@node/' + ++serial
    while (state.nodes.has(id))
    return id
  }
  // A new instance starts with literal argument values from an existing
  // call. Never capture links belonging to the other caller's local scope.
  function instantiate(target, definition) {
    const previous = target.data.id
    if (previous === definition.name) return
    const args = {}
    // Evaluate the first call in its original lexical scope. For example,
    // WingDigit takes four positions from expressions in WingFan. Copying
    // those expressions verbatim would leave a new standalone call unbound.
    const samples = new Map()
    const { source } = state
    const current = cache?.doc ?? source
    const original = Object.keys(source.defs ?? {}).find((k) => definition.id === '/defs/' + ptr(k))
    const key = Object.hasOwn(current.defs ?? {}, definition.name) ? definition.name : original
    compileField(current, { samples })
    const values = samples.get(key)?.() ?? {}
    for (const input of state.nodes.values()) {
      if (input.kind !== 'Binding' || input.data?.definition !== definition.name) continue
      const k = input.data.argument
      args[k] = copy(
        values[k] ??
          source.params?.[k]?.value ??
          source.channels?.[k] ??
          (vector(input.output) ? [0, 0, 0] : 1),
      )
    }
    target.data = { ...target.data, id: definition.name }
    if (Object.keys(args).length) target.data.params = args
    else delete target.data.params
    target.name = 'ref · ' + definition.name
    if (previous)
      state.edges = state.edges.filter((e) => e.to !== target.id || !e.port.startsWith('params.'))
  }
  function add(op, pos, options = {}) {
    check(
      palette.some((item) => item.op === op),
      'Unknown operator ' + op,
    )
    if (op === 'time') {
      const existing = Array.from(state.nodes.values()).find(
        (n) => n.kind === 'Clock' || (n.kind === 'Channel' && n.name === 'time'),
      )
      if (existing) return existing.id
    }
    return edit(() => {
      let kind = 'Field',
        data = { type: op },
        name = op
      if (op === 'time') {
        kind = 'Clock'
        data = null
      } else if (['parameter', 'vector', 'color'].includes(op)) {
        kind = 'Parameter'
        const type = options.type ?? (op === 'parameter' ? 'scalar' : op)
        check(vector(type) || type === 'scalar', 'Unknown parameter type')
        name = options.name ?? unique(op === 'parameter' ? 'value' : op)
        checkName(name)
        check(unique(name) === name, 'Name already in use')
        op = { scalar: 'scalar', vector: 'position3', color: 'color3' }[type]
        const value = copy(
          options.value ?? (type === 'color' ? tint : type === 'vector' ? [0, 0, 0] : 1),
        )
        check(
          vector(type)
            ? Array.isArray(value) && value.length === 3 && value.every(numeric)
            : numeric(value),
          'Invalid parameter value',
        )
        data = { type: op, value }
        if (type === 'scalar') {
          data.min = options.min ?? Math.min(0, value)
          data.max = options.max ?? Math.max(2, value)
          check(numeric(data.min) && numeric(data.max) && data.min < data.max, 'Invalid parameter range')
        }
      } else if (Object.hasOwn(math, op)) {
        kind = 'Expression'
        data = { expr: op, args: copy(math[op]) }
      } else if (fieldGraph && (Object.hasOwn(shapes, op) || Object.hasOwn(fieldShapes, op))) {
        data.params = copy(shapes[op] ?? fieldShapes[op])
        data.material = { color: [...tint], finish: 'plain' }
      } else if (Object.hasOwn(shapes, op)) data.params = copy({ ...shapes[op], color: tint })
      else if (Object.hasOwn(modifiers, op)) Object.assign(data, copy(modifiers[op]))
      else if (op === 'select') data.cond = 0
      else if (op.startsWith('smooth')) data.k = 0.1
      const id = op === 'time' ? '@time' : fresh()
      const created = { id, kind, op, name, data, position: position(pos) }
      state.nodes.set(id, created)
      if (fieldGraph && op === 'ref' && options.template != null) {
        const definition = Array.from(state.nodes.values()).find(
          (n) => n.kind === 'Definition' && n.name === options.template,
        )
        check(definition, 'Unknown template ' + options.template)
        instantiate(created, definition)
        state.edges.push({ from: definition.id, to: id, port: 'definition', kind: 'definition' })
      }
      return id
    })
  }

  function checkConnection(from, to, name) {
    const producer = node(from)
    const p = port(to, name)
    check(p.connectable, 'This input is read-only')
    check(compatible(producer.output, p.type), 'Expected ' + p.type + ', received ' + producer.output)
    const todo = [from],
      seen = new Set()
    while (todo.length) {
      const id = todo.pop()
      check(id !== to, 'Connection would create a cycle')
      if (seen.has(id)) continue
      seen.add(id)
      for (const e of node(id).inputs)
        if (['value', 'field', 'definition'].includes(e.kind)) todo.push(e.from)
    }
  }
  function disconnect(to, name) {
    const p = port(to, name)
    check(p.connectable, 'This input is read-only')
    state.edges = state.edges.filter((e) => e.to !== to || e.port !== name)
    if (p.type !== 'field') writeInput(node(to), name, p.value)
  }
  function initVector(n, name) {
    const parent = /^(.*)\[\d+\]$/.exec(name)?.[1]
    if (!parent || parent === 'args' || parent === 'children') return
    if (!Array.isArray(read(n.data, parent))) writeInput(n, parent, port(n.id, parent).value)
  }
  function connect(from, to, name) {
    checkConnection(from, to, name)
    return edit(() => {
      const p = port(to, name)
      initVector(node(to), name)
      if (vector(p.type)) {
        for (const e of node(to).inputs) if (e.port.startsWith(name + '[')) disconnect(to, e.port)
      }
      if (p.from) disconnect(to, name)
      const kind = p.type !== 'field' ? 'value' : name === 'definition' ? 'definition' : 'field'
      if (fieldGraph && kind === 'definition' && node(from).kind === 'Definition')
        instantiate(node(to), node(from))
      state.edges.push({ from, to, port: name, kind })
    })
  }
  function changedNode(id, name, value) {
    const p = port(id, name)
    check(p.editable, 'Disconnect the input before editing')
    if (vector(p.type))
      check(
        Array.isArray(value) && value.length === 3 && value.every(numeric),
        'Expected three finite components',
      )
    else if (p.type === 'scalar') check(numeric(value), 'Expected a finite number')
    else if (p.type === 'boolean') check(typeof value === 'boolean', 'Expected true or false')
    else if (name === 'axis')
      check(
        typeof value === 'string' && (node(id).op === 'mirror' ? /^[xyz]{1,3}$/ : /^[xyz]$/).test(value),
        'Invalid axis',
      )
    else if (name === 'material.finish') check(allFinishes.includes(value), 'Unknown surface finish')
    else if (name === 'noiseType')
      check(['noise', 'fbm', 'turbulence'].includes(value), 'Unknown noise type')
    const n = { ...node(id) }
    initVector(n, name)
    writeInput(n, name, value)
    if (
      n.kind === 'Parameter' &&
      (name === 'min' || name === 'max') &&
      n.data.min != null &&
      n.data.max != null
    )
      check(n.data.min < n.data.max, 'Minimum must be below maximum')
    return n
  }
  // Numeric edits leave the wiring intact. Assemble a transient document
  // with just one changed row, preserving history, cached output and selection.
  function previewValue(id, name, value) {
    const type = port(id, name).type
    check(type === 'scalar' || vector(type), 'Expected a numeric input')
    const n = changedNode(id, name, value)
    // A named parameter has a single authored location regardless of fan-out.
    if (cache && n.kind === 'Parameter') {
      const doc = copy(cache.doc)
      doc.params[n.name] = n.data
      return doc
    }
    const nodes = new Map(state.nodes)
    nodes.set(id, n)
    return assemble(state.source, { root: state.root, nodes })
  }
  function set(id, name, value) {
    const n = changedNode(id, name, value)
    edit(() => {
      state.nodes.set(id, n)
      if (n.op === 'displace' && name === 'animate') {
        state.edges = state.edges.filter((e) => e.to !== id || e.port !== 'time')
        if (value) {
          if (!state.nodes.has('@time'))
            state.nodes.set('@time', {
              id: '@time',
              kind: 'Clock',
              op: 'time',
              name: 'time',
              data: null,
              position: null,
            })
          state.edges.push({ from: '@time', to: id, port: 'time', kind: 'value' })
        }
      }
    })
  }
  // A source literal can occur more than once when a producer fans out.
  // Resolve the deepest emitted row, then change its data once. This keeps
  // aliases, port order, disconnected work and user layout intact.
  function changeLiteral(pointer, value, preview) {
    check(numeric(value), 'Expected a finite number')
    check(typeof pointer === 'string' && pointer.startsWith('/'), 'Expected a JSON pointer')
    check(pointer !== '/fieldVersion' && pointer !== '/meridianLayout/version', 'Version is read-only')
    const path = pointer
      .slice(1)
      .split('/')
      .map((key) => {
        const part = key.replaceAll('~1', '/').replaceAll('~0', '~')
        check(ptr(part) === key, 'Invalid JSON pointer escape')
        return part
      })
    function literal(doc) {
      for (const key of path) {
        check(
          doc && typeof doc === 'object' && Object.prototype.propertyIsEnumerable.call(doc, key),
          'Unknown source literal',
        )
        doc = doc[key]
      }
      check(Number.isFinite(doc), 'Expected a numeric source literal')
      return doc
    }
    if (Object.is(literal(result()), value)) return preview ? copy(result()) : undefined
    const { producers } = cache
    let owner = pointer
    while (owner && !producers.has(owner)) owner = owner.slice(0, owner.lastIndexOf('/'))
    if (preview) {
      // The same producer can appear in multiple serialized branches.
      // Match the committed edit even while the pointer is still moving.
      const doc = copy(result())
      const addresses = owner
        ? [...producers]
            .filter(([, id]) => id === producers.get(owner))
            .map(([key]) => key + pointer.slice(owner.length))
        : [pointer]
      for (const address of addresses) {
        const parts = address
          .slice(1)
          .split('/')
          .map((key) => key.replaceAll('~1', '/').replaceAll('~0', '~'))
        const last = parts.pop()
        let target = doc
        for (const key of parts) target = target[key]
        check(Number.isFinite(target[last]), 'Unknown source literal')
        target[last] = value
      }
      return doc
    }
    // Clone only the affected branch, including inside repeated JS objects.
    function replace(data, i = 0) {
      if (i === path.length) {
        check(Number.isFinite(data), 'Expected a numeric source literal')
        return value
      }
      const key = path[i]
      check(data && typeof data === 'object' && Object.hasOwn(data, key), 'Unknown source literal')
      const next = Array.isArray(data) ? data.slice() : { ...data }
      next[key] = replace(data[key], i + 1)
      return next
    }
    edit(
      () => {
        if (owner) {
          const n = node(producers.get(owner))
          n.data = replace(n.data, owner.split('/').length - 1)
        } else if (path[0] === 'meridianLayout' && path[1] === 'positions') {
          const n = node(path[2])
          n.position = position(replace(n.position, 3))
        } else {
          // Camera and fixed simulation records live outside editable rows.
          state.source = replace(state.source)
          for (const n of state.nodes.values())
            if (n.locked && (pointer === n.id || pointer.startsWith(n.id + '/')))
              n.data = replace(n.data, n.id.split('/').length - 1)
        }
      },
      () => {
        const doc = result()
        check(Object.is(literal(doc), value), 'Cannot edit this source literal')
        if (path[0] === 'params' && ['value', 'min', 'max'].includes(path[2])) {
          const spec = doc.params[path[1]]
          const values = Array.isArray(spec.value) ? spec.value : [spec.value]
          values.forEach((x, i) => {
            const min = Array.isArray(spec.min) ? spec.min[i] : spec.min
            const max = Array.isArray(spec.max) ? spec.max[i] : spec.max
            if (Number.isFinite(min) && Number.isFinite(max))
              check(min < max, 'Minimum must be below maximum')
            if (Number.isFinite(min)) check(x >= min, 'Parameter is below its minimum')
            if (Number.isFinite(max)) check(x <= max, 'Parameter is above its maximum')
          })
        }
      },
    )
  }
  function remove(id) {
    check(node(id).removable, 'This node is part of an authored rig or binding')
    edit(() => {
      for (const { to, port: name } of node(id).outputs) disconnect(to, name)
      state.edges = state.edges.filter((e) => e.to !== id)
      state.nodes.delete(id)
      if (state.root === id) state.root = null
    })
  }
  function duplicate(id, pos) {
    const n = node(id)
    check(n.duplicable, 'This node cannot be duplicated')
    return edit(() => {
      const next = fresh()
      const name = n.kind === 'Parameter' ? unique(n.name) : n.name
      const kind = n.kind === 'Definition' ? 'Field' : n.kind
      const at = pos ?? (n.position && { x: n.position.x + 32, y: n.position.y + 32 })
      state.nodes.set(next, { ...row(n), name, id: next, kind, position: position(at) })
      for (const e of n.inputs) state.edges.push({ ...e, to: next })
      return next
    })
  }
  function rename(id, name) {
    const n = node(id)
    checkName(name)
    check(n.renamable, 'This node has a fixed name')
    if (name === n.name) return
    if (n.kind === 'Parameter') {
      check(unique(name) === name, 'Name already in use')
    }
    if (n.kind === 'Definition')
      check(
        !Array.from(state.nodes.values()).some(
          (other) => other.kind === 'Definition' && other.name === name,
        ),
        'Definition already exists',
      )
    edit(() => {
      node(id).name = name
      if (fieldGraph && n.kind === 'Definition') {
        for (const e of n.outputs)
          if (e.kind === 'definition') {
            const caller = node(e.to)
            if (caller.name === fieldName(caller)) caller.name = 'ref · ' + name
            caller.data = { ...caller.data, id: name }
          }
        for (const binding of state.nodes.values())
          if (binding.kind === 'Binding' && binding.data?.definition === n.name) {
            binding.name = name + '.' + binding.data.argument
            binding.data = { ...binding.data, definition: name }
          }
      }
    })
  }
  const moveMany = (positions) =>
    edit(() => {
      for (const [id, p] of positions) node(id).position = position(p)
    })
  function result() {
    if (cache) return cache.doc
    const producers = new Map()
    const doc = assemble(state.source, state, producers)
    // The live renderer already compiles transient frames. Only enforce
    // compilation here for committed documents, exports and validation.
    if (doc.fieldVersion === 1) validateField(doc)
    else compileLucid(doc, createLucidState(doc).values)
    cache = { doc, producers }
    return doc
  }
  return {
    palette,
    get root() {
      return state.root
    },
    get nodes() {
      return state.nodes
    },
    get edges() {
      return state.edges
    },
    get canUndo() {
      return past.length > 0
    },
    get canRedo() {
      return future.length > 0
    },
    add,
    duplicate,
    remove,
    connect,
    set,
    setLiteral: (pointer, value) => changeLiteral(pointer, value, false),
    previewLiteral: (pointer, value) => changeLiteral(pointer, value, true),
    previewValue,
    rename,
    moveMany,
    canConnect(from, to, port) {
      try {
        checkConnection(from, to, port)
        return true
      } catch {
        return false
      }
    },
    disconnect(to, name) {
      if (port(to, name).from) edit(() => disconnect(to, name))
    },
    setRoot(id) {
      check(!dialect, 'This tree has a fixed output')
      check(isField(node(id)), 'Output must be a field')
      if (id !== state.root)
        edit(() => {
          state.root = id
        })
    },
    move(id, pos) {
      moveMany([[id, pos]])
    },
    undo: () => restore(past, future),
    redo: () => restore(future, past),
    validate() {
      try {
        result()
        return []
      } catch (e) {
        return [e.message]
      }
    },
    toDocument: () => copy(result()),
  }
}
