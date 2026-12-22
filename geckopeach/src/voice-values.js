// Per-voice values of the shared tables (voices.js `values`: { 'TABLE.key': number }).
// The tables (CONS_KNOBS, DUR, OMEGA ...) are shared by all voices of a page. A voice with `values` has them set only
// while its own code runs: plan() in planner.js, the set-up and render() of its Engine. Then the old values come back, so
// two voices can sound at the same time and other users of the tables (VoiceCore, tools) see no change.
// `values` is plain data, so it goes to the AudioWorklet with the voice. A nested key is 'VOWEL_MS.IY.0'. A key of a table
// that the caller did not give is skipped: the planner and the engine each give the tables that they read.
// Skill: "Per-voice values".
const compiled = new WeakMap() // values object -> Map(tables object -> { o: [], k: [], v: Float64Array, s: Float64Array })

function compile(values, tables) {
  const o = []
  const k = []
  const v = []
  for (const [name, x] of Object.entries(values)) {
    const p = name.split('.')
    let t = tables[p[0]]
    if (!t) continue
    for (let i = 1; i < p.length - 1; i++) t = t[p[i]]
    const key = p[p.length - 1]
    if (!t || !(key in t)) throw new Error('voice values: unknown key ' + name)
    o.push(t)
    k.push(key)
    v.push(x)
  }
  return { o, k, v, s: new Array(v.length) }
}

// Run fn with the voice's values set in `tables`. No values: fn runs unchanged.
export function withValues(voice, tables, fn) {
  const values = voice && voice.values
  if (!values) return fn()
  let m = compiled.get(values)
  if (!m) compiled.set(values, (m = new Map()))
  let c = m.get(tables)
  if (!c) m.set(tables, (c = compile(values, tables)))
  const { o, k, v, s } = c
  if (c.on) return fn() // nested call of the same voice: already set
  c.on = true
  for (let i = 0; i < v.length; i++) {
    s[i] = o[i][k[i]]
    o[i][k[i]] = v[i]
  }
  try {
    return fn()
  } finally {
    for (let i = v.length - 1; i >= 0; i--) o[i][k[i]] = s[i]
    c.on = false
  }
}
