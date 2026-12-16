import { readFileSync } from 'node:fs'
const G='/home/user/glitchcan-minigam/.claude/worktrees/agent-ae42fdd1517310682/geckopeach'
const g2p = await import(G+'/src/g2p.js'); const { plan } = await import(G+'/src/planner.js'); const { VOICES, vowelsFor } = await import(G+'/src/voices.js')
g2p.loadLexicon(readFileSync(G+'/data/cmudict.txt','utf8'))
const vt = JSON.parse(readFileSync(G+'/data/vowels.json','utf8'))
const v = VOICES[process.argv[3]||'man']
const sc = plan(g2p.textToPhrases(process.argv[2]), v, vowelsFor(vt, v))
const f = sc.events.filter(e=>e.f0!==undefined && !e.a).map(e=>[+(e.t+0.03).toFixed(3), +e.f0.toFixed(1)])
console.log(JSON.stringify({segs: sc.segments, f0: f}))
