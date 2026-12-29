// Whispered and unvoiced sounds, starts, ends, sample rates and switching, for repair 2 against today. Node, src/ engine, man 3 and woman 2.
//   node edges.mjs        stops with exit 1 if a check fails
import { control, sound } from './parts.mjs'
import { Bandpass } from '../../../src/tract-core.js'
let fails = 0
const ok = (good, text) => (console.log(good ? 'ok  ' : 'FAIL', text), good || fails++)
const db = (x) => 10 * Math.log10(x)
const energy = (y, a, b) => { let s = 0; for (let i = Math.max(0, a | 0); i < Math.min(y.length, b | 0); i++) s += y[i] * y[i]; return s / Math.max(1, b - a) + 1e-12 }
const finite = (y) => y.every(Number.isFinite)
const FS = 48000
for (const voice of ['man3', 'woman2']) {
  const pitch = voice === 'man3' ? 0.8 : 1
  // 1. A whisper: the same controls with no voice at all (level of all pulses to nothing). Only the breath is there; no closing and no beat may be left.
  const quiet = (c) => { c.pulses.logA.fill(-12); if (c.pulses.W) c.pulses.W.fill(0); return c }
  const w = [0, 2].map((repair) => sound(quiet(control(voice, 'She sells sea shells, he had half.', { pitch, repair }).c)))
  ok(w.every(finite) && Math.abs(db(energy(w[1], 0, 1e9) / energy(w[0], 0, 1e9))) < 3, `${voice} whisper: repair 2 is ${db(energy(w[1], 0, 1e9) / energy(w[0], 0, 1e9)).toFixed(1)} dB from today`)
  // 2. Unvoiced sounds inside speech: middle half of each. The hiss must stay.
  const D = {}
  for (const text of ['She sells sea shells by the sea shore.', 'Fifty thick fish have a sharp hat. Half of this path is short.', 'Peter took a cup to Kate.']) {
    const a = control(voice, text, { pitch }), b = control(voice, text, { pitch, repair: 2 }), y = sound(a.c), z = sound(b.c)
    for (const s of a.segments) if (/^(S|SH|F|TH|HH|CH|P|T|K)$/.test(s.p)) { const q = (s.t1 - s.t0) / 4, r = [y, z].map((v) => energy(v, (s.t0 + q) * FS, (s.t1 - q) * FS)); if (r[0] > 1e-9) (D[s.p] ||= []).push(db(r[1] / r[0])) }
  }
  const m = Object.fromEntries(Object.entries(D).map(([k, v]) => [k, +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)]))
  ok(['S', 'SH', 'F', 'TH'].every((k) => Math.abs(m[k]) < 2), `${voice} unvoiced sounds, dB from today (mean): ${JSON.stringify(m)}`)
  // 3. Starts and ends: the first and last 30 ms of a voiced sentence, and nothing before and after it.
  const [y, z] = [0, 2].map((repair) => sound(control(voice, 'All aim. Oh, no.', { pitch, repair }).c))
  const edge = (y) => { const on = y.findIndex((v) => Math.abs(v) > 1e-3), off = y.length - 1 - [...y].reverse().findIndex((v) => Math.abs(v) > 1e-3); let j = 0; for (const [a, b] of [[on - 480, on + 1440], [off - 1440, off + 480]]) for (let i = Math.max(2, a); i < Math.min(y.length, b); i++) j = Math.max(j, Math.abs(y[i] - 2 * y[i - 1] + y[i - 2])); return [on, off, j] }
  const [p, q] = [edge(y), edge(z)]
  ok(Math.abs(p[0] - q[0]) < 480 && Math.abs(p[1] - q[1]) < 960 && q[2] < Math.max(0.02, 1.5 * p[2]), `${voice} start and end: they move ${((q[0] - p[0]) / 48).toFixed(1)} and ${((q[1] - p[1]) / 48).toFixed(1)} ms; sharpest step ${q[2].toFixed(4)} (today ${p[2].toFixed(4)})`)
  // 4. Other sample rates: the repair changes the loudness by the same at each.
  const r = [24000, 44100, 48000, 96000].map((fs) => { const [y, z] = [0, 2].map((repair) => sound(control(voice, 'Nine men were here.', { pitch, repair, fs }).c, { fs })); return finite(z) ? db(energy(z, 0, z.length) / energy(y, 0, y.length)) : NaN })
  ok(Math.max(...r) - Math.min(...r) < 0.7, `${voice} loudness at 24, 44.1, 48 and 96 kHz, dB from today: ${r.map((v) => v.toFixed(1)).join(', ')}`)
}
process.exitCode = fails ? 1 : 0
