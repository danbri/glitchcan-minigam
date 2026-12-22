// which phone carries the peak in the woman's clips over 19 dB
import { readFileSync } from 'node:fs'
import { textToPhrases } from './new/geckopeach/src/g2p.js'
import { plan } from './new/geckopeach/src/planner.js'
import { renderScore } from './new/geckopeach/src/engine.js'
import { VOICES, vowelsFor } from './new/geckopeach/src/voices.js'
import { vowelTable } from './new/geckopeach/tools/render.mjs'
const S=JSON.parse(readFileSync('conf.json')), V=VOICES.woman, H={}
for(let i=0;i<70;i++){const sc=plan(textToPhrases(S[i],{}),V,vowelsFor(vowelTable,V),{});const a=renderScore(sc,V,48000,{seed:7,backend:'tube'});let k=0;a.forEach((x,j)=>{if(Math.abs(x)>Math.abs(a[k]))k=j});let e=0,c=0;for(const g of sc.segments)if(/^[AEIOU]/.test(g.p))for(let j=Math.floor(g.t0*48000);j<g.t1*48000;j++)e+=a[j]**2,c++;const t=k/48000,q=sc.segments.findIndex(g=>t>=g.t0&&t<g.t1);const s=sc.segments[q];const n=s?s.p:'?';H[n]=(H[n]||0)+1;const cr=20*Math.log10(Math.abs(a[k])/Math.sqrt(e/c));if(cr>19)console.log(i,cr.toFixed(1),'raw peak',Math.abs(a[k]).toFixed(2),sc.segments.slice(Math.max(0,q-1),q+2).map(g=>g.p).join('-'),'at',s&&((t-s.t0)/(s.t1-s.t0)).toFixed(2),S[i])}
console.log(H)
