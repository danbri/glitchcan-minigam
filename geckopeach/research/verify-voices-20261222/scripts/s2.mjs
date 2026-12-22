import { readFileSync } from 'node:fs'
const S=JSON.parse(readFileSync('conf.json'))
for(const root of ['wip','old','new']){const b='./'+root+'/geckopeach/'
 const {textToPhrases}=await import(b+'src/g2p.js'),{plan}=await import(b+'src/planner.js'),{renderScore}=await import(b+'src/engine.js'),{VOICES,vowelsFor}=await import(b+'src/voices.js'),{vowelTable}=await import(b+'tools/render.mjs')
 for(const v of['woman','boy','girl','man']){const V=VOICES[v],L={S:[],SH:[],CH:[],F:[]};
  for(let i=0;i<70;i+=2){const sc=plan(textToPhrases(S[i],{}),V,vowelsFor(vowelTable,V),{}),a=renderScore(sc,V,48000,{seed:7,backend:'tube'});const rms=(t0,t1)=>{let e=0,c=0;for(let j=t0*48000|0;j<t1*48000;j++)e+=a[j]**2,c++;return Math.sqrt(e/c)}
   let vm=[];for(const g of sc.segments)if(/^[AEIOU]/.test(g.p))vm.push(g);const ld=Math.max(...vm.map(g=>rms(g.t0,g.t1)))
   for(const g of sc.segments)if(L[g.p]){const d=g.t1-g.t0;L[g.p].push(20*Math.log10(rms(g.t0+.2*d,g.t1-.2*d)/ld))}}
  console.log({wip:'2026-12-21',old:'G/before',new:'now'}[root],v,Object.entries(L).map(([k,x])=>k+' '+(x.reduce((a,b)=>a+b,0)/x.length).toFixed(1)).join('  '),'dB re loudest vowel')}}
