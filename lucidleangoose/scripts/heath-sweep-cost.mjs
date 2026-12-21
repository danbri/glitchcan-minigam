// Wall clock for one second of three simultaneous recovery or walking
// trials, without graphics, pipeline compilation or pose readback.
import {streetCast,mira2,ana,stepCommand} from './heath-presets.mjs'
import {trial,withRecoveryPage} from './heath-recovery-fixture.mjs'
const eli=streetCast.find(p=>p.id==='eli')
const propel=process.argv.includes('--pushoff')
const walking=propel||process.argv.includes('--footfall')
const trials=walking?[ana,mira2,eli].map(p=>trial(p,0,1,{recover:false,...stepCommand(p,propel)})):[[eli,30],[eli,32],[mira2,36]].map(([p,mm])=>trial(p,15,1,{
  softLanding:true,settle:true,clearance:true,replant:true,highStep:true,
  bank:{start:.165,width:.05,rise:mm*.001}}))
const report=await withRecoveryPage(page=>page.evaluate(async ({rows,walking})=>{
  const {makeBodyAVBD}=fixture
  const device=await (await navigator.gpu.requestAdapter()).requestDevice()
  const errors=[]
  device.onuncapturederror=e=>errors.push(e.error.message)
  const work=[]
  for(const sweeps of [16,32,64,'adaptive']){
    const sim=await makeBodyAVBD(device,rows,1,{spatial:true,sweeps,walking})
    function send(n,commands,reset=false){
      const enc=device.createCommandEncoder()
      sim.advanceBatch(n*2,reset,commands,240)
      sim.upload()
      sim.encode(enc)
      device.queue.submit([enc.finish()])
    }
    send(1,rows.map(t=>({...t,transfer:0,stepLength:0})),true)
    send(180,rows)
    send(180,rows)
    const state=[sim.memory,sim.bodies].map(src=>[src,device.createBuffer({
      size:src.size,usage:GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST})])
    function copy(save){
      const enc=device.createCommandEncoder()
      for(const [a,b] of state)enc.copyBufferToBuffer(save?a:b,0,save?b:a,0,a.size)
      device.queue.submit([enc.finish()])
    }
    // A frozen body can look fast. Read the actual physics clock
    // outside the timed section and reject shortened samples.
    const clocks=device.createBuffer({size:rows.length*4,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
    async function check(ticks){
      const enc=device.createCommandEncoder()
      rows.forEach((_,i)=>enc.copyBufferToBuffer(sim.bodies,sim.bindings(i)[0].offset+28,clocks,i*4,4))
      device.queue.submit([enc.finish()])
      await clocks.mapAsync(GPUMapMode.READ)
      const values=[...new Float32Array(clocks.getMappedRange())]
      clocks.unmap()
      if(values.some(v=>v!==ticks*2))throw Error('Short solve '+sweeps+' expected '+ticks*2+' got '+values)
    }
    await check(600)
    copy(true)
    const kick=rows.map(t=>({...t,sideKick:t.impulse}))
    work.push({sweeps,times:[],async time(){
      copy(false)
      await device.queue.onSubmittedWorkDone()
      const start=performance.now()
      send(1,kick)
      for(let k=0;k<59;k++)send(2,rows)
      send(1,rows)
      await device.queue.onSubmittedWorkDone()
      const ms=Math.round(performance.now()-start)
      await check(720)
      return ms
    }})
  }
  for(const variant of work)await variant.time()
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    const variant=work[(i+j)%4]
    variant.times.push(await variant.time())
  }
  if(errors.length)throw Error(errors.join('\n'))
  device.destroy()
  return work.map(({sweeps,times})=>{
    const [,a,b]=times.toSorted((a,b)=>a-b)
    return {sweeps,times,medianMs:(a+b)/2}
  })
},{rows:trials,walking}))
console.log(JSON.stringify(report))
