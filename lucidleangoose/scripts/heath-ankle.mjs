// Measure from the two published GPU Body records per person. The
// diagnostic never supplies the walking controller with a correction.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {withRecoveryPage} from './heath-recovery-fixture.mjs'
import {ana,mira2,streetCast,stepCommand} from './heath-presets.mjs'
import {bodyHz,stanceProfile,anklePeak,ankleRadius} from '../src/engine/characters/avbd-body.js'
import {stateFloats} from '../src/engine/characters/reflex-balance.js'

const people=[ana,mira2,streetCast.find(p=>p.id==='eli')]
const rolling=process.argv.includes('--roll')
const comparisons=['flat','full','calf','shin','knee']
const rows=rolling?people.flatMap(p=>comparisons.map(test=>({
  person:p.id,test,...stanceProfile(p),depth:p.depth,...stepCommand(p,true,false,test)
}))):people.flatMap(p=>['short','reach','push'].map(test=>({
  person:p.id,test,...stanceProfile(p),depth:p.depth,
  ...stepCommand(p,test!=='short'),...(test==='reach'?{pushOff:0}:{})
})))
const n=bodyHz*(rolling?6:8)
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
        return {x:a[v],y:a[v+1],thigh:a[v+48],foot:a[v+4],shin:a[v+5],plantar:a[v+16],dorsal:a[v+17],
          heel:a[v+32],toe:a[v+33],shear:a[v+34]}
      })
      return {k,shoe,lost:a[b+11],phase:a[b+12],dir:a[b+13],count:a[b+14],hip:a[b+44]}
    })
  })
},{rows,stateFloats,n}))
if(process.env.TRACE)writeFileSync(process.env.TRACE,JSON.stringify(traces))
const table=rolling?rollMeasurements(rows,traces):transferMeasurements(rows,traces)

function transferMeasurements(rows,traces){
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
          const work=ankleRadius*anklePeak*(s.plantar-s.dorsal)*turn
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
  return table
}

// The pitch of the rigid sole in world space and the relative angle
// across the ankle are different. Use the same contact events for both.
// Omit the first step from parallel feet. The opposite foot is loaded
// on entry to LIFT. The controller notices a landing one tick later.
function rollMeasurements(rows,traces){
  const table=['person,test,steps,mean_toe_down_deg,mean_toe_up_at_contact_deg,mean_peak_knee_deg,mean_ankle_range_deg,mean_path_excursion_mm,mean_peak_active_Nm,heel_first,loaded_swing_ticks']
  const deg=180/Math.PI
  for(const [j,row] of rows.entries()){
    const a=traces[j],events=[]
    let start=0,scuffs=0
    for(let k=1;k<a.length;k++){
      const r=a[k]
      assert.ok(!r.lost,row.person+' '+row.test)
      if(r.phase===2&&a[k-1].phase===1&&r.count>0)start=k
      if(!start||r.count<=a[k-1].count)continue
      const foot=+(r.dir<0)
      const swing=a.slice(start,k).map(t=>t.shoe[foot])
      for(let t=start;t<k;t++){
        const s=a[t].shoe[foot]
        if(a[t].phase===3&&s.heel+s.toe>10)scuffs++
      }
      const land=swing.at(-1)
      const joint=swing.map(s=>s.foot-s.shin)
      const excursion=Math.max(...joint)-Math.min(...joint)
      const peak=Math.max(...swing.map(s=>Math.abs(s.plantar-s.dorsal)*anklePeak*ankleRadius))
      assert.ok(peak<=159.81)
      events.push([Math.max(...swing.map(s=>s.foot))*deg,-land.foot*deg,
        Math.max(...swing.map(s=>s.shin-s.thigh))*deg,
        excursion*deg,1000*ankleRadius*excursion,peak,+(land.heel>land.toe)])
      start=0
    }
    const sum=i=>events.reduce((n,e)=>n+e[i],0)
    const mean=i=>sum(i)/events.length
    assert.ok(events.length>=4,row.person+' '+row.test)
    if(row.test==='full'){
      assert.ok(mean(0)>14&&mean(1)>7&&mean(2)>40,row.person)
      assert.equal(sum(6),events.length)
      assert.equal(scuffs,0)
    }
    table.push([row.person,row.test,events.length,...[0,1,2,3,4,5].map(i=>mean(i).toFixed(2)),sum(6),scuffs].join(','))
  }
  return table
}
console.log(table.join('\n'))
if(process.env.TABLE)writeFileSync(process.env.TABLE,table.join('\n')+'\n')
