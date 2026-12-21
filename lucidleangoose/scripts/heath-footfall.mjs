import {withRecoveryPage} from './heath-recovery-fixture.mjs'
import {stanceProfile} from '../src/engine/characters/avbd-body.js'
import {ana,mira2,streetCast} from './heath-presets.mjs'
import {writeFileSync} from 'node:fs'
const cases=[ana,mira2,streetCast.find(p=>p.id==="eli")].slice(0,+(process.env.C||3)).map(p=>({id:p.id,...stanceProfile(p),depth:p.depth,stepLength:+process.env.L||.135}))
const n=+(process.env.N||720)
const raw=await withRecoveryPage(page=>page.evaluate(async ({cases,n})=>{
  const d=await (await navigator.gpu.requestAdapter()).requestDevice()
  const sim=await fixture.makeBodyAVBD(d,cases,1,{spatial:true,walking:true,sweeps:'adaptive'})
  const read=d.createBuffer({size:(n+1)*sim.memory.size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
  function run(inputs,from,to){
    const enc=d.createCommandEncoder()
    sim.advanceBatch(2,!from,inputs,240);sim.upload()
    for(let i=from;i<=to;i++){
      sim.encode(enc);enc.copyBufferToBuffer(sim.memory,0,read,i*sim.memory.size,sim.memory.size)
    }
    d.queue.submit([enc.finish()])
  }
  run(cases.map(()=>({})),0,0);run(cases,1,n)
  await read.mapAsync(GPUMapMode.READ)
  const a=new Float32Array(read.getMappedRange())
  if(!a.every(Number.isFinite))throw Error('Nonfinite')
  return cases.map((c,j)=>Array.from({length:n+1},(_,k)=>{
    const at=(i,f=0)=>a[(k*cases.length+j)*sim.strideFloats+16*i+f]
    const load=s=>[0,1,2,3].reduce((x,i)=>x-at(11+s*4+i,9),0)/c.massKg/9.81
    const h=s=>Math.min(...[0,1,2,3].map(i=>at(11+s*4+i,13)))
    return [k,at(16),at(16,1),at(16,2),at(0),at(0,1),at(0,2),at(0,3),at(0,14),load(0),load(1),at(5),at(6),h(0),h(1),at(16,3),at(16,4),at(16,5),at(5,3),at(6,3),at(0,4),at(0,7)]
  }))
},{cases,n}))
if(process.env.TRACE)writeFileSync(process.env.TRACE,JSON.stringify(raw))
for(let i=0;i<cases.length;i++)console.log(cases[i].id,raw[i].at(-1).slice(1,13).map(x=>+x.toFixed(3)).join(' '))
