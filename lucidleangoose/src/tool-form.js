// Forms for the world tools from their inputSchema (JSON Schema, the subset that
// webmcp-world.js uses): a field per property, and the arguments from the
// values typed. No DOM here (tests/controls.test.js); tools-panel.js draws them.
// docs/controls-20261215.md.

/**
 * The fields of an object schema. Each: { name, kind, required, description,
 * min, max, step, options, minLength, maxLength }. kind is number, integer,
 * string, enum, boolean or json (arrays, objects and anything else: typed as JSON).
 */
export function formFields(schema) {
  const props = schema?.properties ?? {}
  const required = new Set(schema?.required ?? [])
  return Object.entries(props).map(([name, p]) => {
    const f = { name, required: required.has(name), description: p.description ?? '' }
    if (Array.isArray(p.enum)) {
      f.kind = 'enum'
      f.options = p.enum.map(String)
    } else if (p.type === 'number' || p.type === 'integer') {
      f.kind = p.type
      if (p.minimum != null) f.min = p.minimum
      if (p.maximum != null) f.max = p.maximum
      f.step = p.type === 'integer' ? 1 : 'any'
    } else if (p.type === 'boolean') f.kind = 'boolean'
    else if (p.type === 'string') {
      f.kind = 'string'
      if (p.minLength != null) f.minLength = p.minLength
      if (p.maxLength != null) f.maxLength = p.maxLength
    } else {
      f.kind = 'json'
      f.placeholder = p.type === 'array' ? '[ ]' : '{ }'
    }
    return f
  })
}

/**
 * The arguments of a form: raw is { name: text } (booleans and enums as their
 * option text, '' for unset). Empty values are left out. Returns { args, errors }
 * with errors a list of "name: problem".
 */
export function readForm(fields, raw) {
  const args = {}
  const errors = []
  for (const f of fields) {
    const v = raw[f.name]
    const text = typeof v === 'string' ? v.trim() : v
    if (text === '' || text == null) {
      if (f.required) errors.push(f.name + ': required')
      continue
    }
    if (f.kind === 'number' || f.kind === 'integer') {
      const n = Number(text)
      if (!Number.isFinite(n)) errors.push(f.name + ': not a number')
      else if (f.kind === 'integer' && !Number.isInteger(n)) errors.push(f.name + ': a whole number')
      else args[f.name] = n
    } else if (f.kind === 'boolean') {
      if (text === true || text === 'true') args[f.name] = true
      else if (text === false || text === 'false') args[f.name] = false
      else errors.push(f.name + ': true or false')
    } else if (f.kind === 'json') {
      try {
        args[f.name] = JSON.parse(text)
      } catch (e) {
        errors.push(f.name + ': not JSON (' + String(e.message).slice(0, 60) + ')')
      }
    } else args[f.name] = String(text)
  }
  return { args, errors }
}

/** The raw form values of arguments (the inverse of readForm, for Edit in the history). */
export function formValues(fields, args = {}) {
  const raw = {}
  for (const f of fields) {
    const v = args[f.name]
    if (v === undefined) raw[f.name] = ''
    else if (f.kind === 'json') raw[f.name] = JSON.stringify(v)
    else raw[f.name] = String(v)
  }
  return raw
}

/** The call as one line of JavaScript, for a note or a test. */
export function callText(name, args) {
  return "await lucidGoose.tools.call('" + name + "', " + JSON.stringify(args ?? {}) + ')'
}
