// Local hardware recorder for #1177. Copy completed reports alongside the ordinary muscle tape.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {serveAudit} from './ana-audit-host.mjs'
import {sources,digest} from './ana-hardware-host.mjs'
import {quiet,reference} from './ana-feedback-trials.mjs'
import {wire} from './ana-feedback-lateral.mjs'
import {materialize} from './ana-feedback-evaluate.mjs'
import {checkDirectPolicy} from './ana-check-policy.mjs'
import {interval} from './ana-stability.mjs'
import {muscleBlock} from './ana-muscle-ppo.mjs'

export const blocks=80,capacity=3,words=capacity*(muscleBlock+4096*interval)
export const recipes=['stand6','step','fast']
export const batches=recipes.map(name=>name==='step'?[{}, {step:1},{step:.8}]:[{}, {right:1},{left:1}])
export function policy(name){
  const gains=file=>JSON.parse(readFileSync(new URL('../docs/people-body/proprioception/'+file+'.json',import.meta.url)))
  if(name==='twin')return wire(reference(),gains('cma/start-twin').gains)
  if(name==='step')return wire(reference(),gains('cma/start-step-6').gains)
  if(name==='fast')return wire(reference(),{...gains('feedback-stand-3').gains,transfer:.85,transferTime:.03})
  assert.equal(name,'stand6')
  const actor=materialize(gains('feedback-stand-6'))
  assert.deepEqual(Buffer.from(new Float32Array(actor.weights).buffer),
    readFileSync(new URL('../../ana-preview/holosuite/weights/stand-6.bin',import.meta.url)))
  return actor
}
function patch(source,anchor,replacement){
  assert.equal(source.split(anchor).length,2,anchor)
  return source.replace(anchor,()=>replacement)
}
export function labSources(){
  const {files,recorder,version}=sources()
  const path='/src/engine/ana/motor-gpu.js'
  const anchor='pass.dispatchWorkgroups(n)'
  const shader=patch(files.get(path).toString(),anchor,anchor+`
          if(k===pipelines.length-1){
            pass.end()
            cmd.copyBufferToBuffer(display,0,practice,4*(${muscleBlock}*capacity+t*n*reportWords),4*n*reportWords)
            pass=cmd.beginComputePass()
          }`)
  files.set(path,Buffer.from(shader))
  let runner=patch(recorder,'const size=4*muscleBlock*capacity','const size=4*'+words)
  runner=patch(runner,'const bytesUsed=4*muscleBlock*tickets.length','const bytesUsed=size')
  runner=patch(runner,'if(bytes.toBase64)return bytes.toBase64()','return bytes.slice()')
  return {files,runner,version,probe:digest(runner+shader)}
}
async function capture(token){
  const status=document.querySelector('output')
  const post=async(path,body)=>{
    const r=await fetch(path,{method:'POST',headers:{'X-Study':token},body})
    if(!r.ok)throw Error('Rejected '+path)
    return r
  }
  let device
  try{
    const {actors,tickets,batches,blocks,capacity}=await (await post('/plan')).json()
    device=await recordingDevice({actor:actors[0],tickets,capacity,hardware:true})
    await post('/adapter',device.adapter.name)
    const bar=document.querySelector('progress')
    bar.max=blocks*batches.length
    for(const [n,lanes] of batches.entries()){
      device.reset({actor:actors[n],tickets})
      for(let b=0;b<blocks;b++){
        lanes.forEach((goals,i)=>{
          const target=tickets[i].goals
          for(const key of Object.keys(target))delete target[key]
          if(goals.step?b>=10:b>=20&&b<60)Object.assign(target,goals)
        })
        const bytes=await device.step({modes:lanes.map(()=>'balance'),pushes:lanes.map(()=>[0,0])})
        await post('/block/'+n+'/'+b,bytes)
        bar.value=n*blocks+b+1
        status.textContent=device.adapter.name+' · set '+(n+1)+' of '+batches.length+' · '+(b+1)+' / '+blocks
      }
    }
    status.textContent='Complete. You can close this tab.'
  }catch(e){
    status.textContent=e.message
    await post('/error',String(e.stack||e)).catch(()=>{})
  }finally{device?.close()}
}
function serve(dir,port,twin){
  checkDirectPolicy()
  const names=twin?['twin']:recipes
  const actors=names.map(policy),{files,runner,version,probe}=labSources()
  const plan={tickets:Array.from({length:capacity},()=>({...quiet()[0],goals:{}})),interval,recipes:names,blocks,capacity,batches:twin?[batches[1]]:batches}
  serveAudit({dir,port,actors,plan,capture,files,runner,version,probe,sizeAt:()=>words})
}
if(import.meta.main)serve(process.argv[2],process.argv[3]??'8155',process.argv[4]==='twin')
