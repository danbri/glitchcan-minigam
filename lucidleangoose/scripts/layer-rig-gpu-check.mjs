// Compare the same poses and body scales on two independent GPU actors.
import { gunzipSync } from 'node:zlib'
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { poser, POSES } from './layers/body-poses.mjs'
import { NM, boneIndex, carry, layerRig } from '../src/engine/characters/layer-rig.js'
import cervical from '../src/engine/characters/muscle-body/cervical.json' with { type:'json' }
import info from '../src/engine/ana/bone-rig.json' with { type:'json' }

const packed=gunzipSync(readFileSync(new URL('../public/characters/ana-body-bones.bin',import.meta.url)))
const {bodies}=JSON.parse(packed.subarray(8,8+packed.readUInt32LE(4)))
const head=['skin','bones'].flatMap(part=>{
  const data=gunzipSync(readFileSync(new URL('../public/characters/ana-head-'+part+'.bin',import.meta.url)))
  return JSON.parse(data.subarray(8,8+data.readUInt32LE(4))).bodies.map(({name,matrix,lo,h,size})=>({name,matrix,lo,h,size}))
})
const folder=fileURLToPath(new URL('../src/engine/characters/',import.meta.url))
const {rest}=JSON.parse(readFileSync(new URL('layers/ana-poses.json',import.meta.url)))
rest[16]=cervical.pivot
const pose=poser(info,rest)
const cases={standing:{}, ...POSES, reach:{upper:[-121,0,0],fore:[0,81,32],'fore/1':[0,-75,5],head:[5,38,-12]},
  turn:{pelvis:[0,-151,0],head:[22,20,25]}, side:{pelvis:[112,0,0]}, roll:{pelvis:[0,0,169]}}
const frames=Object.entries(cases).map(([name,joints])=>[name,[...pose(joints).subarray(0,12*NM)]])
// Sample the solved figure before head placement. Include each run's
// worst disc registration, even if it falls between the regular samples.
if(process.argv.includes('--motion')){
  const {who,root}=await import('./garments/figure-node.mjs')
  const figure=await import(new URL('docs/studies/rummage/figure.js',root))
  await figure.frames()
  for(const [name,shove] of [['dance',false],['dance',true],['push',true]]){
    const run=shove?name+'-shove':name
    const actor=await (await import('../src/engine/ana/'+name+'.js'))[name](who)
    if(actor.rest[16].some((v,k)=>Math.abs(v-cervical.pivot[k])>1e-7))throw Error('Stale controller neck pivot')
    const inside=layerRig(info,actor.rest)
    let worst,peak=-1,atlas=0
    for(let i=0;i<180;i++){
      if(i===30&&shove)actor.push(24,[-1,.5])
      actor.advance(1/60)
      if(actor.fallen)throw Error('Early fall in '+run+' frame '+i)
      const input=figure.matrices(actor.links,actor.rest,actor.fingers,true)
      const m=inside(input)
      const gap=(p,row)=>1000*Math.hypot(...carry(m,row,p).map((v,k)=>v-carry(m,row+1,p)[k]))
      atlas=Math.max(atlas,gap(info.atlas,boneIndex('neck 2')))
      const error=Math.max(...info.disc.slice(17).map((p,j)=>gap(p,boneIndex('v:'+(17+j)))))
      if(!Number.isFinite(error))throw Error('Invalid cervical frame '+name+' '+i)
      const sample=()=>[run+i,[...input.subarray(0,12*NM)]]
      if(error>peak){peak=error;worst=sample()}
      if(i%30===0)frames.push(sample())
    }
    actor.close?.()
    console.log(run,{atlasMm:atlas,discMm:peak,worst:worst[0]})
    if(!(atlas<.001&&peak<(shove?1.6:.2)))throw Error('Cervical registration regression in '+run)
    frames.push(worst)
  }
}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage()
  page.on('console',m=>console.log(m.text().slice(0,600)))
  await page.route('**/*',r=>{
    const url=new URL(r.request().url())
    if(url.origin!=='https://rig.test')return r.abort()
    if(url.pathname==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html>'})
    if(!/^\/[a-z-]+\.js$/.test(url.pathname))return r.abort()
    return r.fulfill({path:folder+url.pathname.slice(1),contentType:'text/javascript'})
  })
  await page.goto('https://rig.test/')
  console.log(await page.evaluate(async({frames,info,rest,bodies,head})=>{
    const {createLayerPalette}=await import('./layer-rig-gpu.js')
    const {layerRig,NM,COUNT,EXTRA,boneIndex}=await import('./layer-rig.js')
    const {bonePlacement,headPlacement}=await import('./bone-placement.js')
    const {flight,turnField,fieldCentre}=await import('./field-explode.js')
    const device=await (await navigator.gpu.requestAdapter()).requestDevice()
    const U=GPUBufferUsage, size=48*COUNT
    const buf=(size,usage)=>device.createBuffer({size,usage})
    const errors=[]
    device.onuncapturederror=e=>errors.push(e.error.message)
    const actors=[]
    for(const scale of [.91,1.08]){
      const source=buf(48*NM,U.STORAGE|U.COPY_DST)
      actors.push({scale,source,rig:await createLayerPalette(device,source,info),cpu:layerRig(info,rest)})
    }
    const pieces=bodies.flatMap((b,i)=>(b.pair?[0,1]:[0]).map(left=>({
      i,left,gristle:b.kind==='cartilage',matrix:boneIndex(b.name,left),
    }))).sort((a,b)=>a.gristle-b.gristle)
    const output=buf(80*pieces.length,U.STORAGE|U.COPY_SRC)
    const place=await bonePlacement(device,actors[0].rig.world,bodies,pieces,output)
    const jawRow=6, uniform=buf(16*(jawRow+3),U.UNIFORM|U.COPY_DST)
    const skull=buf(48*head.length,U.STORAGE|U.COPY_SRC)
    const cranial=await headPlacement(device,actors[1].rig.world,head,{uniform,jawRow},skull)
    const offset=size*4+output.size
    const read=buf(offset+skull.size,U.MAP_READ|U.COPY_DST)
    let headPeak=0
    let piecePeak=0
    let peak=0,worst,poses=0
    const rotation=a=>[Math.cos(a),-Math.sin(a),0,Math.sin(a),Math.cos(a),0,0,0,1]
    for(const measured of [true,false])for(let f=0;f<frames.length;f++){
      const cmd=device.createCommandEncoder(), expected=[]
      for(const [index,{scale,source,rig,cpu}] of actors.entries()){
        const [name,data]=frames[(f+3*index)%frames.length]
        const M=Float32Array.from(data,(v,k)=>scale*(v+(k%12===3?index*1.75:0)))
        if(measured)M.girdles=[1,-1].map(s=>({rotation:rotation(.13*s),blade:rotation(-.31*s),
          pivot:[.01,1.445,s*.028],ac:[-.02,1.4,s*.16]}))
        device.queue.writeBuffer(source,0,M)
        rig.update(M,rest)
        const want=cpu(M)
        for(const [j,buffer] of [rig.world,rig.unit].entries()){
          cmd.copyBufferToBuffer(buffer,0,read,expected.length*size,size)
          expected.push({name,values:want,factor:j?1/scale:1})
        }
        poses++
      }
      const amount=[0,.41,1,0][f%4], shoes=f%2,closed=f%3===0
      place.update(.625,shoes,closed,amount)
      const a=f%2?.26:0, c=Math.cos(a), s=Math.sin(a)
      const jaw=Float32Array.of(c,s,0,-1.58*s,-s,c,0,1.58*(1-c),0,0,1,0)
      device.queue.writeBuffer(uniform,16*jawRow,jaw)
      cranial.encode(cmd,amount)
      cmd.copyBufferToBuffer(skull,0,read,offset,skull.size)
      cmd.copyBufferToBuffer(output,0,read,4*size,output.size)
      device.queue.submit([cmd.finish()])
      await read.mapAsync(GPUMapMode.READ)
      const actual=new Float32Array(read.getMappedRange())
      for(const [n,{name,values,factor}] of expected.entries())for(let i=0;i<values.length;i++){
        const error=Math.abs(actual[n*12*COUNT+i]-values[i]*factor)
        if(!Number.isFinite(error))throw Error('Invalid value '+name+' '+i)
        if(error>peak){peak=error;worst=[actual[n*12*COUNT+i],values[i]*factor,measured,n,name,EXTRA[Math.floor(i/12)-NM]??Math.floor(i/12),i%12]}
      }
      const meta=new Uint32Array(actual.buffer,4*size)
      for(const [k,{i,left,matrix,gristle}] of pieces.entries()){
        const b=bodies[i], o=20*k
        const hand=b.name==='palm'||b.name.startsWith('finger:')
        const hidden=hand?closed:b.name==='foot'?shoes:b.name==='shod'?!shoes:false
        if(meta[o+12]!==i || meta[o+13]!==+gristle || meta[o+14]!==left || meta[o+15]!==+hidden ||
          actual[size+o+16]!== (b.name==='chest' ? .625 : 0))throw Error('Wrong attributes for '+b.name)
        const ref=expected[0].values.slice(12*matrix,12*matrix+12)
        if(left)for(const c of [2,6,10])ref[c]*=-1
        const p=fieldCentre(b)
        if(amount)turnField(ref,0,p,flight('bone',b.name,b.pair?(left?-1:1):0,k,p,amount))
        for(let j=0;j<12;j++){
          const delta=Math.abs(ref[j]-actual[size+o+j])
          if(!(delta<2e-5))throw Error(JSON.stringify({delta,k,j,name:b.name,left,amount}))
          piecePeak=Math.max(piecePeak,delta)
        }
      }
      for(const [i,b] of head.entries()){
        const row=b.name.startsWith('neck ')?boneIndex('v:'+(25-Number(b.name.slice(5)))):boneIndex('head')
        const m=expected[2].values.subarray(row*12,row*12+12), ref=m.slice()
        if(b.name==='mandible')for(let r=0;r<12;r+=4)for(let j=0;j<4;j++){
          ref[r+j]=m[r]*jaw[j]+m[r+1]*jaw[4+j]+m[r+2]*jaw[8+j]+(j===3?m[r+3]:0)
        }
        const p=fieldCentre(b)
        if(amount&&b.name!=='skin'&&b.name!=='seams')turnField(ref,0,p,flight('bone',b.name,0,100+i,p,amount))
        for(let j=0;j<12;j++){
          const delta=Math.abs(ref[j]-actual[offset/4+12*i+j])
          if(!(delta<2e-5))throw Error(JSON.stringify({delta,j,name:b.name,amount,a}))
          headPeak=Math.max(headPeak,delta)
        }
      }
      read.unmap()
    }
    if(errors.length)throw Error(errors.join('\n'))
    if(peak>2e-5)throw Error(JSON.stringify({peak,worst}))
    for(const a of actors){a.rig.destroy();a.source.destroy()}
    cranial.destroy();skull.destroy();uniform.destroy()
    place.destroy();output.destroy();read.destroy()
    return {poses,matrices:COUNT,peak,worst,pieces:pieces.length,piecePeak,head:head.length,headPeak}
  },{frames,info,rest,bodies,head}))
}finally{await browser.close()}
