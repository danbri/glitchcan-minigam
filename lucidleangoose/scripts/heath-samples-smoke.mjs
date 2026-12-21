// Run after building reflex.js. Set HEATH_SHOTS to save the matched views.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {dressSource} from './heath-wardrobe.mjs'
import {surfaceKeys} from '../src/engine/characters/heath-samples.js'
import {stateFloats} from '../src/engine/characters/reflex-balance.js'

const base='docs/studies/picture-house/',root='https://heath.test/'
const out=process.env.HEATH_SHOTS
if(out)mkdirSync(out,{recursive:true})
const source=readFileSync(base+'heath-human-F.bin')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try{
  const p=await browser.newPage({viewport:{width:446,height:630}})
  await p.route('**/*',r=>{
    const url=r.request().url(),name=new URL(url).pathname.slice(1)
    if(!url.startsWith(root)||!['gestures.js','gestures.css','reflex.html','reflex.js','heath-body.bin','heath-envelope.bin','heath-human-F.bin'].includes(name)){
      return r.fulfill({status:404})
    }
    return r.fulfill({path:base+name})
  })
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.addInitScript(bodyBytes=>{
    let frame,device,submitted,body,vertices,records,cells,ms=1000
    const U=GPUBufferUsage
    const create=GPUDevice.prototype.createBuffer
    GPUDevice.prototype.createBuffer=function(desc){
      device=this
      const buffer=create.call(this,desc)
      if(desc.size===bodyBytes&&(desc.usage&U.STORAGE)&&(desc.usage&U.COPY_SRC))body??=buffer
      if(desc.label==='Fitted vertices')vertices=buffer
      if(desc.label==='Surface records')records=buffer
      return buffer
    }
    const write=GPUQueue.prototype.writeBuffer
    GPUQueue.prototype.writeBuffer=function(buffer,offset,data,...rest){
      if(buffer.label==='Material cells')cells=new Uint32Array(data)
      return write.call(this,buffer,offset,data,...rest)
    }
    const submit=GPUQueue.prototype.submit
    GPUQueue.prototype.submit=function(commands){submitted=true;return submit.call(this,commands)}
    window.requestAnimationFrame=f=>{frame=f;return 1}
    window.paint=async(dt,save)=>{
      if(balance.dataset.failed)throw Error(document.getElementById('status').textContent)
      if(!frame)return false
      submitted=false
      const start=performance.now()
      await frame(ms+=dt)
      if(!submitted)return false
      const image=save?balance.toDataURL('image/jpeg',.95):null
      await device.queue.onSubmittedWorkDone()
      return {image,elapsed:performance.now()-start,...balance.dataset}
    }
    // Copy only the requested records and their triangle corners. Never map
    // a working buffer or add a readback to the shipping animation loop.
    window.snapshot=async rows=>{
      const staging=device.createBuffer({size:bodyBytes+rows.length*100,usage:U.COPY_DST|U.MAP_READ})
      try{
        const cmd=device.createCommandEncoder()
        cmd.copyBufferToBuffer(body,0,staging,0,bodyBytes)
        let offset=bodyBytes
        for(const [index,...corners] of rows){
          cmd.copyBufferToBuffer(records,index*64,staging,offset,64)
          offset+=64
          for(const vertex of corners){
            cmd.copyBufferToBuffer(vertices,vertex*80+16,staging,offset,12)
            offset+=12
          }
        }
        device.queue.submit([cmd.finish()])
        await staging.mapAsync(GPUMapMode.READ)
        const data=staging.getMappedRange()
        return {
          body:Array.from(new Uint32Array(data,0,bodyBytes/4)),
          samples:rows.map(([index],i)=>[cells[index],...new Float32Array(data,bodyBytes+i*100,25)])
        }
      }finally{staging.destroy()}
    }
  },stateFloats*8)
  async function paint(dt,id){
    for(let i=0;i<400;i++){
      assert.deepEqual(errors,[])
      const result=await p.evaluate(([dt,save])=>paint(dt,save),[dt,!!(out&&id)])
      if(result){
        if(result.image)writeFileSync(out+'/'+id+'.jpg',Buffer.from(result.image.split(',')[1],'base64'))
        return result
      }
      await p.waitForTimeout(50)
    }
    assert.fail('No WebGPU frame for '+id)
  }
  for(const [person,look] of [['ana','flight'],['mira2','terracotta']]){
    const {bytes,indices}=dressSource(source.buffer.slice(source.byteOffset,source.byteOffset+source.byteLength),'F',look,person)
    const keys=surfaceKeys(bytes,indices)
    const rows=Array.from({length:256},(_,i)=>{
      const index=Math.floor(i*(keys.length-1)/255),face=(keys[index]>>>12)*3
      return [index,...indices.subarray(face,face+3)]
    })
    // The straight line through the sole is parallel to local +X.
    // Select its two ends from the actual fitted right shoe.
    const xyz=new Int16Array(bytes.buffer,bytes.byteOffset,bytes.length/2)
    const sole=Array.from({length:bytes.length/24},(_,i)=>i).filter(i=>
      xyz[12*i+3]>0&&xyz[12*i+1]===-820&&bytes[24*i+18]===255)
    sole.sort((i,j)=>xyz[12*i]-xyz[12*j])
    const heel=sole[0],toe=sole.at(-1)
    assert.ok(xyz[12*toe]-xyz[12*heel]>1900)
    assert.equal(xyz[12*toe+2],xyz[12*heel+2])
    const shoePitch=async()=>{
      const {samples,body}=await p.evaluate(row=>snapshot([row]),[0,heel,toe,toe])
      const v=samples[0],dx=v[20]-v[17],dy=v[21]-v[18],dz=v[22]-v[19]
      const angle=Math.atan2(-Math.sign(dy)*Math.hypot(dy,dz),dx)
      const pitch=new Float32Array(new Uint32Array(body).buffer)[4]
      assert.ok(Math.abs(angle-pitch)<.00002,'fitted sole left solved foot')
      return {sole:angle*180/Math.PI,foot:pitch*180/Math.PI}
    }
    let maxError=0
    function check(samples){
      let visible=0
      const centres=samples.map(([key,...r],i)=>{
        assert.equal(key,keys[rows[i][0]])
        assert.ok(r.every(Number.isFinite))
        const n=(key>>>8)&15,k=key&255,row=Math.floor(Math.sqrt(k)),cell=k-row*row
        // Centroid of an upright or inverted cell in the triangular grid.
        const u=(Math.floor(cell/2)+(cell%2?2:1)/3)/n
        const v=(row-Math.floor(cell/2)+(cell%2?-1:1)/3)/n
        const centre=r.slice(0,3)
        for(let j=0;j<3;j++){
          const expected=(1-u-v)*r[16+j]+u*r[19+j]+v*r[22+j]
          maxError=Math.max(maxError,Math.abs(centre[j]-expected))
        }
        assert.ok(maxError<1e-6,'splat centre drifted from its fitted triangle')
        assert.ok(Math.abs(Math.hypot(...r.slice(4,8))-1)<1e-5,'rotation must be a unit quaternion')
        assert.ok(r.slice(8,11).every(s=>s>0))
        if(r[15]>0)visible++
        return centre
      })
      assert.ok(visible>samples.length*.9)
      return centres
    }
    // Test a deep link before switching layers. A missing shader source
    // previously broke both direct loading and the on-page selector.
    const start=person==='ana'?'surface':'samples'
    await p.goto(root+'reflex.html?solver=avbd&test=pushoff&roll=full&speed=1&model='+start+'&person='+person+'&outfit='+look)
    const first=await paint(0)
    assert.equal(+first.mode,start==='surface'?13:14)
    assert.equal(+first.surfels,keys.length)
    await p.selectOption('#mode','12',{force:true})
    // Start the second swing, with the right foot off the ground.
    for(let i=0;i<17;i++)await paint(80)
    await p.evaluate(()=>document.getElementById('stop').click())
    const view=async(mode,name)=>{
      await p.selectOption('#mode',String(mode),{force:true})
      const state=await paint(80,person+'-'+name)
      assert.equal(+state.mode,mode)
      assert.equal(state.garment,look)
      assert.equal(+state.surfels,mode===12?0:keys.length)
      if(process.argv.includes('--cost')){
        const times=[]
        for(let i=0;i<4;i++){
          await p.evaluate(()=>document.getElementById('region').onchange())
          times.push(Math.round((await paint(0)).elapsed))
        }
        console.log(person,name,'warm wall ms',times)
      }
      return p.evaluate(rows=>snapshot(rows),mode===12?[]:rows)
    }
    const mesh=await view(12,'mesh')
    const spaced=await view(14,'samples')
    const surface=await view(13,'surface')
    const shoe=await shoePitch()
    assert.ok(shoe.foot>12,person+' should have visible toe-down pitch')
    await p.mouse.move(220,286);await p.mouse.down();await p.mouse.move(325,286);await p.mouse.up()
    await paint(80,person+'-turned')
    const turned=await p.evaluate(rows=>snapshot(rows),rows)
    assert.deepEqual(spaced.body,mesh.body,'the paused AVBD pose changed')
    const centres=check(spaced.samples)
    for(const other of [surface,turned]){
      assert.deepEqual(other.body,mesh.body,'the paused AVBD pose changed')
      assert.deepEqual(check(other.samples),centres,'view changed the splat centres')
    }
    await p.evaluate(()=>document.getElementById('stop').click())
    await paint(80)
    const moving=await p.evaluate(rows=>snapshot(rows),rows)
    assert.notDeepEqual(moving.body,mesh.body)
    const moved=check(moving.samples).filter((c,i)=>c.some((x,j)=>Math.abs(x-centres[i][j])>1e-5)).length
    assert.ok(moved>rows.length/2,'splats failed to follow the moving body')
    console.log(person,look,{shoe,count:keys.length,checked:rows.length,maxError,moved})
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
