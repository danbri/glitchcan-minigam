// Long-lived render worker for the tuner (tools/tune.py).
// Reads one JSON job per stdin line: {knobs: {"CONS_KNOBS.name": v, ...}, items: [{text, voice, out}]}
// Applies the knobs to the exported *_KNOBS objects of the engine modules, renders each item to a 48 kHz WAV
// and prints one JSON line {ok, ms} per job. Method: the geckopeach skill, "Tuning".
import { createInterface } from 'node:readline'
import { renderText } from './render.mjs'
import { writeWav } from './analysis.mjs'

const MODULES = ['../src/phonemes.js', '../src/tract-core.js', '../src/voices.js', '../src/planner.js', '../src/articulators.js']
const tables = {}
for (const m of MODULES) {
  const mod = await import(m)
  for (const [k, v] of Object.entries(mod)) if (/_KNOBS$/.test(k) && v && typeof v === 'object') tables[k] = v
}
const defaults = Object.fromEntries(Object.entries(tables).map(([k, v]) => [k, { ...v }]))

function apply(knobs = {}) {
  for (const [k, v] of Object.entries(defaults)) Object.assign(tables[k], v)
  for (const [name, val] of Object.entries(knobs)) {
    const [t, key] = name.split('.')
    if (!tables[t] || !(key in tables[t])) throw new Error('unknown knob ' + name)
    tables[t][key] = val
  }
}

if (process.argv[2] === '--list') {
  const ranges = {}
  for (const m of MODULES) {
    const mod = await import(m)
    for (const [k, v] of Object.entries(mod)) if (/_KNOB_RANGES$/.test(k)) for (const [n, r] of Object.entries(v)) ranges[k.replace('_RANGES', '') + '.' + n] = r
  }
  const vals = {}
  for (const [t, o] of Object.entries(defaults)) for (const [n, x] of Object.entries(o)) vals[t + '.' + n] = x
  console.log(JSON.stringify({ defaults: vals, ranges }))
  process.exit(0)
}

const rl = createInterface({ input: process.stdin })
for await (const line of rl) {
  if (!line.trim()) continue
  const t = performance.now()
  try {
    const job = JSON.parse(line)
    apply(job.knobs)
    for (const it of job.items) {
      const r = renderText(it.text, it.voice || 'man', 48000)
      let pk = 1e-9
      for (const x of r.audio) pk = Math.max(pk, Math.abs(x))
      const a = new Float32Array(r.audio.length)
      for (let i = 0; i < a.length; i++) a[i] = (r.audio[i] * 0.7) / pk
      writeWav(it.out, a, 48000)
    }
    console.log(JSON.stringify({ ok: true, ms: Math.round(performance.now() - t) }))
  } catch (e) {
    console.log(JSON.stringify({ ok: false, error: String(e.message || e) }))
  }
}
