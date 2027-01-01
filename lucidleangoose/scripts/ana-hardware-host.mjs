// Local, bounded WebGPU recording service for host Chrome (including ChromeOS).
// Only local files can request jobs. No browser debugging or model updates.
import { createServer } from 'node:http'
import { createHash, randomBytes } from 'node:crypto'
import { readFileSync, writeFileSync, existsSync, renameSync, mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { traceMotor } from './ana-practice-page.mjs'
import { traceImpulse } from './ana-recovery.mjs'
import { muscleBlock, traceMuscles } from './ana-muscle-ppo.mjs'
import { checkDirectPolicy } from './ana-check-policy.mjs'
import { checkedMuscles } from '../src/engine/ana/ctrnn-gpu.js'
import { recordingDevice } from './ana-recording-device.mjs'

export const digest=x=>createHash('sha256').update(x).digest('hex')
export function sources(passive=false){
  const files=new Map()
  const patches={'motor-gpu.js':traceMotor,'ctrnn-gpu.js':traceMuscles,'anatomy-gpu.js':traceImpulse}
  const add=(url,path,patch)=>{
    const b=readFileSync(new URL(path,import.meta.url))
    files.set(url,patch?Buffer.from(patch(b.toString())):b)
  }
  for(const name of ['ana-cohort','ana-stability','ana-recovery','ana-muscle-ppo','ana-muscle-replay'])
    add('/'+name+'.mjs','./'+name+'.mjs')
  for(const name of ['controller.wasm','hand-table.json','palm-modes.json','thigh-modes.json',
    'muscle-policy.json','motor-gpu.js','anatomy-gpu.js','ctrnn-gpu.js','hand-gpu.js','mechanics-gpu.js',
    'contacts-gpu.js','hip-wrap.js','retina-gpu.js','stance-feedback.js']){
    const path='src/engine/ana/'+name
    add(name==='controller.wasm'?'/'+name:'/'+path,'../'+path,patches[name])
  }
  let recorder=recordingDevice.toString()
  if(passive){
    add('/ana-passive.mjs','./ana-passive.mjs')
    const anchor="import('./ana-cohort.mjs')"
    if(recorder.split(anchor).length!==2)throw Error('Check recording device body factory')
    recorder=recorder.replace(anchor,"import('./ana-passive.mjs')")
  }
  const version=digest([recorder,...Array.from(files,([key,b])=>key+digest(b))].join('\n'))
  return {files,version,recorder}
}

async function capture(token){
  const state=document.querySelector('output')
  const info=document.querySelector('pre')
  const bar=document.querySelector('progress')
  let lock
  const wake=async()=>{
    if(!document.hidden&&!lock){
      try{
        lock=await navigator.wakeLock?.request('screen')
        lock?.addEventListener('release',()=>{lock=null})
      }catch{} // The OS can decline while on battery.
    }
  }
  document.addEventListener('visibilitychange',wake)
  await wake()
  const post=async(path,body)=>{
    const r=await fetch(path,{method:'POST',headers:{'X-Recording':token},body})
    if(!r.ok)throw Error(path+' failed '+r.status)
    return r.json()
  }
  let device
  try{
    while(true){
      const plan=await post('/next')
      if(plan.status)info.textContent=plan.status
      if(plan.stop)break
      if(!plan.id){await new Promise(resolve=>setTimeout(resolve,1200));continue}
      state.textContent='Preparing '+plan.label
      bar.max=plan.blocks
      bar.value=0
      device??=await recordingDevice({...plan,hardware:true,capacity:6})
      device.reset(plan)
      for(let i=0;i<plan.blocks;i++){
        const pushes=plan.tickets.map(t=>i===t.shove?.block?t.shove.impulse:[0,0])
        const b64=await device.step({modes:plan.tickets.map(()=>'balance'),pushes})
        const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(b64):Uint8Array.from(atob(b64),c=>c.charCodeAt(0))
        await post('/record/'+plan.id+'/'+i,bytes)
        bar.value=i+1
        state.textContent=plan.label+' · '+device.adapter.name+' · '+plan.tickets.length+' bodies · block '+(i+1)+' / '+plan.blocks
        document.title='Ana · '+plan.label+' · '+(i+1)+'/'+plan.blocks
      }
      await post('/done/'+plan.id,JSON.stringify(device.adapter))
      state.textContent=plan.label+' recorded · waiting for next comparison'
      sessionStorage.removeItem('retries')
    }
    state.textContent=document.title='Ana · finished'
  }catch(e){
    document.title='Ana · recorder stopped'
    state.textContent=e.message
    const retries=Number(sessionStorage.getItem('retries')||0)
    if(retries<3&&/device lost|mapAsync|network|fetch|destroyed/i.test(e.message)){
      sessionStorage.setItem('retries',String(retries+1))
      setTimeout(()=>location.reload(),30000)
    }
    await post('/error',String(e.stack||e)).catch(()=>{})
  }finally{
    document.removeEventListener('visibilitychange',wake)
    await lock?.release()
    device?.close()
  }
}

if(import.meta.main){
  checkDirectPolicy()
  const [, ,dir,port='8124',hours='7']=process.argv
  if(!dir||!/^\d{4,5}$/.test(port)||!(+hours>0&&+hours<=10))throw Error('Expected directory [port] [hours]')
  mkdirSync(dir,{recursive:true})
  const {files,version,recorder}=sources(process.argv.includes('--passive'))
  const secret=randomBytes(24).toString('hex')
  const origin='http://localhost:'+port
  const path=name=>join(dir,name)
  const html=`<!doctype html><meta charset="utf-8"><title>Ana · WebGPU recorder</title>
    <style>body{background:#0b1521;color:#e1eaf4;font:16px/1.6 system-ui;max-width:46em;margin:10vh auto;padding:0 5vw}
    progress{display:block;width:100%;accent-color:#4ae5c0}output{color:#4ae5c0}pre{white-space:pre-wrap}</style>
    <h2>Ana · Local WebGPU recording</h2>
    <output>Waiting for a trial…</output><progress></progress><pre></pre>
    <small>Keep this tab open during practice. Closing it disconnects the recorder.</small>
    <script type="module">`+
    recorder+'\n('+capture.toString()+')('+JSON.stringify(secret)+')</script>'
  const status=()=>existsSync(path('progress.txt'))?readFileSync(path('progress.txt'),'utf8').slice(0,1600):''
  let active
  const server=createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Frame-Options','DENY')
    const reject=()=>{res.writeHead(403);res.end()}
    const reply=data=>res.end(JSON.stringify(data))
    try{
      if(req.headers.host!=='localhost:'+port)return reject()
      const url=req.url
      if(req.method==='GET'){
        if(url==='/'){res.setHeader('Content-Type','text/html');return res.end(html)}
        if(!files.has(url))return reject()
        res.setHeader('Content-Type',url.endsWith('wasm')?'application/wasm':url.endsWith('json')?'application/json':'text/javascript')
        return res.end(files.get(url))
      }
      if(req.method!=='POST'||req.headers.origin!==origin||req.headers['x-recording']!==secret)return reject()
      if(url==='/next'){
        if(active&&Date.now()-active.last<120000)return reply({})
        if(existsSync(path('STOP'))){reply({stop:true,status:status()});server.close();return}
        const job=readdirSync(dir).sort().find(name=>/^[a-f0-9]{64}\.job$/.test(name)&&!existsSync(path(name.slice(0,64)+'.json')))
        if(!job)return reply({status:status()})
        const b=readFileSync(path(job)),plan=JSON.parse(b),id=digest(b)
        if(job!==id+'.job'||plan.version!==version||!Number.isInteger(plan.blocks)||plan.blocks<1||
            plan.blocks>32||plan.tickets.length<1||plan.tickets.length>6)throw Error('Invalid recording request')
        checkedMuscles(plan.actor)
        active={id,plan,index:0,last:Date.now(),start:Date.now()}
        console.log(new Date().toISOString(),plan.label,id.slice(0,10))
        return reply({...plan,id,status:status()})
      }
      const parts=[]
      let size=0
      for await(const chunk of req){
        size+=chunk.length
        if(size>4*6*muscleBlock)return reject()
        parts.push(chunk)
      }
      const bytes=Buffer.concat(parts)
      if(url==='/error'){
        console.error(new Date().toISOString(),bytes.toString().slice(0,800))
        active=null
        return reply({})
      }
      if(!active)return reject()
      const {id,index,plan}=active
      if(url==='/record/'+id+'/'+index&&index<plan.blocks&&size===4*muscleBlock*plan.tickets.length){
        writeFileSync(path(id+'.partial'),bytes,{flag:index?'a':'w'})
        active.index++
        active.last=Date.now()
      }else if(url==='/done/'+id&&index===plan.blocks){
        const adapter=JSON.parse(bytes),ms=Date.now()-active.start
        renameSync(path(id+'.partial'),path(id+'.bin'))
        writeFileSync(path(id+'.tmp'),JSON.stringify({id,version,adapter,ms,sha:digest(readFileSync(path(id+'.bin')))}))
        renameSync(path(id+'.tmp'),path(id+'.json'))
        console.log('done',plan.label,adapter.name,ms)
        active=null
      }else return reject()
      reply({})
    }catch(e){console.error(e);reject()}
  })
  server.listen(+port,'127.0.0.1',()=>console.log(origin,version))
  setTimeout(()=>server.close(),+hours*3600000).unref()
}
