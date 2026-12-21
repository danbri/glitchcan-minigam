// Measure from the two published GPU Body records per person. The
// diagnostic never supplies the walking controller with a correction.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {withRecoveryPage} from './heath-recovery-fixture.mjs'
import {ana,mira2,streetCast,stepCommand} from './heath-presets.mjs'
import {bodyHz,stanceProfile} from '../src/engine/characters/avbd-body.js'
import {stateFloats} from '../src/engine/characters/reflex-balance.js'

const people=[ana,mira2,streetCast.find(p=>p.id==='eli')]
const rows=people.flatMap(p=>['short','reach','push'].map(test=>({
  person:p.id,test,...stanceProfile(p),depth:p.depth,
  ...stepCommand(p,test!=='short'),...(test==='reach'?{pushOff:0}:{})
})))
const n=bodyHz*8
const traces=await withRecoveryPage(page=>page.evaluate(async ({rows,stateFloats,n})=>{
  const device=await (await navigator.gpu.requestAdapter()).requestDevice()
  const errors=[]
  device.onuncapturederror=e=>errors.push(e.error.message)
  const sim=await fixture.makeBodyAVBD(device,rows,1,{spatial:true,walking:true,sweeps:'adaptive'})
  const bytes=sim.bodies.size
  const read=device.createBuffer({size:bytes*(n+1),usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
  for(const warmup of [true,false]){
    const enc=device.createCommandEncoder()
    sim.advanceBatch(2,warmup,warmup?rows.map(()=>({})):rows,240)
    sim.upload()
    for(let k=warmup?0:1;k<=(warmup?0:n);k++){
      sim.encode(enc)
      enc.copyBufferToBuffer(sim.bodies,0,read,k*bytes,bytes)
    }
    device.queue.submit([enc.finish()])
  }
  await read.mapAsync(GPUMapMode.READ)
  if(errors.length)throw Error(errors.join('\n'))
  const a=new Float32Array(read.getMappedRange())
  if(!a.every(Number.isFinite))throw Error('Nonfinite body record')
  return rows.map((_,j)=>{
    const offset=sim.bindings(j)[0].offset
    return Array.from({length:n+1},(_,k)=>{
      const b=(k*bytes+offset)/4
      const shoe=[0,1].map(i=>{
        const v=b+i*stateFloats
        return {foot:a[v+4],shin:a[v+5],plantar:a[v+16],dorsal:a[v+17],
          heel:a[v+32],toe:a[v+33],shear:a[v+34]}
      })
      return {k,shoe,lost:a[b+11],phase:a[b+12],dir:a[b+13],count:a[b+14],hip:a[b+44]}
    })
  })
},{rows,stateFloats,n}))
if(process.env.TRACE)writeFileSync(process.env.TRACE,JSON.stringify(traces))
const table=['person,test,loss_tick,contacts,hip_m,transfers,mean_pitch_deg,ends_on_toe,mean_forefoot_fraction,mean_shear_Ns,mean_positive_work_J,mean_absorbed_work_J']
for(const [j,row] of rows.entries()){
  const a=traces[j],end=a.find(r=>r.lost)??a.at(-1)
  const events=[]
  let start=-1
  for(let k=1;k<=end.k;k++){
    const r=a[k]
    // The decision is made from the previous tick's measured forces.
    if(r.count>a[k-1].count)start=k-1
    if(start<0||r.phase!==3)continue
    const side=+(r.dir>0)
    let last=k-1
    const foot=t=>a[t].shoe[side]
    while(last>=start&&foot(last).heel+foot(last).toe<10)last--
    if(last>=start){
      let toe=0,total=0,shear=0,positive=0,absorbed=0
      for(let t=start;t<=last;t++){
        const s=foot(t),prev=foot(t-1)
        assert.ok(s.plantar>=0&&s.plantar<=1&&s.dorsal>=0&&s.dorsal<=1)
        toe+=s.toe
        total+=s.toe+s.heel
        shear+=s.shear/bodyHz
        // End-of-tick torque times relative rotation, excluding stops.
        const turn=(s.foot-prev.foot)-(s.shin-prev.shin)
        const work=.047*3400*(s.plantar-s.dorsal)*turn
        positive+=Math.max(0,work)
        absorbed+=Math.max(0,-work)
      }
      const s=foot(last)
      events.push({pitch:s.foot*180/Math.PI,endsOnToe:+(s.toe>s.heel),
        fraction:toe/total,shear,positive,absorbed})
    }
    start=-1
  }
  const sum=key=>events.reduce((x,e)=>x+e[key],0)
  const mean=key=>events.length?(sum(key)/events.length).toFixed(3):''
  table.push([row.person,row.test,end.lost?end.k:-1,end.count,(end.hip-a[0].hip).toFixed(3),
    events.length,mean('pitch'),sum('endsOnToe'),...['fraction','shear','positive','absorbed'].map(mean)].join(','))
  if(row.test==='push'){
    assert.ok(!end.lost&&events.length>=7,row.person)
    assert.ok(sum('endsOnToe')>=events.length-1&&sum('positive')>0,row.person)
  }
}
console.log(table.join('\n'))
if(process.env.TABLE)writeFileSync(process.env.TABLE,table.join('\n')+'\n')
