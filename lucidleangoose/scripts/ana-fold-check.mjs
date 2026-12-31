// Replay unassisted balance in all six bodies. Measure signed separation
// from the link frames, independently of whether a collision was reported.
// Optional arguments: float32 Holosuite weights, then a controller.wasm.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { practicePage } from './ana-practice-page.mjs'
import { defaultWeights, muscleKind } from '../src/engine/ana/ctrnn-gpu.js'

const [weights,wasm]=process.argv.slice(2).filter(arg=>arg!=='--relaxed')
const policy=weights?{kind:muscleKind,weights:new Float32Array(Uint8Array.from(readFileSync(weights)).buffer)}:defaultWeights()
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage()
  await practicePage(page,{training:'muscles'})
  if(wasm)await page.route('**/controller.wasm',r=>r.fulfill({path:resolve(wasm),contentType:'application/wasm'}))
  const result=await page.evaluate(async ({policy,relaxed})=>{
    const {motorBatch,studioActor}=await import('./src/engine/ana/motor-gpu.js')
    const {bodies,cohort,loadBody}=await import('./ana-cohort.mjs')
    const {terrain,jointCount}=await import('./src/engine/ana/anatomy-gpu.js')
    const {muscleBlock,muscleNoise}=await import('./ana-muscle-ppo.mjs')
    const {random,interval}=await import('./ana-stability.mjs')
    const device=await (await navigator.gpu.requestAdapter()).requestDevice()
    const errors=[]
    device.onuncapturederror=e=>errors.push(e.error.message)
    const create=bodies(await WebAssembly.compileStreaming(fetch('./controller.wasm')))
    const actors=cohort(1907,0,true,8).map(spec=>{
      const {runtime,condition}=create(spec)
      if(relaxed){
        runtime.ana_limp(1)
        // The recorder uploads this strength on every submission.
        condition.spec.strength=0
      }
      return {...studioActor(runtime,'balance'),condition,mailbox:runtime.gpu_mailbox()}
    })
    const practice=device.createBuffer({size:4*muscleBlock*actors.length,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})
    const batch=await motorBatch(device,actors.length,{practice,weights:policy})
    const silent=muscleNoise(random(1),0)
    // Include both thoracic capsules even on a model missing thigh pairs.
    function supports({condition:{physical:m}}){
      const ids=new Set()
      for(let k=0;k<m[7819];k++){
        const o=10000+6*k
        if(m[o]===3){ids.add(m[o+1]);ids.add(m[o+2])}
      }
      const segments=link=>[...ids].map(i=>m.slice(9000+10*i,9010+10*i)).filter(c=>c[7]===link)
      const trunk=segments(1).sort((a,b)=>a[1]-b[1])
      const legs=[...segments(10),...segments(13)]
      if(trunk.length!==2||legs.length!==2)throw Error('Check support geometry')
      return [...trunk,...legs]
    }
    const caps=actors.map(supports)
    function place(c,links){
      const f=18*c[7]
      const point=k=>[0,1,2].map(i=>{
        const r=f+3+3*i
        return links[f+i]+links[r]*c[k]+links[r+1]*c[k+1]+links[r+2]*c[k+2]
      })
      return [point(0),point(3)]
    }
    function segmentDistance([a,b],[c,d]){
      const sub=(x,y)=>x.map((v,i)=>v-y[i])
      const dot=(x,y)=>x.reduce((q,v,i)=>q+v*y[i],0)
      const u=sub(b,a), v=sub(d,c), r=sub(a,c)
      const uu=dot(u,u),vv=dot(v,v),uv=dot(u,v),ur=dot(u,r),vr=dot(v,r)
      const det=uu*vv-uv*uv
      let best=Infinity
      function test(s,t){
        s=Math.min(1,Math.max(0,s))
        t=Math.min(1,Math.max(0,t))
        best=Math.min(best,Math.hypot(...r.map((x,i)=>x+s*u[i]-t*v[i])))
      }
      if(det>1e-20)test((uv*vr-vv*ur)/det,(uu*vr-uv*ur)/det)
      for(const end of [0,1]){
        test(end,vv?(vr+end*uv)/vv:0)
        test(uu?(end*uv-ur)/uu:0,end)
      }
      return best
    }
    // Recompute each dynamic limit from the independent committed angles.
    function excursion(box,m,j){
      const h=168+12*j
      let scale=1
      for(let k=h+6;k<h+12 && m[k+1];k+=2){
        const other=m[k],a=box[32+2*other]
        const ratio=Math.min(1,a/m[168+12*other+(a<0?3:4)])
        scale*=1-m[k+1]*ratio*ratio
      }
      const angle=box[32+2*j]
      return Math.max(0,angle-scale*m[h+4],scale*m[h+3]-angle)*180/Math.PI
    }
    const stats=actors.map((_,body)=>({body,peakMm:0,lastHalfSecondMm:0,finalMm:0,flexDeg:0,worstDeg:0,axis:null}))
    const end=3*240
    for(let tick=0;tick<end;tick+=8){
      if(tick%interval===0)actors.forEach((a,i)=>{
        loadBody(a)
        device.queue.writeBuffer(practice,i*4*muscleBlock,silent)
      })
      await batch.step(actors,8)
      if(errors.length)throw Error(errors.join('\n'))
      actors.forEach(({runtime:w,mailbox,condition:{physical:m}},i)=>{
        const box=new Float32Array(w.memory.buffer,mailbox,4096)
        if(box[3]!==tick+8)throw Error('Wrong simulation clock')
        const c=caps[i],world=c.map(cap=>place(cap,box.subarray(terrain+64)))
        let depth=0
        for(const a of [0,1])for(const b of [2,3])
          depth=Math.max(depth,c[a][6]+c[b][6]-segmentDistance(world[a],world[b]))
        const mm=1000*m[0]*depth
        if(!Number.isFinite(mm))throw Error('Invalid position')
        const row=stats[i]
        row.flexDeg=Math.max(row.flexDeg,box[32]*180/Math.PI)
        for(let j=0;j<jointCount;j++){
          const over=excursion(box,m,j)
          if(!Number.isFinite(over))throw Error('Invalid joint state')
          if(over>row.worstDeg){row.worstDeg=over;row.axis=j}
        }
        row.peakMm=Math.max(row.peakMm,mm)
        if(tick+8>end-120)row.lastHalfSecondMm=Math.max(row.lastHalfSecondMm,mm)
        row.finalMm=mm
      })
    }
    batch.close()
    practice.destroy()
    return stats
  },{policy,relaxed:process.argv.includes('--relaxed')})
  console.table(result)
}finally{await browser.close()}
