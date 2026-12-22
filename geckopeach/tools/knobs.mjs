// The engine's tuning knobs: the exported *_KNOBS tables of the src modules, their *_KNOB_RANGES, and a
// function that sets them. Used by render-batch.mjs (the tuner's render workers) and check.mjs --knobs.
// Knob names are 'TABLE.key', for example 'CONS_KNOBS.fricGain'. Method: the geckopeach skill, "Tuning".
const MODULES = ['../src/phonemes.js', '../src/tract-core.js', '../src/voices.js', '../src/planner.js', '../src/articulators.js', '../src/g2p.js']
const mods = await Promise.all(MODULES.map((m) => import(new URL(m, import.meta.url))))

export const tables = {}
const rangeTables = {}
for (const mod of mods)
  for (const [k, v] of Object.entries(mod)) {
    if (/_KNOBS$/.test(k) && v && typeof v === 'object') tables[k] = v
    if (/_KNOB_RANGES$/.test(k)) rangeTables[k] = v
  }
const defaults = Object.fromEntries(Object.entries(tables).map(([k, v]) => [k, { ...v }]))
// Per-voice fields: 'VOICES.<voice>.<field>' (e.g. VOICES.man.jitter) and 'VOICES.<voice>.source.<key>' (a voice's own
// SOURCE_KNOBS overrides). The first value of each touched field is kept and put back on the next applyKnobs.
const { VOICES } = mods[MODULES.indexOf('../src/voices.js')]
const voiceSaved = new Map()
// A voice's own `values` (src/voice-values.js) win over the tables. A knob set here also replaces that value in every voice
// that has it, or the knob would do nothing for the voice. (A knob in a voice's `plan` still wins; set it there.)
const valuesSaved = new Map()
function voiceField(name) {
  const p = name.split('.').slice(1)
  if (!VOICES[p[0]] || !(p.length === 2 || (p.length === 3 && p[1] === 'source'))) throw new Error('unknown knob ' + name)
  return p
}

// Reset every table to its default, then set the given knobs. Throws on an unknown name.
export function applyKnobs(knobs = {}) {
  for (const [k, v] of Object.entries(defaults)) Object.assign(tables[k], v)
  for (const [V, old] of valuesSaved) V.values = old
  valuesSaved.clear()
  for (const [name, old] of voiceSaved) {
    const [voice, a, b] = voiceField(name)
    if (b === undefined) old === undefined ? delete VOICES[voice][a] : (VOICES[voice][a] = old)
    else if (VOICES[voice].source) old === undefined ? delete VOICES[voice].source[b] : (VOICES[voice].source[b] = old)
  }
  voiceSaved.clear()
  for (const [name, val] of Object.entries(knobs)) {
    if (name.startsWith('VOICES.')) {
      const [voice, a, b] = voiceField(name)
      if (b === undefined) {
        voiceSaved.set(name, VOICES[voice][a])
        VOICES[voice][a] = val
      } else {
        const had = !!VOICES[voice].source
        VOICES[voice].source = VOICES[voice].source || {}
        voiceSaved.set(name, had ? VOICES[voice].source[b] : undefined)
        VOICES[voice].source[b] = val
      }
      continue
    }
    const [t, key] = name.split('.')
    if (!tables[t] || !(key in tables[t])) throw new Error('unknown knob ' + name)
    tables[t][key] = val
    for (const V of Object.values(VOICES)) {
      if (!V.values || !(name in V.values)) continue
      if (!valuesSaved.has(V)) valuesSaved.set(V, V.values)
      V.values = { ...V.values, [name]: val }
    }
  }
}

// {defaults: {'CONS_KNOBS.x': v}, ranges: {'CONS_KNOB.x': [lo, hi]}} (range names keep the source spelling).
export function listKnobs() {
  const ranges = {}
  for (const [k, v] of Object.entries(rangeTables)) for (const [n, r] of Object.entries(v)) ranges[k.replace('_RANGES', '') + '.' + n] = r
  const vals = {}
  for (const [t, o] of Object.entries(defaults)) for (const [n, x] of Object.entries(o)) vals[t + '.' + n] = x
  return { defaults: vals, ranges }
}
