// Direct readback at solver rate. Define stance from the two measured sole
// loads, independent of the controller's SHIFT/LIFT/SWING/PLACE decisions.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {ana,mira2,streetCast,stepCommand} from './heath-presets.mjs'
import {parts,bodyHz,stanceProfile,anklePeak,ankleRadius} from '../src/engine/characters/avbd-body.js'
import {stateFloats} from '../src/engine/characters/reflex-balance.js'
import {strideWork,heading,supportIntervals,liftWindows} from './heath-stride-work.mjs'
import {withRecoveryPage} from './heath-recovery-fixture.mjs'

const actors=[ana,mira2,streetCast.find(p=>p.id==='eli')]
const tendons=process.argv.includes('--tendon')
const heelResponse=tendons||process.argv.includes('--heel')
const smoothTransfer=heelResponse||process.argv.includes('--smooth')
const stride=smoothTransfer||process.argv.includes('--stride')
const rows=actors.map(p=>({id:p.id,...stanceProfile(p),depth:p.depth,transfer:1,...stepCommand(p,true,false,'full',true,stride)}))
const n=bodyHz*20
const sweeps=process.argv.includes('--fixed64')?64:'adaptive'
const loading=!process.argv.includes('--previous')
assert.ok(!stride||loading,'Choose either --stride or --previous')
const traces=await withRecoveryPage(page=>page.evaluate(async ({sweeps,tendons,heelResponse,smoothTransfer,longStride,rows,n,loading,stateFloats,weights,lever})=>{
  const device=await (await navigator.gpu.requestAdapter()).requestDevice()
  const errors=[]
  device.onuncapturederror=e=>errors.push(e.error.message)
  const sim=await fixture.makeBodyAVBD(device,rows,1,{spatial:true,walking:true,forefoot:true,loading,longStride,smoothTransfer,heelResponse,tendons,sweeps})
  const width=sim.memory.size+sim.bodies.size
  const read=device.createBuffer({size:width*(n+1),usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
  for(const reset of [true,false]){
    const enc=device.createCommandEncoder()
    sim.advanceBatch(2,reset,reset?rows.map(()=>({})):rows,240)
    sim.upload()
    for(let i=reset?0:1;i<=(reset?0:n);i++){
      sim.encode(enc)
      enc.copyBufferToBuffer(sim.memory,0,read,i*width,sim.memory.size)
      enc.copyBufferToBuffer(sim.bodies,0,read,i*width+sim.memory.size,sim.bodies.size)
    }
    device.queue.submit([enc.finish()])
  }
  await read.mapAsync(GPUMapMode.READ)
  const data=new Float32Array(read.getMappedRange())
  if(errors.length)throw Error(errors.join('\n'))
  if(!data.every(Number.isFinite))throw Error('Nonfinite')
  return rows.map((p,i)=>{
    const offset=sim.bindings(i)[0].offset
    return Array.from({length:n+1},(_,tick)=>{
      const base=tick*width/4
      const at=(j,c)=>data[base+i*sim.strideFloats+16*j+c]
      const b=base+(sim.memory.size+offset)/4
      const centre=c=>weights.reduce((sum,m,j)=>sum+m*at(j,c),0)
      const vx=centre(4),cx=centre(0)
      const deg=180/Math.PI
      const legs=[0,1].map(side=>{
        const r=b+side*stateFloats
        const heel=data[r+32],ball=data[r+21],tip=data[r+22],total=heel+ball+tip
        return {total,heel,ball,tip,cop:1000*data[r+35],fx:data[r+34],foot:deg*data[r+4],
          knee:deg*(data[r+5]-data[r+48]),ankle:deg*(data[r+4]-data[r+5]),
          ...(tendons?{calf:data[r+16],shin:data[r+17],calfArm:data[r+40],shinArm:data[r+41],goal:data[r+43]}:{}),
          moment:tendons?data[r+42]:lever*(data[r+16]-data[r+17]),bend:deg*data[r+20],
          x:1000*(cx-data[r]),ref:1000*(at(16,5)-data[r])}
      })
      return {tick,vx,cx,legs,sweeps:at(14,3),count:at(16,2),phase:at(16,0),lost:data[b+11]}
    })
  })
},{sweeps,tendons,heelResponse,smoothTransfer,longStride:stride,rows,n,loading,stateFloats,weights:parts.map(p=>p[1]),lever:ankleRadius*anklePeak}))

if(process.env.TRACE)writeFileSync(process.env.TRACE,JSON.stringify(traces))
// Measure within each continuous support interval before averaging.
// A 10%-of-stance sample grid can miss almost the entire reversal.
function retreat(series){
  let high=-Infinity,back=0
  for(const x of series){high=Math.max(high,x);back=Math.max(back,high-x)}
  return back
}
const mean=xs=>xs.reduce((s,x)=>s+x,0)/xs.length
const name=tendons?'tendon':heelResponse?'heel':smoothTransfer?'smooth':stride?'stride':loading?'loading':'previous'
if(process.env.LIFTS||smoothTransfer){
  const out=['person,controller,budget,tick,before_bw,entry_bw,after_bw,min_bw,max_bw,peak_change_bw']
  for(const [i,a] of traces.entries()){
    const {id,massKg}=rows[i]
    const events=liftWindows(a,massKg)
    assert.ok(events.length>=17,id+' missing lift events')
    for(const {tick,before,during,after,min,max,jump} of events){
      out.push([id,name,sweeps,tick,...[before,during,after,min,max,jump].map(x=>x.toFixed(5))].join(','))
    }
    if(smoothTransfer&&sweeps==='adaptive'){
      // Bounds on live, unsmoothed reactions in this fixture.
      assert.ok(mean(events.map(e=>e.min))>.75,id+' abrupt unloading')
      assert.ok(mean(events.map(e=>e.jump))<.75,id+' support impulse')
    }
  }
  if(process.env.LIFTS)writeFileSync(process.env.LIFTS,out.join('\n')+'\n')
}
const work=[heading]
const table=['person,controller,landings,mean_speed_m_s,cadence_spm,stances,mean_retreat_mm,max_retreat_mm,heel_reload_pp,peak_braking_N,mean_peak_knee_deg,max_knee_deg,peak_normal_bw']
const paths=['person,percent,cop_mm,heel_percent,ankle_moment_Nm,knee_deg,forefoot_deg,load_bw']
for(const [i,a] of traces.entries()){
  const p=rows[i],weight=p.massKg*9.81
  assert.ok(!a.some(r=>r.lost),p.id+' lost balance')
  if(process.env.WORK)work.push(...strideWork(a,p,name))
  const steps=supportIntervals(a,weight).map(({start,end,side})=>a.slice(start,end).map(r=>r.legs[side]))
  const walk=a.slice(1).filter((r,k)=>r.count>a[k].count)
  assert.ok(steps.length>=16&&walk.length>=20)
  const cadence=60*bodyHz*(walk.length-1)/(walk.at(-1).tick-walk[0].tick)
  // Look for a return to the rear heel before late push-off. Include
  // every tick of loading and midstance, including the first full stance.
  const early=steps.map(step=>step.slice(0,Math.ceil(.65*step.length)))
  const retreatMM=early.map(step=>retreat(step.map(r=>r.cop)))
  // Regression bounds for these three fixtures, not physiological limits.
  if(loading){
    assert.ok(mean(retreatMM)<70&&Math.max(...retreatMM)<90,p.id+' pressure reversal')
    assert.ok(steps.every(step=>step.some(r=>r.tip>10)),p.id+' never reached the tip')
  }
  const reload=early.map(step=>retreat(step.map(r=>-100*r.heel/r.total)))
  const peak=fn=>mean(early.map(step=>Math.max(...step.map(fn))))
  const speed=(a.at(-1).cx-a[0].cx)*bodyHz/n
  const summary=[walk.length,speed,cadence,steps.length,mean(retreatMM),Math.max(...retreatMM),mean(reload),
    peak(r=>-r.fx),peak(r=>r.knee),Math.max(...a.flatMap(r=>r.legs.map(l=>l.knee))),peak(r=>r.total)/weight]
  table.push([p.id,name,...summary.map(x=>+x.toFixed(3))].join(','))
  for(let t=0;t<=100;t++){
    const slice=steps.map(step=>step[Math.round((step.length-1)*t/100)])
    const sample=fn=>mean(slice.map(fn)).toFixed(3)
    paths.push([p.id,t,sample(r=>r.cop),sample(r=>100*r.heel/r.total),sample(r=>r.moment),
      sample(r=>r.knee),sample(r=>r.bend),sample(r=>r.total/weight)].join(','))
  }
}
if(process.env.WORK)writeFileSync(process.env.WORK,work.join('\n')+'\n')
console.log(table.join('\n'))
if(process.env.TABLE)writeFileSync(process.env.TABLE,table.join('\n')+'\n')
if(process.env.PATHS)writeFileSync(process.env.PATHS,paths.join('\n')+'\n')
