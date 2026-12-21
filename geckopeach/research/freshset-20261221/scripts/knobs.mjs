// knobs.mjs: write the knob files of the leave-one-out variants (each 2026-12-21 adoption turned back on master).
// A variant sets 'VOICES.<voice>.plan' to master's plan of that voice with the adopted keys removed (or reset), so only
// that voice changes (tools/knobs.mjs restores the plan on the next job). Record: docs/geckopeach-freshset-20261221.md.
//   node scripts/knobs.mjs <repo> <outdir>
import { writeFileSync } from 'node:fs'
const [repo, out] = process.argv.slice(2)
const { VOICES } = await import(repo + '/geckopeach/src/voices.js')
const plan = (v) => JSON.parse(JSON.stringify(VOICES[v].plan || {}))
const V = {
  // name: [voices, edit(plan)]
  F: [['man', 'woman', 'boy', 'girl'], (p) => { delete p.VOWEL_KNOBS.funcIH }],
  P: [['man', 'woman', 'girl'], (p) => { delete p.VOICE_KNOBS.accentPeakSyl }],
  O: [['man', 'woman', 'boy', 'girl'], (p) => { for (const k of ['onsetRamp', 'onsetCreak', 'onsetWords']) delete p.VOWEL_KNOBS[k] }],
  G: [['man', 'boy'], (p) => { p.VOWEL_KNOBS.onsetWords = 'a' }],
  N: [['girl'], (p) => { delete p.VOICE_KNOBS.nuclear }],
  ID: [['man', 'woman', 'boy', 'girl'], (p) => {}], // control: master's own plans through the override path
}
for (const [n, [vs, f]] of Object.entries(V)) {
  const k = {}
  for (const v of vs) { const p = plan(v); f(p); k[`VOICES.${v}.plan`] = p }
  writeFileSync(`${out}/${n}.json`, JSON.stringify(k, null, 1) + '\n')
  console.log(n, vs.join(','))
}
writeFileSync(`${out}/M.json`, '{}\n')
