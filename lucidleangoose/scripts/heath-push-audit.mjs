// Momentum of all eleven links. Pair each push with a simultaneous
// no-push trial to remove the ground impulse already present in gait.
import assert from 'node:assert/strict'
import {withRecoveryPage} from './heath-recovery-fixture.mjs'
import {parts,stanceProfile} from '../src/engine/characters/avbd-body.js'
import {ana,mira2,stepCommand} from './heath-presets.mjs'

const rows=[ana,mira2].flatMap(p=>[74,110].flatMap(massKg=>[0,1].map(push=>({
  ...stanceProfile(p),id:p.id,massKg,push,depth:p.depth,
  walk:{...stepCommand(p,true,false,'full',true,true),transfer:1,walkTo:2.25}
}))))
const results=await withRecoveryPage(page=>page.evaluate(async ({rows,masses})=>{
  const device=await (await navigator.gpu.requestAdapter()).requestDevice()
  const errors=[]
  device.onuncapturederror=e=>errors.push(e.error.message)
  async function measure(walk){
    const sim=await fixture.makeBodyAVBD(device,rows,1,{spatial:true,sweeps:'adaptive',walking:walk,
      forefoot:walk,loading:walk,longStride:walk,smoothTransfer:walk,heelResponse:walk,tendons:walk})
    const width=sim.memory.size
    const read=device.createBuffer({size:width*122,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
    function run(ticks,sample,reset=false,shove=false,repeat=1){
      const inputs=rows.map(p=>({depth:p.depth,...(walk?{...p.walk,stepLength:reset?0:p.walk.stepLength,kick:shove?5*p.push:0}
        :{recover:true,transfer:reset?0:1,sideKick:shove?15*p.push:0})}))
      const enc=device.createCommandEncoder()
      sim.advanceBatch(2*ticks,reset,inputs,240)
      sim.upload()
      for(let i=0;i<repeat;i++){
        sim.encode(enc)
        if(sample>=0)enc.copyBufferToBuffer(sim.memory,0,read,(sample+i)*width,width)
      }
      device.queue.submit([enc.finish()])
    }
    run(1,-1,true)
    run(180,-1)
    run(180,0)
    run(1,1,false,true)
    run(1,2,false,false,120)
    await read.mapAsync(GPUMapMode.READ)
    const data=new Float32Array(read.getMappedRange())
    if(errors.length||!data.every(Number.isFinite))throw Error(errors.join()||'nonfinite')
    const axis=walk?0:3
    const out=rows.map((p,j)=>Array.from({length:122},(_,tick)=>{
      const at=(i,f)=>data[tick*width/4+sim.strideFloats*j+i*16+f]
      const com=f=>masses.reduce((s,m,i)=>s+m*at(i,f),0)
      let ground=0
      for(let i=11;i<sim.strideFloats/16;i++)ground-=at(i,walk?8:10)/120
      return {x:com(axis),v:com(axis+4),ground,roll:at(0,14),arms:[at(7,14)-at(0,14),at(8,14)-at(0,14)],
        phase:walk?at(16,0):at(0,10),steps:walk?at(16,2):0}
    }))
    read.destroy()
    sim.destroy()
    return out
  }
  return [await measure(true),await measure(false)]
},{rows,masses:parts.map(r=>r[1])}))
console.log('axis,profile,kg,applied_Ns,free_dv_m_s,measured_dv_m_s,ground_difference_Ns,inferred_Ns,dx_100ms_mm,dx_1s_mm,max_relative_R_arm_deg,max_relative_L_arm_deg,steps_difference')
for(const [k,trials] of results.entries())for(let i=0;i<trials.length;i+=2){
  const {id,massKg:m}=rows[i],a=trials[i],b=trials[i+1],J=k?15:5
  assert.deepEqual(a[0],b[0])
  const dv=b[1].v-a[1].v,ground=b[1].ground-a[1].ground
  const inferred=m*dv-ground
  const dx=t=>1000*(b[t].x-a[t].x)
  const arm=j=>Math.max(...b.map(s=>Math.abs(s.arms[j])))*180/Math.PI
  console.log([k?'lateral':'forward',id,m,J,J/m,dv,ground,inferred,dx(12),dx(120),arm(0),arm(1),b[120].steps-a[120].steps]
    .map(x=>typeof x==='number'?+x.toFixed(6):x).join(','))
  assert.ok(Math.abs(inferred-J)<.06)
}
