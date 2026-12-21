// Independent readback of a spatial AVBD walking trial. No renderer
// and no CPU controller. All phases and sole trajectories come from WGSL.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {withRecoveryPage} from './heath-recovery-fixture.mjs'
import {stepReturns} from './heath-return.mjs'
import {stanceProfile,bodyHz,parts} from '../src/engine/characters/avbd-body.js'
import {ana,mira2,streetCast,stepCommand} from './heath-presets.mjs'

const tendons=process.argv.includes('--tendon')
const heelResponse=tendons||process.argv.includes('--heel')
const smoothTransfer=heelResponse||process.argv.includes('--smooth')
const stride=smoothTransfer||process.argv.includes('--stride')
const loading=stride||process.argv.includes('--loading')
const forefoot=loading||process.argv.includes('--toe')
const rolling=forefoot||process.argv.includes('--roll')
const propel=rolling||process.argv.includes('--pushoff')
const perturb=process.argv.includes('--perturb')
const cast=process.argv.includes('--cast')
const people=cast?streetCast:[ana,mira2,streetCast.find(p=>p.id==='eli')]
const actions=perturb?['steady','push','brake','early','late','resume','passive','ice','reverse']:['steady']
const cases=people.flatMap(p=>actions.map(action=>({id:p.id,action,...stanceProfile(p),
  transfer:action==='reverse'?-1:1,depth:p.depth,...stepCommand(p,propel,false,rolling?'full':'flat',forefoot,stride)})))
const n=bodyHz*(cast&&!process.argv.includes('--sustained')?6:perturb?8:20)
const raw=await withRecoveryPage(page=>page.evaluate(async ({tendons,heelResponse,smoothTransfer,longStride,cases,n,weights,forefoot,loading,trace})=>{
  const d=await (await navigator.gpu.requestAdapter()).requestDevice()
  const errors=[]
  d.onuncapturederror=e=>errors.push(e.error.message)
  const sim=await fixture.makeBodyAVBD(d,cases,1,{spatial:true,walking:true,forefoot,loading,longStride,smoothTransfer,heelResponse,tendons,sweeps:'adaptive'})
  for(const invalid of [{toeStiffness:NaN},{toeStiffness:4},{toeStiffness:181},{walkTo:-1},{walkTo:Infinity},{toeOff:NaN},{heelLead:.31},{flexion:-1},{armSwing:Infinity},{forwardBias:-1},{pushOff:.3},{pushOff:NaN},{stepLength:-1},{stepLength:NaN},{stepLength:.5},{recover:true},{ground:[0,.01]}]){
    let rejected=false
    try{sim.advanceBatch(2,false,[...cases.slice(0,-1),invalid])}
    catch(e){rejected=e instanceof RangeError}
    if(!rejected)throw Error('Invalid step accepted')
  }
  const read=d.createBuffer({size:(n+1)*sim.memory.size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
  function run(inputs,from,to){
    const enc=d.createCommandEncoder()
    sim.advanceBatch(2,!from,inputs,240);sim.upload()
    for(let i=from;i<=to;i++){
      sim.encode(enc);enc.copyBufferToBuffer(sim.memory,0,read,i*sim.memory.size,sim.memory.size)
    }
    d.queue.submit([enc.finish()])
  }
  run(cases.map(()=>({})),0,0)
  const early=cases.map(t=>t.action==='early'?{...t,stepLength:0}:t)
  run(cases,1,249);run(early,250,300)
  const changed=early.map(t=>({...t,drive:t.action==='passive'?0:1,
    friction:t.action==='ice'?0:.75,stepLength:['brake','resume'].includes(t.action)?0:t.stepLength}))
  run(changed.map(t=>({...t,kick:t.action==='push'?5:0})),301,301)
  run(changed,302,374)
  const late=changed.map(t=>t.action==='late'?{...t,stepLength:0}:t)
  run(late,375,600)
  run(late.map((t,i)=>t.action==='resume'?cases[i]:t),601,n)
  await read.mapAsync(GPUMapMode.READ)
  if(errors.length)throw Error(errors.join('\n'))
  const a=new Float32Array(read.getMappedRange())
  if(!a.every(Number.isFinite))throw Error('Nonfinite')
  return cases.map((c,j)=>Array.from({length:n+1},(_,k)=>{
    const at=(i,f=0,t=k)=>a[(t*cases.length+j)*sim.strideFloats+16*i+f]
    const load=[0,0],height=[Infinity,Infinity]
    let slip=0,pin=0,edge=-1
    for(let i=1;i<=10;i++)pin=Math.max(pin,at(i,12))
    for(let i=11;i<sim.strideFloats/16;i++){
      const side=i>=19?+(i>=21):+(i>=15)
      const force=-at(i,9)
      height[side]=Math.min(height[side],at(i,13))
      load[side]+=force
      if(k&&force>20&&-at(i,9,k-1)>20){
        const travel=Math.hypot(at(i,12)-at(i,12,k-1),at(i,14)-at(i,14,k-1))
        if(travel>slip){slip=travel;edge=i}
      }
    }
    let balance
    if(weights){
      let cx=0,cy=0,vx=0,fx=0,moment=0
      for(let i=0;i<weights.length;i++){
        cx+=weights[i]*at(i)
        cy+=weights[i]*at(i,1)
        vx+=weights[i]*at(i,4)
      }
      for(let i=11;i<sim.strideFloats/16;i++){
        fx-=at(i,8)
        moment-=at(i,9)*at(i,12)
      }
      const normal=load[0]+load[1]
      balance={cx,cy,vx,fx,cop:normal>1?moment/normal:null}
    }
    const shoe=forefoot&&trace?{bend:[at(17),at(18)],pitch:[at(5,2),at(6,2)],edge,
      pads:Array.from({length:6},(_,j)=>-at(11+j*2,9)-at(12+j*2,9))}:{}
    return {...balance,...shoe,k,phase:at(16),dir:at(16,1),count:at(16,2),x:at(0),z:at(0,3),slip,pin,load,height,
      feet:[at(5),at(6)],lost:at(0,1)<.99||Math.abs(at(0,2))>.65||Math.abs(at(0,14))>.6,
      sweeps:at(14,3),error:Math.hypot(at(14),at(14,1),at(14,2))}
  }))
},{tendons,heelResponse,smoothTransfer,longStride:stride,cases,n,forefoot,loading,trace:!!process.env.TRACE,weights:process.env.RETURNS?parts.map(p=>p[1]):null}))
if(process.env.RETURNS)stepReturns(cases,raw,process.env.RETURNS)
if(process.env.TRACE)writeFileSync(process.env.TRACE,JSON.stringify(raw))
const table=['person,condition,ticks,loss_tick,contacts,distance_m,mean_sweeps,peak_error_Ns,peak_slip_mm,peak_pin_mm,min_clearance_mm,last_phase']
for(const [i,c] of cases.entries()){
  const a=raw[i],end=a.find(r=>r.lost)??a.at(-1)
  const samples=a.slice(1,end.k+1)
  const max=f=>Math.max(...samples.map(f))
  let lifted=false,clearance=0,min=Infinity
  for(const r of samples){
    const prev=a[r.k-1],free=+(prev.dir>0)
    if(r.phase===3&&prev.phase===2){
      assert.ok(prev.load[free]<.01*c.massKg*9.81&&prev.height[free]>.019)
      lifted=true
    }
    if(lifted)clearance=Math.max(clearance,prev.height[free])
    if(r.count!==prev.count){
      assert.ok(lifted&&prev.phase===4&&prev.dir===-r.dir&&r.count===prev.count+1)
      assert.ok(prev.load[free]>.08*c.massKg*9.81)
      if(!cast&&c.action==='steady')assert.ok(prev.feet[free]>prev.feet[1-free]+.075)
      min=Math.min(min,clearance)
      clearance=0;lifted=false
    }
    assert.ok(r.sweeps===64||r.error<=Math.min(smoothTransfer ? .01601 :Infinity,c.massKg*.0002501))
  }
  table.push([c.id,c.action,end.k,end.lost?end.k:-1,end.count,(end.x-a[0].x).toFixed(3),
    (samples.reduce((v,r)=>v+r.sweeps,0)/samples.length).toFixed(2),max(r=>r.error).toFixed(4),
    (1000*max(r=>r.slip)).toFixed(2),(1000*max(r=>r.pin)).toFixed(2),isFinite(min)?(min*1000).toFixed(1):'',end.phase].join(','))
}
console.log(table.join('\n'))
if(process.env.TABLE)writeFileSync(process.env.TABLE,table.join('\n')+'\n')
// Full-cast runs are exploratory. Preserve slips, stalls and falls.
if(!cast)for(const [i,c] of cases.entries()){
  const a=raw[i],end=a.at(-1),label=c.id+' '+c.action
  if(['passive','ice'].includes(c.action)){
    assert.ok(end.lost,label)
    continue
  }
  assert.ok(!end.lost,label)
  if(['brake','early','late'].includes(c.action)){
    assert.ok(end.phase===0&&Math.abs(end.x-a[n-bodyHz].x)<.012,label)
  }else if(c.action==='resume'){
    assert.ok(a[600].phase===0&&end.count>=a[600].count+2,label)
    if(loading)assert.ok(a.every(r=>r.slip<.001&&r.pin<.001),label+' restart contact')
  }else{
    const distance=end.x-a[0].x
    assert.ok(end.count>=(perturb?7:18)&&distance>(perturb?1:3),label)
    if(propel&&!perturb){
      assert.ok(end.count>=21&&distance>5,label)
      assert.ok(a.every(r=>r.slip<.001&&r.pin<.001),label+' contact error')
    }
  }
}
