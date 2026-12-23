// Largest 1 ms at 2 to 7.5 kHz of /t/ before /r/, dB re the vowels, by context: #_ word start, S_ after /s/, mid in a word. Seven real speakers (../real-pulse.json), then the voices.
//   node context.mjs <voices> "<seeds>" [settings.json name]     needs ac.json (the 75 ARCTIC prompts of real-pulse.json: [{id, text}]) in the working folder; REPO=<checkout>; W=1: each word
import { readFileSync } from 'node:fs'
const R=process.env.REPO||new URL('../../../..', import.meta.url).pathname
const { renderText } = await import(R+'/geckopeach/tools/render.mjs')
const { VOICES } = await import(R+'/geckopeach/src/voices.js')
const { apply } = await import(R+'/geckopeach/research/hiss-20261222/scripts/apply.mjs')
const { to16k, median } = await import('../../../tools/hiss-levels.mjs')
const [vs,seeds,...ex]=process.argv.slice(2); const S=JSON.parse(readFileSync('ac.json'))
const HP=(x)=>{let y=x;for(const q of [.5412,1.3066]){const o=new Float64Array(x.length);const w=2*Math.PI*2000/16000,al=Math.sin(w)/2/q,c=Math.cos(w),a0=1+al;let x1=0,x2=0,y1=0,y2=0;for(let i=0;i<x.length;i++){const v=((1+c)/2*(y[i]-2*x1+x2)+2*c*y1-(1-al)*y2)/a0;x2=x1;x1=y[i];y2=y1;y1=v;o[i]=v}y=o}return y}
const isV=p=>/^[AEIOU][A-Z]$/.test(p); const qu=(a,q)=>{const b=[...a].sort((x,y)=>x-y);return b[Math.floor(q*(b.length-1))]}
const CT={}
const real=JSON.parse(readFileSync(new URL('../real-pulse.json', import.meta.url)))
const show=(l,C)=>console.log(l.padEnd(14),Object.keys(C).sort().map(k=>`${k} n${C[k].length} ${median(C[k]).toFixed(1)} (q75 ${qu(C[k],.75).toFixed(1)}, max ${Math.max(...C[k]).toFixed(1)})`).join(' | '))
let first=true
for(const v of vs.split(',')){const undo=ex.length?apply(VOICES[v],JSON.parse(readFileSync(ex[0]))[ex[1]]):()=>0;const C={},Q={}
 for(const it of S)for(const seed of seeds.split(' ')){const r=renderText(it.text,v,48000,{seed:+seed}),x=to16k(r.audio),h=HP(x),P=new Float64Array(x.length+1);for(let i=0;i<x.length;i++)P[i+1]=P[i]+h[i]*h[i]
  const g=r.score.segments;let e=0,c=0;for(const p of g)if(isV(p.p)){const q=.2*(p.t1-p.t0);for(let i=Math.floor((p.t0+q)*16000);i<(p.t1-q)*16000;i++){e+=x[i]**2;c++}}const vd=10*Math.log10(e/c);const L=[]
  g.forEach((p,i)=>{const nx=g[i+1];if(!nx||p.p!=='T'||nx.p!=='R'||nx.word!==p.word)return
   const k=g[i-1]&&g[i-1].p==='S'?'S_':!g[i-1]||g[i-1].word!==p.word?'#_':'mid';L.push(k)
   const cons=i&&!isV(g[i-1].p);const a=Math.floor((p.t0+(cons?.5:.25)*(p.t1-p.t0))*16000),b=Math.min(x.length,Math.floor(Math.min((nx.t0+nx.t1)/2,nx.t0+.04)*16000));let z=0;for(let j=a;j+16<=b;j++)z=Math.max(z,(P[j+16]-P[j])/16);(C[k]||=[]).push(10*Math.log10(z+1e-14)-vd)
   const w=p.word.text||p.word;(Q[k+' '+String(w)]||=[]).push(10*Math.log10(z+1e-14)-vd)})
  CT[it.id]=L}
 undo();if(first){first=false;for(const l of ['bdl','rms','aew','slt','clb','lnh','ljm']){const C={};const by={};for(const t of real[l])if(t.c==='TR')(by[t.s]||=[]).push(t);let miss=0;for(const [s,a] of Object.entries(by)){if(a.length!==CT[s]?.length){miss+=a.length;continue}a.forEach((t,i)=>(C[CT[s][i]]||=[]).push(t.p1))}show(l,C);if(miss)console.log('  not matched',miss)}}
 show(v+(ex[1]||''),C);if(process.env.W)for(const [k,a] of Object.entries(Q))console.log('   ',k,a.length,median(a).toFixed(1))}
