// Replay pressure on each side separately, then both together. Read only
// after the live hand surface pass. No synthetic motion goes into the actor.
// --cycle uses four live holds and a matched zero-intrinsic control for each.
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { rest, who } from './garments/figure-node.mjs'
const { clothesMesh }=await import('../src/engine/ana/clothes-mesh.js')
const { wrists }=await import('../docs/studies/rummage/figure.js')
const { bindHands }=await import('../src/engine/ana/hand-tissue.js')
const { readHeadSdf }=await import('../src/engine/characters/skin-shell.js')
const {palmMaterial}=await import('../src/engine/ana/palm-material.js')
const material=palmMaterial()
const cycle=process.argv.includes('--cycle')
const motor=['muscle-policy.json','retina-gpu.js','ctrnn-gpu.js','thigh-modes.json','palm-modes.json','controller.wasm','motor-gpu.js','anatomy-gpu.js','hip-wrap.js','mechanics-gpu.js',
  'contacts-gpu.js','walk.json','sports.json','rise.json','sprint.json','trail.json','hand-tissue.js']
const joints=await rest(true)
const a=(await clothesMesh(who,joints,true)).userData
const stride=24, base=new Float32Array(stride*a.n)
for(let i=0;i<a.n;i++){
  base.set(a.pos.subarray(i*3,i*3+3),stride*i)
  base.set(a.nor.subarray(i*3,i*3+3),stride*i+3)
}
const {points,weights}=bindHands(a,wrists(joints,true),stride)
const file=await readHeadSdf(readFileSync('public/characters/ana-hand-volume.bin'))
const data={base,weights,heads:material.data,...file.a}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']})
try {
  const page=await browser.newPage()
  await page.route('**/*',r=>{
    const name=new URL(r.request().url()).pathname.slice(1)
    if(!name)return r.fulfill({body:'<!doctype html>',contentType:'text/html'})
    if(Object.hasOwn(data,name))return r.fulfill({body:Buffer.from(data[name].buffer,data[name].byteOffset,data[name].byteLength)})
    if(cycle && name==='ana-hand-checks.mjs')return r.fulfill({body:readFileSync('scripts/'+name),contentType:'text/javascript'})
    if(cycle && name==='docs/studies/hands/hand-frames.json')return r.fulfill({body:readFileSync(name),contentType:'application/json'})
    if(cycle && name==='controller.wasm')return r.fulfill({body:readFileSync('src/engine/ana/'+name),contentType:'application/wasm'})
    if(!(cycle && motor.includes(name)) && !['hand-gpu.js','hand-volume.js','tet-graph.js','hand-table.json'].includes(name))return r.abort()
    return r.fulfill({body:readFileSync('src/engine/ana/'+name),contentType:name.endsWith('.js')?'text/javascript':'application/json'})
  })
  await page.goto('https://ana.test/')
  const results=await page.evaluate(async ({cycle,points,offset,count,armCount,stride,types,pull,muscleCount})=>{
    const {handVolume,handTables}=await import('./hand-volume.js')
    const {handSurface,reliefCount}=await import('./hand-gpu.js')
    const a={}
    await Promise.all(Object.entries(types).map(async ([k,type])=>a[k]=new window[type](await (await fetch(k)).arrayBuffer())))
    const file={a,armCount}, {nodes,cells,vertices}=handTables(file,offset,count)
    const device=await (await navigator.gpu.requestAdapter()).requestDevice()
    const errors=[]
    device.onuncapturederror=e=>errors.push(e.error.message)
    const U=GPUBufferUsage
    const body=device.createBuffer({size:a.base.byteLength,usage:U.STORAGE|U.COPY_SRC|U.COPY_DST})
    const uniform=device.createBuffer({size:96,usage:U.UNIFORM|U.COPY_DST})
    const pressure=new Float32Array(reliefCount)
    device.queue.writeBuffer(body,0,a.base)
    const activation=new Float32Array(muscleCount)
    let batch,actor,landmarks,muted=false
    if(cycle){
      const {motorBatch,studioActor}=await import('./motor-gpu.js')
      landmarks=(await import('./ana-hand-checks.mjs')).landmarks
      batch=await motorBatch(device,1)
      const {instance:{exports:w}}=await WebAssembly.instantiateStreaming(fetch('./controller.wasm'),{})
      w.ana_who(0);w.ana_body(2)
      if(!w.gpu_stand(1,0,0))throw Error('Cannot stand')
      actor=studioActor(w,'hands')
    }
    const volume=await handVolume(device,file,body,offset,count,stride,{data:a.heads,pull,muscleCount},
      (cmd,buffer)=>actor&&!muted ? batch.copyActivation(actor.runtime,cmd,buffer) :
        device.queue.writeBuffer(buffer,0,activation))
    const surface=await handSurface(device,body,(cmd,buf)=>actor ? batch.copyHands(actor.runtime,cmd,buf) : device.queue.writeBuffer(buf,0,pressure),volume)
    surface.bind({points,weights:a.weights},a.base)
    const read=device.createBuffer({size:volume.state.size+body.size,usage:U.MAP_READ|U.COPY_DST})
    function det(i,u){
      const delta=(j,k)=>{
        const x=cells[i+j], y=cells[i]
        return nodes[4*x+k]-nodes[4*y+k]+(u?u[8*x+k]-u[8*y+k]:0)
      }
      const a=delta(1,0),b=delta(1,1),c=delta(1,2)
      const d=delta(2,0),e=delta(2,1),f=delta(2,2)
      const g=delta(3,0),h=delta(3,1),l=delta(3,2)
      return a*(e*l-f*h)-b*(d*l-f*g)+c*(d*h-e*g)
    }
    const scale=new Float32Array(count)
    for(const p of points)scale[p.at/stride]=p.scale
    // Independent rest-space quadrature from the visual ellipsoid axes.
    // Read the output positions, without using the GPU's membership table.
    const heads=[]
    const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
    const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u]
    for(let i=0;i<a.heads.length;i+=16){
      const h=a.heads.subarray(i,i+16)
      const axis=h.slice(4,7), across=h.slice(8,11)
      heads.push({axis,across,depth:cross(axis,across),h,channel:h[12],samples:[]})
    }
    for(let i=0;i<cells.length;i+=4){
      const ids=Array.from(cells.subarray(i,i+4))
      const points=ids.map(v=>Array.from(nodes.subarray(v*4,v*4+3)))
      const centre=[0,1,2].map(k=>points.reduce((sum,p)=>sum+p[k]/4,0))
      const weight=det(i)/24
      const origin=points[0], [x,y,z]=points.slice(1).map(p=>p.map((v,k)=>v-origin[k]))
      const inverse=[cross(y,z),cross(z,x),cross(x,y)]
      for(const p of points){
        const sample=centre.map((v,k)=>v+(p[k]-v)/Math.sqrt(5))
        let best=1,head
        for(const candidate of heads){
          const {h,axis,across,depth}=candidate
          if(Math.abs(h[1]-sample[1])>65 || h[2]*sample[2]<0)continue
          const d=sample.map((v,k)=>v-h[k])
          const distance=(dot(d,axis)*h[3])**2+(dot(d,across)*h[7])**2+(dot(d,depth)*h[11])**2
          if(distance<best){best=distance;head=candidate}
        }
        if(!head)continue
        const grad=inverse.map(g=>dot(head.axis,g)/(24*weight))
        head.samples.push({ids,grad,weight})
      }
    }
    function measure(head,u){
      let volume=0,length=0
      for(const {ids,grad,weight} of head.samples){
        const line=Array.from(head.axis,(v,k)=>v+grad.reduce((s,g,j)=>
          s+g*(u[8*ids[j+1]+k]-u[8*ids[0]+k]),0))
        volume+=weight
        length+=weight*Math.hypot(...line)
      }
      return {volume,shortening:100*(1-length/volume)}
    }
    const signals=Array.from(new Set(heads.map(h=>h.channel)))
    const cases=[0,1,2,3,3,0].map(mask=>({mask}))
    // Legacy palm amplitudes alone must have no effect on the volume.
    cases.push({mask:0,hills:true})
    // A corrupt contact sample on one side must not erase that hand or
    // disturb the healthy side. Repeat with the sides exchanged.
    cases.push({mask:1,invalid:1},{mask:2,invalid:0})
    for(const lane of signals)cases.push({mask:0,lane})
    cases.push({mask:3,full:true},{mask:0})
    const runs=[]
    const holds=[0,1,2,0].flatMap(hand=>[true,false].map(control=>({hand,control,mask:3})))
    let reference
    for(const {mask,lane,full,hills,invalid,hand,control} of (cycle?holds:cases)){
      if(actor){
        muted=control
        if(muted){
          actor.hand=hand
          for(let n=0;n<15;n++)await batch.step([actor],8)
        }
      }
      activation.fill(0)
      if(lane!=null)activation[lane]=.35
      if(full)activation.fill(1)
      pressure.fill(0)
      for(const side of [0,1])if(mask&(1<<side)){
        const j=side*48
        pressure[j]=2.2;pressure[j+4]=1.07;pressure[j+8]=1.19
        pressure[j+14]=-1.68;pressure[j+27]=-2.4;pressure[j+44]=1.5
      }
      if(hills)for(const j of [44,92,96,97])pressure[j]=2
      if(invalid!=null)pressure.fill(NaN,48*invalid,48*(invalid+1))
      surface.update(uniform,0,false)
      const cmd=device.createCommandEncoder()
      cmd.copyBufferToBuffer(volume.state,0,read,0,volume.state.size)
      cmd.copyBufferToBuffer(body,0,read,volume.state.size,body.size)
      device.queue.submit([cmd.finish()])
      await read.mapAsync(GPUMapMode.READ)
      if(errors.length)throw Error(errors.join(' / '))
      const u=new Float32Array(read.getMappedRange()), mesh=u.subarray(volume.state.size/4)
      const m={mask,peak:[0,0],interior:[0,0],goal:0,seam:0,skin:0,unit:0,minJ:Infinity,maxJ:0}
      for(let i=0;i<vertices.length;i++){
        const v=vertices[i],side=+(i>=a.node0.length/3)
        const r=Math.hypot(...u.subarray(i*8,i*8+3))
        m.peak[side]=Math.max(m.peak[side],r)
        m.goal=Math.max(m.goal,Math.hypot(...u.subarray(i*8+4,i*8+7)))
        if(v<0 && nodes[4*i+3])m.seam=Math.max(m.seam,r)
        if(v<0 && !nodes[4*i+3])m.interior[side]=Math.max(m.interior[side],r)
        if(v>=0)m.unit=Math.max(m.unit,Math.abs(1-Math.hypot(...mesh.subarray(v*stride+3,v*stride+6))))
        if(v>=0)for(let k=0;k<3;k++)m.skin=Math.max(m.skin,Math.abs((mesh[v*stride+k]-a.base[v*stride+k])/(scale[v]||.001)-u[8*i+k]))
      }
      // Count near-limit cells and weight their contribution by rest volume.
      // The largest single-cell strain can come from a tiny boundary sliver.
      const totals=[0,1].map(()=>({volume:0,gain:0,near:0,nearVolume:0}))
      for(let i=0;i<cells.length;i+=4){
        const rest=det(i)
        const J=det(i,u)/rest
        const s=totals[+(i>=a.tet0.length)]
        s.volume+=rest
        s.gain+=rest*(J-1)
        if(J<.34 || J>1.68){s.near++;s.nearVolume+=rest}
        m.minJ=Math.min(J,m.minJ);m.maxJ=Math.max(J,m.maxJ)
      }
      if(lane!=null){
        m.lane=lane
        m.side=+(lane>=107)
        m.heads=heads.filter(h=>h.channel===lane).map(h=>measure(h,u))
        m.surface=0
        for(let i=0;i<vertices.length;i++)if(vertices[i]>=0)
          m.surface=Math.max(m.surface,Math.hypot(...u.subarray(i*8,i*8+3)))
      }
      if(actor && muted)reference=u.slice()
      if(actor && !muted){
        m.volume=totals.map(s=>({change:s.gain/s.volume,near:s.near,nearFraction:s.nearVolume/s.volume}))
        const peak=[0,0]
        for(let i=0;i<vertices.length;i++)if(vertices[i]>=0){
          const side=+(i>=a.node0.length/3)
          const shift=Math.hypot(...[0,1,2].map(k=>u[8*i+k]-reference[8*i+k]))
          peak[side]=Math.max(peak[side],shift)
        }
        m.motion=landmarks(actor.runtime).map(({wrist,metacarpal,local,pads,gap},side)=>
          ({wrist,metacarpal,local,pads,gap,peak:peak[side]}))
        m.hand=hand
      }
      runs.push(m)
      read.unmap()
    }
    batch?.close();surface.close();read.destroy();body.destroy();uniform.destroy();device.destroy()
    return runs
  },{cycle,points,offset:a.garmentPoints,count:a.n,armCount:file.armCount,stride,pull:material.pull,muscleCount:material.muscleCount,
     types:Object.fromEntries(Object.entries(data).map(([k,v])=>[k,v.constructor.name]))})
  console.table(results.filter(m=>m.lane==null))
  const isolated=results.filter(m=>m.lane!=null)
  for(const m of isolated)console.log('Intrinsic',m.lane,JSON.stringify(m))
  assert.equal(isolated.length,cycle?0:26)
  assert.equal(isolated.flatMap(m=>m.heads).length,cycle?0:38)
  for(const m of results){
    assert.ok(m.minJ>=.319 && m.maxJ<=1.701)
    assert.ok(m.skin<.0001 && m.seam===0 && m.unit<.0001)
    if(cycle){
      if(m.motion){
        console.log('Hold',m.hand,JSON.stringify(m.motion))
        console.log('Volume',m.hand,JSON.stringify(m.volume))
        for(const side of m.volume)assert.ok(Number.isFinite(side.change) && side.nearFraction>=0 && side.nearFraction<=1)
      }
      continue
    }
    if(m.lane!=null){
      assert.equal(m.peak[1-m.side],0)
      assert.ok(m.surface>0 && m.interior[m.side]>0 && m.goal===0)
      for(const h of m.heads)assert.ok(h.volume>0 && h.shortening>0,'Missing shortening for '+m.lane)
      continue
    }
    for(const s of [0,1]){
      if(m.mask&(1<<s))assert.ok(m.peak[s]>1 && m.interior[s]>.01)
      else assert.equal(m.peak[s],0)
    }
  }
  if(cycle){
    for(const side of [0,1]){
      const poses=results.filter(m=>m.motion).map(m=>m.motion[side])
      const [rest,fist,open,released]=poses
      assert.ok(poses.every(p=>Number.isFinite(p.wrist) && p.peak>0))
      assert.ok(fist.gap<rest.gap && open.gap>fist.gap && released.gap>fist.gap)
    }
  }else{
    assert.deepEqual(results[3],results[4])
    assert.deepEqual(results[1],results[7])
    assert.deepEqual(results[2],results[8])
    for(const i of [5,6,results.length-1])assert.deepEqual(results[0],results[i])
  }
}finally{await browser.close()}
