// Virtual XML projection of a parsed Lucid scene. Index the authored tree,
// never its expanded refs, the runtime's channel values or a printed line
// number. A pointer addresses the same leaf in the graph editor's JSON tree.
const unsafe = new Set(['__proto__', 'prototype', 'constructor'])
const name = /^[A-Za-z_][A-Za-z0-9_.-]*$/
const maxPath = 8192
const maxDepth = 96
const size = 2 ** 21
const typeOf = (value) => (value === null ? 'null' : typeof value)
const simple = (key) => key !== 'field' && name.test(key)
function quote(s) {
  if (!s.includes("'")) return "'" + s + "'"
  if (!s.includes('"')) return '"' + s + '"'
  return "concat('" + s.split("'").join(`',"'",'`) + "')"
}
function segment(key, array) {
  if (array) return '/item[' + (Number(key) + 1) + ']'
  // Reserve 'field' so a literal key named 'field' cannot collide with
  // the projection for arbitrary names in this same record.
  return simple(key) ? '/' + key : '/field[@name=' + quote(key) + ']'
}

// Parse an XPath subset, not a general expression evaluator. Apart from
// item[n], predicates compare direct scalar children or a field's @name.
// Quoted literals can contain slashes, predicates and both quote characters.
function parse(xpath) {
  if (typeof xpath !== 'string' || !xpath || xpath.length > maxPath)
    throw new TypeError('Expected a non-empty XPath within the length limit')
  const token = /\s*(\/\/?|\*|@name|[A-Za-z_][\w.-]*|\d+|'[^']*'|"[^"]*"|[(),=\[\]])/y
  let i = 0
  function fail() {
    throw new SyntaxError('Unsupported Lucid XPath at character ' + (i + 1))
  }
  function next() {
    if (i === xpath.length) return ''
    token.lastIndex = i
    const match = token.exec(xpath)
    if (!match) fail()
    i = token.lastIndex
    return match[1]
  }
  function take(expected) {
    if (next() !== expected) fail()
  }
  function string(s) {
    if (s[0] !== "'" && s[0] !== '"') fail()
    return s.slice(1, -1)
  }
  function literal() {
    const s = next()
    if (s !== 'concat') return string(s)
    take('(')
    let value = string(next())
    take(',')
    value += string(next())
    let join
    while ((join = next()) === ',') value += string(next())
    if (join !== ')') fail()
    return value
  }
  const steps = []
  let separator = next(),
    budget = 256
  while (separator) {
    if (separator !== '/' && separator !== '//') fail()
    const separatorBefore = separator
    const tag = next()
    if (tag !== '*' && (!name.test(tag) || unsafe.has(tag))) fail()
    const filters = []
    let index = 0
    while ((separator = next()) === '[') {
      if (--budget < 0) fail()
      const key = next()
      if (/^[1-9]\d*$/.test(key)) {
        if (index || tag !== 'item' || filters.length || !Number.isSafeInteger(+key)) fail()
        index = +key
      } else {
        if (key !== '@name' && (!name.test(key) || unsafe.has(key))) fail()
        take('=')
        filters.push([key, literal()])
      }
      take(']')
    }
    steps.push({ descendant: separatorBefore === '//', tag, filters, index })
    if (steps.length > maxDepth + 1) fail()
  }
  return steps
}

function matches(step, tag, key, index, node) {
  if (step.tag !== '*' && step.tag !== tag) return false
  if (step.index && step.index !== index) return false
  for (const [field, expected] of step.filters) {
    if (field === '@name') {
      if (index || key !== expected) return false
    } else {
      if (!node || typeof node !== 'object' || Array.isArray(node) || !Object.hasOwn(node, field))
        return false
      const value = node[field]
      if ((value !== null && typeof value === 'object') || String(value) !== expected) return false
    }
  }
  return true
}

export function indexSlots(doc) {
  const slots = []
  const byPath = new Map()
  let nodes = doc?.fieldVersion === 1 ? 240000 : 60000
  let text = size,
    paths = size * 16

  // Copy per occurrence, including when a generated scene reuses one JS
  // object in several branches. Editing one slot must never change another.
  function visit(value, path, pointer, depth) {
    if (--nodes < 0 || depth > maxDepth || path.length > maxPath)
      throw new RangeError('Lucid slot complexity limit exceeded')
    if (value === null || typeof value !== 'object') {
      const type = typeOf(value)
      if (type !== 'string' && type !== 'boolean' && type !== 'null' && !Number.isFinite(value))
        throw new TypeError('Expected a finite Lucid scalar at ' + path)
      if (
        (paths -= path.length + pointer.length) < 0 ||
        (type === 'string' && (text -= value.length) < 0)
      )
        throw new RangeError('Lucid slot size limit exceeded')
      const slot = Object.freeze({ path, pointer, type, value })
      slots.push(slot)
      byPath.set(path, slot)
      return value
    }
    const array = Array.isArray(value)
    if (!array && ![Object.prototype, null].includes(Object.getPrototypeOf(value)))
      throw new TypeError('Expected plain records in Lucid scene')
    const copy = array ? [] : {}
    const keys = Object.keys(value)
    if (array && keys.length !== value.length) throw new TypeError('Expected a dense Lucid array')
    for (const key of keys) {
      if (unsafe.has(key) || (array && key !== String(copy.length)))
        throw new TypeError('Invalid Lucid key')
      if ((text -= key.length) < 0 || key.length > maxPath)
        throw new RangeError('Lucid key limit exceeded')
      const attr = Object.getOwnPropertyDescriptor(value, key)
      if (!Object.hasOwn(attr, 'value')) throw new TypeError('Expected Lucid data properties')
      const ref = pointer + '/' + key.replaceAll('~', '~0').replaceAll('/', '~1')
      copy[key] = visit(attr.value, path + segment(key, array), ref, depth + 1)
    }
    return copy
  }
  const scene = visit(doc, '/scene', '', 0)
  if (typeof scene?.root?.type !== 'string' || !scene.root.type)
    throw new TypeError('Expected a Lucid scene with a root node')
  Object.freeze(slots)

  function select(xpath) {
    if (xpath === undefined || xpath === '//*' || xpath === '/scene//*') return slots
    const exact = byPath.get(xpath)
    if (exact) return [exact]
    const steps = parse(xpath)
    const out = []
    // Each descendant step stays active until matched. Combining active
    // states means even repeated //*/...//* visits each element only once.
    function walk(node, key, index, path, active) {
      const tag = index ? 'item' : simple(key) ? key : 'field'
      const leaf = node === null || typeof node !== 'object'
      const children = new Set()
      for (const i of active) {
        const step = steps[i]
        if (step.descendant) children.add(i)
        if (!matches(step, tag, key, index, node)) continue
        if (i + 1 < steps.length) children.add(i + 1)
        else if (leaf) out.push(byPath.get(path))
      }
      if (leaf || !children.size) return
      const array = Array.isArray(node)
      for (const k of Object.keys(node))
        walk(node[k], k, array ? +k + 1 : 0, path + segment(k, array), children)
    }
    walk(scene, 'scene', 0, '/scene', [0])
    return out
  }

  function patch(changes) {
    if (!Array.isArray(changes) || !changes.length)
      throw new TypeError('Expected an array of one or more scalar changes')
    const pending = new Map()
    let remaining = text
    for (const change of changes) {
      const path = change?.path
      const slot = byPath.get(path)
      if (!slot) throw new RangeError('Expected an exact canonical Lucid scalar path')
      if (pending.has(slot)) throw new TypeError('Duplicate Lucid slot ' + path)
      const value = change.value
      if (typeOf(value) !== slot.type || (slot.type === 'number' && !Number.isFinite(value)))
        throw new TypeError(
          'Expected ' + (slot.type === 'number' ? 'finite number' : slot.type) + ' at ' + path,
        )
      if (slot.type === 'string') remaining += slot.value.length - value.length
      pending.set(slot, value)
    }
    if (remaining < 0) throw new RangeError('Lucid slot size limit exceeded')
    const result = structuredClone(scene)
    for (const [{ pointer }, value] of pending) {
      const parts = pointer
        .slice(1)
        .split('/')
        .map((k) => k.replaceAll('~1', '/').replaceAll('~0', '~'))
      const key = parts.pop()
      let host = result
      for (const parent of parts) host = host[parent]
      host[key] = value
    }
    return result
  }

  return { slots, select, patch }
}
