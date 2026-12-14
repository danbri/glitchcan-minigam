// Compile a Lucid assembly into a live set of bounded implicit functions.
// Ref calls bind expressions once, including values passed on to other refs.
// Animation mutates numeric records only. No expansion into surface triangles.
import { Vector3 as V, Matrix4, Quaternion, Euler, Box3 } from 'three'
import { blendBudget, sweepBounds } from './field-plan.js'
import { validateDocument } from './lucid-flow.js'
import { createLucidState, scalarOps } from './lucid-rig.js'
import { dependsOn, fieldSchedule } from './field-schedule.js'

const deg = Math.PI / 180,
  up = new V(0, 1, 0)
const finite = (x) => {
  if (!Number.isFinite(x) || Math.abs(x) > 1e9) throw Error('Expected a finite field value')
  return x
}
const radius = (r) => Math.max(0.00001, Math.abs(finite(r)))
const vec = (out, x) =>
  Array.isArray(x) && x.length === 3
    ? out.set(finite(x[0]), finite(x[1]), finite(x[2]))
    : out.setScalar(finite(x))
// Numeric literals and fixed-arity arithmetic dominate animated fields.
// Avoid constructing rest arguments and broadcasting through temporary arrays
// for each component. A channel may switch between scalar and vector on edits.
function literal(value) {
  const read = () => value
  read.constant = true
  return read
}
const component = (value, i) => (Array.isArray(value) ? value[i] : value)
// Match scalarOps.add's initial +0, including signed zeros.
const plus = (a, b) => 0 + a + b
const times = (a, b) => a * b
function binary(op, a, b) {
  const out = [0, 0, 0]
  return () => {
    const x = a(),
      y = b()
    if (!Array.isArray(x) && !Array.isArray(y)) return finite(op(x, y))
    for (let j = 0; j < 3; j++) out[j] = finite(op(component(x, j), component(y, j)))
    return out
  }
}
function interpolate(a, b, t) {
  const mix = scalarOps.mix
  const out = [0, 0, 0]
  return () => {
    const x = a(),
      y = b(),
      z = t()
    if (!Array.isArray(x) && !Array.isArray(y) && !Array.isArray(z)) return finite(mix(x, y, z))
    for (let j = 0; j < 3; j++) out[j] = finite(mix(component(x, j), component(y, j), component(z, j)))
    return out
  }
}
const single = new Set([
  'sphere',
  'box',
  'ellipsoid',
  'taper',
  'capsule',
  'torus',
  'roundCone',
  'membrane',
  'sweep',
])
const combine = new Set(['smoothUnion', 'subtract', 'smoothSubtract', 'intersect', 'smoothIntersect'])
export const finishes = Object.freeze([
  'plain',
  'scale',
  'horn',
  'belly',
  'wing',
  'flesh',
  'gem',
  'fur',
  'toasted',
])
function region(op, shapes = []) {
  const bounds = new Box3()
  return {
    op,
    shapes,
    k: 0,
    bounds,
    min: bounds.min,
    max: bounds.max,
    margin: 0,
    boundsVersion: 0,
    offset: 0,
    version: 0,
    dirty: false,
  }
}
// All regions with the same operand count share their unit smooth-min
// inflation. Layer filtering can change the count but not this recurrence.
const expansion = [0, 0]
function groupBounds(g) {
  const box = g.bounds.makeEmpty()
  g.boundsVersion++
  g.margin = 0.002
  // Only use the distance lower bound on strokes. In particular, the
  // ellipsoid estimator can underestimate distance outside its box.
  let strokes = true
  for (const shape of g.shapes) {
    box.union(shape.bounds)
    if (!shape.a) strokes = false
  }
  g.strokeSlack = strokes ? (g.op === 'smoothUnion' ? blendBudget(g.k, g.shapes.length) : 0) : null
  // The most a sequence of polynomial smooth minima can inflate
  // a surface is attained when all operands have equal distance.
  // Recurse on that bound instead of adding k / 4 per operand.
  if (g.op === 'smoothUnion') {
    while (expansion.length <= g.shapes.length) {
      const previous = expansion[expansion.length - 1]
      expansion.push(previous + 0.25 * (1 - previous) ** 2)
    }
    g.margin += g.k * expansion[g.shapes.length]
  }
  box.expandByScalar(g.margin)
}

// Start at the empty path, call ref(parentId, name) for each definition
// reached, and solid(id) for each positive leaf. Repetitions and mirror
// copies share a switch within their caller. The same template reached
// from another branch has a separate path, escaped as a JSON pointer.
export function createFieldLayers(onChange) {
  const rootLayer = { id: '', children: [] }
  const layers = new Map()
  let soloLayer = null
  function ref(parentId, name) {
    const id = parentId + '/' + String(name).replaceAll('~', '~0').replaceAll('/', '~1')
    if (!layers.has(id)) {
      const parent = parentId === '' ? rootLayer : layers.get(parentId)
      const node = { id, name, children: [], visible: true, effectiveVisible: true, cutterOnly: true }
      layers.set(id, node)
      parent.children.push(node)
    }
    return id
  }
  function solid(id) {
    // A subtractive branch can be disabled to close a hole, but it has no
    // standalone surface to show in isolation.
    while (id && layers.get(id).cutterOnly) {
      layers.get(id).cutterOnly = false
      id = id.slice(0, id.lastIndexOf('/'))
    }
  }
  function refreshLayers() {
    const enabled = new Set()
    function walk(node, shown, selected) {
      const visible = shown && node.visible
      const inBranch = selected || node.id === soloLayer
      // A solo's ancestors remain open in the tree, but their own fields
      // are not part of the selected branch.
      node.effectiveVisible = visible && (inBranch || soloLayer.startsWith(node.id + '/'))
      if (visible && inBranch) enabled.add(node.id)
      for (const child of node.children) walk(child, visible, inBranch)
    }
    if (soloLayer === null) enabled.add(rootLayer.id)
    for (const node of rootLayer.children) walk(node, true, soloLayer === null)
    onChange?.((id) => enabled.has(id))
    return true
  }
  function setLayerVisibility(entries) {
    let changed = false
    for (const [id, visible] of entries) {
      const layer = layers.get(id)
      if (!layer || layer.visible === !!visible) continue
      layer.visible = !!visible
      changed = true
    }
    return changed && refreshLayers()
  }
  return {
    ref,
    solid,
    layerTree: rootLayer.children,
    setLayerVisibility,
    setLayerVisible(id, visible) {
      return setLayerVisibility([[id, visible]])
    },
    get soloLayer() {
      return soloLayer
    },
    setLayerSolo(id) {
      if (id === soloLayer || (id !== null && layers.get(id)?.cutterOnly !== false)) return false
      soloLayer = id
      return refreshLayers()
    },
  }
}

export function compileField(doc, { samples, onLayerChange } = {}) {
  validateDocument(doc)
  if (doc.fieldVersion !== 1) throw Error('Expected Lucid fieldVersion 1')
  const defaults = { ...createLucidState(doc).values, ...doc.channels }
  const signals = Object.assign(Object.create(null), defaults)
  const groups = [],
    dirty = [],
    active = new Set()
  const { channel, schedule, update } = fieldSchedule(signals)
  const layers = createFieldLayers(refreshGroups)
  function touch(g) {
    if (g.dirty) return
    g.dirty = true
    dirty.push(g)
  }
  let count = 0,
    budget = 190000
  const tick = (amount = 1) => {
    budget -= amount
    if (budget < 0) throw Error('Field expansion budget exceeded')
  }
  function expr(x, scope) {
    tick()
    if (typeof x === 'number') {
      return literal(finite(x))
    }
    if (Array.isArray(x)) {
      if (x.length !== 3) throw Error('Field vectors have three components')
      if (x.every((v) => typeof v === 'number')) {
        // Preserve the same expansion budget, and do not alias source arrays.
        tick(3)
        return literal(x.map(finite))
      }
      const a = x.map((t) => expr(t, scope)),
        out = [0, 0, 0]
      return dependsOn(() => {
        for (let j = 0; j < 3; j++) out[j] = finite(a[j]())
        return out
      }, a)
    }
    const name = typeof x === 'string' ? x : (x?.var ?? (x?.type === 'var' ? x.name : null))
    if (name) {
      if (scope.has(name)) return scope.get(name)
      if (!Object.hasOwn(signals, name)) throw Error('Unknown field variable ' + name)
      return channel(name)
    }
    const op = x?.expr ?? x?.op
    if (!Object.hasOwn(scalarOps, op) || !Array.isArray(x.args) || !x.args.length || x.args.length > 32)
      throw Error('Invalid field expression ' + op)
    const fn = scalarOps[op],
      a = x.args.map((arg) => expr(arg, scope))
    if (a.length === 2) {
      if (op === 'add') return dependsOn(binary(plus, a[0], a[1]), a)
      if (op === 'mul') return dependsOn(binary(times, a[0], a[1]), a)
      if (op === 'sub') return dependsOn(binary(fn, a[0], a[1]), a)
    }
    if (a.length === 3 && (op === 'mix' || op === 'lerp'))
      return dependsOn(interpolate(a[0], a[1], a[2]), a)
    const values = [],
      parts = [],
      out = [0, 0, 0]
    return dependsOn(() => {
      let vector = false
      for (let i = 0; i < a.length; i++) {
        const n = (values[i] = a[i]())
        if (Array.isArray(n)) vector = true
      }
      if (!vector) return finite(fn(...values))
      for (let j = 0; j < 3; j++) {
        for (let i = 0; i < a.length; i++) parts[i] = Array.isArray(values[i]) ? values[i][j] : values[i]
        out[j] = finite(fn(...parts))
      }
      return out
    }, a)
  }
  function frame(parent, tr, scope, sign) {
    if (!tr && !sign) return parent
    if (tr?.rotateAxis || tr?.rotateQ || tr?.mat4)
      throw Error('Bounded fields use Euler rotation in degrees')
    const translate = expr(tr?.translate ?? 0, scope),
      turn = expr(tr?.rotate ?? 0, scope),
      scale = expr(tr?.scale ?? 1, scope)
    const m = new Matrix4(),
      p = new V(),
      a = new V(),
      s = new V(),
      q = new Quaternion(),
      e = new Euler()
    function local() {
      vec(p, translate())
      vec(a, turn()).multiplyScalar(deg)
      vec(s, scale())
      if (sign) s.multiply(sign)
      if (Math.abs(s.x * s.y * s.z) < 1e-15) throw Error('Degenerate field transform')
      q.setFromEuler(e.set(a.x, a.y, a.z, 'YXZ'))
      return m.compose(p, q, s)
    }
    if (translate.constant && turn.constant && scale.constant) {
      const offset = local().clone()
      schedule([parent], () => m.multiplyMatrices(parent, offset), m)
    } else {
      schedule([parent, translate, turn, scale], () => local().premultiply(parent), m)
    }
    return m
  }
  function material(spec, scope) {
    const finish = finishes.indexOf(spec.finish ?? 'plain')
    if (finish < 0) throw Error('Unknown surface finish ' + spec.finish)
    return {
      finish,
      tip: spec.endColor == null ? null : expr(spec.endColor, scope),
      tint: expr(spec.color ?? [0.55, 0.65, 0.77], scope),
      emit: expr(spec.emit ?? spec.emission ?? 0, scope),
    }
  }
  function group(op, k, m) {
    const g = region(op)
    // A group's operands occupy a stable block even when another part of
    // the actor is outside one eye's frustum or hidden by a layer switch.
    g.offset = count
    groups.push(g)
    if (k)
      schedule([m, k], () => {
        g.k = Math.max(0, finite(k())) * m.getMaxScaleOnAxis()
        touch(g)
      })
    return g
  }
  function primitive(n, scope, m, paint, g, layerId) {
    const type = n.type,
      p = n.params ?? {}
    if (++count > 8192) throw Error('Too many field instances')
    if (g.shapes.length >= 24) throw Error('A blended or cut region supports up to 24 primitives')
    const { finish, tint, emit, tip } = paint ?? material({ ...p, ...n.material }, scope)
    const center = new V(),
      size = new V(),
      quat = new Quaternion(),
      color = new V(),
      bounds = new Box3()
    const shape = { type, center, size, quat, color, finish, emit: 0, bounds, layerId, version: 0 }
    if (!g.shapes.length || (g.op !== 'subtract' && g.op !== 'smoothSubtract')) layers.solid(layerId)
    g.shapes.push(shape)
    const poseInputs = [m]
    const input = (name, def) => {
      const read = expr(p[name] ?? def, scope)
      poseInputs.push(read)
      return read
    }
    const a = new V(),
      b = new V(),
      c = new V(),
      s = new V(),
      delta = new V()
    let pose
    if (type === 'sweep') {
      // A quadratic Bezier curve in four dimensions (xyz, radius).
      // The control hull bounds both the spine and its maximum thickness.
      shape.a = a
      shape.b = b
      shape.c = c
      if (tip) shape.endColor = new V()
      const start = input('start'),
        control = input('control'),
        end = input('end'),
        profile = input('radii', [0.25, 0.14, 0.02])
      pose = () => {
        vec(a, start()).applyMatrix4(m)
        vec(b, control()).applyMatrix4(m)
        vec(c, end()).applyMatrix4(m)
        vec(size, profile()).multiplyScalar(m.getMaxScaleOnAxis())
        size.set(radius(size.x), radius(size.y), radius(size.z))
        sweepBounds(bounds, a, b, c, size)
        center.copy(a).addScaledVector(b, 2).add(c).multiplyScalar(0.25)
      }
    } else if (type === 'membrane') {
      shape.a = a
      shape.b = b
      shape.c = c
      const first = input('a'),
        second = input('b'),
        third = input('c'),
        thickness = input('thickness', 0.035)
      pose = () => {
        vec(a, first()).applyMatrix4(m)
        vec(b, second()).applyMatrix4(m)
        vec(c, third()).applyMatrix4(m)
        size.setScalar(radius(thickness()) * m.getMaxScaleOnAxis())
        bounds.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c).expandByScalar(size.x)
        bounds.getCenter(center)
      }
    } else if (['taper', 'capsule', 'roundCone'].includes(type)) {
      shape.type = 'taper'
      shape.a = a
      shape.b = b
      const h = input('h', 1),
        r1 = input('r1', p.r ?? 0.25),
        r2 = input('r2', p.r ?? 0.25)
      const start = type === 'taper' ? input('start') : null,
        end = type === 'taper' ? input('end') : null
      pose = () => {
        if (start) {
          vec(a, start())
          vec(b, end())
        } else {
          a.set(0, type === 'capsule' ? -h() : 0, 0)
          b.set(0, h(), 0)
        }
        a.applyMatrix4(m)
        b.applyMatrix4(m)
        center.lerpVectors(a, b, 0.5)
        delta.subVectors(b, a)
        const length = delta.length(),
          scale = m.getMaxScaleOnAxis()
        size.set(radius(r1()) * scale, length * 0.5, radius(r2()) * scale)
        if (length < 1e-8) quat.identity()
        else quat.setFromUnitVectors(up, delta.multiplyScalar(1 / length))
        // The convex hull of two balls needs only their own radii at the
        // endpoints. The wide tip does not extend the whole narrow tip.
        bounds.min.copy(a).addScalar(-size.x).min(delta.copy(b).addScalar(-size.z))
        bounds.max.copy(a).addScalar(size.x).max(delta.copy(b).addScalar(size.z))
      }
    } else {
      if (type === 'sphere') shape.type = 'ellipsoid'
      const radius3 =
        type === 'sphere'
          ? input('r', 1)
          : type === 'box'
            ? input('size', [1, 1, 1])
            : input('radii', [1, 0.5, 0.5])
      const major = input('major', 1),
        minor = input('minor', 0.3)
      const rot = new Matrix4(),
        dim = new V()
      pose = () => {
        m.decompose(center, quat, s)
        s.set(Math.abs(s.x), Math.abs(s.y), Math.abs(s.z))
        if (type === 'torus') {
          size.set(radius(major()) * s.x, radius(minor()) * s.x, 0)
          dim.set(size.x + size.y, size.y, size.x + size.y)
        } else {
          vec(size, radius3()).multiply(s)
          size.set(radius(size.x), radius(size.y), radius(size.z))
          dim.copy(size)
        }
        rot.makeRotationFromQuaternion(quat)
        const r = rot.elements
        for (let i = 0; i < 3; i++) {
          const x = r[i] * dim.x,
            y = r[i + 4] * dim.y,
            z = r[i + 8] * dim.z
          delta.setComponent(
            i,
            shape.type === 'ellipsoid'
              ? Math.sqrt(x * x + y * y + z * z)
              : Math.abs(x) + Math.abs(y) + Math.abs(z),
          )
        }
        bounds.min.subVectors(center, delta)
        bounds.max.addVectors(center, delta)
      }
    }
    schedule([tint, emit, shape.endColor && tip], () => {
      vec(color, tint())
      if (shape.endColor) vec(shape.endColor, tip())
      shape.emit = finite(emit())
      shape.version++
      g.version++
    })
    schedule(poseInputs, () => {
      pose()
      finite(center.lengthSq() ** 0.5)
      shape.version++
      g.version++
      touch(g)
    })
  }
  function visit(n, scope, parent, paint, g, depth, layer) {
    tick()
    if (!n || depth > 96) throw Error('Invalid or excessively deep field')
    const m = frame(parent, n.transform, scope)
    const descend = (child, options = {}) =>
      visit(
        child,
        options.scope ?? scope,
        options.frame ?? m,
        options.paint ?? paint,
        options.group ?? g,
        depth + 1,
        options.layer ?? layer,
      )
    const kind = n.type
    if (single.has(kind)) primitive(n, scope, m, paint, g ?? group('union'), layer)
    else if (kind === 'ref') {
      const name = n.id
      if (!Object.hasOwn(doc.defs ?? {}, name)) throw Error('Missing field definition ' + name)
      if (active.has(name)) throw Error('Cycle in field definitions at ' + name)
      const inner = new Map(scope)
      for (const [key, arg] of Object.entries(n.params ?? {})) {
        const get = expr(arg, scope)
        if (get.constant) {
          inner.set(key, get)
          continue
        }
        let value
        const read = () => value
        schedule(
          [get],
          () => {
            value = get()
          },
          read,
        )
        inner.set(key, read)
      }
      // Optional late-bound snapshots for instantiating templates in the editor.
      if (samples && !samples.has(name))
        samples.set(name, () =>
          Object.fromEntries(
            Object.keys(n.params ?? {}).map((key) => {
              const value = inner.get(key)()
              return [key, Array.isArray(value) ? value.slice() : value]
            }),
          ),
        )
      active.add(name)
      descend(doc.defs[name], { scope: inner, layer: layers.ref(layer, name) })
      active.delete(name)
    } else if (kind === 'mirror') {
      const axes = n.axis ?? 'x'
      if (!/^[xyz]{1,3}$/.test(axes)) throw Error('Invalid mirror axis')
      // Reflect in the local frame. The min of both signed fields is their
      // union even when a feature crosses the symmetry plane.
      let signs = [new V(1, 1, 1)]
      for (const axis of new Set(axes))
        signs = signs.concat(
          signs.map((v) => {
            const t = v.clone()
            t[axis] = -1
            return t
          }),
        )
      for (const sign of signs) {
        // A mirror is a scoped template call. Geometry is shared, while a
        // child can read the local sign to offset a joint or phase a gait.
        const side = new Map(scope)
        for (const axis of new Set(axes)) side.set('side' + axis.toUpperCase(), () => sign[axis])
        descend(n.child, { frame: frame(m, null, scope, sign), scope: side })
      }
    } else if (kind === 'material') descend(n.child, { paint: paint ?? material(n.params ?? {}, scope) })
    else if (kind === 'transform') descend(n.child)
    else if (kind === 'union' || kind === 'group' || combine.has(kind)) {
      if (!n.children?.length) throw Error('Empty ' + kind)
      // Fields authored as sweeps may use plain groups, unions and
      // named instances to supply several stations to one local blend.
      if (g && (combine.has(kind) || g.op !== 'smoothUnion'))
        throw Error('Blended and cut regions require primitive operands')
      const cluster = combine.has(kind) ? group(kind, expr(n.k ?? n.params?.k ?? 0.1, scope), m) : null
      for (const child of n.children) descend(child, { group: cluster })
    } else throw Error('Unsupported bounded field ' + kind)
  }
  visit(doc.root, new Map(), new Matrix4(), null, null, 0, '')

  // Keep the authored groups and all pose steps intact. Most visible groups
  // are the originals. Only partially hidden Boolean regions need a second
  // set of bounds, and even those share the live primitive records.
  const visibleGroups = groups.slice()
  const partial = []
  function updatePartial() {
    for (const { source, view } of partial) {
      view.version = source.version
      if (view.boundsVersion === source.boundsVersion) continue
      view.k = source.k
      groupBounds(view)
      view.boundsVersion = source.boundsVersion
    }
  }
  function refreshGroups(isShown) {
    visibleGroups.length = 0
    partial.length = 0
    const shown = (shape) => isShown(shape.layerId)
    for (const source of groups) {
      const { op, shapes } = source
      // A cutter can never become the solid when its base is switched off.
      if ((op === 'subtract' || op === 'smoothSubtract') && !shown(shapes[0])) continue
      if (shapes.every(shown)) {
        visibleGroups.push(source)
        continue
      }
      const remaining = shapes.filter(shown)
      if (!remaining.length) continue
      const view = region(op, remaining)
      view.offset = source.offset
      partial.push({ source, view })
      visibleGroups.push(view)
    }
    updatePartial()
    onLayerChange?.()
  }
  const program = Object.assign(layers, {
    groups,
    visibleGroups,
    count,
    signals,
    update(values = {}) {
      Object.assign(signals, values)
      if (update()) {
        for (const g of dirty) {
          groupBounds(g)
          g.dirty = false
        }
        dirty.length = 0
        updatePartial()
      }
      return program
    },
  })
  return program.update()
}
export function validateField(doc) {
  compileField(doc)
}
