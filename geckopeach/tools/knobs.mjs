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

// Reset every table to its default, then set the given knobs. Throws on an unknown name.
export function applyKnobs(knobs = {}) {
  for (const [k, v] of Object.entries(defaults)) Object.assign(tables[k], v)
  for (const [name, val] of Object.entries(knobs)) {
    const [t, key] = name.split('.')
    if (!tables[t] || !(key in tables[t])) throw new Error('unknown knob ' + name)
    tables[t][key] = val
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
