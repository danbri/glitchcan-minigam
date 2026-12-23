// node render.mjs one "<text>" <out.wav> '<fold options>|lf' [seed]      or      node render.mjs set <items.json> <out dir> '<options>|lf' [seed]
import { readFileSync, mkdirSync } from 'node:fs'
import { loadLexicon, textToPhrases } from '../../../../src/g2p.js'
import { plan } from '../../../../src/planner.js'
import { VOICES, vowelsFor } from '../../../../src/voices.js'
import { Engine } from '../../../../src/engine.js'
import { writeWav } from '../../../../tools/analysis.mjs'
import { withFolds } from './folds.mjs'
const R = new URL('../../../../', import.meta.url)
loadLexicon(readFileSync(new URL('data/cmudict.txt', R), 'utf8')); export const VT = JSON.parse(readFileSync(new URL('data/vowels.json', R), 'utf8'))
export function say(text, opt, seed = 1, voice = 'man', fs = 48000, rate = 1) {
  const v = VOICES[voice], score = plan(textToPhrases(text), v, vowelsFor(VT, v), { rate }), e = new Engine(fs, v, seed); if (opt !== 'lf') withFolds(e, opt); if (opt.log) e.folds.log = []
  e.play(score); const out = new Float32Array(Math.ceil((score.duration + 0.1) * fs)), t = performance.now(); e.render(out); return { out, score, e, load: (performance.now() - t) / 1000 / (out.length / fs) }
}
export function save(f, x, pk = 0.7) { let m = 1e-9; for (const a of x) m = Math.max(m, Math.abs(a)); writeWav(f, x.map((a) => (a * pk) / m), 48000); return m }
if (process.argv[1]?.endsWith('render.mjs')) {
  const [cmd, a, b, o = 'lf', seed = 1] = process.argv.slice(2), opt = o === 'lf' ? 'lf' : JSON.parse(o)
  if (cmd === 'one') { const r = say(a, opt === 'lf' ? opt : { ...opt, log: 1 }, +seed), m = save(b, r.out); let q = 0; for (const x of r.out) q += x * x; console.log('peak', m.toFixed(3), 'rms', Math.sqrt(q / r.out.length).toFixed(4), 'load', (100 * r.load).toFixed(1) + '%'); if (r.e.folds) { const l = r.e.folds.log, c = l.map((x) => 1200 * Math.log2(x[0] / x[1])).sort((x, y) => x - y); console.log('periods', l.length, 'pitch error cents 10/50/90 %', [0.1, 0.5, 0.9].map((p) => c[Math.floor(p * c.length)].toFixed(0)).join(' ')) } }
  else { mkdirSync(b, { recursive: true }); const pl = {}; for (const it of JSON.parse(readFileSync(a, 'utf8'))) { const r = say(it.text, opt, +seed); save(`${b}/${it.id}.wav`, r.out); pl[it.id] = r.score.segments.map((s) => ({ p: s.p, t0: +s.t0.toFixed(4), t1: +s.t1.toFixed(4) })) } ; (await import('node:fs')).writeFileSync(b + '/planned.json', JSON.stringify(pl)); console.log('done', b) }
}
