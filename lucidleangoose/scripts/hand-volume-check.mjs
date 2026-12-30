// Replay pressure on each side separately, then both together. Read only
// after the live hand surface pass. No synthetic motion goes into the actor.
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { rest, who } from './garments/figure-node.mjs'
const { clothesMesh }=await import('../src/engine/ana/clothes-mesh.js')
const { wrists }=await import('../docs/studies/rummage/figure.js')
const { bindHands }=await import('../src/engine/ana/hand-tissue.js')
const { readHeadSdf }=await import('../src/engine/characters/skin-shell.js')
const joints=await rest(true)
const a=(await clothesMesh(who,joints,true)).userData
const stride=24, base=new Float32Array(stride*a.n)
for(let i=0;i<a.n;i++){
  base.set(a.pos.subarray(i*3,i*3+3),stride*i)
  base.set(a.nor.subarray(i*3,i*3+3),stride*i+3)
}
const {points,weights}=bindHands(a,wrists(joints,true),stride)
const file=await readHeadSdf(readFileSync('public/characters/ana-hand-volume.bin'))
const data={base,weights,...file.a}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']})
try {
  const page=await browser.newPage()
  await page.route('**/*',r=>{
    const name=new URL(r.request().url()).pathname.slice(1)
    if(!name)return r.fulfill({body:'<!doctype html>',contentType:'text/html'})
    if(Object.hasOwn(data,name))return r.fulfill({body:Buffer.from(data[name].buffer,data[name].byteOffset,data[name].byteLength)})
    if(!['hand-gpu.js','hand-volume.js','tet-graph.js','hand-table.json'].includes(name))return r.abort()
    return r.fulfill({body:readFileSync('src/engine/ana/'+name),contentType:name.endsWith('.js')?'text/javascript':'application/json'})
  })
  await page.goto('https://ana.test/')
  const results=await page.evaluate(async ({points,offset,count,armCount,stride,types})=>{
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
    const volume=await handVolume(device,file,body,offset,count,stride)
    const surface=await handSurface(device,body,(_,buf)=>device.queue.writeBuffer(buf,0,pressure),volume)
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
    const runs=[]
    for(const mask of [0,1,2,3,3,0]){
      pressure.fill(0)
      for(const side of [0,1])if(mask&(1<<side)){
        const j=side*48
        pressure[j]=2.2;pressure[j+4]=1.07;pressure[j+8]=1.19
        pressure[j+14]=-1.68;pressure[j+27]=-2.4;pressure[j+44]=1.5
      }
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
        if(v>=0)for(let k=0;k<3;k++)m.skin=Math.max(m.skin,Math.abs((mesh[v*stride+k]-a.base[v*stride+k])*1000-u[8*i+k]))
      }
      for(let i=0;i<cells.length;i+=4){
        const J=det(i,u)/det(i)
        m.minJ=Math.min(J,m.minJ);m.maxJ=Math.max(J,m.maxJ)
      }
      runs.push(m)
      read.unmap()
    }
    surface.close();read.destroy();body.destroy();uniform.destroy();device.destroy()
    return runs
  },{points,offset:a.garmentPoints,count:a.n,armCount:file.armCount,stride,
     types:Object.fromEntries(Object.entries(data).map(([k,v])=>[k,v.constructor.name]))})
  console.table(results)
  for(const m of results){
    assert.ok(m.minJ>=.319 && m.maxJ<=1.701)
    assert.ok(m.skin<.0001 && m.seam===0 && m.unit<.0001)
    for(const s of [0,1]){
      if(m.mask&(1<<s))assert.ok(m.peak[s]>1 && m.interior[s]>.01)
      else assert.equal(m.peak[s],0)
    }
  }
  assert.deepEqual(results[3],results[4])
  assert.deepEqual(results[0],results[5])
}finally{await browser.close()}
