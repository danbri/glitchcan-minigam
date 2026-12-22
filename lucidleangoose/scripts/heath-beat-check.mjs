// Infer landing times independently from solver contact multipliers, then
// check the GPU skill's decisions. Run from lucidleangoose/.
import {chromium} from 'playwright'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {ana,mira2,cast} from './heath-presets.mjs'
import {bodyHz as hz} from '../src/engine/characters/avbd-body.js'
import {runStride} from '../src/engine/characters/avbd-run.js'
import {beatFloats} from '../src/engine/characters/run-beat.js'
const modes=['steady','predict','feedback','adapt']
const rows=[]
const pair=c=>{for(const p of [ana,mira2])rows.push({p,c})}
for(const bpm of [202,205,208,211,214,217]){
  for(const mode of modes)pair({mode,bpm})
}
for(const kick of [-10,10])for(const mode of modes)pair({bpm:208,kick,at:423,mode})
for(const c of [{bpm:240},{bpm:216,friction:.74},{bpm:208,drive:0},{bpm:208,calf:.5,calfAt:360}])
  pair({mode:'adapt',...c})
// New tempo and the original cast, without refitting the prior. Some
// clothes and names share a rig, so include the actual physical inputs.
for(const p of cast)for(const mode of ['feedback','adapt'])rows.push({p,c:{bpm:210,mode}})
const {outputFiles}=await build({stdin:{contents:`
  export * from './src/engine/characters/avbd-run.js'
  export * from './src/engine/characters/run-beat.js'`,resolveDir:process.cwd()},
  write:false,bundle:true,format:'iife',globalName:'runner'})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan','--disk-cache-size=1048576']})
try{
  const page=await browser.newPage()
  page.on('console',m=>console.error(m.text().slice(0,400)))
  await page.route('https://run.test/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}))
  await page.goto('https://run.test/')
  await page.addScriptTag({content:outputFiles[0].text})
  const results=await page.evaluate(async({rows,hz,stride,beatFloats})=>{
    const dev=await(await navigator.gpu.requestAdapter()).requestDevice()
    dev.pushErrorScope('validation')
    const kernel=await runner.runPipeline(dev),timing=await runner.beatPipeline(dev)
    const result=[]
    const duration=8*hz
    for(let k=0;k<rows.length;k+=24){
      const batch=rows.slice(k,k+24),n=batch.length
      const sim=runner.makeRunners(dev,kernel,batch.map(r=>r.p))
      sim.command(batch.map(r=>({controller:1,...r.c})))
      const skill=runner.makeBeatSkill(dev,timing,sim,batch.map(r=>r.c))
      const size=sim.memory.size+skill.state.size
      const read=dev.createBuffer({size:size*(duration+1),usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
      for(let a=0;a<=duration;a+=40){
        const enc=dev.createCommandEncoder()
        for(let t=a;t<=duration&&t<a+40;t++){
          if(t)skill.encode(enc,1)
          enc.copyBufferToBuffer(sim.memory,0,read,t*size,sim.memory.size)
          enc.copyBufferToBuffer(skill.state,0,read,t*size+sim.memory.size,skill.state.size)
        }
        dev.queue.submit([enc.finish()])
        if(a%200===0)await dev.queue.onSubmittedWorkDone()
      }
      await read.mapAsync(GPUMapMode.READ)
      const data=new Float32Array(read.getMappedRange())
      for(const [i,{p,c}] of batch.entries()){
        const {mass,links}=runner.runningRig(p)
        const get=(t,j,f)=>data[t*size/4+i*stride+j*16+f]
        const beat=(t,f)=>data[t*size/4+n*stride+i*beatFloats+f]
        const landings=[]
        let air=0,peak=0,slip=0,repeats=0,ticks=0,maxErr=0
        for(let t=1;t<=duration;t++){
          if(get(t,0,12)!==t||get(t,0,1)<.76||Math.abs(get(t,0,2))>.91)break
          ticks=t
          const request=beat(t,0),limited=get(t,11,14)
          if(request<2.39999||request>2.90001||limited<2.39999||limited>(c.friction===.74?2.40001:2.90001)||
            (t>1&&Math.abs(limited-get(t-1,11,14))>.00251))throw Error('Pace bypassed a limit')
          let right=0,left=0,forceX=0
          for(let j=11;j<=14;j++){
            const normal=-get(t,j,9)
            if(j<=12)right+=normal
            else left+=normal
            forceX-=get(t,j,8)
            if(t>2*hz&&normal>20&&-get(t-1,j,9)>20){
              const x=a=>get(a,j,12)+get(a,0,15)
              slip=Math.max(slip,Math.abs(x(t)-x(t-1))*1000)
            }
          }
          const dv=links.reduce((sum,l,j)=>sum+l[1]*(get(t,j,4)-get(t-1,j,4)),0)
          maxErr=Math.max(maxErr,Math.abs(mass*dv-forceX/hz-(t===c.at+1?c.kick:0)))
          const load=(right+left)/(9.81*mass)
          peak=Math.max(peak,load)
          if(load<.001)air++
          else if(load>.1){
            if(t>2*hz&&air>=3){
              const foot=right>left?1:-1
              if(foot===landings.at(-1)?.foot)repeats++
              const error=t-(landings[0]?.t??t)-landings.length*hz*60/c.bpm
              if(beat(t,4)!==foot||beat(t,5)!==t||Math.abs(beat(t,12)-error)>.002)
                throw Error('GPU timing differs from contact trace at '+t)
              landings.push({foot,t,error})
            }
            air=0
          }else if(air<3)air=0
          if(beat(t,7)!==Math.max(0,landings.length-1)||beat(t,14)!==repeats)throw Error('Miscounted landing')
        }
        const errors=landings.slice(1,17).map(l=>l.error)
        const hits=errors.filter(e=>Math.abs(e)<=2+1e-6).length
        const mae=errors.length===16?errors.reduce((s,e)=>s+Math.abs(e),0)*1000/(16*hz):null
        const status=ticks<duration?'support lost':repeats?'repeated foot':peak>3.5?'impact':
          slip>1?'sliding':maxErr>.05?'momentum':errors.length<16?'too few contacts':hits<14?'off beat':'met'
        result.push({person:p.id,kg:p.kg,riseMM:p.shape[0],reach:p.shape[1],...c,status,ticks,hits,maeMS:mae,peakBW:peak,slipMM:slip,maxErrNs:maxErr,
          fit:[beat(ticks,8),beat(ticks,9)],landings:landings.map(l=>l.foot*l.t)})
      }
      if(!data.every(Number.isFinite))throw Error('Nonfinite run')
      read.unmap();read.destroy();skill.destroy();sim.destroy()
    }
    const error=await dev.popErrorScope()
    if(error)throw Error(error.message)
    return result
  },{rows,hz,stride:runStride,beatFloats})
  assert.equal(results.length,rows.length)
  const standard=results.filter(r=>!r.kick&&r.bpm!==210&&r.bpm!==240&&r.friction===undefined&&r.drive===undefined&&r.calf===undefined)
  const score=mode=>standard.filter(r=>r.mode===mode).reduce((s,r)=>s+r.maeMS,0)
  assert.ok(standard.every(r=>r.maeMS!==null))
  assert.equal(standard.filter(r=>r.mode==='adapt'&&r.status==='met').length,12)
  assert.ok(score('adapt')<score('feedback')&&score('feedback')<score('predict'))
  for(const r of results){
    if(r.bpm===240||r.friction===.74)assert.equal(r.status,'off beat')
    if(r.drive===0||r.calf===.5)assert.equal(r.status,'support lost')
    if(r.mode!=='adapt')assert.deepEqual(r.fit,[34.5,6])
  }
  console.log(JSON.stringify(results,(_,x)=>typeof x==='number'?+x.toFixed(5):x,2))
}finally{await browser.close()}
