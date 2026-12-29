import { renderer, wav } from '/home/user/wt-newlive/geckopeach/tools/new-voice-render.mjs'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const S='/tmp/claude-0/s/771556418488/scratchpad/nl/'; const T=JSON.parse(readFileSync(S+'t12.json')); mkdirSync(S+'range/wav',{recursive:true})
const R={new:await renderer('new',16000),today:await renderer('today',16000)}; const base={new:[1,1],today:[1.3,.8]}
for (const [v,b] of [['new',0],['new',1],['today',0]]) for (const [k,xs] of [['r',[.6,.7,.8,.9,1,1.15,1.3,1.45,1.6]],['p',[.6,.7,.8,.9,1.1,1.2,1.3,1.45,1.6]]]) { if(b&&k==='r')continue; for (const x of xs) { if(b&&x>.8&&x<1.2)continue; if(v==='today'&&![.7,1,1.3,1.6].includes(x)) continue; globalThis.SEENPITCH=b
  for (const [i,t] of Object.entries(T)) { const { sound }=R[v].say(t,{rate:base[v][0]*(k==='r'?x:1),pitch:base[v][1]*(k==='p'?x:1)}); if(!sound.every(Number.isFinite))console.log('NOT FINITE',v,k,x,i); writeFileSync(`${S}range/wav/${v}${b?'B':''}${k}${x}-${i}.wav`,wav(sound,16000)) } } }
