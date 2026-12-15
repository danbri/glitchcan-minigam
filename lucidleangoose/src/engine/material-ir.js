// The material language: a small typed expression language for surface finishes, written in Lucid's
// s-expression form (lucid-sexpr.js: `(op arg ...)` is { expr: op, args: [...] }, a bare word is a name) and
// compiled to WGSL (field-shader.js, the WebGPU stage) and to GLSL ES 3.0 (field-material-gl.js, the WebGL2
// stage) from one source. Design and the evaluation that chose it: docs/sdf-materials-20261215.md. Lessons:
// skills/node-compositing/SKILL.md, section 7c.
//
// A library is { structs, consts, functions, materials } (materials.js holds the shipped one):
//   structs   { Name: [field, type, field, type, ...] }
//   consts    { NAME: number | [numbers] | [[numbers] ...] }   (a list of vectors is for (at NAME i) in (sum ...))
//   functions { name: { args: [name, type, ...], type, body } }
//   externs   { name: { args, type } }   functions the host shader provides (WGSL and GLSL alike)
//   materials { name: { id, model, surface, shade? } }   see materials.js for the contract
// Types: f32 vec2 vec3 vec4 bool, and the struct names.
// Statements: (do s ...) (let x e) (var x e) (set x e) (when c s ...) (return e)
// Expressions: numbers, names (a.b.c: struct fields and swizzles), (add a b ...) (sub a b) (mul a b ...)
// (div a b) (neg a) (lt a b) (gt a b) (le a b) (ge a b) (eq a b) (ne a b) (and a b) (or a b) (not a)
// (if c a b) (vec2 ..) (vec3 ..) (vec4 ..) (Struct ..) (sum i N e) (at CONST i), builtins (BUILTINS), calls.
// Every name the compiler emits for a library function, const or extern starts with `m_`, so the host shader
// keeps its own names.

const VECTORS = { f32: 1, vec2: 2, vec3: 3, vec4: 4 }
const WGSL_TYPES = { f32: 'f32', vec2: 'vec2f', vec3: 'vec3f', vec4: 'vec4f', bool: 'bool' }
const GLSL_TYPES = { f32: 'float', vec2: 'vec2', vec3: 'vec3', vec4: 'vec4', bool: 'bool' }
const vecOf = (n) => (n === 1 ? 'f32' : 'vec' + n)
const size = (t) => VECTORS[t] ?? 0

// Component-wise builtins keep their argument's type; the others say their result.
const SAME = ['sin', 'cos', 'tan', 'exp', 'log', 'sqrt', 'abs', 'floor', 'fract', 'sign', 'inverseSqrt']
const WIDEST = ['min', 'max', 'clamp', 'mix', 'step', 'smoothstep', 'pow', 'atan2']
export const BUILTINS = Object.freeze([...SAME, ...WIDEST, 'dot', 'length', 'distance', 'cross', 'reflect'])
const RENAME = {
  wgsl: {},
  glsl: { inverseSqrt: 'inversesqrt', atan2: 'atan' },
}
const BINARY = { add: '+', sub: '-', mul: '*', div: '/' }
const COMPARE = { lt: '<', gt: '>', le: '<=', ge: '>=', eq: '==', ne: '!=' }
const STATEMENTS = new Set(['do', 'let', 'var', 'set', 'when', 'return'])
// Names a material may not give a local: keywords of either language (a short list of the likely ones) and
// the language's own words.
const RESERVED = new Set([
  ...'fn let var const struct return if else for while loop break continue switch case default discard true false'.split(' '),
  ...'in out inout uniform layout flat smooth sample input output filter common partition active texture buffer shared'.split(' '),
  ...'float int uint bool vec2 vec3 vec4 mat2 mat3 mat4 f32 i32 u32 vec2f vec3f vec4f highp mediump lowp precision'.split(' '),
  ...'self ref mod noise half fixed long short double unsigned enable requires diagnostic alias override select'.split(' '),
  ...Object.keys(BINARY),
  ...Object.keys(COMPARE),
  ...'and or not neg if sum at do set when'.split(' '),
])
const SYMBOL = /^[a-zA-Z_][a-zA-Z0-9_]*$/

class MaterialError extends Error {}
const fail = (where, msg) => {
  throw new MaterialError((where ? where + ': ' : '') + msg)
}

const isCall = (x) => x !== null && typeof x === 'object' && !Array.isArray(x) && typeof x.expr === 'string'
const argsOf = (x) => (Array.isArray(x.args) ? x.args : [])

function number(x, lang) {
  if (!Number.isFinite(x)) fail('', 'non-finite number ' + x)
  let s = String(Math.abs(x))
  if (!/[.e]/.test(s)) s += '.0'
  else if (s.includes('e') && !s.includes('.')) s = s.replace('e', '.0e')
  return x < 0 || Object.is(x, -0) ? '(-' + s + ')' : s
}

/** Compile a library to WGSL or GLSL source (lang: 'wgsl' | 'glsl'). Throws a MaterialError on a fault. */
export function compileMaterials(lib, lang) {
  if (lang !== 'wgsl' && lang !== 'glsl') fail('', 'unknown language ' + lang)
  const T = lang === 'wgsl' ? WGSL_TYPES : GLSL_TYPES
  const structs = lib.structs ?? {}
  const consts = lib.consts ?? {}
  const signatures = new Map()
  const fieldsOf = (t) => {
    const f = structs[t]
    if (!f) return null
    const out = {}
    for (let i = 0; i < f.length; i += 2) out[f[i]] = f[i + 1]
    return out
  }
  const typeName = (t, where) => {
    if (T[t]) return T[t]
    if (structs[t]) return t
    fail(where, 'unknown type ' + t)
  }
  const out = []
  // structs
  for (const [name, f] of Object.entries(structs)) {
    if (!SYMBOL.test(name)) fail(name, 'bad struct name')
    const parts = []
    for (let i = 0; i < f.length; i += 2) {
      const [field, t] = [f[i], f[i + 1]]
      if (!SYMBOL.test(field) || RESERVED.has(field)) fail(name, 'bad field name ' + field)
      parts.push(lang === 'wgsl' ? field + ':' + typeName(t, name) : typeName(t, name) + ' ' + field + ';')
    }
    out.push(lang === 'wgsl' ? 'struct ' + name + '{' + parts.join(',') + '}' : 'struct ' + name + '{' + parts.join('') + '};')
  }
  // consts: scalars and vectors are emitted; lists of vectors are read at compile time by (at NAME i)
  const constType = new Map()
  for (const [name, v] of Object.entries(consts)) {
    if (!SYMBOL.test(name)) fail(name, 'bad const name')
    if (typeof v === 'number') constType.set(name, 'f32')
    else if (Array.isArray(v) && v.every((x) => typeof x === 'number') && v.length >= 2 && v.length <= 4)
      constType.set(name, vecOf(v.length))
    else if (Array.isArray(v)) {
      constType.set(name, 'list')
      continue
    } else fail(name, 'bad const value')
    const t = constType.get(name)
    const value = typeof v === 'number' ? number(v) : T[t] + '(' + v.map((x) => number(x)).join(',') + ')'
    out.push(lang === 'wgsl' ? `const m_${name}:${T[t]}=${value};` : `const ${T[t]} m_${name}=${value};`)
  }
  const signature = (name, f, where) => {
    const args = f.args ?? []
    if (args.length % 2) fail(where, 'args are name type pairs')
    const params = []
    for (let i = 0; i < args.length; i += 2) {
      if (!SYMBOL.test(args[i]) || RESERVED.has(args[i])) fail(where, 'bad argument name ' + args[i])
      typeName(args[i + 1], where)
      params.push([args[i], args[i + 1]])
    }
    typeName(f.type, where)
    return { name, params, type: f.type }
  }
  const header = (sig) =>
    lang === 'wgsl'
      ? `fn m_${sig.name}(${sig.params.map(([n, t]) => n + ':' + typeName(t)).join(',')})->${typeName(sig.type)}`
      : `${typeName(sig.type)} m_${sig.name}(${sig.params.map(([n, t]) => typeName(t) + ' ' + n).join(',')})`
  for (const [name, f] of Object.entries(lib.externs ?? {})) signatures.set(name, signature(name, f, 'extern ' + name))
  // GLSL needs a declaration before use: the host defines externs after the structs, so declare them here.
  if (lang === 'glsl') for (const name of Object.keys(lib.externs ?? {})) out.push(header(signatures.get(name)) + ';')

  function compileFunction(name, f) {
    const where = 'function ' + name
    if (!SYMBOL.test(name) || RESERVED.has(name) || BUILTINS.includes(name)) fail(where, 'bad function name')
    if (signatures.has(name)) fail(where, 'defined twice')
    const sig = signature(name, f, where)
    signatures.set(name, sig)
    const scope = new Map(sig.params.map(([n, t]) => [n, { type: t, mutable: false }]))
    const lines = []
    let returns = false
    statement(f.body, scope, lines, 1, sig, where, () => (returns = true))
    if (!returns) fail(where, 'no (return ...)')
    out.push(header(sig) + '{\n' + lines.join('\n') + '\n}')
  }

  function statement(x, scope, lines, depth, sig, where, onReturn) {
    if (!isCall(x) || !STATEMENTS.has(x.expr)) fail(where, 'expected a statement, got ' + JSON.stringify(x)?.slice(0, 60))
    const a = argsOf(x)
    const pad = ' '.repeat(depth)
    const declare = (mutable) => {
      const [n, e] = a
      if (a.length !== 2 || typeof n !== 'string' || !SYMBOL.test(n)) fail(where, '(' + x.expr + ' name value)')
      if (RESERVED.has(n) || BUILTINS.includes(n) || signatures.has(n) || n in consts)
        fail(where, 'the name ' + n + ' is taken')
      if (scope.has(n)) fail(where, n + ' is already defined (use a new name)')
      const v = expression(e, scope, where)
      if (v.type === 'list') fail(where, 'a list is not a value')
      scope.set(n, { type: v.type, mutable })
      lines.push(
        pad + (lang === 'wgsl' ? `${mutable ? 'var' : 'let'} ${n}=${v.code};` : `${typeName(v.type)} ${n}=${v.code};`),
      )
    }
    switch (x.expr) {
      case 'do':
        for (const s of a) statement(s, scope, lines, depth, sig, where, onReturn)
        return
      case 'let':
        return declare(false)
      case 'var':
        return declare(true)
      case 'set': {
        const [n, e] = a
        if (a.length !== 2 || typeof n !== 'string') fail(where, '(set name value)')
        const base = n.split('.')[0]
        const entry = scope.get(base)
        if (!entry?.mutable) fail(where, 'set ' + n + ': ' + base + ' is not a (var ...)')
        const target = expression(n, scope, where)
        const v = coerce(expression(e, scope, where), target.type, where, 'set ' + n)
        lines.push(pad + `${n}=${v};`)
        return
      }
      case 'when': {
        const [c, ...body] = a
        const cond = expression(c, scope, where)
        if (cond.type !== 'bool') fail(where, '(when ...) needs a bool condition')
        const inner = []
        const local = new Map(scope)
        for (const s of body) statement(s, local, inner, depth + 1, sig, where, () => {})
        // inner names stay inner; a set of an outer var is seen outside
        lines.push(pad + `if(${cond.code}){`, ...inner, pad + '}')
        return
      }
      case 'return': {
        if (a.length !== 1) fail(where, '(return value)')
        const v = coerce(expression(a[0], scope, where), sig.type, where, 'return')
        lines.push(pad + `return ${v};`)
        onReturn()
        return
      }
    }
  }

  function coerce(v, type, where, what) {
    if (v.type === type) return v.code
    if (v.type === 'f32' && size(type) > 1) return `${T[type]}(${v.code})`
    fail(where, `${what}: expected ${type}, got ${v.type}`)
  }

  function name(x, scope, where) {
    const parts = x.split('.')
    let type
    const head = parts[0]
    if (scope.has(head)) {
      const e = scope.get(head)
      if (e.value !== undefined) {
        if (parts.length > 1) fail(where, 'a loop index has no fields')
        return { code: number(e.value), type: 'f32' }
      }
      type = e.type
    } else if (constType.has(head)) {
      type = constType.get(head)
      if (type === 'list') return { code: null, type: 'list', name: head }
      parts[0] = 'm_' + head
    } else fail(where, 'unknown name ' + head)
    for (const p of parts.slice(1)) {
      const f = fieldsOf(type)
      if (f) {
        if (!(p in f)) fail(where, type + ' has no field ' + p)
        type = f[p]
      } else if (size(type) > 1 && /^([xyzw]{1,4}|[rgba]{1,4})$/.test(p)) {
        const n = size(type)
        const idx = [...p].map((c) => 'xyzw'.indexOf(c) >= 0 ? 'xyzw'.indexOf(c) : 'rgba'.indexOf(c))
        if (idx.some((i) => i >= n)) fail(where, `${x}: no such component of ${type}`)
        type = vecOf(p.length)
      } else fail(where, `${x}: ${type} has no part ${p}`)
    }
    return { code: parts.join('.'), type }
  }

  function widest(vals, where, op) {
    let n = 1
    for (const v of vals) {
      const s = size(v.type)
      if (!s) fail(where, `${op}: ${v.type} is not a number or vector`)
      if (s > 1 && n > 1 && s !== n) fail(where, `${op}: mixes vec${n} and vec${s}`)
      n = Math.max(n, s)
    }
    return vecOf(n)
  }

  function expression(x, scope, where) {
    if (typeof x === 'number') return { code: number(x), type: 'f32' }
    if (typeof x === 'boolean') return { code: String(x), type: 'bool' }
    if (typeof x === 'string') return name(x, scope, where)
    if (x?.var) fail(where, '$' + x.var + ': material parameters are not supported yet; use a number')
    if (!isCall(x)) fail(where, 'not an expression: ' + JSON.stringify(x)?.slice(0, 60))
    const op = x.expr
    const a = argsOf(x)
    if (op === 'sum') {
      const [i, n, e] = a
      if (typeof i !== 'string' || !SYMBOL.test(i) || !Number.isInteger(n) || n < 1 || n > 16)
        fail(where, '(sum index count expression), count 1..16')
      const terms = []
      let type = null
      for (let k = 0; k < n; k++) {
        const local = new Map(scope)
        local.set(i, { type: 'f32', value: k })
        const v = expression(e, local, where)
        type ??= v.type
        if (v.type !== type) fail(where, 'sum: terms differ in type')
        terms.push('(' + v.code + ')')
      }
      return { code: '(' + terms.join('+') + ')', type }
    }
    if (op === 'at') {
      const [list, i] = a
      const l = typeof list === 'string' ? consts[list] : null
      const k = expression(i, scope, where)
      const index = scope.get(i)?.value
      if (!Array.isArray(l) || constType.get(list) !== 'list') fail(where, '(at LIST i): LIST is a const list')
      if (index === undefined || k.type !== 'f32') fail(where, '(at LIST i): i is a (sum ...) index')
      const v = l[index]
      if (typeof v === 'number') return { code: number(v), type: 'f32' }
      if (Array.isArray(v) && v.length >= 2 && v.length <= 4)
        return { code: T[vecOf(v.length)] + '(' + v.map((c) => number(c)).join(',') + ')', type: vecOf(v.length) }
      fail(where, 'at: bad list element')
    }
    const vals = a.map((v) => expression(v, scope, where))
    if (vals.some((v) => v.type === 'list')) fail(where, op + ': a list is only read by (at LIST i)')
    if (op in BINARY) {
      if (vals.length < 2 || ((op === 'sub' || op === 'div') && vals.length !== 2))
        fail(where, `(${op} ...) arity`)
      const type = widest(vals, where, op)
      return { code: '(' + vals.map((v) => v.code).join(BINARY[op]) + ')', type }
    }
    if (op === 'neg') {
      if (vals.length !== 1) fail(where, '(neg a)')
      widest(vals, where, op)
      return { code: '(-' + vals[0].code + ')', type: vals[0].type }
    }
    if (op in COMPARE) {
      if (vals.length !== 2 || vals.some((v) => v.type !== 'f32')) fail(where, `(${op} a b) compares two scalars`)
      return { code: `(${vals[0].code}${COMPARE[op]}${vals[1].code})`, type: 'bool' }
    }
    if (op === 'and' || op === 'or') {
      if (vals.length < 2 || vals.some((v) => v.type !== 'bool')) fail(where, `(${op} ...) of bools`)
      return { code: '(' + vals.map((v) => v.code).join(op === 'and' ? '&&' : '||') + ')', type: 'bool' }
    }
    if (op === 'not') {
      if (vals.length !== 1 || vals[0].type !== 'bool') fail(where, '(not bool)')
      return { code: '(!' + vals[0].code + ')', type: 'bool' }
    }
    if (op === 'if') {
      if (vals.length !== 3 || vals[0].type !== 'bool') fail(where, '(if bool a b)')
      let [c, t, e] = vals
      const type = t.type === e.type ? t.type : widest([t, e], where, 'if')
      const tc = coerce(t, type, where, 'if'),
        ec = coerce(e, type, where, 'if')
      return { code: lang === 'wgsl' ? `select(${ec},${tc},${c.code})` : `((${c.code})?(${tc}):(${ec}))`, type }
    }
    if (op in VECTORS && op !== 'f32') {
      const n = size(op)
      const total = vals.reduce((s, v) => s + size(v.type), 0)
      if (vals.some((v) => !size(v.type)) || !(total === n || (vals.length === 1 && total === 1)))
        fail(where, `(${op} ...) needs ${n} components`)
      return { code: `${T[op]}(${vals.map((v) => v.code).join(',')})`, type: op }
    }
    if (structs[op]) {
      const f = structs[op]
      if (vals.length * 2 !== f.length) fail(where, `(${op} ...) takes ${f.length / 2} values`)
      const parts = vals.map((v, i) => coerce(v, f[2 * i + 1], where, op + '.' + f[2 * i]))
      return { code: `${op}(${parts.join(',')})`, type: op }
    }
    if (SAME.includes(op)) {
      if (vals.length !== 1) fail(where, `(${op} a)`)
      widest(vals, where, op)
      return { code: `${RENAME[lang][op] ?? op}(${vals[0].code})`, type: vals[0].type }
    }
    if (WIDEST.includes(op)) {
      const arity = { min: 2, max: 2, clamp: 3, mix: 3, step: 2, smoothstep: 3, pow: 2, atan2: 2 }[op]
      if (vals.length !== arity) fail(where, `(${op} ...) takes ${arity} values`)
      // WGSL wants one type for every argument (pow(vec3, f32) is no function in either language)
      const type = widest(vals, where, op)
      return { code: `${RENAME[lang][op] ?? op}(${vals.map((v) => coerce(v, type, where, op)).join(',')})`, type }
    }
    if (op === 'dot' || op === 'distance') {
      if (vals.length !== 2 || vals[0].type !== vals[1].type) fail(where, `(${op} a b) of one type`)
      return { code: `${op}(${vals[0].code},${vals[1].code})`, type: 'f32' }
    }
    if (op === 'length') {
      if (vals.length !== 1) fail(where, '(length a)')
      return { code: `length(${vals[0].code})`, type: 'f32' }
    }
    if (op === 'cross') {
      if (vals.length !== 2 || vals.some((v) => v.type !== 'vec3')) fail(where, '(cross vec3 vec3)')
      return { code: `cross(${vals[0].code},${vals[1].code})`, type: 'vec3' }
    }
    if (op === 'reflect') {
      if (vals.length !== 2 || vals[0].type !== vals[1].type) fail(where, '(reflect i n)')
      return { code: `reflect(${vals[0].code},${vals[1].code})`, type: vals[0].type }
    }
    const sig = signatures.get(op)
    if (!sig) fail(where, 'unknown function ' + op)
    if (sig.params.length !== vals.length) fail(where, `(${op} ...) takes ${sig.params.length} values`)
    const parts = vals.map((v, i) => coerce(v, sig.params[i][1], where, op + ' ' + sig.params[i][0]))
    return { code: `m_${op}(${parts.join(',')})`, type: sig.type }
  }

  for (const [name, f] of Object.entries(lib.functions ?? {})) compileFunction(name, f)
  // Materials: each is m_surface_<name>(c, s) -> Surface and, if it has one, m_shade_<name>(t, s) -> vec3.
  // Then one dispatch per part, by finish id.
  const mats = Object.entries(lib.materials ?? {}).sort((a, b) => a[1].id - b[1].id)
  const ids = new Set()
  const contract = lib.contract
  for (const [name, m] of mats) {
    if (!Number.isInteger(m.id) || m.id < 0 || m.id > 255 || ids.has(m.id)) fail('material ' + name, 'needs a unique :id 0..255')
    ids.add(m.id)
    if (!contract.models.includes(m.model)) fail('material ' + name, ':model is one of ' + contract.models.join(', '))
    const ret = (v) => ({ expr: 'return', args: [v] })
    compileFunction('surface_' + name, {
      args: contract.surface.args,
      type: contract.surface.type,
      body: { expr: 'do', args: [{ expr: 'var', args: ['s', contract.surface.input] }, m.surface ?? { expr: 'do', args: [] }, ret('s')] },
    })
    if (m.shade)
      compileFunction('shade_' + name, {
        args: contract.shade.args,
        type: contract.shade.type,
        body: { expr: 'do', args: [{ expr: 'var', args: ['rgb', contract.shade.input] }, m.shade, ret('rgb')] },
      })
  }
  const dispatch = (fn, part, args, fallback) => {
    const sig = signature(fn, { args: [...['id', 'f32'], ...args.args], type: args.type }, fn)
    const names = args.args.filter((_, i) => i % 2 === 0)
    const body = mats
      .filter(([, m]) => part === 'surface' || m.shade)
      .map(([name, m]) => ` if(id==${number(m.id)}){return m_${part}_${name}(${names.join(',')});}`)
    signatures.set(fn, sig)
    out.push(header(sig) + '{\n' + body.join('\n') + '\n return ' + fallback + ';\n}')
  }
  if (contract) {
    dispatch('surface', 'surface', contract.surface, contract.surface.fallback)
    dispatch('shade', 'shade', contract.shade, contract.shade.fallback)
  }
  for (const [name, f] of Object.entries(lib.models ?? {})) compileFunction(name, f)
  return out.join('\n')
}

export { MaterialError }
