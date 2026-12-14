// Compile the Lucid JSON tree to one straight-line distance and colour function.
// The shader only contains generated symbols. Names from the document are keys
// into JS maps, including names introduced by repeated cells and referenced defs.
import { lucidShape } from './lucid-shape.js'
import { customField } from './lucid-custom.js'

function fail(reason) {
  throw new Error('Lucid: ' + reason)
}

function number(x) {
  if (!Number.isFinite(x) || Math.abs(x) > 1e30) fail('expected a finite scalar')
  const s = String(x)
  return /[.e]/.test(s) ? s : s + '.0'
}

const constructors = ['', 'float', 'vec2', 'vec3', 'vec4']
const unary = new Set([
  'abs',
  'floor',
  'ceil',
  'round',
  'fract',
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'sqrt',
  'exp',
  'log',
  'sign',
])
const calls = new Set(['mod', 'pow', 'step', 'smoothstep', 'mix', 'clamp', 'atan'])
const arithmetic = new Map([
  ['add', '+'],
  ['sub', '-'],
  ['mul', '*'],
  ['div', '/'],
])
const combiners = new Map([
  ['group', 'lcUnion'],
  ['union', 'lcUnion'],
  ['intersect', 'lcIntersect'],
  ['subtract', 'lcSubtract'],
  ['smoothUnion', 'lcSmoothUnion'],
  ['smoothIntersect', 'lcSmoothIntersect'],
  ['smoothSubtract', 'lcSmoothSubtract'],
])

// Keep the width with each expression to catch malformed documents before
// they reach the graphics driver. A one-element array is a scalar in Lucid.
function cast({ code, width }, n) {
  if (width === n) return code
  if (width === 1 && n > 1) return constructors[n] + '(' + code + ')'
  fail('expected ' + constructors[n] + ', received ' + constructors[width])
}

function operation(op, args) {
  if (typeof op !== 'string') fail('missing expression name')
  if (op === 'lerp') op = 'mix'
  const width = Math.max(...args.map((a) => a.width))
  const parts = args.map((a) => cast(a, width))
  const [x] = parts
  function count(min, max = min) {
    if (args.length < min || args.length > max) fail('invalid argument count for ' + op)
  }
  if (arithmetic.has(op)) {
    count(2, 32)
    return { code: '(' + parts.join(' ' + arithmetic.get(op) + ' ') + ')', width }
  }
  if (op === 'neg') {
    count(1)
    return { code: '(-(' + x + '))', width }
  }
  if (op === 'min' || op === 'max') {
    count(2, 32)
    return { code: parts.reduce((a, b) => op + '(' + a + ',' + b + ')'), width }
  }
  if (op === 'hash') {
    count(1)
    return { code: 'lcHash(' + cast(args[0], 1) + ')', width: 1 }
  }
  if (op === 'noise' || op === 'fbm' || op === 'turbulence') {
    const vector = args[0]?.width === 3
    const n = vector ? 1 : 3
    count(n, op === 'noise' ? n : n + 1)
    const p = vector
      ? args[0].code
      : 'vec3(' +
        args
          .slice(0, 3)
          .map((a) => cast(a, 1))
          .join(',') +
        ')'
    const octaves = args[n] ? 'int(clamp(' + cast(args[n], 1) + ',1.,6.))' : '4'
    const fn = op === 'fbm' ? 'lcFbm' : 'lcTurbulence'
    return { code: op === 'noise' ? 'lcNoise(' + p + ')' : fn + '(' + p + ',' + octaves + ')', width: 1 }
  }
  if (unary.has(op)) count(1)
  else if (calls.has(op)) {
    if (op === 'atan') count(1, 2)
    else count(['smoothstep', 'mix', 'clamp'].includes(op) ? 3 : 2)
  } else fail('unknown expression ' + op)
  return { code: op + '(' + parts.join(',') + ')', width }
}

// The helper name is chosen by the switch, while dimensions and colours
// must pass the same expression checks as transform and CSG arguments.
function primitive(type, p, params, value) {
  const shape = (name, ...args) => name + '(' + [p, ...args].join(',') + ')'
  const r = () => value(params.r ?? 0.5)
  const h = () => value(params.h ?? 1)
  switch (type) {
    case 'sphere':
      return shape('lcSphere', value(params.r ?? 1))
    case 'box':
      return shape('lcBox', value(params.size ?? [1, 1, 1], 3))
    case 'torus':
      return shape('lcTorus', value(params.major ?? 1), value(params.minor ?? 0.3))
    case 'capsule':
      return shape('lcCapsule', h(), value(params.r ?? 0.25))
    case 'cylinder':
      return shape('lcCylinder', h(), r())
    case 'ellipsoid':
      return shape('lcEllipsoid', value(params.radii ?? [1, 0.5, 0.5], 3))
    case 'plane':
      return shape('lcPlane', value(params.normal ?? params.n ?? [0, 1, 0], 3), value(params.h ?? 0))
    case 'roundCone':
    case 'cone':
      if (params.r1 != null || params.r2 != null)
        return shape('lcRoundCone', value(params.r1 ?? 0.5), value(params.r2 ?? 0), h())
      return shape('lcCone', h(), r())
    default:
      fail('unsupported node ' + String(type))
  }
}

/**
 * Generate WebGL2 GLSL and live uniforms for one Lucid document.
 * Pass createLucidState(doc).values to include rig and physics variables.
 * update(values) reuses the program when scalar/vector values change.
 */
export function compileLucid(doc, values = {}, { layers, isShown } = {}) {
  const uniforms = {}
  const bindings = new Map()
  const definitions = new Set()
  const declarations = []
  const body = []
  let count = 0,
    expressions = 0,
    id = 0,
    unbounded = false,
    displaced = false
  function local(width, code) {
    const name = 'lcV' + id++
    body.push(constructors[width] + ' ' + name + '=' + code + ';')
    return name
  }
  function source(name, values) {
    if (Object.hasOwn(values, name)) return values[name]
    if (name === 'time') return 0
    if (Object.hasOwn(doc.params ?? {}, name)) return doc.params[name].value
    fail('unknown variable ' + name)
  }
  function variable(name) {
    if (typeof name !== 'string' || !name || name.length > 256) fail('invalid variable name')
    if (bindings.has(name)) return bindings.get(name)
    if (bindings.size >= 192) fail('too many uniforms')
    const x = source(name, values)
    const width = Array.isArray(x) ? x.length : 1
    if (width !== 1 && width !== 3) fail('invalid uniform width for ' + name)
    const code = 'lcU' + bindings.size
    const entry = { width, code }
    declarations.push('uniform ' + constructors[width] + ' ' + code + ';')
    bindings.set(name, entry)
    uniforms[code] = { value: null }
    return entry
  }
  function update(next) {
    for (const [name, { width, code }] of bindings) {
      const x = source(name, next)
      const valid =
        width === 1
          ? Number.isFinite(x)
          : Array.isArray(x) && x.length === width && x.every(Number.isFinite)
      if (!valid) fail('invalid value for ' + name)
      uniforms[code].value = x
    }
  }
  function expression(x, scope, level = 0) {
    if (++expressions > 16000 || level > 48) fail('expression limit exceeded')
    if (typeof x === 'number') return { code: number(x), width: 1 }
    if (typeof x === 'string') return scope.get(x) ?? variable(x)
    if (!x || typeof x !== 'object') fail('expected a number, vector or expression')
    if (x.type === 'const') return { code: number(x.value), width: 1 }
    const arg = (y) => expression(y, scope, level + 1)
    if (Array.isArray(x) || x.type === 'array') {
      const a = Array.isArray(x) ? x : x.values
      if (!Array.isArray(a) || a.length < 1 || a.length > 4) fail('invalid vector')
      if (a.length === 1) return arg(a[0])
      return {
        code: constructors[a.length] + '(' + a.map((v) => cast(arg(v), 1)).join(',') + ')',
        width: a.length,
      }
    }
    const name = x.type === 'var' ? x.name : x.var
    if (name !== undefined) return scope.get(name) ?? variable(name)
    if (!Array.isArray(x.args) || x.args.length < 1 || x.args.length > 32) fail('invalid expression')
    return operation(x.type === 'expr' ? x.op : x.expr, x.args.map(arg))
  }
  // The first compile indexes reachable calls. A layer edit recompiles only
  // the active leaves. Null means absent, so an omitted intersection operand
  // doesn't clip its siblings and an absent cutter never becomes the base.
  const empty = 'vec4(1e19,0.,0.,0.)'
  function visit(node, p, scope, depth = 0, overrides = null, path = '', cutter = false) {
    if (++count > 512 || depth > 64) fail('scene expansion limit exceeded')
    if (!node || typeof node.type !== 'string') fail('invalid node')
    const type = node.type
    const params = { ...node.params, ...overrides }
    const tr = node.transform ?? {}
    if (
      typeof tr !== 'object' ||
      Object.keys(tr).some(
        (k) => !['mat4', 'translate', 'rotate', 'rotateQ', 'rotateAxis', 'scale'].includes(k),
      )
    )
      fail('unsupported transform')
    const value = (x, n = 1) => cast(expression(x, scope), n)
    const point = (code) => local(3, code)
    const field = (code) => local(4, code)
    let scale
    if (tr.mat4) {
      if (!Array.isArray(tr.mat4) || tr.mat4.length !== 16) fail('invalid matrix')
      const m = 'mat4(' + tr.mat4.map((x) => value(x)).join(',') + ')'
      p = point('(inverse(' + m + ')*vec4(' + p + ',1.)).xyz')
    } else {
      if (tr.translate != null) p = point(p + ' - ' + value(tr.translate, 3))
      if (tr.rotateQ) p = point('lcQuaternion(' + p + ',' + value(tr.rotateQ, 4) + ')')
      else if (tr.rotateAxis) {
        const axis = value(tr.rotateAxis.axis ?? [0, 1, 0], 3)
        const angle = value(tr.rotateAxis.angle ?? 0)
        p = point('lcAxis(' + [p, axis, angle].join(',') + ')')
      } else if (tr.rotate) p = point('lcRotate(' + p + ',' + value(tr.rotate, 3) + ')')
      if (tr.scale != null) {
        // A nonuniform stretch needs the smallest singular value to
        // keep the transformed distance conservative for ray marching.
        const s = point(value(tr.scale, 3))
        const a = point('abs(' + s + ')')
        scale = local(1, 'min(' + a + '.x,min(' + a + '.y,' + a + '.z))')
        p = point(p + ' * sign(' + s + ') / max(' + a + ',vec3(0.00001))')
      }
    }
    const child = (q = p, inner = scope) => visit(node.child, q, inner, depth + 1, null, path, cutter)
    let result
    if (combiners.has(type)) {
      if (!Array.isArray(node.children) || !node.children.length) fail('empty ' + type)
      const k = type.startsWith('smooth') ? ',' + value(node.k ?? params.k ?? 0.1) : ''
      const fn = combiners.get(type)
      const cut = type === 'subtract' || type === 'smoothSubtract'
      for (const [i, other] of node.children.entries()) {
        const b = visit(other, p, scope, depth + 1, null, path, cutter || (cut && i > 0))
        if (!b && cut && i === 0) return null
        if (!b) continue
        result = result ? field(fn + '(' + result + ',' + b + k + ')') : b
      }
    } else {
      switch (type) {
        case 'ref': {
          if (typeof node.id !== 'string' || !Object.hasOwn(doc.defs ?? {}, node.id))
            fail('missing definition ' + node.id)
          if (definitions.has(node.id)) fail('cyclic definition ' + node.id)
          const inner = new Map(scope)
          const fields = Object.create(null)
          // Evaluate overrides in the caller's scope. They shadow variables in
          // the entire definition and also replace the root primitive's fields.
          for (const [name, v] of Object.entries(params)) {
            const term = expression(v, scope)
            inner.set(name, { width: term.width, code: local(term.width, term.code) })
            fields[name] = { var: name }
          }
          definitions.add(node.id)
          const layer = layers?.ref(path, node.id) ?? path
          result = visit(doc.defs[node.id], p, inner, depth + 1, fields, layer, cutter)
          definitions.delete(node.id)
          break
        }
        case 'transform':
          result = child()
          break
        case 'material': {
          result = child()
          if (!result) return null
          const color = params.color != null ? value(params.color, 3) : result + '.yzw'
          const emit = value(params.emit ?? params.emission ?? 0)
          body.push(result + '.yzw=' + color + '*(1.+2.*' + emit + ');')
          break
        }
        case 'mirror': {
          const axis = node.axis ?? 'x'
          if (typeof axis !== 'string' || !/^[xyz]{1,3}$/.test(axis)) fail('bad mirror axis')
          const q = point(p)
          for (const c of 'xyz')
            if (axis.includes(c)) body.push(q + '.' + c + '=abs(' + p + '.' + c + ');')
          result = child(q)
          break
        }
        case 'repeat': {
          unbounded = true
          const period = point('abs(' + value(node.period ?? [2, 0, 2], 3) + ')')
          // Compute the ID from the same centred cell as the fold. This
          // keeps random colour and shape choices stable across each flower.
          const cell = point(
            'floor(' + p + '/max(' + period + ',vec3(.00001))+.5)*step(vec3(.00001),' + period + ')',
          )
          const q = point(p + '-' + period + '*' + cell)
          const inner = new Map(scope)
          if (node.exposeId != null) {
            if (typeof node.exposeId !== 'string') fail('bad cell id')
            inner.set(node.exposeId, {
              code: local(1, 'dot(' + cell + ',vec3(1.,157.,113.))'),
              width: 1,
            })
          }
          result = child(q, inner)
          break
        }
        case 'radial': {
          const pair = new Map([
            ['x', 'yz'],
            ['y', 'xz'],
            ['z', 'xy'],
          ]).get(node.axis ?? 'y')
          if (!pair) fail('bad radial axis')
          const q = point(p)
          const v = p + '.' + pair
          const step = local(1, '6.28318530718/max(1.,' + value(node.count ?? 6) + ')')
          const a = local(
            1,
            'mod(atan(' + v + '.y,' + v + '.x+.00000001)+.5*' + step + ',' + step + ')-.5*' + step,
          )
          body.push(q + '.' + pair + '=length(' + v + ')*vec2(cos(' + a + '),sin(' + a + '));')
          result = child(q)
          break
        }
        case 'select': {
          const a = visit(node.a, p, scope, depth + 1, null, path, cutter)
          const b = visit(node.b, p, scope, depth + 1, null, path, cutter)
          if (!a && !b) return null
          result = field(
            'mix(' + (a ?? empty) + ',' + (b ?? empty) + ',step(.5,' + value(node.cond) + '))',
          )
          break
        }
        case 'round':
        case 'shell': {
          result = child()
          if (!result) return null
          const d = result + '.x'
          if (type === 'round') body.push(d + ' -= ' + value(node.r ?? 0.05) + ';')
          else body.push(d + '=abs(' + d + ') - ' + value(node.thickness ?? 0.05) + ';')
          break
        }
        case 'displace': {
          displaced = true
          result = child()
          if (!result) return null
          const shift = node.animate ? '+' + variable('time').code + '*.5' : ''
          const q = point(p + '*' + value(node.scale ?? 3) + shift)
          const oct = 'int(clamp(' + value(node.octaves ?? 4) + ',1.,6.))'
          const fn = node.noiseType === 'turbulence' ? 'lcTurbulence' : 'lcFbm'
          const noise =
            node.noiseType === 'noise' ? 'lcNoise(' + q + ')' : fn + '(' + q + ',' + oct + ')'
          body.push(result + '.x+=(' + noise + '-.5)*2.*' + value(node.amount ?? 0.1) + ';')
          break
        }
        case 'customExpr':
          if (!cutter) layers?.solid(path)
          if (isShown && !isShown(path)) return null
          unbounded = displaced = true
          result = field(customField(node.glsl, p, () => variable('time').code, number))
          break
        default: {
          if (!cutter) layers?.solid(path)
          if (isShown && !isShown(path)) return null
          if (type === 'plane') unbounded = true
          const distance = primitive(type, p, params, value)
          const color = value(params.color ?? node.material?.color ?? (type === 'plane' ? 0.5 : 0.8), 3)
          result = field('vec4(' + distance + ',' + color + ')')
        }
      }
    }
    // Zero scale is used to remove destroyed invaders. Hide the complete
    // subtree instead of leaving a zero-distance surface at the origin.
    if (scale && result)
      body.push(result + '.x=' + result + '.x*' + scale + '+(1.-step(.00001,' + scale + '))*1e6;')
    return result
  }
  const root = visit(doc.root, 'p', new Map()) ?? empty
  update(values)
  const glsl = [
    lucidShape,
    ...declarations,
    'vec4 lucidMap(vec3 p){',
    ...body,
    'return ' + root + ';',
    '}',
  ].join('\n')
  if (glsl.length > 262144) fail('shader size limit exceeded')
  return { glsl, uniforms, update, count, unbounded, displaced, animated: bindings.has('time') }
}
