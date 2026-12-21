// Contact-triggered lateral recovery. All trajectories are GPU outputs only.
import {writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {build} from 'esbuild'
import {stateFloats} from '../src/engine/characters/reflex-balance.js'
import {stanceProfile} from '../src/engine/characters/avbd-body.js'
export function trial(p,impulse,transfer=1,config={}){
  return {name:p.name,depth:p.depth,...stanceProfile(p),transfer,recover:true,impulse:impulse*transfer,...config}
}

export async function withRecoveryPage(run){
  const {outputFiles}=await build({entryPoints:['src/engine/characters/avbd-body.js'],
    write:false,bundle:true,format:'iife',globalName:'fixture'})
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
    '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
    '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
  try{
    const page=await browser.newPage()
    await page.route('https://step.test/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}))
    await page.goto('https://step.test/')
    await page.addScriptTag({content:outputFiles[0].text})
    return await run(page)
  }finally{await browser.close()}
}

// Optional numerical audit. At each tick clone the 16-sweep island
// into other workgroups before solving. The higher sweep counts
// each get exactly the same inputs, warm starts and contact history.
// Only the first group advances the reference trajectory.
export async function recoveryTrace(trials,seconds=5,{audit=false,screen=false,armBalance=false}={}){
  const copies=audit?trials.length:0
  if(audit)trials=[16,32,64,'adaptive'].flatMap(sweeps=>trials.map(t=>({...t,sweeps})))
  return withRecoveryPage(async page=>{
    const result=await page.evaluate(async ({trials,stateFloats,seconds,copies,screen,armBalance})=>{
      const {makeBodyAVBD,bodyHz,parts}=fixture
      const device=await (await navigator.gpu.requestAdapter()).requestDevice()
      const errors=[]
      device.onuncapturederror=e=>errors.push(e.error.message)
      const sweeps=trials.some(t=>t.sweeps!==undefined)?trials.map(t=>t.sweeps??16):16
      const sim=await makeBodyAVBD(device,trials,1,{spatial:true,sweeps,armBalance})
      if(trials.some(t=>t.bank)){
        const bad=[null,{rise:NaN,start:.17,width:.05},{rise:.02,start:-.1,width:.05},
          {rise:.02,start:.16,width:.01},{rise:.01,start:.16,width:0}]
        for(const bank of bad){
          let rejected=false
          try{sim.advanceBatch(2,false,[{bank},...trials.slice(1)])}
          catch(e){rejected=e instanceof RangeError&&e.message==='Invalid AVBD bank'}
          if(!rejected)throw Error('Invalid bank accepted')
        }
      }
      const n=bodyHz*seconds
      const poses=(n+1)*sim.memory.size
      // Extra samples for independent quadrature of active knee work.
      // kDrive.zw holds the two tensions as fractions of peak force.
      const picks=trials.flatMap((t,j)=>t.checkWork?[j]:[])
      const read=device.createBuffer({size:poses+(n+1)*picks.length*8,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
      const inputs=trials.map(t=>({depth:t.depth,bank:t.bank}))
      const bytes=copies*sim.strideFloats*4
      const scratch=copies?device.createBuffer({size:bytes,usage:GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}):null
      const started=performance.now()
      function run(ticks,start,end,reset=false){
        const enc=device.createCommandEncoder()
        sim.advanceBatch(ticks*2,reset,inputs,240)
        sim.upload()
        for(let k=start;k<=end;k++){
          if(copies&&k>0){
            enc.copyBufferToBuffer(sim.memory,0,scratch,0,bytes)
            for(let offset=bytes;offset<sim.memory.size;offset+=bytes)enc.copyBufferToBuffer(scratch,0,sim.memory,offset,bytes)
          }
          sim.encode(enc)
          if(k<0)continue
          enc.copyBufferToBuffer(sim.memory,0,read,k*sim.memory.size,sim.memory.size)
          picks.forEach((j,m)=>{
            const side=trials[j].transfer>0?0:1
            const base=sim.bindings(j)[0].offset+(side*stateFloats+54)*4
            enc.copyBufferToBuffer(sim.bodies,base,read,poses+(k*picks.length+m)*8,8)
          })
        }
        device.queue.submit([enc.finish()])
      }
      // The on-screen trial starts the transfer as soon as reset
      // finishes. The timing sweep also accommodates a 4.5 s hold.
      if(screen)inputs.forEach((c,i)=>Object.assign(c,trials[i],{transfer:0}))
      run(1,-1,-1,true)
      if(!screen){
        trials.forEach((t,i)=>{if(t.late)Object.assign(inputs[i],t)})
        run(180,-1,-1)
      }
      trials.forEach((t,i)=>{if(!t.early)Object.assign(inputs[i],t)})
      run(180,-1,-1)
      trials.forEach((t,i)=>Object.assign(inputs[i],t))
      run(180,0,0)
      inputs.forEach(c=>c.sideKick=c.impulse)
      run(1,1,1)
      inputs.forEach(c=>c.sideKick=0)
      run(1,2,n)
      await read.mapAsync(GPUMapMode.READ)
      if(errors.length)throw Error(errors.join('\n'))
      const elapsed=performance.now()-started
      const a=new Float32Array(read.getMappedRange())
      if(!a.every(Number.isFinite))throw Error('Nonfinite trajectory')
      const output=trials.map((t,j)=>Array.from({length:n+1},(_,k)=>{
        const at=(i,f)=>a[k*sim.memory.size/4+j*sim.strideFloats+16*i+f]
        const load=s=>[0,1,2,3].reduce((x,i)=>x-at(11+s*4+i,9),0)
        const sole=s=>Math.min(...[0,1,2,3].map(i=>at(11+s*4+i,13)))
        const pins=Math.max(...Array.from({length:10},(_,i)=>at(1+i,12)))
        let shear=0,depth=-Infinity,onSlope=0,cross=0
        for(let i=11;i<19;i++){
          const z=at(i,14),b=t.bank
          const u=b?(Math.abs(z)-b.start)/b.width:0
          const h=b?b.rise*Math.min(1,Math.max(0,u)):0
          const m=u>0&&u<1?Math.sign(z)*b.rise/b.width:0
          const norm=Math.hypot(1,m)
          const normal=(at(i,9)-m*at(i,10))/norm
          const tangent=(m*at(i,9)+at(i,10))/norm
          depth=Math.max(depth,(h-at(i,13))/norm)
          if(m&&normal< -5)onSlope++
          // Only the takeoff foot must clear its edge. An unloaded
          // trailing shoe can reach the opposite bevel before flight.
          if(h!==0&&(i<15)===(t.transfer>0))cross++
          shear-=at(i,10)
          if(normal>.001||Math.hypot(at(i,8),tangent)>-(t.friction??.75)*normal+.002)
            throw Error('Friction disk at actor '+j+', tick '+k+', corner '+i)
        }
        const centreY=side=>[0,1,2,3].reduce((sum,i)=>{
          const c=11+side*4+i
          return sum-at(c,9)*at(c,13)
        },0)/Math.max(.001,load(side))
        const z=parts.reduce((sum,link,i)=>sum+link[1]*at(i,3),0)
        if(Math.abs(z-at(0,12))>1e-5)throw Error('Incorrect published mass centre')
        const heel=t.transfer>0?12:15
        const shin=t.transfer>0?3:4
        const sample=poses/4+(k*picks.length+picks.indexOf(j))*2
        return {run:at(12,2),longest:at(12,3),sensed:t.bank?centreY(0)-centreY(1):undefined,level:at(12,0),trim:at(12,1),rKnee:at(3,2)-at(1,2),lKnee:at(4,2)-at(2,2),knee:at(shin,2)-at(shin-2,2),tension:t.checkWork?a[sample]-a[sample+1]:undefined,
          extraLift:at(15,0),workSum:at(14,4),workTicks:at(14,5),maxError:at(14,6),sweeps:at(14,3),ex:at(14,0),ey:at(14,1),ez:at(14,2),
          z,v:at(0,13),roll:at(0,14),y:at(0,1),pitch:at(0,2),shear,pins,depth,onSlope,cross,
          r:load(0),l:load(1),right:sole(0),left:sole(1),rz:at(5,3),lz:at(6,3),
          retried:at(13,2),margin:at(13,3),outer:Math.max(at(heel,14)*t.transfer,at(heel+2,14)*t.transfer),
          footV:at(shin+2,5),firstVy:at(13,1),launch:at(13,0),leadY:centreY(t.transfer>0?0:1),
          peak:at(11,0),rebound:at(11,1),work:at(11,2),samples:at(11,3),vy:at(0,5),
          mode:at(0,10),leftArm:Math.abs(at(8,14)-at(0,14)),arm:Math.abs(at(7,14)-at(0,14)),edge:at(t.transfer>0?14:17,14),
          ankle:Math.max(...[5,6].map(i=>Math.abs(at(i,14)-at(i-2,14)))),
          gap:Math.min(...[11,12,13,14].map(i=>at(i,14)))-Math.max(...[15,16,17,18].map(i=>at(i,14))),
          slip:k?Math.max(...Array.from({length:8},(_,i)=>{
            // The audit replaces the variant's state before every
            // solve. Compute displacement from that actual input too.
            const source=copies?j%copies:j
            const prev=f=>a[(k-1)*sim.memory.size/4+source*sim.strideFloats+16*(11+i)+f]
            return at(i+11,9)<-10&&prev(9)<-10?Math.hypot(at(i+11,12)-prev(12),at(i+11,14)-prev(14)):0
          })):0}
      }))
      read.unmap();read.destroy();scratch?.destroy();sim.destroy()
      return {output,elapsed}
    },{trials,stateFloats,seconds,copies,screen,armBalance})
    const all=result.output
    if(process.env.TRACE)writeFileSync(process.env.TRACE,JSON.stringify(all))
    console.log('Elapsed ms',Math.round(result.elapsed))
    return all
  })
}
