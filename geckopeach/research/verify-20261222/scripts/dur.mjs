// score durations of the confirm sets, old plan and live plan, four voices
import { readFileSync } from 'node:fs'
const d='/tmp/claude-0/s/771556418488/scratchpad/adv/m/geckopeach'
const {VOICES,vowelsFor}=await import(d+'/src/voices.js');const {plan}=await import(d+'/src/planner.js');const {textToPhrases}=await import(d+'/src/g2p.js');const {vowelTable}=await import(d+'/tools/render.mjs')
const pm=JSON.parse(readFileSync(d+'/research/release3-20261221/specs/plan-master.json'))
const L=f=>JSON.parse(readFileSync(d+'/research/freshset-20261221/'+f)).map(s=>s.text||s)
const dur=(V,T)=>T.reduce((a,t)=>a+plan(textToPhrases(t,{}),V,vowelsFor(vowelTable,V),{}).duration,0)
for(const [n,f] of [['fresh','sentences.json'],['arctic','arctic.json']]){const T=L(f)
for(const v of ['man','woman','boy','girl']){const o={...(v==='man'?VOICES.mold:VOICES[v]),plan:pm[v]};const nw=v==='man'?VOICES.mgc:VOICES[v];const a=dur(o,T),b=dur(nw,T);console.log(n,v,'old',a.toFixed(1),'new',b.toFixed(1),(100*(b/a-1)).toFixed(1)+'%')}
console.log(n,'live man',dur(VOICES.man,T).toFixed(1))}
