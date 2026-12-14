// The Lucid custom expression examples use arithmetic on p and u_time.
// Parse a small mathematical grammar. Never concatenate decoded GLSL.
export function customField(encoded, p, time, number) {
  function invalid() {
    throw new Error('Lucid: unsupported custom expression')
  }
  if (typeof encoded !== 'string' || encoded.length > 4096) invalid()
  let raw
  try {
    raw = atob(encoded)
  } catch {
    invalid()
  }
  const tokens =
    raw.match(/[0-9]*\.[0-9]+(?:[Ee][+-]?\d+)?|[0-9]+\.?[0-9]*(?:[Ee][+-]?\d+)?|[a-zA-Z_]\w*|\S/g) ?? []
  if (tokens.length > 256) invalid()
  let i = 0
  function expect(s) {
    if (tokens[i++] !== s) invalid()
  }
  function atom() {
    const t = tokens[i++]
    if (t === '(') {
      const x = sum()
      expect(')')
      return '(' + x + ')'
    }
    if (t === '-') return '(-(' + atom() + '))'
    if (t === 'p') {
      expect('.')
      const c = tokens[i++]
      if (!['x', 'y', 'z'].includes(c)) invalid()
      return p + '.' + c
    }
    if (t === 'u_time') return time()
    if (t === 'length') {
      expect('(')
      expect('p')
      expect(')')
      return 'length(' + p + ')'
    }
    if (['sin', 'cos', 'abs', 'sqrt', 'floor', 'fract', 'exp'].includes(t)) {
      expect('(')
      const x = sum()
      expect(')')
      return t + '(' + x + ')'
    }
    if (!Number.isFinite(Number(t))) invalid()
    return number(Number(t))
  }
  function product() {
    let x = atom()
    while (tokens[i] === '*' || tokens[i] === '/') x += ' ' + tokens[i++] + ' ' + atom()
    return x
  }
  function sum() {
    let x = product()
    while (tokens[i] === '+' || tokens[i] === '-') x += ' ' + tokens[i++] + ' ' + product()
    return x
  }
  expect('vec4')
  expect('(')
  const fields = [sum()]
  for (let j = 1; j < 4; j++) {
    expect(',')
    fields.push(sum())
  }
  expect(')')
  if (i !== tokens.length) invalid()
  return 'vec4(' + fields.join(',') + ')'
}
