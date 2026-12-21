// Wall clock for one second of three simultaneous recovery or walking
// trials, without graphics, pipeline compilation or pose readback.
import {streetCast,mira2,ana,stepCommand} from './heath-presets.mjs'
import {trial,withRecoveryPage} from './heath-recovery-fixture.mjs'
const eli=streetCast.find(p=>p.id==='eli')
const effort=process.argv.includes('--effort')
const tendon=effort||process.argv.includes('--tendon')
const heel=tendon||process.argv.includes('--heel')
const transfer=heel||process.argv.includes('--smooth')
const distance=transfer||process.argv.includes('--stride')
const response=distance||process.argv.includes('--loading')
const compare=response||process.argv.includes('--toe')
const propel=compare||process.argv.includes('--pushoff')
const walking=propel||process.argv.includes('--footfall')
const trials=walking?[ana,mira2,eli].map(p=>trial(p,0,1,{recover:false,...stepCommand(p,propel,false,compare?'full':'flat',compare)})):[[eli,30],[eli,32],[mira2,36]].map(([p,mm])=>trial(p,15,1,{
  softLanding:true,settle:true,clearance:true,replant:true,highStep:true,
  bank:{start:.165,width:.05,rise:mm*.001}}))
const report=await withRecoveryPage(page=>page.evaluate(async ({rows,walking,compare,response,longer,transfer,heel,tendon,effort})=>{
  const {makeBodyAVBD}=fixture
  const device=await (await navigator.gpu.requestAdapter()).requestDevice()
  const errors=[]
  device.onuncapturederror=e=>errors.push(e.error.message)
  const work=[]
  // For --stride only the reach request and controller variant change.
  // For --smooth and --heel both worlds get the same 0.25 m commands.
  const variants=transfer?[false,true].map(enabled=>({
    inputs:effort?longer.map(p=>({...p,paceScale:.85,captureStep:enabled})):longer,loading:true,forefoot:true,sweeps:'adaptive',
    smoothTransfer:heel||enabled,heelResponse:tendon||(heel&&enabled),tendons:effort||tendon&&enabled
  })):longer?[rows,longer].map(inputs=>({inputs,loading:true,forefoot:true,sweeps:'adaptive'})):response?[false,true].map(loading=>({loading,forefoot:true,sweeps:'adaptive'})):compare?[false,true].map(forefoot=>({forefoot,sweeps:'adaptive'})):
    [16,32,64,'adaptive'].map(sweeps=>({sweeps}))
  for(const {sweeps,loading,forefoot,smoothTransfer=false,heelResponse=false,tendons=false,inputs=rows} of variants){
    const sim=await makeBodyAVBD(device,rows,1,{spatial:true,sweeps,walking,loading,forefoot,longStride:effort||inputs===longer,smoothTransfer,heelResponse,tendons})
    function send(n,commands,reset=false){
      const enc=device.createCommandEncoder()
      sim.advanceBatch(n*2,reset,commands,240)
      sim.upload()
      sim.encode(enc)
      device.queue.submit([enc.finish()])
    }
    send(1,rows.map(t=>({...t,transfer:0,stepLength:0})),true)
    send(180,inputs)
    send(180,inputs)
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
    const kick=inputs.map(t=>({...t,sideKick:t.impulse}))
    work.push({captureStep:inputs[0].captureStep,sweeps,loading,forefoot,smoothTransfer,heelResponse,tendons,reach:inputs[0].stepLength,times:[],async time(){
      copy(false)
      await device.queue.onSubmittedWorkDone()
      const start=performance.now()
      send(1,kick)
      for(let k=0;k<59;k++)send(2,inputs)
      send(1,inputs)
      await device.queue.onSubmittedWorkDone()
      const ms=Math.round(performance.now()-start)
      await check(720)
      return ms
    }})
  }
  for(const variant of work)await variant.time()
  for(let i=0;i<4;i++)for(let j=0;j<work.length;j++){
    const variant=work[(i+j)%work.length]
    variant.times.push(await variant.time())
  }
  if(errors.length)throw Error(errors.join('\n'))
  device.destroy()
  return work.map(({captureStep,sweeps,loading,forefoot,smoothTransfer,heelResponse,tendons,reach,times})=>{
    const [,a,b]=times.toSorted((a,b)=>a-b)
    return {captureStep,sweeps,loading,forefoot,smoothTransfer,heelResponse,tendons,reach,times,medianMs:(a+b)/2}
  })
},{rows:trials,walking,compare,response,transfer,heel,tendon,effort,longer:distance?[ana,mira2,eli].map((p,i)=>({
  ...trials[i],...stepCommand(p,true,false,'full',true,true)})):null}))
console.log(JSON.stringify(report))
