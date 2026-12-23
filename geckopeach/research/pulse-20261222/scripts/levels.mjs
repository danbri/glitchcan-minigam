// Levels of scripts/pulse.py on renders, in process (75 prompts of ../level-prompts.json): node levels.mjs <voices> <n> "<seeds>" <settings.json> name name ...   ('-' = the live voice)
import { readFileSync } from 'node:fs'
import { renderText } from '../../../tools/render.mjs'
import { VOICES } from '../../../src/voices.js'
import { apply } from '../../../research/hiss-20261222/scripts/apply.mjs'
import { to16k, median } from '../../../tools/hiss-levels.mjs'
const [vs,n,seeds,f,...names]=process.argv.slice(2); const S=JSON.parse(readFileSync(new URL('../level-prompts.json', import.meta.url))).slice(0,+n), J=JSON.parse(readFileSync(f))
const HP=(x)=>{let y=x;for(const q of [.5412,1.3066]){const o=new Float64Array(x.length);const w=2*Math.PI*2000/16000,al=Math.sin(w)/2/q,c=Math.cos(w),a0=1+al;let x1=0,x2=0,y1=0,y2=0;for(let i=0;i<x.length;i++){const v=((1+c)/2*(y[i]-2*x1+x2)+2*c*y1-(1-al)*y2)/a0;x2=x1;x1=y[i];y2=y1;y1=v;o[i]=v}y=o}return y}
const isV=p=>/^[AEIOU][A-Z]$/.test(p)
for(const v of vs.split(','))for(const nm of names){const undo=nm==='-'?()=>0:apply(VOICES[v],J[nm]);const C={};
 for(const it of S)for(const seed of seeds.split(' ')){const r=renderText(it.text,v,48000,{seed:+seed}),x=to16k(r.audio),h=HP(x),P=new Float64Array(x.length+1);for(let i=0;i<x.length;i++)P[i+1]=P[i]+h[i]*h[i]
  const g=r.score.segments;let e=0,c=0;for(const p of g)if(isV(p.p)){const q=.2*(p.t1-p.t0);for(let i=Math.floor((p.t0+q)*16000);i<(p.t1-q)*16000;i++){e+=x[i]**2;c++}}const vd=10*Math.log10(e/c)
  g.forEach((p,i)=>{const nx=g[i+1];if(!nx||!['T','D','TH'].includes(p.p)||nx.t0-p.t1>.03)return;const w=nx.word===p.word||p.p==='TH';const k=['R','L'].includes(nx.p)&&w?p.p+nx.p:isV(nx.p)&&w&&p.p!=='TH'&&(!g[i-1]||g[i-1].word!==p.word)?p.p+'V':0;if(!k)return
   const cons=i&&!isV(g[i-1].p);const a=Math.floor((p.t0+(cons?.5:.25)*(p.t1-p.t0))*16000),b=Math.min(x.length,Math.floor(Math.min((nx.t0+nx.t1)/2,nx.t0+.04)*16000));const m=(w)=>{let z=0;for(let j=a;j+w<=b;j++)z=Math.max(z,(P[j+w]-P[j])/w);return 10*Math.log10(z+1e-14)-vd};(C[k]||=[]).push([m(16),m(480)])})}
 undo();console.log(v.padEnd(6),nm.padEnd(8),['TR','THR','DR','TL','DL','TV','DV'].filter(k=>C[k]).map(k=>`${k} n${C[k].length} ${median(C[k].map(z=>z[0])).toFixed(1)} ${median(C[k].map(z=>z[1])).toFixed(1)}`).join(' | '))}
