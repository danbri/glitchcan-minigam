// All observations come from the GPU. No host foot or root targets.
import assert from 'node:assert/strict'
import {ana,mira2,chestSupport} from './heath-presets.mjs'
import {tempoProfile,tempoCommand} from './heath-tempo.mjs'
import {stanceProfile,parts,bodyHz} from '../src/engine/characters/avbd-body.js'
import {withRecoveryPage} from './heath-recovery-fixture.mjs'
const endurance=process.argv.includes('--long')
const byBias=process.argv.includes('--bias'),byReach=process.argv.includes('--reach')
const sweep=byBias||byReach
const tests=byBias?['quick']:byReach?['quick','vary']:endurance?['quick','vary','push']:['walk','quick','vary','push','brake','change']
const rows=(byBias?[ana]:[ana,mira2]).flatMap(person=>tests.flatMap(test=>{
  const gait=test==='walk'||test==='vary'?test:'quick'
  const order=(name,stop=false)=>tempoCommand(person,name,stop,{captureStep:true,adaptReach:true})
  const row={name:person.id,test,...stanceProfile(person),...tempoProfile(person),depth:person.depth,support:chestSupport(person.form,'walk'),
    go:order(gait),stop:order(gait,true),vary:order('vary')}
  if(!sweep)return [row]
  const levels=byBias?Array.from({length:12},(_,i)=>(14+i)/100):[.30,.31,.32]
  return levels.flatMap(value=>(byBias?[1.6,1.65]:[1.5,1.6]).map(paceScale=>({
    ...row,name:[person.id,value,paceScale].join('-'),
    go:{...row.go,stepLength:byBias ? .32 : value,forwardBias:byBias?value:.20,paceScale}
  })))
}))
const result=await withRecoveryPage(page=>page.evaluate(async ({rows,weights,hz,seconds,kick,byBias})=>{
  const device=await(await navigator.gpu.requestAdapter()).requestDevice()
  const errors=[]
  device.onuncapturederror=e=>errors.push(e.error.message)
  const sim=await fixture.makeBodyAVBD(device,rows,1,{spatial:true,walking:true,forefoot:true,loading:true,longStride:true,
    smoothTransfer:true,heelResponse:true,tendons:true,sweeps:'adaptive'})
  const n=seconds*hz
  const read=device.createBuffer({size:(n+1)*sim.memory.size,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
  function advance(start,end,command){
    const enc=device.createCommandEncoder()
    sim.advanceBatch(2,start===0,rows.map(r=>({depth:r.depth,support:r.support,transfer:0,...command(r)})),240)
    sim.upload()
    for(let i=start;i<=end;i++){
      sim.encode(enc)
      enc.copyBufferToBuffer(sim.memory,0,read,i*sim.memory.size,sim.memory.size)
    }
    device.queue.submit([enc.finish()])
  }
  advance(0,0,r=>r.stop)
  advance(1,4*hz,r=>r.go)
  advance(4*hz+1,4*hz+1,r=>({...r.go,kick:r.test==='push'?kick:0}))
  advance(4*hz+2,8*hz,r=>r.test==='brake'?r.stop:r.test==='change'?r.vary:r.go)
  advance(8*hz+1,n,r=>r.go)
  await read.mapAsync(GPUMapMode.READ)
  const a=new Float32Array(read.getMappedRange())
  if(errors.length||!a.every(Number.isFinite))throw Error(errors.join(';')||'Nonfinite')
  return rows.map((r,j)=>{
    const at=(k,i,c=0)=>a[(k*rows.length+j)*sim.strideFloats+16*i+c]
    const cx=k=>weights.reduce((t,m,i)=>t+m*at(k,i),0)
    let peak=0,slip=0,loss=0,pin=0,step=0,part=0
    const lengths=[]
    for(let i=1;i<=n;i++){
      if(!loss&&(at(i,0,1)<.99||Math.abs(at(i,0,2))>.65||Math.abs(at(i,0,14))>.6))loss=i
      if(at(i,16,2)>at(i-1,16,2))lengths.push(at(i,16,7))
      for(let k=1;k<=10;k++)pin=Math.max(pin,at(i,k,12))
      for(let k=11;k<=22;k++){
        if(-at(i,k,9)<=20||-at(i-1,k,9)<=20)continue
        const d=Math.hypot(at(i,k,12)-at(i-1,k,12),at(i,k,14)-at(i-1,k,14))
        if(d>slip){slip=d;step=i;part=k}
      }
      for(const k of [11,15]){
        const toe=k===11?19:21
        const f=[k,k+1,k+2,k+3,toe,toe+1].reduce((s,p)=>s-at(i,p,9),0)
        peak=Math.max(peak,f/(9.81*r.massKg))
      }
    }
    const speed=(cx(n)-cx(2*hz))/(seconds-2)
    return {person:r.name,test:r.test,loss,steps:lengths.length,speed,peak,slipMM:slip*1000,pinMM:pin*1000,
      ...(byBias?{step,part}:{}),low:Math.min(...lengths),high:Math.max(...lengths),phase8:at(8*hz,16),resume:cx(12*hz)-cx(8*hz),afterPush:cx(5*hz)}
  })
},{rows,byBias,weights:parts.map(p=>p[1]),hz:bodyHz,seconds:endurance?32:12,kick:endurance?15:5}))
console.log(Object.keys(result[0]).join(','))
for(const row of result)console.log(Object.values(row).map(v=>typeof v==='number'?+v.toFixed(5):v).join(','))
// Deliberate excursions past limits belong in the sweep tables.
if(!sweep)for(const row of result){
  assert.ok(row.slipMM<1&&row.pinMM<1,JSON.stringify(row))
  assert.ok(!row.loss&&row.resume>.5,row.person+' '+row.test)
  if(row.test==='brake')assert.equal(row.phase8,0)
  if(row.test==='vary')assert.ok(row.high-row.low>.03)
  if(row.test==='quick')assert.ok(row.speed>.48)
  if(row.test==='push')assert.notEqual(row.afterPush,result.find(r=>r.person===row.person&&r.test==='quick').afterPush)
}
