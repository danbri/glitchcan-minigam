// Offline paired experiment. No optimizer, new checkpoint or deployed control path.
// Preserve all muscle dynamics, passive tissues and contacts in each condition.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { practicePage,traceMotor } from './ana-practice-page.mjs'
import { measureWGSL,measures,physicalRow,traceImpulse,evaluateMotion,balanceQuality } from './ana-recovery.mjs'
import { interval } from './ana-stability.mjs'
import { muscleCount as M,solverHz,fibres } from '../src/engine/ana/anatomy-gpu.js'
import { muscleKind } from '../src/engine/ana/ctrnn-gpu.js'
import { checkDirectPolicy } from './ana-check-policy.mjs'

const folder='../ana-preview/holosuite/weights/'
const {latest,rounds}=JSON.parse(readFileSync(folder+'index.json'))
const round=Number(process.argv[2]??latest)
assert.ok(rounds[round],'Choose a listed Holosuite policy')
const data=readFileSync(folder+round+'.bin')
assert.equal(createHash('sha256').update(data).digest('hex'),rounds[round])
let policy={kind:muscleKind,weights:Array.from(new Float32Array(data.buffer,data.byteOffset,data.length/4))}
let candidate
const sweep=process.argv.includes('--strength')
if(process.argv[3]&&process.argv[3]!=='--strength'){
  const {materialize}=await import('./ana-feedback-evaluate.mjs')
  const recipe=JSON.parse(readFileSync(process.argv[3]))
  assert.equal(recipe.round,round)
  assert.equal(createHash('sha256').update(JSON.stringify(policy)).digest('hex'),recipe.source)
  policy=materialize(recipe)
  candidate=recipe.actor
}
checkDirectPolicy()
const strengths=sweep?[100,110,130,150,175,200]:null
const directions=sweep?Object.fromEntries(strengths.map(x=>['gain-'+x,[0,0]])):
  {quiet:[0,0],forward:[5,0],backward:[-5,0],right:[0,5],left:[0,-5]}
const modes=sweep?['live','replay']:['live','replay','held']
const onset=sweep?0:2*interval,end=sweep?0:onset+interval,ticks=2*solverHz+1
const stride=2+2*M+measures.length
// The first lane records an undisturbed reference trajectory. Only subsequent
// dispatches can read it. Hold the excitation present just before the shove,
// or replay every reference command, including its timing. Measure the actual
// pre-action activation and balance state, as in the training recorder.
function instrument(source){
  const anchor='   state[adjust+i]=u;'
  assert.equal(source.split(anchor).length,2)
  return source.replace('fn motorNode(i:u32)->f32{',`
@group(0) @binding(6) var<storage,read_write> tape:array<f32>;
fn motorNode(i:u32)->f32{`).replace(anchor,`
   let t=u32(x(3));
   let trial=row+u32(tape[0]);
   let at=1u+(trial*${ticks}u+t)*${stride}u;
   if(i==0u){
     tape[at]=x(3);
     tape[at+${stride-1}u]=x(7);
     ${measureWGSL(1+2*M)}
   }
   if(trial>=${Object.keys(directions).length}u && t>=${onset}u){
     let reference=select(t,${Math.max(0,onset-1)}u,trial>=${2*Object.keys(directions).length}u);
     u=tape[2u+reference*${stride}u+i];
   }
   tape[at+1u+i]=u;
   tape[at+1u+${M}u+i]=x(${fibres}u+5u*i);
${anchor}`)
}

const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']})
let tape
try{
  const page=await browser.newPage()
  await practicePage(page)
  for(const [file,patch] of Object.entries({'motor-gpu.js':traceMotor,'ctrnn-gpu.js':instrument,'anatomy-gpu.js':traceImpulse})){
    const body=patch(readFileSync('src/engine/ana/'+file,'utf8'))
    await page.route('https://ana.test/src/engine/ana/'+file,r=>r.fulfill({body,contentType:'text/javascript'}))
  }
  const encoded=await page.evaluate(async ({policy,pushes,onset,ticks,stride,interval,strengths,passes})=>{
    const {motorBatch,studioActor}=await import('./src/engine/ana/motor-gpu.js')
    const module=await WebAssembly.compileStreaming(fetch('./controller.wasm'))
    const device=await (await navigator.gpu.requestAdapter()).requestDevice()
    const errors=[]
    device.onuncapturederror=e=>errors.push(e.error.message)
    const U=GPUBufferUsage,n=pushes.length,size=4*(1+passes*n*ticks*stride)
    const practice=device.createBuffer({size,usage:U.STORAGE|U.COPY_SRC|U.COPY_DST})
    const read=device.createBuffer({size,usage:U.MAP_READ|U.COPY_DST})
    const batch=await motorBatch(device,n,{weights:policy,practice})
    for(let mode=0;mode<passes;mode++){
      device.queue.writeBuffer(practice,0,new Float32Array([mode*n]))
      const actors=pushes.map((_,i)=>{
        const w=new WebAssembly.Instance(module,{}).exports
        w.ana_who(0)
        w.ana_body(2)
        if(!w.gpu_stand(strengths?strengths[i]/100:1,0,0))throw Error('Bad seed')
        return studioActor(w,'balance')
      })
      for(let t=0;t<ticks;t+=interval){
        if(t===onset)for(const [i,[x,z]] of pushes.entries())if(x||z)actors[i].runtime.ana_push(x,z)
        await batch.step(actors,Math.min(interval,ticks-t))
        if(errors.length)throw Error(errors.join('\n'))
      }
      for(const actor of actors)batch.release(actor.runtime)
    }
    const copy=device.createCommandEncoder()
    copy.copyBufferToBuffer(practice,0,read,0,size)
    device.queue.submit([copy.finish()])
    await read.mapAsync(GPUMapMode.READ)
    const text=new Uint8Array(read.getMappedRange()).toBase64()
    read.unmap()
    batch.close()
    device.destroy()
    return text
  },{policy,pushes:Object.values(directions),onset,ticks,stride,interval,strengths,passes:modes.length})
  const bytes=Buffer.from(encoded,'base64')
  tape=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)
}finally{await browser.close()}

const names=Object.keys(directions)
const trials=[]
for(const mode of modes)for(const name of names){
  const index=trials.length,impulse=Math.hypot(...directions[name])
  const strengthPercent=strengths?.[names.indexOf(name)]??100
  const path=Array.from({length:ticks},(_,tick)=>{
    const at=1+(index*ticks+tick)*stride
    assert.equal(tape[at],tick)
    assert.equal(tape[at+stride-1],Math.fround(strengthPercent/100))
    const command=tape.slice(at+1,at+1+M),local=new Float32Array(M*4)
    for(let i=0;i<M;i++)local[i*4]=tape[at+1+M+i]
    const physics=physicalRow(tape,at+1+2*M)
    const expected=tick>=onset&&tick<end?impulse/interval:0
    assert.ok(Math.abs(physics.external-expected)<1e-5,'Wrong impulse at '+tick)
    if(index){
      const ref=trials[0].path[tick]
      if(tick<onset||(!impulse&&mode==='replay'&&strengthPercent===100)){
        assert.deepEqual(physics,ref.physics)
      }
      if(tick<onset||(!impulse&&mode==='replay'))assert.deepEqual(local,ref.local)
      if(tick<onset||mode!=='live')
        assert.deepEqual(command,mode==='held'&&tick>=onset?trials[0].path[onset-1].command:ref.command)
    }
    return {body:index,tick,seconds:1/solverHz,live:true,physics,command,local}
  })
  // Rebase after the entire impulse ends. A hold from before the push
  // cannot count towards recovery, even in the undisturbed controls.
  const after=path.slice(end).map((s,tick)=>({...s,tick}))
  const {report}=evaluateMotion(after,'balance')
  const quality=after.slice(1).reduce((sum,s)=>sum+balanceQuality(s.physics),0)/(after.length-1)
  trials.push({path})
  console.log(JSON.stringify({round,candidate,mode,name,...(sweep?{strengthPercent}:{}),impulse,quality,hold:report.longest.stand,
    standing:report.standing,grounded:report.groundedAt===null?null:report.groundedAt+end/solverHz,
    effort:report.activationIntegral,hip:after.at(-1).physics.hip,speed:after.at(-1).physics.speed}))
}
