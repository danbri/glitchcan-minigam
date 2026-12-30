// node scripts/holosuite-check.mjs <production build folder> <captures> [--activation|--surface-pair|--skin|--tissue|--parts|--dressed|--inertia|--face|--palms [--gesture]|--shadowbox [--overhead]|--fibres [--raise]|--tets [--hands [--activation]|--head]|--support|--stance]
import { chromium } from 'playwright'
import { existsSync, mkdirSync } from 'node:fs'
import { resolve,sep } from 'node:path'
import assert from 'node:assert/strict'

const root=resolve(process.argv[2]),out=resolve(process.argv[3])
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan'],
})
try{
  const trained=process.argv.includes('--trained')
  const stance=trained||process.argv.includes('--stance'), brain=trained||process.argv.includes('--brain')
  const support=stance || process.argv.includes('--support')
  const face=process.argv.includes('--face'), tets=process.argv.includes('--tets')
  const headTets=tets && process.argv.includes('--head')
  const handTets=tets && process.argv.includes('--hands')
  const inertia=process.argv.includes('--inertia')
  const parts=process.argv.includes('--parts')
  // Keep the phone layout and all simulation steps when testing the
  // compute dispatches with a smaller framebuffer on a software adapter.
  const palms=process.argv.includes('--palms')
  const measurePalms=palms && process.argv.includes('--gesture')
  const pair=process.argv.includes('--surface-pair')
  const shadowbox=process.argv.includes('--shadowbox')
  const activation=process.argv.includes('--activation')
  const fibres=!handTets && (activation || pair || shadowbox || palms || process.argv.includes('--fibres'))
  const low=process.argv.includes('--small-buffer') && process.argv.includes('--tissue')
  const page=await browser.newPage(face||tets||support||fibres ? {viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'} : inertia ? {viewport:{width:390,height:844},hasTouch:true,deviceScaleFactor:.5} : low ? {viewport:{width:390,height:710},hasTouch:true,deviceScaleFactor:.25} : parts ? {viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'} : {viewport:{width:1440,height:946}})
  if(measurePalms)await (await import('./ana-palm-clearance.mjs')).trackPalms(page)
  page.setDefaultTimeout(face||tets||support||fibres||low||inertia?1200000:540000)
  const errors=[]
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),p=resolve(root,decodeURIComponent(u.pathname.slice(1)))
    if(u.origin==='https://suite.test'&&p.startsWith(root+sep)&&existsSync(p))return r.fulfill({path:p})
    console.log('missing',u.pathname);return r.abort()
  })
  page.on('console',m=>{ if(m.type()==='error'){console.error(m.text().slice(0,320));errors.push(m.text())} })
  if(face||tets||support||fibres||low||inertia){
    page.on('console',m=>{if(m.text().startsWith('Stage '))console.log(m.text())})
    await page.addInitScript(()=>{
      let last
      new MutationObserver(()=>{
        const title=document.querySelector('#loading b')?.textContent
        if(title && title!==last){console.log('Stage '+title);last=title}
      }).observe(document,{childList:true,subtree:true})
    })
  }
  page.on('pageerror',e=>{console.error(e.stack.slice(0,550));errors.push(e.message)})
  const skin=process.argv.includes('--skin'), tissue=process.argv.includes('--tissue')
  if(headTets)await page.addInitScript(()=>{
    // Inspect the real published GPU positions between paused frames.
    const create=GPUDevice.prototype.createBuffer
    GPUDevice.prototype.createBuffer=function(desc){
      const buffer=create.call(this,desc)
      if(desc.label==='Head tissue · displacement'){
        window.readHead=async()=>{
          const out=create.call(this,{size:buffer.size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
          const cmd=this.createCommandEncoder()
          cmd.copyBufferToBuffer(buffer,0,out,0,buffer.size)
          this.queue.submit([cmd.finish()])
          await out.mapAsync(GPUMapMode.READ)
          const floats=new Float32Array(out.getMappedRange())
          const xyz=Array.from(floats.filter((_,i)=>i%12>=8 && i%12<11))
          out.unmap()
          out.destroy()
          return xyz
        }
      }
      return buffer
    }
  })
  if(handTets)await page.addInitScript(count=>{
    // Instrument only the browser test. The app never maps these buffers.
    const create=GPUDevice.prototype.createBuffer
    let device,activation,glow
    GPUDevice.prototype.createBuffer=function(desc){
      const palm=desc.label==='Hand tissue · recruitment'
      const overlay=desc.label==='Holosuite · muscle activation' && desc.size===4*count
      if(!palm && !overlay)return create.call(this,desc)
      device=this
      const buffer=create.call(this,{...desc,usage:desc.usage|GPUBufferUsage.COPY_SRC})
      if(palm)activation=buffer
      if(overlay)glow=buffer
      return buffer
    }
    window.palmEffort=async groups=>{
      const size=4*count
      const dst=device.createBuffer({size:2*size,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
      const cmd=device.createCommandEncoder()
      cmd.copyBufferToBuffer(activation,0,dst,0,size)
      if(glow)cmd.copyBufferToBuffer(glow,0,dst,size,size)
      device.queue.submit([cmd.finish()])
      await dst.mapAsync(GPUMapMode.READ)
      const data=new Float32Array(dst.getMappedRange())
      const sides=groups.map(ids=>ids.map(i=>data[i]))
      const same=!!glow && data.subarray(0,count).every((v,i)=>v===data[count+i])
      dst.destroy()
      return {sides,same}
    }
    const passes=window.handPasses={prepare:0,loadTargets:0,relax:0,publish:0}
    const proto=GPUComputePassEncoder.prototype, set=proto.setPipeline, run=proto.dispatchWorkgroups
    const bound=new WeakMap()
    proto.setPipeline=function(pipe){
      bound.set(this,pipe.label)
      return set.call(this,pipe)
    }
    proto.dispatchWorkgroups=function(...args){
      const label=bound.get(this)??''
      if(label.startsWith('Hand tissue · '))passes[label.split(' · ')[1]]++
      return run.apply(this,args)
    }
  },(await import('../src/engine/ana/anatomy-gpu.js')).muscleCount)
  if(parts)await page.addInitScript(()=>{
    const counts=window.headCounts={placements:0,uploads:0}
    const set=GPUComputePassEncoder.prototype.setPipeline, write=GPUQueue.prototype.writeBuffer
    GPUComputePassEncoder.prototype.setPipeline=function(pipeline){
      if(pipeline.label==='Anatomy · SDF head')counts.placements++
      return set.call(this,pipeline)
    }
    GPUQueue.prototype.writeBuffer=function(...args){
      if(args[0].label==='Head · bones')counts.uploads++
      return write.apply(this,args)
    }
  })
  const dressed=process.argv.includes('--dressed')
  if(fibres)await page.addInitScript(()=>{
    const stats=window.bands={bundles:0,mask:0,palms:0,shadows:0}
    const proto=GPURenderPassEncoder.prototype, draw=proto.drawIndexed, set=proto.setPipeline
    const bind=new WeakMap()
    proto.setPipeline=function(pipe){bind.set(this,pipe.label);return set.call(this,pipe)}
    proto.drawIndexed=function(...a){
      if(bind.get(this)==='Facial muscles')stats.bundles=a[1]
      if(bind.get(this)==='Palm muscles')stats.palms=a[1]
      if(bind.get(this)==='Palm muscles · shadow')stats.shadows=a[1]
      return draw.apply(this,a)
    }
    const compute=GPUComputePassEncoder.prototype, start=compute.setPipeline
    compute.setPipeline=function(pipe){
      if(pipe.label==='Head · corners')stats.mask++
      return start.call(this,pipe)
    }
  })
  // Optional on software adapters. Exercise the complete compute path and
  // compositor lifecycle, skipping raster draws. Use --fibres for pixels.
  if(tissue && process.argv.includes('--compute-only')){
    console.log('Compute and layer transitions only, no raster draws')
    await page.addInitScript(()=>{
      const pass=GPURenderPassEncoder.prototype
      for(const method of ['draw','drawIndexed','drawIndirect','drawIndexedIndirect'])pass[method]=()=>{}
    })
  }
  if(tissue||dressed) {
    await page.setViewportSize({width:390,height:710})
    await page.addInitScript(()=>{
      const counts=window.tissueCounts={settling:0,targets:0,snapshots:0,waves:0,solves:0,lattice:0,copies:0,glides:0,boneWrites:0,bytes:0,rigs:0,placements:0,primary:0,hostFigure:0,surfaces:0,hostSurface:0,joins:0,skinCopies:0,extraPoses:0}
      const set=GPUComputePassEncoder.prototype.setPipeline
      GPUComputePassEncoder.prototype.setPipeline=function(pipeline){
        if(pipeline.label==='Tissue · prepare poses')counts.settling++
        if(pipeline.label==='Tissue · back glide')counts.glides++
        if(pipeline.label==='Anatomy · primary figure')counts.primary++
        if(pipeline.label==='Anatomy · SDF surface finish')counts.surfaces++
        if(pipeline.label==='Anatomy · layer rig')counts.rigs++
        if(pipeline.label==='Anatomy · SDF bones')counts.placements++
        return set.call(this,pipeline)
      }
      const write=GPUQueue.prototype.writeBuffer
      GPUQueue.prototype.writeBuffer=function(...args){
        if(['Ana · suit, shapes','Join · form'].includes(args[0].label))counts.hostSurface++
        if(args[0].label==='Tissue · bones')counts.boneWrites++
        if(args[0].label==='Anatomy · shoulders'||(args[0].label==='Ana · bones'&&[0,48*253].includes(args[1])))counts.hostFigure++
        if(['Bones · places','Swing · bones','Anatomy · world','Anatomy · reference metres'].includes(args[0].label))counts.extraPoses++
        if(args[0].label==='Tissue · lattice')counts.bytes+=args[2].byteLength
        return write.apply(this,args)
      }
      const proto=GPUCommandEncoder.prototype
      const begin=proto.beginComputePass, copy=proto.copyBufferToBuffer
      proto.beginComputePass=function(desc) {
        if(desc?.label==='Tissue')counts.solves++
        if(desc?.label==='Tissue · lattice')counts.lattice++
        return begin.call(this,desc)
      }
      proto.copyBufferToBuffer=function(...args) {
        if(args[0]?.label==='Anatomy · SDF surface pose' && args[2]?.label==='Join · form')counts.joins++
        if(args[0]?.label==='Anatomy · SDF surface pose' && args[2]?.label==='Ana · suit, shapes')counts.skinCopies++
        if(args[0]?.label==='Tissue · settling frames')counts.targets++
        if(args[2]?.label==='Tissue · initial frame')counts.snapshots++
        if(args[0]?.label==='Swing · node displacement' && args[2]?.label==='Tissue · state')counts.waves++
        if(args[0]?.label==='Tissue · state')counts.copies++
        return copy.apply(this,args)
      }
    })
  }
  if(pair)await page.addInitScript(()=>{
    // Observe the actual buffers consumed by both production pipelines.
    const make=GPUDevice.prototype.createBuffer
    const buffers=new Map()
    GPUDevice.prototype.createBuffer=function(d){
      if(!['Ana · suit, swing','Ana · suit, points','Ana · body','Ana · bones'].includes(d.label))return make.call(this,d)
      const b=make.call(this,{...d,usage:d.usage|GPUBufferUsage.COPY_SRC})
      buffers.set(d.label,b)
      window.measureSurfaces=async()=>{
        const read=async label=>{
          const src=buffers.get('Ana · '+label)
          if(!src)throw Error('Missing '+label+', found '+[...buffers.keys()])
          const dst=make.call(this,{size:src.size,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
          const cmd=this.createCommandEncoder()
          cmd.copyBufferToBuffer(src,0,dst,0,dst.size)
          this.queue.submit([cmd.finish()])
          await dst.mapAsync(GPUMapMode.READ)
          const data=dst.getMappedRange().slice(0)
          dst.destroy()
          return data
        }
        const [fabric,palette,offsets,rest]=await Promise.all(['body','bones','suit, swing','suit, points'].map(read))
        const f=new DataView(fabric), bones=new Float32Array(palette), skin=new Float32Array(offsets)
        const count=rest.byteLength/48, tilted=skin.length===count*8
        const skinShift=[], skinAngle=[], clothShift=[], clothAngle=[]
        const length=(a,i)=>Math.hypot(a[i],a[i+1],a[i+2])
        const degrees=x=>2*Math.asin(Math.min(1,x))*180/Math.PI
        for(let i=0;i<count;i++){
          skinShift.push(length(skin,4*i))
          if(tilted)skinAngle.push(degrees(length(skin,4*(i+count))))
        }
        for(let o=0;o+96<=fabric.byteLength;o+=96){
          if(![2,3].includes(f.getUint8(o+78)))continue
          const shift=[0,0,0], axis=[0,0,0]
          for(let k=0;k<4;k++){
            const i=4*(1536+f.getUint16(o+84+2*k,true)),w=f.getUint8(o+92+k)/255
            for(let c=0;c<3;c++){
              shift[c]+=1000*w*bones[i+c]
              if(tilted)axis[c]+=w*bones[i+4*4096+c]
            }
          }
          clothShift.push(length(shift,0))
          if(tilted)clothAngle.push(degrees(length(axis,0)))
        }
        const stats=a=>{a.sort((x,y)=>x-y);return [a.length,a[Math.floor(a.length*.95)],a.at(-1)]}
        return {tilted,skin:stats(skinShift),cloth:stats(clothShift),skinAngle:stats(skinAngle),clothAngle:stats(clothAngle)}
      }
      return b
    }
  })
  if(activation)await page.addInitScript(()=>{
    const create=GPUDevice.prototype.createTexture
    GPUDevice.prototype.createTexture=function(desc){
      if(desc.label!=='Holosuite · muscle activation')return create.call(this,desc)
      const heat=create.call(this,{...desc,usage:desc.usage|GPUTextureUsage.COPY_SRC})
      window.sampleHeat=async()=>{
        const {width,height}=heat, pitch=Math.ceil(width/64)*256
        const out=this.createBuffer({size:pitch*height,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
        const cmd=this.createCommandEncoder()
        cmd.copyTextureToBuffer({texture:heat},{buffer:out,bytesPerRow:pitch},[width,height])
        this.queue.submit([cmd.finish()])
        await out.mapAsync(GPUMapMode.READ)
        const pixels=new Uint8Array(out.getMappedRange())
        let cool=0,warm=0,sum=0,peak=0
        for(let y=0;y<height;y++)for(let x=0;x<width;x++){
          const i=pitch*y+4*x
          if(pixels[i]<100)continue
          sum+=pixels[i+1]
          peak=Math.max(peak,(pixels[i+1]/pixels[i])**2)
          if(pixels[i+1]<.31*pixels[i])cool++
          if(pixels[i+1]>.49*pixels[i])warm++
        }
        out.destroy()
        return {cool,warm,sum,peak}
      }
      return heat
    }
  })
  const html=existsSync(resolve(root,'holosuite.html'))?'holosuite.html':'index.html'
  await page.goto('https://suite.test/'+html+(trained?'?stance=1&brain=1&policy=ppo&release=0.25':stance && brain?'?stance=1&brain=1':stance?'?stance=1':activation && handTets?'?move=hands&layer=tets&view=right&activation=1':activation?'?activation=1&move=box&view=trunk':pair?'?layer=skin&view=trunk&move=box':shadowbox?'?layer=muscles&view=trunk&move=box':palms?'?layer=muscles&view=right&move=hands':fibres?'?layer=muscles&view=face&move=star':support?'?support=1':face?'?explode=Face':headTets?'?move=face&layer=tets&view=face':handTets?'?move=hands&layer=tets&view=right':tets?'?layer=tets&move=star&tighten=3':inertia?'?inertia=1':parts?'?explode=1':skin?'?layer=skin':tissue?'?layer=muscles':''),{waitUntil:'domcontentloaded'})
  const shot=async n=>{await page.screenshot({path:out+'/'+n+'.png'});console.log(n)}
  const click=async (id,v)=>page.click('[data-action="'+id+'"]'+(v?'[data-val="'+v+'"]':''))
  const tick=()=>page.locator('#tick').textContent().then(parseFloat)
  const step=async()=>{const t=await tick();await click('step');await page.waitForFunction(t=>parseInt(document.querySelector('#tick').textContent)>t,t);assert.equal(await tick(),t+4)}
  await page.waitForSelector('#loading')
  if(!skin && !face && !tets && !support)await shot('loading')
  else if(skin) {
    await page.evaluate(()=>document.fonts.ready)
    for(const width of [320,366,390,731,841,1440]) {
      await page.setViewportSize({width,height:844})
      const [toggle,stats]=await Promise.all(['.skin-toggle','.rail'].map(q=>page.locator(q).boundingBox()))
      assert.ok(toggle.width>40 && toggle.x+toggle.width<stats.x,'Skin overlaps telemetry at '+width)
    }
    console.log('Skin button fits desktop and phone')
  }
  await page.waitForFunction(()=>document.querySelector('#loading').hidden || document.querySelector('#live').textContent==='Offline')
  assert.deepEqual(errors,[])
  async function skipIntermediateDraws(){
    // Software adapters can skip intermediate raster draws. Keep every
    // controller, tissue and placement pass, then render the paused pose.
    await page.evaluate(()=>{
      const proto=GPURenderPassEncoder.prototype
      for(const key of ['draw','drawIndexed','drawIndirect','drawIndexedIndirect']){
        const draw=proto[key]
        proto[key]=function(...args){
          if(parseInt(document.querySelector('#tick').textContent)>=window.renderFrom)return draw.apply(this,args)
        }
      }
    })
  }
  if(activation && !handTets){
    await checkStage()
    const sample=async()=>{
      const data=await page.evaluate(()=>window.sampleHeat())
      console.log('Activity',await tick(),data)
      assert.ok(data.sum>0)
      return data
    }
    await step()
    const first=await sample()
    await step()
    const second=await sample()
    assert.notEqual(first.sum,second.sum)
    assert.ok(second.cool && second.peak>.1)
    const paused=await tick()
    await shot('activation-dressed')
    await click('surface')
    await page.waitForFunction(()=>document.querySelector('#stage').dataset.layer==='Skin')
    await sample()
    assert.equal(await tick(),paused)
    await click('tab','Anatomy')
    const toggle=page.locator('label:has([data-key=activation])')
    await toggle.scrollIntoViewIfNeeded()
    assert.ok(await toggle.locator('input').isChecked())
    await toggle.tap()
    await page.waitForFunction(()=>!location.search.includes('activation=1'))
    await toggle.tap()
    await page.waitForFunction(()=>location.search.includes('activation=1'))
    await click('layer','Muscles')
    await page.waitForFunction(()=>document.querySelector('#stage').dataset.layer==='Muscles')
    await checkStage()
    await sample()
    assert.equal(await tick(),paused)
    await shot('activation-panel')
    await click('tab','Anatomy')
    await step()
    await sample()
    await shot('activation-muscles')
    assert.deepEqual(errors,[])
  }else if(pair){
    await checkStage()
    const layer=async name=>{
      await page.waitForFunction(v=>document.querySelector('#stage').dataset.layer===v,name)
      assert.deepEqual(errors,[])
    }
    await layer('Skin')
    await step()
    await step()
    const frozen=await tick()
    const read=()=>page.evaluate(()=>window.measureSurfaces())
    const a=await read()
    console.log('Surface sample',frozen,JSON.stringify(a))
    await click('surface')
    await layer('Dressed')
    assert.equal(await tick(),frozen)
    const b=await read()
    console.log('Dressed sample',frozen,JSON.stringify(b))
    await shot('dressed-guard')
    assert.deepEqual(b,a,'Layer change disturbed tissue')
    assert.ok(a.skin[1]>0 && a.cloth[1]>0)
    if(!process.argv.includes('--baseline'))assert.ok(a.tilted && a.skinAngle[1]>0 && a.clothAngle[1]>0)
  }else if(shadowbox){
    await checkStage()
    assert.equal(await page.inputValue('[data-key=view]'),'trunk')
    assert.equal(await page.getAttribute('#stage','data-layer'),'Muscles')
    assert.equal(await tick(),0)
    await skipIntermediateDraws()
    const overhead=process.argv.includes('--overhead')
    if(overhead){
      // Orbit and widen the torso view to see both elbow folds together.
      const b=await page.locator('#stage').boundingBox()
      const x=b.x+b.width/2, y=b.y+b.height/2
      await page.mouse.move(x,y)
      await page.mouse.down()
      await page.mouse.move(x+64,y+130)
      await page.mouse.up()
      await page.mouse.wheel(0,360)
    }
    // Use the ordinary phone step button, four motor ticks at a time.
    // The display cadence differs from the eight-tick numerical replay.
    for(const target of [72,120]){
      await page.evaluate(t=>{window.renderFrom=t-4},target)
      while(await tick()<target)await step()
      await checkStage()
      assert.equal(await tick(),target)
      await shot('shadowbox-'+(overhead?'overhead-':'')+target)
    }
    assert.deepEqual(errors,[])
  }else if(palms){
    await checkStage()
    assert.equal(await page.inputValue('[data-key=view]'),'right')
    await shot('hand-right')
    const stats=await page.evaluate(()=>window.bands)
    console.log('Muscle instances',stats)
    assert.deepEqual(stats,{bundles:220,mask:0,palms:38,shadows:38})
    const gesture=process.argv.includes('--gesture')
    if(gesture){
      await skipIntermediateDraws()
      await page.evaluate(()=>{window.renderFrom=120})
      await click('play')
      await page.waitForFunction(()=>parseInt(document.querySelector('#tick').textContent)>=120)
      await click('play')
      await page.waitForFunction(()=>document.querySelector('#live').textContent==='Paused')
    }
    for (const side of ['left','right']){
      await page.selectOption('[data-key=view]',side)
      await page.waitForFunction(side=>new URL(location).searchParams.get('view')===side,side)
      await step()
      await checkStage()
      console.log('Hand',side,'at tick',await tick())
      await shot('hand-'+side+'-live')
    }
    if(gesture){
      await click('tab','Anatomy')
      await click('layer','Dressed')
      await page.waitForFunction(()=>document.querySelector('#stage').dataset.layer==='Dressed')
      await click('tab','Anatomy')
      for(const side of ['right','left']){
        await page.selectOption('[data-key=view]',side)
        await step()
        await checkStage()
        console.log('Surface',side,'at tick',await tick())
        await shot('hand-'+side+'-surface')
        const distances=await page.evaluate(()=>window.palmClearance())
        console.log('Phalanx separation in mm',JSON.stringify(distances))
        for(const {lower,upper} of distances){
          assert.ok(lower>0 && upper>=lower && upper<45,'Unexpected resting thumb clearance')
        }
      }
    }
    assert.deepEqual(errors,[])
  }else if(fibres){
    await checkStage()
    assert.equal(await page.inputValue('[data-key=view]'),'face')
    await shot('muscle-face')
    const stats=await page.evaluate(()=>window.bands)
    console.log('Facial muscle instances',stats)
    assert.deepEqual(stats,{bundles:220,mask:0,palms:38,shadows:38})
    await page.selectOption('[data-key=view]','trunk')
    await step()
    await checkStage()
    await shot('muscle-arms')
    if(process.argv.includes('--raise')){
      await skipIntermediateDraws()
      // Both elbows must fit in the inspection frame.
      await page.selectOption('[data-key=view]','body')
      for(const [target,name] of [[320,'raised'],[680,'lowered']]){
        await page.evaluate(t=>{window.renderFrom=t},target)
        await click('play')
        await page.waitForFunction(t=>parseInt(document.querySelector('#tick').textContent)>=t,target)
        await click('play')
        await page.waitForFunction(()=>document.querySelector('#live').textContent==='Paused')
        await step()
        await checkStage()
        console.log('Star stretch at tick',await tick())
        await shot('muscle-'+name)
      }
    }
    assert.deepEqual(errors,[])
  }else if(stance){
    await checkStage()
    const knob=page.locator('[data-key=gain]')
    if(trained){
      assert.equal(await page.inputValue('[data-key=policy]'),'ppo')
      assert.equal(await page.inputValue('[data-key=tuning]'),'release')
      assert.equal(await knob.inputValue(),'0.25')
      for(const v of ['seed','ppo']){
        await page.selectOption('[data-key=policy]',v)
        await page.waitForFunction(value=>(new URL(location.href).searchParams.get('policy')??'seed')===value,v)
      }
      await page.selectOption('[data-key=tuning]','kneeBend')
    }
    await knob.fill('0.06')
    await page.selectOption('[data-key=tuning]','rollK')
    assert.equal(await knob.inputValue(),'76')
    await page.selectOption('[data-key=tuning]','kneeBend')
    assert.equal(await knob.inputValue(),'0.06')
    await click('apply-standing')
    await page.waitForFunction(()=>parseInt(document.querySelector('#tick').textContent)>=16)
    await click('play')
    await page.waitForFunction(()=>document.querySelector('#live').textContent==='Paused')
    await page.waitForFunction(()=>document.querySelector("#core-rms")?.textContent.endsWith("%"))
    assert.match(await page.textContent('#core-rms'),/^\d+\.\d%$/)
    if(brain){
      assert.equal(await page.locator('.neural output').count(),6)
      assert.ok(parseFloat(await page.textContent('#neural-peak'))>0)
      assert.ok((await page.locator('.neural output').allTextContents()).every(v=>Number.isFinite(parseFloat(v))))
      await page.locator('#neural-peak').scrollIntoViewIfNeeded()
      await shot('recurrent')
      await click('tab','Objects')
      await click('add')
      await click('tab','Body')
      await page.waitForFunction(()=>parseFloat(document.querySelector('#retina').textContent)>0)
      await click('play')
      await page.waitForFunction(()=>document.querySelector('#live').textContent==='Paused')
      await page.locator('#retina').scrollIntoViewIfNeeded()
      await shot('seeing')
    }
    await shot('standing')
    await click('reset-standing')
    await page.waitForFunction(()=>document.querySelector('[data-key=gain]').value==='0')
    await checkStage()
    assert.deepEqual(errors,[])
  }else if(support){
    await checkStage()
    assert.equal(await page.inputValue('[data-key=view]'),'feet')
    await step()
    await step()
    await shot('support')
    await click('tab','Motion')
    const toggle=page.locator('label:has([data-key=support])')
    await toggle.scrollIntoViewIfNeeded()
    assert.ok(await toggle.locator('input').isChecked())
    await page.waitForFunction(()=>document.querySelector('#sole-1')?.textContent.endsWith('mm'))
    assert.equal(await page.textContent('#steps'),'0')
    assert.equal(await page.textContent('#forward'),'0')
    const slip=await page.locator('.soles output').allTextContents()
    assert.equal(slip.length,2)
    for(const s of slip)assert.match(s,/^\d+\.\d mm$/)
    await shot('support-panel')
    await toggle.tap()
    await page.waitForFunction(()=>!location.search.includes('support=1'))
    assert.equal(await page.inputValue('[data-key=view]'),'body')
    await checkStage()
    await toggle.tap()
    await page.waitForFunction(()=>location.search.includes('support=1'))
    await click('tab','Motion')
    await step()
    await checkStage()
    assert.deepEqual(errors,[])
    await shot('support-back')
    await click('tab','Motion')
    await click('trial')
    await page.waitForFunction(()=>parseInt(document.querySelector('#tick').textContent)>=220)
    await click('play')
    await page.waitForFunction(()=>document.querySelector('#live').textContent==='Paused')
    await checkStage()
    await shot('support-swing')
    assert.deepEqual(errors,[])
  }else if(headTets){
    const {readFileSync}=await import('node:fs')
    const {readHeadSdf}=await import('../src/engine/characters/skin-shell.js')
    const {a}=await readHeadSdf(readFileSync('public/characters/ana-head-volume.bin'))
    const {determinants}=await import('./layers/tet-check.mjs')
    for(const name of ['face-start','face-step','neck']){
      if(name==='neck')await page.selectOption('[data-key=view]','body')
      if(name!=='face-start')await step()
      await checkStage()
      assert.equal(await page.getAttribute('#stage','data-layer'),'Tets')
      await shot('tets-'+name)
      const world=await page.evaluate(()=>window.readHead())
      const stats=determinants(a,world)
      console.log(name,await tick(),JSON.stringify(stats))
      assert.ok(stats.min>0 && stats.flips===0 && Number.isFinite(stats.max) && Math.abs(stats.volume-1)<.06)
    }
    assert.deepEqual(errors,[])
  }else if(handTets){
    const {pathGroups}=await import('../src/engine/ana/tissue-drive.js')
    const groups=pathGroups(['hand'])
    const counts=()=>page.evaluate(()=>window.handPasses)
    let previous
    const initial=await counts()
    assert.equal(initial.prepare,1)
    for(const side of ['right','left']){
      if(side==='left')await page.selectOption('[data-key=view]',side)
      assert.equal(await page.inputValue('[data-key=view]'),side)
      await step()
      await checkStage()
      assert.equal(await page.getAttribute('#stage','data-layer'),'Tets')
      await shot('hands-tets-'+side)
      const {sides:signals,same}=await page.evaluate(groups=>window.palmEffort(groups),groups)
      if(activation){
        assert.ok(same,'Activation overlay and palm tissue differ')
        const heat=await page.evaluate(()=>window.sampleHeat())
        console.log('Matched activation',await tick(),heat)
        assert.ok(heat.sum>0 && heat.cool && heat.peak>.1)
      }
      console.log('Intrinsic peaks',await tick(),signals.map(values=>Math.max(...values)))
      for(const [i,values] of signals.entries()){
        assert.ok(values.every(v=>v>=0 && v<=1) && values.some(v=>v>0))
        if(previous)assert.notDeepEqual(values,previous[i])
      }
      previous=signals
    }
    const stats=await counts()
    console.log('Live hand dispatches',stats)
    assert.equal(stats.prepare,1)
    assert.ok(stats.publish>=initial.publish+2 && stats.relax>stats.publish)
    assert.equal(stats.loadTargets,stats.publish)
    assert.deepEqual(errors,[])
  }else if(face||tets){
    const stage=page.locator('#stage')
    await checkStage()
    await shot(face?'face':'tets')
    assert.equal(await stage.getAttribute(face?'data-assembly':'data-layer'),face?'Face':'Tets')
    if(face){
      const frozen=await tick()
      for(const n of [44,0,100]){
        await page.locator('[data-key=spread]').fill(String(n))
        await page.waitForFunction(n=>+document.querySelector('#stage').dataset.spread===n,n)
        await shot('face-'+n)
      }
      assert.equal(await tick(),frozen)
      await page.selectOption('[data-key=assembly]','Assembly')
      await page.waitForFunction(()=>document.querySelector('#stage').dataset.assembly==='Assembly')
      await shot('with-face')
    }else{
      await step()
      await shot('tets-step')
      for(const side of ['right','left']){
        await page.selectOption('[data-key=view]',side)
        await page.waitForFunction(side=>new URL(location).searchParams.get('view')===side,side)
        await step()
        assert.equal(await stage.getAttribute('data-layer'),'Tets')
        await shot('tets-'+side)
      }
      await click('tab','Anatomy')
      const tighten=page.locator('[data-key=tighten]')
      assert.equal(await tighten.inputValue(),'3')
      await tighten.fill('5')
      await page.waitForFunction(()=>location.search.includes('tighten=5'))
      await step()
      await shot('tets-tight')
      await tighten.fill('0')
      await page.waitForFunction(()=>!location.search.includes('tighten='))
      await step()
    }
    assert.deepEqual(errors,[])
  }else if(inertia)await checkInertia()
  else if(parts)await checkParts()
  else if(dressed)await checkDressed()
  else if(tissue)await checkTissue()
  else if(skin)await checkSkin()
  else await checkStudio()

  async function checkInertia(){
    const toggle=page.locator('label:has([data-key=elastic])')
    assert.ok(await toggle.locator('input').isChecked())
    await checkStage()
    await toggle.scrollIntoViewIfNeeded()
    const initial=await page.locator('#mass').textContent()
    await step()
    await step()
    const read=()=>page.locator('.thighs output').allTextContents()
    const pads=()=>page.locator('.palms output').allTextContents()
    const values=await read(), offsets=await pads()
    assert.equal(offsets.length,2)
    assert.ok(offsets.every(x=>Number.isFinite(parseFloat(x))) && offsets.some(x=>Math.abs(parseFloat(x))>0))
    console.log('Palm motion',offsets)
    assert.equal(values.length,2)
    assert.ok(values.every(x=>Number.isFinite(parseFloat(x))))
    assert.equal(await page.locator('#mass').textContent(),initial)
    console.log('Shear',values,initial)
    await shot('inertia')
    await toggle.tap()
    await page.waitForSelector('.thighs',{state:'detached'})
    await page.waitForFunction(()=>parseInt(document.querySelector('#tick').textContent)===0)
    assert.ok(!new URL(page.url()).searchParams.has('inertia'))
    await step()
    await toggle.tap()
    await page.waitForSelector('.thighs',{state:'attached'})
    await page.waitForFunction(()=>parseInt(document.querySelector('#tick').textContent)===0)
    assert.deepEqual(await read(),['0.0 mm','0.0 mm'])
    await step()
    await step()
    assert.deepEqual(await read(),values)
    assert.deepEqual(await pads(),offsets)
    assert.equal(await page.locator('#mass').textContent(),initial)
    assert.deepEqual(errors,[])
    await checkStage()
    console.log('Inertia restart passed')
  }

  async function checkStage(){
    const overlaps=await page.evaluate(()=>{
      const stage=document.querySelector('#stage').getBoundingClientRect()
      return [...document.querySelectorAll('#panel,.hud,footer,nav,header,#parts')].filter(el=>{
        const b=el.getBoundingClientRect()
        return b.width*b.height && Math.min(stage.right,b.right)-Math.max(stage.left,b.left)>.5 &&
          Math.min(stage.bottom,b.bottom)-Math.max(stage.top,b.top)>.5
      }).map(el=>el.id||el.tagName)
    })
    assert.deepEqual(overlaps,[],'Phone controls cover the canvas')
  }

  async function checkParts(){
    const wait=async (spread,assembly='Assembly')=>{
      await page.waitForFunction(([spread,assembly])=>{
        const d=document.querySelector('#stage').dataset
        return (d.assembly===assembly && +d.spread===spread) || document.querySelector('#live').textContent==='Offline'
      },[spread,assembly])
      assert.deepEqual(errors,[])
    }
    await wait(100)
    await checkStage()
    const frozen=await tick()
    await shot('separated')
    const slider=page.locator('[data-key=spread]')
    for(const amount of [45,0,100]){
      await slider.fill(String(amount))
      await wait(amount)
      await shot('parts-'+amount)
    }
    for(const group of ['Skeleton','Fibres','Viscera']){
      await page.selectOption('[data-key=assembly]',group)
      await wait(100,group)
      await shot(group)
    }
    await page.tap('[data-action=explode]')
    await wait(0,'')
    assert.equal(await tick(),frozen)
    await shot('returned')
    const head=await page.evaluate(()=>window.headCounts)
    assert.ok(head.placements>=5,'Missing head placement during separation')
    assert.equal(head.uploads,0,'CPU overwrote skull or cervical matrices')
    console.log('Reassembled at tick',frozen,head)
  }

  async function checkDressed(){
    const counts=()=>page.evaluate(()=>window.tissueCounts)
    await click('tab','Anatomy')
    // Fully opaque clothing culls the underlying field. Make the shirt
    // just translucent enough to require projection beneath the fabric.
    await page.locator('[data-key=layer-shirt]').fill('99')
    await page.waitForFunction(()=>window.tissueCounts.hostSurface>0 || document.querySelector('#live').textContent==='Offline')
    assert.deepEqual(errors,[])
    console.log('Surface loaded',await counts())
    await step()
    const before=await counts()
    await step()
    const after=await counts()
    console.log('Dressed',before,after)
    assert.ok(after.skinCopies>before.skinCopies,'Missing GPU skin pose')
    assert.equal(after.surfaces-before.surfaces,after.primary-before.primary)
    assert.equal(after.hostSurface,before.hostSurface,'Host sent a surface during motion')
    assert.deepEqual(errors,[])
    await click('tab','Anatomy')
    await shot('dressed')
  }

  async function checkTissue(){
    const counts=()=>page.evaluate(()=>window.tissueCounts)
    const seed=await counts()
    console.log('Muscles loaded',seed)
    await checkStage()
    for(let i=0;i<10;i++){
      const before=await counts()
      await step()
      if(i>=8){
        const after=await counts()
        assert.ok(after.glides>before.glides)
        assert.equal(after.boneWrites,before.boneWrites,'CPU sent another solve palette after warmup')
        // Only a 24-byte control and two 4-byte breath inputs. No
        // CPU copy of a derived palette for any consumer.
        const frames=after.glides-before.glides
        assert.equal(after.bytes-before.bytes,frames*(24+8))
        for(const key of ['rigs','placements','primary','surfaces','joins'])assert.equal(after[key]-before[key],frames,key)
        assert.equal(after.hostFigure,before.hostFigure,'CPU overwrote committed figure or shoulder matrices')
        assert.equal(after.hostSurface,before.hostSurface,'CPU overwrote the SDF surface')
        assert.equal(after.extraPoses,before.extraPoses)
      }
      assert.deepEqual(errors,[])
      console.log('Muscles tick',await tick(),await counts())
    }
    const live=await counts()
    assert.ok(live.solves>60 && live.lattice>=30)
    assert.equal(live.copies,0)
    assert.equal(live.waves,live.solves-live.targets)
    assert.equal(live.settling,8)
    assert.equal(live.targets,60)
    assert.equal(live.snapshots,1)
    assert.equal(live.boneWrites,seed.boneWrites,'CPU sent solver poses during settling')
    await click('tab','Anatomy')
    await click('layer','Organs')
    await page.waitForFunction(()=>document.querySelector('#stage').dataset.layer==='Organs')
    await checkStage()
    const frozen=await counts()
    assert.equal(frozen.solves,live.solves)
    assert.ok(frozen.lattice>live.lattice)
    await step()
    let resumed=await counts()
    assert.equal(resumed.solves,live.solves+1)
    assert.equal(resumed.copies,0)
    assert.deepEqual(errors,[])
    console.log('Organs resumed',resumed)
    // The actor owns the solver even when every cutaway is hidden.
    for(const layer of ['Dressed','Muscles']){
      await click('layer',layer)
      await page.waitForFunction(name=>document.querySelector('#stage').dataset.layer===name,layer)
      assert.equal((await counts()).solves,resumed.solves,'Visibility advanced physics')
      await step()
      const next=await counts()
      assert.equal(next.solves,resumed.solves+1,layer+' lost the bulk solve')
      assert.equal(next.waves,resumed.waves+1)
      assert.equal(next.snapshots,live.snapshots)
      assert.equal(next.targets,live.targets)
      assert.equal(next.copies,0)
      assert.deepEqual(errors,[])
      resumed=next
      console.log(layer+' continued without resettling',next.solves)
    }
    await click('restart')
    await page.waitForFunction(()=>parseInt(document.querySelector('#tick').textContent)===0)
    assert.equal((await counts()).solves,resumed.solves,'Paused restart advanced the solver')
    await step()
    const next=await counts()
    assert.equal(next.snapshots,resumed.snapshots+1)
    assert.equal(next.targets,resumed.targets+8)
    assert.equal(next.boneWrites,seed.boneWrites)
    assert.deepEqual(errors,[])
    console.log('Restarted',next)
  }

  async function checkSkin(){
    const rendered=async (layer,exploded=false)=>{
      await page.waitForFunction(([name,spread])=>{
        const d=document.querySelector('#stage').dataset
        return (d.layer===name && d.exploded===String(spread)) || document.querySelector('#live').textContent==='Offline'
      },[layer,exploded])
      assert.deepEqual(errors,[])
      assert.equal(new URL(page.url()).searchParams.get('layer'),layer.toLowerCase())
      assert.equal(await page.getAttribute('.skin-toggle','aria-pressed'),String(layer==='Skin'))
      console.log('Rendered',layer,exploded?'separated':'whole',await tick())
    }
    await rendered('Skin')
    const slider=page.locator('[data-key=layer-skin]')
    assert.equal(await slider.inputValue(),'100')
    await step()
    const frozen=await tick()
    // Sample only the middle of the stage. The button also changes colour.
    const {x,y,width,height}=await page.locator('#stage').boundingBox()
    const centre=()=>page.screenshot({clip:{x:x+width*.4,y:y+height*.35,width:width*.2,height:height*.3}})
    const surface=await centre()
    await click('surface')
    await rendered('Dressed')
    assert.ok(!surface.equals(await centre()))
    await click('layer','Muscles')
    await rendered('Muscles')
    await page.keyboard.press('s')
    await rendered('Skin')
    await click('explode')
    await rendered('Skin',true)
    assert.equal(await page.getAttribute('#stage','data-assembly'),'Assembly')
    await click('explode')
    await rendered('Skin')
    assert.equal(await tick(),frozen)
    await slider.fill('33')
    await step()
    assert.equal(await page.inputValue('[data-key=layer-hair]'),'100')
    await click('restore')
    await page.waitForFunction(()=>document.querySelector('[data-key=layer-skin]').value==='100')
    await page.setViewportSize({width:390,height:844})
    await click('tab','Anatomy')
    await click('surface')
    await rendered('Muscles')
    await click('surface')
    await rendered('Skin')
    await step()
    assert.deepEqual(errors,[])
    console.log('Skin checks passed')
  }

  async function checkStudio(){
    await shot('desktop')
    await page.locator('#stage').screenshot({path:out+'/room.png'})
    await step()
    const before=await page.textContent('#yaw')
    await page.mouse.move(705,340)
    await page.mouse.down()
    await page.mouse.move(815,370)
    await page.mouse.up()
    await page.waitForFunction(y=>document.querySelector('#yaw').textContent!==y,before)
    await click('closer')
    await click('home')
    await click('tab','Objects')
    await click('add')
    await page.waitForFunction(()=>document.querySelector('#live').textContent==='Live')
    await click('play')
    await page.waitForFunction(()=>document.querySelector('#live').textContent==='Paused')
    await click('kick')
    await page.waitForFunction(()=>document.querySelector('#live').textContent==='Live')
    await click('play')
    await page.waitForFunction(()=>document.querySelector('#live').textContent==='Paused')
    await click('tab','Room')
    await page.locator('[data-key=water]').fill('18')
    await page.locator('[data-key=wind]').fill('5')
    await step()
    await shot('water')
    await page.setViewportSize({width:390,height:844})
    await click('tab','Motion')
    await step()
    await shot('phone')
    await click('menu')
    await step()
    await shot('phone-full')
    await page.setViewportSize({width:1440,height:946})
    await click('tab','Anatomy')
    const frozen=await tick()
    await click('explode')
    await page.waitForSelector('#parts:not([hidden])')
    await page.waitForFunction(()=>document.querySelector('#stage').dataset.exploded==='true' || document.querySelector('#live').textContent==='Offline')
    await shot('layers')
    assert.equal(await tick(),frozen)
    await page.locator('[data-key=spread]').fill('75')
    assert.deepEqual(errors,[])
    await click('explode')
    await page.waitForFunction(()=>document.querySelector('#stage').dataset.exploded==='false')
    await step()
    assert.deepEqual(errors,[])
    await click('tab','Room')
    await click('terrain')
    await page.waitForFunction(()=>document.querySelector('#intent').textContent==='Hill walk')
    await click('play')
    await page.waitForFunction(()=>document.querySelector('#live').textContent==='Paused')
    await step()
    await shot('hills')
    await click('tab','Motion')
    await click('group','Study')
    await click('move','hands')
    await page.waitForFunction(()=>document.querySelector('#intent').textContent==='Hands')
    await click('play')
    await page.waitForFunction(()=>document.querySelector('#live').textContent==='Paused')
    await step()
    await shot('hands')
    assert.deepEqual(errors,[])
    console.log('Passed, last tick',await tick())
  }
}finally{await browser.close()}
