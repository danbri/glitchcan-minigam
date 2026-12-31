// Local files only. Evaluation and PPO exercise the same GPU buffer layout.
import { readFileSync } from 'node:fs'
import { traceImpulse } from './ana-recovery.mjs'
import { traceMuscles } from './ana-muscle-ppo.mjs'
import { trainingContacts } from './ana-stability.mjs'
import { traceBrain, traceMotor } from './ana-ctrnn.mjs'

export async function practicePage(page,{training=true}={}){
  const patches=training==='muscles'
    ? {'motor-gpu.js':traceMotor,'ctrnn-gpu.js':traceMuscles,'anatomy-gpu.js':traceImpulse}
    : training && {'motor-gpu.js':traceMotor,'ctrnn-gpu.js':traceBrain,'contacts-gpu.js':trainingContacts}
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),name=u.pathname.slice(1).replace(/^src\/engine\/ana\//,'')
    if(u.origin!=='https://ana.test')return r.abort()
    if(!name)return r.fulfill({body:'<!doctype html>',contentType:'text/html'})
    if(['ana-recovery.mjs','ana-muscle-ppo.mjs','ana-muscle-replay.mjs','ana-cohort.mjs','ana-stability.mjs','ana-ctrnn.mjs','ana-ctrnn-rollout.mjs'].includes(name))return r.fulfill({body:readFileSync(new URL(name,import.meta.url)),contentType:'text/javascript'})
    if(!/^[a-z-]+\.(js|wasm|json)$/.test(name))return r.abort()
    const file=new URL('../src/engine/ana/'+name,import.meta.url)
    const contentType=name.endsWith('.js')?'text/javascript':name.endsWith('.json')?'application/json':'application/wasm'
    const patch=patches&&patches[name]
    const body=patch?patch(readFileSync(file,'utf8')):readFileSync(file)
    return r.fulfill({body,contentType})
  })
  await page.goto('https://ana.test/')
}
