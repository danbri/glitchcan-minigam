// Local fixed-weight lab. The two patches below exist only in this recorder.
// From lucidleangoose: node scripts/ana-stance-intervention.mjs <new temporary directory>
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,appendFileSync,mkdirSync,renameSync} from 'node:fs'
import {createServer} from 'node:http'
import {randomBytes} from 'node:crypto'
import {join} from 'node:path'
import {sources,digest} from './ana-hardware-host.mjs'
import {quiet} from './ana-feedback-trials.mjs'
import {materialize} from './ana-feedback-evaluate.mjs'
import {checkDirectPolicy} from './ana-check-policy.mjs'
import {interval} from './ana-stability.mjs'
import {muscleBlock} from './ana-muscle-ppo.mjs'
import {cells,features,sensors} from '../src/engine/ana/ctrnn-gpu.js'

export const onset=20,blocks=50,capacity=6
const width=cells+features
const directions={quiet:[0,0],forward:[9,0],backward:[-9,0],right:[0,9],left:[0,-9]}
const axes=['forward','backward','right','left']
const sensorSet=pattern=>sensors.flatMap((name,i)=>pattern.test(name)?[i]:[])
export const masks={
  live:{},speed:{h:[67]},position:{h:[13]},both:{h:[13,67]},head:{h:[45]},
  knees:{h:[85,38]},sideSpeed:{h:[41]},sidePosition:{h:[53]},roll:{h:[51]},
  inertia:{x:sensorSet(/Inertial moment|Head specific force/)},
  load:{x:sensorSet(/^(rightLoad|leftLoad|swing)$/)},
  gravity:{x:sensorSet(/^(Head|Pelvis) gravity /)}
}
const trial=(direction,mask='live')=>({direction,mask,impulse:directions[direction],...masks[mask]})
export const batches=[
  [...Object.keys(directions).map(d=>trial(d)),trial('backward')],
  ...axes.map(d=>['live','speed','position','both','head','knees'].map(m=>trial(d,m))),
  ...['right','left'].map(d=>['live','sideSpeed','sidePosition','roll','load','gravity'].map(m=>trial(d,m))),
  ['backward','forward','right','left'].map(d=>trial(d,'inertia')).concat(trial('forward','load'),trial('backward','load')),
  [trial('forward','gravity'),trial('backward','gravity'),trial('quiet','both'),trial('quiet','inertia'),trial('quiet','gravity'),trial('quiet','load')]
]
export function policy(){
  checkDirectPolicy()
  const recipe=JSON.parse(readFileSync(new URL('../docs/people-body/proprioception/feedback-stand-3.json',import.meta.url)))
  const actor=materialize(recipe)
  assert.deepEqual(Buffer.from(new Float32Array(actor.weights).buffer),
    readFileSync(new URL('../../ana-preview/holosuite/weights/stand-3.bin',import.meta.url)))
  return actor
}
function patch(source,anchor,replacement){
  assert.equal(source.split(anchor).length,2,anchor)
  return source.replace(anchor,()=>replacement)
}
export function labSources(){
  const {files,recorder,version}=sources()
  // One private, read-only tail after the ordinary capture slots. Values
  // outside [-1,1] pass the live signal through. No cross-lane reads.
  const path='/src/engine/ana/ctrnn-gpu.js'
  const base=muscleBlock*capacity
  const inject=(start,n,offset)=>`
   for(var k=lane;k<${n}u;k+=128u){
     let a=${base+offset}u+(row*${interval}u+u32(x(3))%${interval}u)*${width}u+k;
     let v=tape[a];
     if(abs(v)<=1.){state[${start}+k]=v;}
   }
   workgroupBarrier();`
  const anchor=' updateHidden(lane);'
  const shader=patch(files.get(path).toString(),anchor,
    inject('obs0',features,0)+anchor+'\n   workgroupBarrier();'+inject('hidden',cells,features))
  files.set(path,Buffer.from(shader))
  let runner=patch(recorder,'const practice=device.createBuffer({size,',
    'const practice=device.createBuffer({size:size+4*capacity*interval*'+width+',')
  runner=patch(runner,'async step({modes,pushes}){',
    'async step({modes,pushes,overrides}){device.queue.writeBuffer(practice,size,overrides);')
  return {files,runner,version,probe:digest(runner+shader)}
}

// Runs in the user's local browser. Pass zero supplies the untouched quiet trace.
async function capture(token){
  const status=document.querySelector('output')
  const post=async(path,body)=>{
    const r=await fetch(path,{method:'POST',headers:{'X-Study':token},body})
    if(!r.ok)throw Error('Rejected '+path)
    return r
  }
  let device
  try{
    const {muscleBlock,muscleTape}=await import('./ana-muscle-ppo.mjs')
    const {cells,features}=await import('./src/engine/ana/ctrnn-gpu.js')
    const {actor,tickets,batches,blocks,onset,interval,capacity}=await (await post('/plan')).json()
    device=await recordingDevice({actor,tickets,capacity,hardware:true})
    await post('/adapter',device.adapter.name)
    const control=[],overrides=new Float32Array(capacity*interval*(cells+features))
    const bar=document.querySelector('progress')
    bar.max=blocks*batches.length
    for(const [n,lanes] of batches.entries()){
      device.reset({actor,tickets})
      for(let b=0;b<blocks;b++){
        overrides.fill(2)
        if(n && b>=onset)for(const [i,lane] of lanes.entries()){
          for(let t=0;t<interval;t++){
            const at=(i*interval+t)*(cells+features),q=control[b*interval+t]
            for(const j of lane.x??[])overrides[at+j]=q.x[j]
            for(const j of lane.h??[])overrides[at+features+j]=q.h[j]
          }
        }
        const data=await device.step({modes:lanes.map(()=>'balance'),overrides,
          pushes:lanes.map(l=>b===onset?l.impulse:[0,0])})
        const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(data):Uint8Array.from(atob(data),c=>c.charCodeAt(0))
        if(!n)control.push(...muscleTape(new Float32Array(bytes.buffer,bytes.byteOffset,muscleBlock),'quiet',b*interval))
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

function serve(dir,port){
  const actor=policy(),{files,runner,version,probe}=labSources()
  const token=randomBytes(24).toString('hex'),origin='http://localhost:'+port
  const plan={tickets:Array.from({length:capacity},()=>quiet()[0]),interval,onset,blocks,capacity,batches}
  mkdirSync(dir)
  const html='<!doctype html><meta charset="utf-8"><title>Ana · balance study</title>'+
    '<style>body{background:#101d25;color:#ddd;font:18px system-ui;margin:10vw}progress{display:block;width:75%;margin:1em 0}</style>'+
    '<h2>Ana · Stand 3 balance study</h2>Fixed weights · Comparing reactions to the same shove'+
    '<progress></progress><output>Connecting to WebGPU…</output><script type="module">'+runner+'\n('+capture.toString()+')('+JSON.stringify(token)+')</script>'
  let next=0,adapter
  const server=createServer(async(req,res)=>{
    const reject=()=>{res.writeHead(403);res.end()}
    const path=req.url
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Frame-Options','DENY')
    if(req.headers.host!=='localhost:'+port)return reject()
    if(req.method==='GET'){
      if(path==='/'){res.setHeader('Content-Type','text/html');return res.end(html)}
      if(!files.has(path))return reject()
      res.setHeader('Content-Type',path.endsWith('.wasm')?'application/wasm':path.endsWith('.json')?'application/json':'text/javascript')
      return res.end(files.get(path))
    }
    if(req.method!=='POST'||req.headers.origin!==origin||req.headers['x-study']!==token)return reject()
    if(path==='/plan'&&!adapter)return res.end(JSON.stringify({...plan,actor}))
    const pieces=[]
    let size=0
    for await(const buf of req){
      size+=buf.length
      if(size>4*capacity*muscleBlock)return reject()
      pieces.push(buf)
    }
    const bytes=Buffer.concat(pieces)
    if(path==='/error'){console.error(bytes.toString().slice(0,500));res.end();process.exitCode=1;server.close();return}
    if(path==='/adapter'&&!adapter){
      adapter=bytes.toString()
      console.log(adapter)
      writeFileSync(join(dir,'plan.json'),JSON.stringify({...plan,version,probe,adapter,actor:digest(JSON.stringify(actor))}))
      return res.end()
    }
    const n=Math.floor(next/blocks),b=next%blocks
    if(!adapter||path!=='/block/'+n+'/'+b||size!==4*capacity*muscleBlock)return reject()
    const dest=join(dir,n+'.bin')
    appendFileSync(dest+'.part',bytes)
    next++
    if(b===blocks-1){
      renameSync(dest+'.part',dest)
      console.log(new Date().toISOString(),'finished',n)
    }
    res.end()
    if(next===blocks*batches.length)server.close()
  })
  server.listen(+port,'127.0.0.1',()=>console.log(origin))
  setTimeout(()=>server.close(),3600000).unref()
}
if(import.meta.main)serve(process.argv[2],process.argv[3]??'8153')
