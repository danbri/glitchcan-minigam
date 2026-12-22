// Long-lived render worker for the tuners (tools/tune.py, geckopeach/harness/render.py).
// Reads one JSON job per stdin line: {knobs: {"CONS_KNOBS.name": v, ...}, items: [{text, voice, out, backend}]}
// (backend: tube (default), formant or hybrid; src/formant.js)
// Applies the knobs to the exported *_KNOBS objects of the engine modules, renders each item to a 48 kHz WAV
// and prints one JSON line {ok, ms} per job. Method: the geckopeach skill, "Tuning".
import { createInterface } from 'node:readline'
import { renderText } from './render.mjs'
import { writeWav } from './analysis.mjs'

import { applyKnobs as apply, listKnobs } from './knobs.mjs'

if (process.argv[2] === '--list') {
  console.log(JSON.stringify(listKnobs()))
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
      const r = renderText(it.text, it.voice || 'man', 48000, { backend: it.backend || 'tube', seed: it.seed })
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
