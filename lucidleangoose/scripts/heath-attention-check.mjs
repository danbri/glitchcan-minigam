import assert from 'node:assert/strict'
import {attentionCode,prepareAudience} from './heath-attention.mjs'
import {plaza} from '../src/engine/characters/heath-plaza.js'
import {stanceSites} from './heath-ensemble.mjs'
import {withRecoveryPage} from './heath-recovery-fixture.mjs'

const tests=['gull','drone','dragon'].flatMap(kind=>[0,1].map(social=>{
  const titan=kind==='drone'
  const site=prepareAudience(stanceSites(titan,true),titan?'titan':'wharf',kind,social)
  site[15]=1/30
  return {kind,social,site:Array.from(site)}
}))
const runs=await withRecoveryPage(page=>page.evaluate(async({code,tests,plaza})=>{
  const device=await (await navigator.gpu.requestAdapter()).requestDevice()
  const module=device.createShaderModule({code})
  const info=await module.getCompilationInfo()
  for(const e of info.messages)if(e.type==='error')throw Error(e.lineNum+' '+e.message)
  const pipe=await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'attend'}})
  const U=GPUBufferUsage
  const make=data=>{
    const b=device.createBuffer({size:data.byteLength,usage:U.COPY_SRC|U.COPY_DST|U.STORAGE})
    device.queue.writeBuffer(b,0,data)
    return b
  }
  const pose=new Float32Array(128)
  for(let i=0;i<16;i++)pose.set([0,.88,0,1.34],4*i)
  const hips=make(pose),bias=make(new Float32Array(32))
  const all=[]
  for(const {site,kind,social} of tests){
    const b=make(new Float32Array(site))
    const group=device.createBindGroup({layout:pipe.getBindGroupLayout(0),
      entries:[b,hips,bias].map((buffer,binding)=>({binding,resource:{buffer}}))})
    const n=210
    const read=device.createBuffer({size:b.size*n,usage:U.COPY_DST|U.MAP_READ})
    const enc=device.createCommandEncoder()
    for(let i=0;i<n;i++){
      const pass=enc.beginComputePass()
      pass.setPipeline(pipe);pass.setBindGroup(0,group);pass.dispatchWorkgroups(1);pass.end()
      enc.copyBufferToBuffer(b,0,read,b.size*i,b.size)
    }
    device.queue.submit([enc.finish()])
    await read.mapAsync(GPUMapMode.READ)
    const data=new Float32Array(read.getMappedRange())
    if(!data.every(Number.isFinite))throw Error('nonfinite')
    const watchers=new Set(),via=new Set()
    let high=0,turn=0,eyes=0,ended=0
    for(let t=0;t<n;t++)for(let i=0;i<16;i++){
      const at=j=>4*(t*plaza.size+j+i)
      if(i===0){
        const time=at(plaza.time),strip=at(plaza.strip)
        if(data[time]<0||data[time]>=.4||Math.abs(data[time+1]-(t+1)/30)>.0001)
          throw Error('Escalator phase or scene time drifted')
        if(data.subarray(strip,strip+4).some(x=>x!==0))throw Error('Unexpected terrain')
      }
      const j=at(plaza.report),a=at(plaza.agendas),p=at(plaza.jobs)
      if(data[j]===-2){
        if(!data[p])throw Error('unseen')
        if(data[j+1]>=0){
          if(!watchers.has(i)&&(!(data[a+2]&(1<<data[j+1]))||data[p+1]))throw Error('missing social cue')
          via.add(i)
        }
        watchers.add(i)
        if(t===n-1)ended++
      }
      high=Math.max(high,data[j+2])
      turn=Math.max(turn,Math.abs(data[at(plaza.social)]))
      eyes=Math.max(eyes,Math.abs(data[a]))
    }
    read.unmap()
    all.push([kind,social,watchers.size,via.size,high,turn,eyes,ended])
  }
  return all
},{code:attentionCode,tests,plaza}))
console.log('event,social,watchers,via_neighbour,peak_alarm,max_yaw_rad,max_eye_rad,still_tracking')
for(const row of runs)console.log(row.map(x=>typeof x==='number'?+x.toFixed(4):x).join(','))
for(const row of runs){
  assert.ok(row[2]>0&&row[4]<1&&row[5]<1.15&&row[6]<.401&&!row[7])
  if(!row[1])assert.equal(row[3],0)
}
assert.ok(runs[1][3]>0)
assert.ok(runs[5][4]>runs[1][4]&&runs[5][2]>runs[1][2])
