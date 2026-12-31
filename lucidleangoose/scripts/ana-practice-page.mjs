// Local files only. Evaluation and PPO exercise the same GPU buffer layout.
import { readFileSync } from 'node:fs'
import { traceImpulse } from './ana-recovery.mjs'
import { traceMuscles } from './ana-muscle-ppo.mjs'
function replace(source,from,to){
  if(source.split(from).length!==2)throw Error('Check practice interface '+from)
  return source.replace(from,()=>to)
}
export function traceMotor(source){
  source=replace(source,'audit = false, contactRows = 32','practice, audit = false, contactRows = 32')
  source=replace(source,'[input,history,output,display,scene,neural]', '[input,history,output,display,scene,neural,practice]')
  // Body parameters are immutable for the lifetime of the trajectory.
  // A peer accepting a bookmark also takes the saved physical model.
  source=replace(source,'begun.push({w,mailbox,start,event})',`
          if(first)state.condition=a.condition
          if(state.condition!==a.condition)throw Error('Mismatched physical condition')
          if(state.condition){
            const {spec,terrain:floor}=state.condition
            event[0]=spec.strength
            event.set(floor,5)
          }
          begun.push({w,mailbox,start,event})`)
  source=replace(source,'device.queue.writeBuffer(models, slot*modelWords*4, w.memory.buffer, model, modelWords*4)',`
            if(state.condition){
              state.length=state.condition.physical[0]
              device.queue.writeBuffer(models,slot*modelWords*4,state.condition.physical)
            }else device.queue.writeBuffer(models,slot*modelWords*4,w.memory.buffer,model,modelWords*4)`)
  return source
}

export async function practicePage(page,{training=false}={}){
  if(training && training!=='muscles')throw Error('Only direct muscle recordings are supported')
  const patches=training && {'motor-gpu.js':traceMotor,'ctrnn-gpu.js':traceMuscles,'anatomy-gpu.js':traceImpulse}
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),name=u.pathname.slice(1).replace(/^src\/engine\/ana\//,'')
    if(u.origin!=='https://ana.test')return r.abort()
    if(!name)return r.fulfill({body:'<!doctype html>',contentType:'text/html'})
    if(['ana-recovery.mjs','ana-muscle-ppo.mjs','ana-muscle-replay.mjs','ana-cohort.mjs','ana-stability.mjs'].includes(name))return r.fulfill({body:readFileSync(new URL(name,import.meta.url)),contentType:'text/javascript'})
    if(!/^[a-z-]+\.(js|wasm|json)$/.test(name))return r.abort()
    const file=new URL('../src/engine/ana/'+name,import.meta.url)
    const contentType=name.endsWith('.js')?'text/javascript':name.endsWith('.json')?'application/json':'application/wasm'
    const patch=patches&&patches[name]
    const body=patch?patch(readFileSync(file,'utf8')):readFileSync(file)
    return r.fulfill({body,contentType})
  })
  await page.goto('https://ana.test/')
}
