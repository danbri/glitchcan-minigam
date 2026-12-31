// Local files only. Evaluation and PPO exercise the same GPU buffer layout.
import { readFileSync } from 'node:fs'
import { trainingContacts } from './ana-stability.mjs'
import { traceBrain, traceMotor } from './ana-ctrnn.mjs'

export async function practicePage(page,{measure=false}={}){
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),name=u.pathname.slice(1).replace(/^src\/engine\/ana\//,'')
    if(u.origin!=='https://ana.test')return r.abort()
    if(!name)return r.fulfill({body:'<!doctype html>',contentType:'text/html'})
    if(['ana-cohort.mjs','ana-stability.mjs','ana-ctrnn.mjs','ana-ctrnn-rollout.mjs'].includes(name))return r.fulfill({body:readFileSync(new URL(name,import.meta.url)),contentType:'text/javascript'})
    if(!/^[a-z-]+\.(js|wasm|json)$/.test(name))return r.abort()
    const file=new URL('../src/engine/ana/'+name,import.meta.url)
    const contentType=name.endsWith('.js')?'text/javascript':name.endsWith('.json')?'application/json':'application/wasm'
    const patch={'motor-gpu.js':traceMotor,'ctrnn-gpu.js':traceBrain,'contacts-gpu.js':trainingContacts}[name]
    let body=patch?patch(readFileSync(file,'utf8')):readFileSync(file)
    if(measure&&name==='motor-gpu.js')body=body.replace('neuralPeak:result[slip+4],',
      'neuralPeak:result[slip+4], drives:result.slice(at,at+count),')
    return r.fulfill({body,contentType})
  })
  await page.goto('https://ana.test/')
}
