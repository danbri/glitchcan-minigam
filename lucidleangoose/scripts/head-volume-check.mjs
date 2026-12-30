// Exercise the production WebGPU solver with controlled attachment frames.
// No animation, joint controls or GPU readback are added to the application.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { readHeadSdf } from '../src/engine/characters/skin-shell.js'
import { skinOf } from '../src/engine/characters/soft-bind.js'
import { layerRig } from '../src/engine/characters/layer-rig.js'
import { boundary } from '../src/engine/ana/inspect-gpu.js'
import cervical from '../src/engine/characters/muscle-body/cervical.json' with {type:'json'}
import info from '../src/engine/ana/bone-rig.json' with {type:'json'}
const read=name=>readHeadSdf(readFileSync('public/characters/ana-'+name+'.bin'))
const [file,volume,face]=await Promise.all(['head-volume','tissue','head-skin'].map(read))
const {rest}=JSON.parse(readFileSync('scripts/layers/ana-poses.json'))
rest[16]=cervical.pivot
const rig=layerRig(info,rest)
const {nodes,neck}=boundary({volume,skin:skinOf(volume)},null,file)
const data={...file.a,nodes,neck,face:face.a.base}
const cases=[]
for(const [name,deg,axis,scale=1] of [
  ['nod30',30,'pitch'],['lift30',-30,'pitch'],['right55',-55,'yaw'],['left55',55,'yaw'],['tilt30',30,'roll'],
  ['rest',0,'yaw'],['small',10,'yaw'],['left',45,'yaw'],['right',-45,'yaw'],
  ['nod',22,'pitch'],['up',-22,'pitch'],['tilt',20,'roll'],['jaw',0,'jaw'],
  ['cheek',0,'face'],['small body',45,'yaw',.86],['tall body',45,'yaw',1.14],['repeat',45,'yaw']
]){
  const m=Float32Array.from({length:110*12},(_,i)=>+(i%12%5===0))
  const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a),[x,y,z]=rest[16]
  if(axis==='yaw')m.set([c,0,s,x-c*x-s*z,0,1,0,0,-s,0,c,z+s*x-c*z],192)
  if(axis==='pitch')m.set([c,-s,0,x-c*x+s*y,s,c,0,y-s*x-c*y,0,0,1,0],192)
  if(axis==='roll')m.set([1,0,0,0,0,c,-s,y-c*y+s*z,0,s,c,z-s*y-c*z],192)
  cases.push({name,scale,m:Array.from(rig(m),x=>x*scale)})
}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage()
  await page.route('**/*',r=>{
    const name=new URL(r.request().url()).pathname.slice(1)
    if(!name)return r.fulfill({body:'<!doctype html>',contentType:'text/html'})
    if(Object.hasOwn(data,name))return r.fulfill({body:Buffer.from(data[name].buffer,data[name].byteOffset,data[name].byteLength)})
    if(!['ana/head-volume.js','ana/tet-graph.js','characters/layer-rig.js','characters/shoulder-blade.js'].includes(name))return r.abort()
    return r.fulfill({body:readFileSync('src/engine/'+name),contentType:'text/javascript'})
  })
  await page.goto('https://ana.test/')
  page.on('console',m=>console.log(m.text().slice(0,320)))
  const results=await page.evaluate(async({cases,exterior,fields,types})=>{
    const {headVolume}=await import('./ana/head-volume.js')
    const a={}
    await Promise.all(Object.entries(types).map(async ([k,type])=>a[k]=new window[type](await (await fetch(k)).arrayBuffer())))
    const device=await (await navigator.gpu.requestAdapter()).requestDevice()
    const errors=[]
    device.onuncapturederror=e=>errors.push(e.error.message)
    const U=GPUBufferUsage
    const buf=(size,flags=U.STORAGE)=>device.createBuffer({size,usage:flags|U.COPY_DST})
    const rig=buf(4*cases[0].m.length),way=buf(a.nodes.length/12*16)
    const positions=buf(a.face.byteLength),uniform=buf(48,U.UNIFORM)
    const head=await headVolume(device,{a,exterior,fields},a.nodes,a.neck,rig,way,{uniform,jawRow:0,moving:[positions]})
    const read=buf(head.state.size,U.MAP_READ)
    const measures=[]
    function det(t,u){
      const diff=(r,k)=>{
        const i=a.tet[t+r],j=a.tet[t]
        return a.node[3*i+k]-a.node[3*j+k]+(u?u[12*i+k]-u[12*j+k]:0)
      }
      const x=diff(1,0),y=diff(1,1),z=diff(1,2)
      const d=diff(2,0),e=diff(2,1),f=diff(2,2)
      const g=diff(3,0),h=diff(3,1),l=diff(3,2)
      return x*(e*l-f*h)-y*(d*l-f*g)+z*(d*h-e*g)
    }
    for(const {name,m,scale} of cases){
      device.queue.writeBuffer(rig,0,Float32Array.from(m))
      const angle=name==='jaw'?-.20:0,c=Math.cos(angle),s=Math.sin(angle)
      device.queue.writeBuffer(uniform,0,new Float32Array([c,-s,0,.02*(1-c)+1.60*s,s,c,0,1.60*(1-c)-.02*s,0,0,1,0]))
      const moving=a.face.slice()
      if(name==='cheek')for(let k=0;k<moving.length;k+=3){
        const d=Math.hypot(moving[k]-.095,moving[k+1]-1.60,moving[k+2]-.034)
        moving[k+1]+=.004*Math.exp(-(d*d)/.0005)
      }
      device.queue.writeBuffer(positions,0,moving)
      const cmd=device.createCommandEncoder(),pass=cmd.beginComputePass()
      head.solve(pass);pass.end()
      cmd.copyBufferToBuffer(head.state,0,read,0,read.size)
      device.queue.submit([cmd.finish()])
      await read.mapAsync(GPUMapMode.READ)
      if(errors.length)throw Error(errors.join('/'))
      const u=new Float32Array(read.getMappedRange())
      let lo=Infinity,hi=0,flips=0,V=0,V0=0,peak=0,seam=0,skull=0,bad
      for(let t=0;t<a.tet.length;t+=4){
        const v=det(t,u),r=det(t),J=v/r
        if(J<lo)bad=t/4
        lo=Math.min(lo,J);hi=Math.max(hi,J);if(J<=0)flips++
        V+=v;V0+=r
      }
      const travel=i=>Math.hypot(...u.subarray(i*12,i*12+3))
      for(let i=0;i<exterior;i++)peak=Math.max(peak,travel(i))
      for(const i of a.inner)skull=Math.max(skull,travel(i))
      for(let r=0;r<a.neck.length;r++){
        const j=12*a.neck[r]
        for(let k=0;k<3;k++){
          let expected=0
          for(let l=0;l<4;l++){
            const q=12*a.nodes[j+8+l]+4*k
            expected+=a.nodes[j+4+l]*(m[q]*a.nodes[j]+m[q+1]*a.nodes[j+1]+m[q+2]*a.nodes[j+2]+m[q+3])
          }
          seam=Math.max(seam,Math.abs(expected-u[12*(exterior+r)+8+k])*1000)
        }
      }
      measures.push({name,lo,hi,flips,volume:V/V0,peak,seam,skull,bad})
      read.unmap()
    }
    head.close();device.destroy()
    return measures
  },{cases,exterior:file.exterior,fields:file.fields,types:Object.fromEntries(Object.entries(data).map(([k,v])=>[k,v.constructor.name]))})
  console.table(results.map(row=>Object.fromEntries(Object.entries(row).map(([k,v])=>[k,typeof v==='number'?+v.toFixed(5):v]))))
  const reference=results.find(m=>m.name==='left')
  for(const m of results){
    if(['repeat','small body','tall body'].includes(m.name)){
      for(const key of ['lo','hi','volume','peak']){
        assert.ok(Math.abs(m[key]-reference[key])<.002,m.name+' '+key)
      }
    }
    assert.ok(m.lo>0 && m.flips===0 && Number.isFinite(m.hi),m.name)
    assert.ok(Math.abs(1-m.volume)<.06 && m.skull===0 && m.seam<.002,m.name)
    assert.ok(m.name==='rest'?m.peak<.01:m.peak>.2,m.name)
  }
}finally{await browser.close()}
