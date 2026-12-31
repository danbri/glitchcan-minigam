// node scripts/ana-stability-ppo.mjs [--recover [--rise-only | --transfer-only]] OUT MINUTES SEED [checkpoint.json]
// All live decisions and integration run on the regular WebGPU actor.
// The host records candidates. Only the publication job updates master.
import { chromium } from 'playwright'
import { readFileSync, mkdirSync, writeFileSync, renameSync, appendFileSync } from 'node:fs'
import { effectors, locomotionOutputs } from '../src/engine/ana/ctrnn-gpu.js'
import { trainingContacts } from './ana-stability.mjs'
import { initial, fixedParameters, validate, traceBrain, traceMotor } from './ana-ctrnn.mjs'
import { improvement } from './ana-weight-update.mjs'
import { checkPolicy } from './ana-check-policy.mjs'
const recovery=process.argv.includes('--recover')
const restricted=process.argv.slice(2).filter(x=>x==='--transfer-only'||x==='--rise-only')
if(restricted.length&&(!recovery||restricted.length>1))throw Error('Choose one restriction with --recover')
const frozenOutputs=restricted.length?(restricted[0]==='--rise-only'?locomotionOutputs:effectors.length):0
const [out,minutes='30',seed='1',resume]=process.argv.slice(2).filter(x=>x!=='--ctrnn'&&x!=='--recover'&&!restricted.includes(x))
if(!out || !(+minutes>0 && +minutes<=120) || !Number.isSafeInteger(+seed))throw Error('Expected OUT MINUTES SEED')
checkPolicy()
mkdirSync(out,{recursive:true})
const model=validate(resume?JSON.parse(readFileSync(resume)):initial())
// Preserve the starting counters even if the deadline interrupts a pair.
const origin={frozenOutputs,seed:+seed,updates:model.updates,samples:model.samples,resume:resume??null}
if(frozenOutputs)origin.fixedActor=model.actor.slice(0,fixedParameters(frozenOutputs))
writeFileSync(out+'/origin.json',JSON.stringify(origin)+'\n')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage()
  page.on('console',m=>console.log(m.text().slice(0,400)))
  const quick = process.env.ANA_FIRST_GAIN==='1'
  if(quick && (!recovery || frozenOutputs || resume))throw Error('Use the shared current actor for publication')
  let reference, candidate
  await page.exposeFunction('record',({snapshot,...log})=>{
    if(log.stage==='reference')reference=log
    if(log.stage==='candidate')candidate=log
    if(snapshot){
      const name=out+'/candidate.json'
      writeFileSync(name+'.new',JSON.stringify(snapshot)+'\n')
      renameSync(name+'.new',name)
      if(log.stage==='paired'){
        writeFileSync(out+'/paired-'+log.id+'.json',JSON.stringify(snapshot)+'\n')
        if(!log.failures.length)writeFileSync(out+'/screened-'+log.id+'.json',JSON.stringify(snapshot)+'\n')
      }
    }
    appendFileSync(out+'/episodes.jsonl',JSON.stringify(log)+'\n')
    console.log(JSON.stringify(log))
    if(quick && log.stage==='paired'){
      const pair={base:initial().actor,snapshot,reference,candidate}
      if(improvement(pair)){
        writeFileSync(out+'/improvement.json',JSON.stringify(pair)+'\n',{flag:'wx'})
        return true
      }
    }
    return false
  })
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),name=u.pathname.slice(1).replace(/^src\/engine\/ana\//,'')
    if(u.origin!=='https://ana.test')return r.abort()
    if(!name)return r.fulfill({body:'<!doctype html>',contentType:'text/html'})
    if(['ana-stability.mjs','ana-ctrnn.mjs','ana-ctrnn-rollout.mjs'].includes(name))return r.fulfill({body:readFileSync(new URL(name,import.meta.url)),contentType:'text/javascript'})
    if(!/^[a-z-]+\.(js|wasm|json)$/.test(name))return r.abort()
    const file=new URL('../src/engine/ana/'+name,import.meta.url)
    const contentType=name.endsWith('.js')?'text/javascript':name.endsWith('.json')?'application/json':'application/wasm'
    const patch={'motor-gpu.js':traceMotor,'ctrnn-gpu.js':traceBrain,'contacts-gpu.js':trainingContacts}[name]
    return r.fulfill({body:patch?patch(readFileSync(file,'utf8')):readFileSync(file),contentType})
  })
  await page.goto('https://ana.test/')
  await page.evaluate(async ({model,seed,minutes,recovery,frozenOutputs})=>{
    const module=await WebAssembly.compileStreaming(fetch('./controller.wasm'))
    const adapter=await navigator.gpu.requestAdapter()
    if(!adapter)throw Error('WebGPU unavailable')
    const device=await adapter.requestDevice(), errors=[]
    device.onuncapturederror=e=>errors.push(e.error.message)
    const {run}=await import('./ana-ctrnn-rollout.mjs')
    await run({device,module,model,minutes,seed,errors,recovery,frozenOutputs})
    device.destroy()
  },{model,recovery,frozenOutputs,seed:+seed,minutes:+minutes})
}finally{await browser.close()}
