import { readFileSync } from 'node:fs'
const S=JSON.parse(readFileSync('conf.json'))
for(const root of ['old','new']){const b='./'+root+'/geckopeach/'
 const {textToPhrases}=await import(b+'src/g2p.js'),{plan}=await import(b+'src/planner.js'),{renderScore}=await import(b+'src/engine.js'),{VOICES,vowelsFor}=await import(b+'src/voices.js'),{vowelTable}=await import(b+'tools/render.mjs')
 for(const v of['man']){const V=VOICES[v],P=new Float64Array(512);let ve=0,vc=0,n=0
  for(let i=0;i<20;i++){const sc=plan(textToPhrases(S[i],{}),V,vowelsFor(vowelTable,V),{}),a=renderScore(sc,V,48000,{seed:7,backend:'tube'})
   for(const g of sc.segments){if(/^[AEIOU]/.test(g.p))for(let j=g.t0*48000|0;j<g.t1*48000;j++)ve+=a[j]**2,vc++
    if(g.p==='S'){const m=((g.t0+g.t1)/2*48000|0)-512;const N=1024;for(let k=0;k<512;k++){let re=0,im=0;for(let j=0;j<N;j++){const w=.5-.5*Math.cos(2*Math.PI*j/N),x=(a[m+j]||0)*w;re+=x*Math.cos(2*Math.PI*k*j/N);im-=x*Math.sin(2*Math.PI*k*j/N)}P[k]+=re*re+im*im}n++}}}
  const band=(l,h)=>10*Math.log10(P.reduce((s,x,k)=>k*46.875>=l&&k*46.875<h?s+x:s,0)/n/(512*384)/(ve/vc));let c=0,t=0;P.forEach((x,k)=>{if(k*46.875>1000){c+=x*k*46.875;t+=x}})
  console.log(root,v,'n /s/',n,'dB re vowels: 2-4k',band(2000,4000).toFixed(1),'4-8k',band(4000,8000).toFixed(1),'8-12k',band(8000,12000).toFixed(1),'12-20k',band(12000,20000).toFixed(1),'centroid',Math.round(c/t))}}
