// Flatten the transform hierarchy at edit time. The CPU sampler and the
// fragment shader then execute the same shape and CSG instructions.
import { Box3, Color, Euler, Matrix4, Quaternion, Vector3 } from 'three'

const zero = [0, 0, 0]
const combiners = new Set(['union', 'smoothUnion', 'subtract', 'intersect'])
const primitives = new Set(['sphere', 'box', 'ellipsoid', 'torus', 'capsule', 'cylinder'])
const positive = (x) => Number.isFinite(x) && x > 0
const triple = (a) => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite)
const lengths = (a) => triple(a) && a.every(positive)
const fail = (message) => {
  throw new Error('SDF: ' + message)
}

function parseNode(node, id) {
  const {
    type,
    position = zero,
    rotation = zero,
    scale = 1,
    inputs = [],
    color = '#ffffff',
    size,
    round = 0,
    radius,
    tube,
    radii,
    height,
    k = 0.1,
  } = node
  if (!triple(position) || !triple(rotation) || !positive(scale)) fail('invalid transform on ' + id)
  const matrix = new Matrix4().compose(
    new Vector3(...position),
    new Quaternion().setFromEuler(new Euler(...rotation)),
    new Vector3().setScalar(scale),
  )
  if (combiners.has(type)) {
    if (!Array.isArray(inputs) || inputs.length < 1 || (type === 'subtract' && inputs.length < 2))
      fail('missing inputs on ' + id)
    if (type === 'smoothUnion' && !positive(k)) fail('invalid blend radius on ' + id)
    return { type, matrix, inputs, k }
  }

  if (!primitives.has(type)) fail('unknown type ' + type)
  if (inputs.length) fail('primitive has inputs on ' + id)
  const invalid = () => fail('invalid dimensions on ' + id)
  const extent = new Vector3()
  let shape
  let aspect = 1
  switch (type) {
    case 'box':
      if (!lengths(size) || !Number.isFinite(round) || round < 0 || round > Math.min(...size) / 2)
        invalid()
      extent.fromArray(size).multiplyScalar(0.5)
      shape = [...extent, round]
      break
    case 'ellipsoid':
      if (!lengths(radii)) invalid()
      extent.fromArray(radii)
      shape = [...radii, Math.min(...radii)]
      aspect = Math.max(...radii) / shape[3]
      break
    case 'sphere':
      if (!positive(radius)) invalid()
      extent.setScalar(radius)
      shape = [radius, 0, 0, 0]
      break
    case 'torus':
      if (!positive(radius) || !positive(tube)) invalid()
      extent.set(radius + tube, tube, radius + tube)
      shape = [radius, tube, 0, 0]
      break
    default:
      if (!positive(radius) || !positive(height)) invalid()
      extent.set(radius, height * 0.5 + (type === 'capsule' ? radius : 0), radius)
      shape = [radius, height * 0.5, 0, 0]
  }
  if (!(triple(color) || Number.isInteger(color) || typeof color === 'string'))
    fail('invalid color on ' + id)
  const rgb = triple(color) ? color : new Color(color).toArray()
  return { type, matrix, shape, rgb, extent, aspect }
}

// Shape coefficients match the GLSL functions in sdf-shader.js.
function sample(type, p, [a, b, c, d]) {
  const { x, y, z } = p
  switch (type) {
    case 'sphere':
      return p.length() - a
    case 'ellipsoid':
      return (Math.hypot(x / a, y / b, z / c) - 1) * d
    case 'box': {
      const u = Math.abs(x) - a + d,
        v = Math.abs(y) - b + d,
        w = Math.abs(z) - c + d
      return (
        Math.hypot(Math.max(u, 0), Math.max(v, 0), Math.max(w, 0)) + Math.min(Math.max(u, v, w), 0) - d
      )
    }
    case 'torus':
      return Math.hypot(Math.hypot(x, z) - a, y) - b
    case 'capsule':
      return Math.hypot(x, Math.max(Math.abs(y) - b, 0), z) - a
    case 'cylinder': {
      const u = Math.hypot(x, z) - a,
        v = Math.abs(y) - b
      return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0)
    }
  }
}

function combine(type, a, b, k) {
  switch (type) {
    case 'union':
      return Math.min(a, b)
    case 'subtract':
      return Math.max(a, -b)
    case 'intersect':
      return Math.max(a, b)
    case 'smoothUnion': {
      const h = Math.max(k - Math.abs(a - b), 0)
      return Math.min(a, b) - (h * h * 0.25) / k
    }
  }
}

export function compileSDF(graph) {
  const rootId = graph.root
  const records = new Map()
  const path = new Set()
  let visits = 0
  let slots = 0

  // Each instance gets its own transform and bounds, even for shared subgraphs.
  function visit(id) {
    if (path.has(id)) fail('cycle at ' + id)
    if (++visits > 192) fail('too many expanded nodes')
    if (typeof id !== 'string' || !Object.hasOwn(graph.nodes, id)) fail('missing node ' + id)
    if (!records.has(id)) {
      const spec = structuredClone(graph.nodes[id])
      records.set(id, { spec, data: parseNode(spec, id) })
    }
    const record = records.get(id)
    const { type, inputs } = record.data
    const index = slots
    slots += !inputs ? 4 : type === 'smoothUnion' ? 1 : 0
    if (slots > 224) fail('exceeded uniform budget, split into smaller meshes')
    path.add(id)
    const children = inputs?.map(visit)
    path.delete(id)
    return { record, index, children, matrix: new Matrix4(), inverse: new Matrix4(), bounds: new Box3() }
  }

  const root = visit(rootId)
  const data = new Float32Array(slots * 4)
  const position = new Vector3(),
    q = new Quaternion(),
    scale = new Vector3()
  function update(n, parentMatrix) {
    const {
      matrix,
      children,
      bounds,
      index,
      record: { data: s },
    } = n
    matrix.multiplyMatrices(parentMatrix, s.matrix)
    matrix.decompose(position, q, scale)
    n.scale = scale.x
    if (!children) {
      n.inverse.copy(matrix).invert()
      bounds.max.copy(s.extent)
      bounds.min.copy(s.extent).negate()
      bounds.applyMatrix4(matrix)
      n.aspect = s.aspect
      position.toArray(data, index * 4)
      data[index * 4 + 3] = n.scale
      q.conjugate().toArray(data, index * 4 + 4)
      data.set(s.shape, index * 4 + 8)
      data.set(s.rgb, index * 4 + 12)
    } else {
      bounds.makeEmpty()
      n.aspect = 1
      for (const child of children) {
        update(child, matrix)
        if (s.type !== 'subtract' || child === children[0]) bounds.union(child.bounds)
        n.aspect = Math.max(n.aspect, child.aspect)
      }
      if (s.type === 'smoothUnion') {
        n.k = s.k * n.scale
        data[index * 4] = n.k
        bounds.expandByScalar(n.k * 0.25 * (children.length - 1) * n.aspect)
      }
    }
  }

  // Only whitelisted names and compiler-generated indices enter shader source.
  function emit({
    children,
    record: {
      data: { type },
    },
    index,
  }) {
    if (!children) {
      const p = `localPoint(p, fields[${index}], fields[${index + 1}])`
      return `vec4(fields[${index + 3}].rgb, sd_${type}(${p}, fields[${index + 2}]) * fields[${index}].w)`
    }
    const k = type === 'smoothUnion' ? `, fields[${index}].x` : ''
    return children.map(emit).reduce((a, b) => `op_${type}(${a}, ${b}${k})`)
  }

  const point = new Vector3()
  function distance(n, p) {
    const {
      children,
      record: { data: s },
    } = n
    if (!children) return sample(s.type, point.copy(p).applyMatrix4(n.inverse), s.shape) * n.scale
    let d = distance(children[0], p)
    for (let i = 1; i < children.length; i++) d = combine(s.type, d, distance(children[i], p), n.k)
    return d
  }

  const identity = new Matrix4()
  update(root, identity)
  return {
    data,
    expression: emit(root),
    bounds: root.bounds,
    distance: (p) => distance(root, p),
    toGraph() {
      const nodes = Object.fromEntries(Array.from(records, ([id, record]) => [id, record.spec]))
      return { root: rootId, nodes: structuredClone(nodes) }
    },
    setNodes(patches) {
      // Validate the entire change before exposing any of it to the scene.
      const updates = Object.entries(patches).map(([id, patch]) => {
        if (!records.has(id)) fail('unknown node ' + id)
        if ('type' in patch || 'inputs' in patch) fail('topology changes require a new graph')
        const record = records.get(id)
        const spec = { ...record.spec, ...structuredClone(patch) }
        return [record, { spec, data: parseNode(spec, id) }]
      })
      for (const [record, value] of updates) Object.assign(record, value)
      update(root, identity)
    },
  }
}
