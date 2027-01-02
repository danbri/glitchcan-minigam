// Stepping in place on request, one body for each set of gains.
//   CHROMIUM=... node scripts/ana-step-trial.mjs <recipe.json> '<[gain changes, ...]>' [labs] [trace]
// The request runs from 1 s. A lift is a foot without load for .06 s or more
// while the body is up. `peak` is its greatest height above the floor in mm,
// and `width` the ankle separation that the hip angles give. Each trial lasts 8 s or until the body is down.
import {readFileSync} from 'node:fs'
import {openLab} from './ana-feedback-cma.mjs'
import {wire,swingCells} from './ana-feedback-lateral.mjs'
import {reference,quiet} from './ana-feedback-trials.mjs'
import {bodies} from './ana-cohort.mjs'
import {soleReader} from './ana-sole.mjs'
import {sensors} from '../src/engine/ana/ctrnn-gpu.js'
const create=bodies(new WebAssembly.Module(readFileSync(new URL('../src/engine/ana/controller.wasm',import.meta.url))))
export const readerFor=ticket=>soleReader(create(ticket.condition).condition)
const hips=[18,24].map(j=>sensors.indexOf('J'+j+' Angle'))
export const width=s=>.154+.85*Math.PI/1.1*(s.x[hips[0]]+s.x[hips[1]])
export function lifts(path,from=240,reader){
  const out=[];let run=[0,0]
  for(let t=from;t<path.length;t++){
    const p=path[t].physics;if(p.hip<.75)break
    ;[p.right,p.left].forEach((v,s)=>{if(v<.02)run[s]++;else{if(run[s]>=15)out.push({foot:'RL'[s],at:(t-run[s])/240,seconds:run[s]/240,...(reader?{peak:height(path,t-run[s],t,s,reader)}:{})});run[s]=0}})
  }
  return out
}
function height(path,a,b,s,reader){
  let top=0
  for(let t=Math.max(1,a);t<b;t+=3)try{top=Math.max(top,1000*reader.fromTape(path[t],path[t-1])[s?'left':'right'].gap)}catch{}
  return top
}
export const walkDown=paths=>paths.every(p=>p.at(-1).physics.hip<.5)
async function main(){
  const [, ,file,variants,n=4,trace]=process.argv,{gains}=JSON.parse(readFileSync(file)),T=JSON.parse(variants);let next=0
  await Promise.all(Array.from({length:Math.min(+n,T.length)},async()=>{
    const lab=await openLab(1)
    while(next<T.length){
      const d=T[next++],[{path}]=await lab.record(wire(reference(),{...gains,...d}),[{...quiet()[0],id:'step',request:{goals:{step:1},from:10,to:999}}],80,walkDown)
      const f=path.findIndex(s=>s.physics.hip<.6),l=lifts(path,240,readerFor(quiet()[0])),up=path.slice(240,f<0?undefined:f)
      console.log(JSON.stringify(d),f<0?'UP':'fall '+(f/240).toFixed(2),'| lifts',l.length,l.map(x=>x.foot+x.at.toFixed(2)+'/'+x.seconds.toFixed(2)+'/'+x.peak.toFixed(0)+'mm').join(' '),'| width',width(path[239]).toFixed(3),'least',Math.min(...up.map(width)).toFixed(3))
      if(trace)for(let t=216;t<path.length;t+=24){const s=path[t],p=s.physics,v=x=>x.toFixed(2).padStart(5);console.log('   ',(t/240).toFixed(2),'A',v(s.h[7]),'B',v(s.h[55]),'swing R L',v(s.h[swingCells[0]]),v(s.h[swingCells[1]]),'side',v(s.x[1]),'vz',v(p.vz),'load',v(p.right),v(p.left),'knee',v(p.kneeR),v(p.kneeL),'up',v(p.up),'fwd',v(s.x[0]),'spin',v(p.spin))}
    }
    await lab.close()
  }))
}
if(import.meta.main)main().catch(e=>{console.error(e);process.exit(1)})
