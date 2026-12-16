import { readFileSync, writeFileSync } from 'node:fs'
const R = '/home/user/glitchcan-minigam/.claude/worktrees/agent-ac8f814e0409a55bc/geckopeach'
const g2p = await import(R + '/src/g2p.js'); const { plan } = await import(R + '/src/planner.js')
const { renderScore } = await import(R + '/src/engine.js'); const { VOICES, vowelsFor } = await import(R + '/src/voices.js')
const ph = await import(R + '/src/phonemes.js'); const pl = await import(R + '/src/planner.js')
const { writeWav } = await import(R + '/tools/analysis.mjs')
g2p.loadLexicon(readFileSync(R + '/data/cmudict.txt', 'utf8'))
const vt = JSON.parse(readFileSync(R + '/data/vowels.json', 'utf8'))
const ov = process.argv[5] ? JSON.parse(process.argv[5]) : {}
for (const [k, v] of Object.entries(ov)) { const [t, key] = k.split('.'); (ph[t] || pl[t])[key] = v }
const V = VOICES[process.argv[3] || 'man']
const sc = plan(g2p.textToPhrases(process.argv[2]), V, vowelsFor(vt, V))
const sig = renderScore(sc, V, 48000)
let pk = 0; for (const v of sig) pk = Math.max(pk, Math.abs(v)); for (let i = 0; i < sig.length; i++) sig[i] *= 0.7 / pk
writeWav(process.argv[4], sig, 48000)
writeFileSync(process.argv[4] + '.json', JSON.stringify(sc.segments.map(s => ({ p: s.p, t0: s.t0, t1: s.t1, word: s.word?.text ?? s.word }))))
