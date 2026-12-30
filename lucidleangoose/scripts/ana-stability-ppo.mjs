// node scripts/ana-stability-ppo.mjs [--ctrnn] OUT MINUTES SEED [checkpoint.json]
// All live decisions and integration run on the regular WebGPU actor.
// Host code optimises batches and records candidates. Never auto-install.
import { chromium } from 'playwright'
import { readFileSync, mkdirSync, writeFileSync, renameSync, appendFileSync } from 'node:fs'
import { trainingMotor, trainingContacts, fresh, weights, inputs } from './ana-stability.mjs'
import { initial, validate, traceBrain, traceMotor } from './ana-ctrnn.mjs'
const recurrent=process.argv.includes('--ctrnn')
const [out,minutes='30',seed='1',resume]=process.argv.slice(2).filter(x=>x!=='--ctrnn')
if(!out || !(+minutes>0 && +minutes<=120) || !Number.isSafeInteger(+seed))throw Error('Expected OUT MINUTES SEED')
mkdirSync(out,{recursive:true})
const model=resume?JSON.parse(readFileSync(resume)):recurrent?initial():fresh()
if(recurrent)validate(model)
else if(model.actor.length!==weights || model.critic.length!==inputs ||
   ![...model.actor,...model.critic].every(Number.isFinite))throw Error('Invalid checkpoint')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage()
  page.on('console',m=>console.log(m.text().slice(0,400)))
  await page.exposeFunction('record',({snapshot,...log})=>{
    if(snapshot){
      const name=out+'/candidate.json'
      writeFileSync(name+'.new',JSON.stringify(snapshot)+'\n')
      renameSync(name+'.new',name)
      if(log.stage==='paired'){
        writeFileSync(out+'/paired-'+log.id+'.json',JSON.stringify(snapshot)+'\n')
        if(recurrent && !log.failures.length)writeFileSync(out+'/screened-'+log.id+'.json',JSON.stringify(snapshot)+'\n')
      }
    }
    appendFileSync(out+'/episodes.jsonl',JSON.stringify(log)+'\n')
    console.log(JSON.stringify(log))
  })
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),name=u.pathname.slice(1).replace(/^src\/engine\/ana\//,'')
    if(u.origin!=='https://ana.test')return r.abort()
    if(!name)return r.fulfill({body:'<!doctype html>',contentType:'text/html'})
    if(['ana-stability.mjs','ana-ctrnn.mjs','ana-ctrnn-rollout.mjs'].includes(name))return r.fulfill({body:readFileSync(new URL(name,import.meta.url)),contentType:'text/javascript'})
    if(!/^[a-z-]+\.(js|wasm|json)$/.test(name))return r.abort()
    const file=new URL('../src/engine/ana/'+name,import.meta.url)
    const contentType=name.endsWith('.js')?'text/javascript':name.endsWith('.json')?'application/json':'application/wasm'
    const patch={'motor-gpu.js':recurrent?traceMotor:trainingMotor,'ctrnn-gpu.js':recurrent?traceBrain:null,'contacts-gpu.js':trainingContacts}[name]
    return r.fulfill({body:patch?patch(readFileSync(file,'utf8')):readFileSync(file),contentType})
  })
  await page.goto('https://ana.test/')
  await page.evaluate(async ({model,seed,minutes,recurrent})=>{
    const module=await WebAssembly.compileStreaming(fetch('./controller.wasm'))
    const adapter=await navigator.gpu.requestAdapter()
    if(!adapter)throw Error('WebGPU unavailable')
    const device=await adapter.requestDevice(), errors=[]
    device.onuncapturederror=e=>errors.push(e.error.message)
    if(recurrent){
      const {run}=await import('./ana-ctrnn-rollout.mjs')
      await run({device,module,model,minutes,seed,errors})
      device.destroy()
      return
    }
    const {motorBatch,studioActor}=await import('./motor-gpu.js')
    const {actions,inputs,weights,row,interval,random,normal,sigma,update,screen}=await import('./ana-stability.mjs')
    const count=3,U=GPUBufferUsage,size=4*(weights+count*row)
    const practice=device.createBuffer({size,usage:U.STORAGE|U.COPY_SRC|U.COPY_DST})
    const dst=device.createBuffer({size,usage:U.MAP_READ|U.COPY_DST})
    const batch=await motorBatch(device,count,{practice})
    const noise=random(seed), deadline=performance.now()+minutes*60000
    const limit=90
    const entry=model.updates
    console.log('Ready '+adapter.info.architecture+' seed '+seed)
    const pair={}
    async function episode(id,stage){
      const train=stage==='train', rng=random(seed+7919*id+(train?0:1000000))
      const push=[[0,0],[(rng()-.5)*24,(rng()<.5?1:-1)*(13+rng()*12)],[-96-rng()*14,(rng()-.5)*6]]
      const actors=push.map((_,i)=>{
        const runtime=new WebAssembly.Instance(module,{}).exports
        runtime.ana_who(0)
        runtime.ana_body(2)
        if(!runtime.gpu_stand(1,0,0))throw Error('No body')
        return studioActor(runtime,i===2?'rise':'balance')
      })
      const stats=actors.map(()=>({reward:0,stable:0,streak:0,longest:0,down:0,rising:0,grounded:false,stoodAfterFall:false,maxRise:0,headN:0,speed:0}))
      let paths=actors.map(()=>[]),steps=0
      for(let t=0;t<limit;t++){
        if(t*interval===144)for(const i of [1,2])actors[i].runtime.ana_push(...push[i])
        const block=new Float32Array(size/4)
        if(stage!=='reference')block.set(model.actor)
        const perturb=actors.map((_,i)=>{
          const eps=Array.from({length:actions},()=>train?normal(noise)*sigma:0)
          block.set(eps,weights+i*row+inputs)
          return eps
        })
        device.queue.writeBuffer(practice,0,block)
        for(let i=0;i<interval;i+=8){
          const status=await batch.step(actors,8)
          if(status.some(s=>s.palms.some(p=>!(p.kg>0))))throw Error('Missing palm mass in practice')
        }
        const head=actors.map(({runtime:w})=>{
          const mailbox=w.gpu_mailbox()
          return new Float32Array(w.memory.buffer,mailbox,4096)[4095]
        })
        const enc=device.createCommandEncoder()
        enc.copyBufferToBuffer(practice,0,dst,0,size)
        device.queue.submit([enc.finish()])
        await dst.mapAsync(GPUMapMode.READ)
        const data=new Float32Array(dst.getMappedRange().slice())
        dst.unmap()
        if(errors.length || !data.every(Number.isFinite))throw Error(errors.join(' / ')||'Nonfinite rollout')
        steps++
        for(let i=0;i<count;i++){
          const a=weights+i*row, s=stats[i]
          const [h,hip,up,offset,speed,feet,other,steady,rising,down,gate,spin,tick]=data.slice(a+50,a+63)
          if(tick!==steps*interval-1)throw Error('Stale step '+tick)
          const obs=[...data.slice(a,a+inputs)],action=[...data.slice(a+inputs,a+inputs+actions)]
          const next=[...data.slice(a+32,a+32+inputs)]
          const support=Math.min(1,feet/.16)*Math.max(0,1-offset/.45)
          const effort=action.reduce((n,v)=>n+Math.tanh(v)**2,0)*data[a+63]**2
          const reward=.35*Math.min(1,h)+.3*Math.min(1,hip)+.35*up+.4*support+.8*steady
            -.3*Math.min(speed,2)-.06*Math.min(spin,6)-.15*Math.min(other,3)-.01*effort
            -.003*head[i]-.3*down
          paths[i].push({obs,action,next,noise:perturb[i],reward,active:data[a+63]>0,terminal:steps===limit})
          s.reward+=reward;s.stable+=steady;s.down+=down;s.rising+=rising;s.speed+=speed
          s.streak=steady?s.streak+1:0
          s.longest=Math.max(s.longest,s.streak)
          // A stumble caught on the feet is not a floor recovery.
          if(down && hip<.4 && other>.1)s.grounded=true
          if(s.grounded && s.streak>=10)s.stoodAfterFall=true
          if(s.rising)s.maxRise=Math.max(s.maxRise,hip)
          s.headN=Math.max(s.headN,head[i])
        }
        if(train && (steps%15===0 || steps===limit)){
          update(model,paths)
          paths=actors.map(()=>[])
          await window.record({id,stage,steps,seed,updates:model.updates,samples:model.samples,stats,snapshot:model})
        }
        if(performance.now()>deadline && model.updates>entry)break
      }
      if(!train){
        pair[stage]=stats
        await window.record({id,stage,steps,seed,updates:model.updates,stats,push,headHz:240,palmInertia:true})
      }
      for(const a of actors)batch.release(a.runtime)
      return steps===limit
    }
    for(let epoch=0;performance.now()<deadline || model.updates===entry;epoch++){
      if(!await episode(epoch,'train'))break
      if(performance.now()>=deadline || !await episode(epoch,'reference'))break
      if(performance.now()>=deadline || !await episode(epoch,'candidate'))break
      await window.record({id:epoch,stage:'paired',seed,updates:model.updates,failures:screen(pair.reference,pair.candidate),snapshot:model})
    }
    batch.close();dst.destroy();practice.destroy();device.destroy()
  },{model,recurrent,seed:+seed,minutes:+minutes})
}finally{await browser.close()}
