// Exercise each fitted garment in WebGPU without mapping a simulation buffer.
// Save contact sheets via HEATH_SHOTS. Render a pose from two axes.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,copyFileSync} from 'node:fs'
import {soloCast as cast} from './heath-presets.mjs'
import {stateFloats} from '../src/engine/characters/reflex-balance.js'
import {looks,dailyLooks} from './heath-wardrobe.mjs'
const balanced=process.argv.includes('--arms')
const seat=process.argv.includes('--seat')
const recordRoll=process.argv.includes('--record-roll')
const effort=process.argv.includes('--effort')
const tendons=effort||process.argv.includes('--tendon')
const heelResponse=tendons||process.argv.includes('--heel')
const smoothTransfer=heelResponse||process.argv.includes('--smooth')
const longStride=smoothTransfer||process.argv.includes('--stride')
const loading=longStride||process.argv.includes('--loading')
const forefoot=loading||process.argv.includes('--toe')
const propel=forefoot||recordRoll||process.argv.includes('--pushoff')
const heads=process.argv.includes('--heads')
const remote=process.argv.includes('--remote')
const out=process.env.HEATH_SHOTS
if(out)mkdirSync(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try{
  const base='docs/studies/picture-house/'
  const root=remote?'https://danbri.github.io/glitchcan-minigam/lucidleangoose/'+base:'https://heath.test/'
  const p=await browser.newPage({hasTouch:seat||propel||process.argv.includes('--footfall')||process.argv.includes('--impulse')||process.argv.includes('--catch')||process.argv.includes('--replant'),viewport:heads?{width:564,height:485}:{width:446,height:630}})
  if(!remote)await p.route(root+'**',r=>{
    const name=new URL(r.request().url()).pathname.slice(1)
    if(!['gestures.js','gestures.css','reflex.html','reflex.js','heath-body.bin','heath-envelope.bin','heath-human-F.bin','heath-human-M.bin'].includes(name))return r.fulfill({status:404})
    return r.fulfill({path:base+name})
  })
  const errors=[]
  p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,450));errors.push(m.text())}})
  // Test-only tap on the AVBD compute bindings. Read both sides of the
  // published pose and the persistent solve state, including velocities.
  // No extra queue work while the application itself is running.
  if(longStride||seat)await p.addInitScript(pairBytes=>{
    const original=GPUDevice.prototype.createBindGroup
    let buffers,device
    GPUDevice.prototype.createBindGroup=function(desc){
      const result=original.call(this,desc)
      const b=desc.entries.map(x=>x.resource.buffer)
      if(b.length===4&&[32*4,38*4,44*4].includes(b[1]?.size)&&b[2]?.size===pairBytes&&b[0]&&b[3]){
        device=this
        buffers=[b[0],b[2]]
      }
      return result
    }
    window.solverState=async()=>{
      if(!buffers)throw Error('AVBD bindings missing')
      const size=buffers[0].size+pairBytes
      const copy=device.createBuffer({size,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
      const enc=device.createCommandEncoder()
      enc.copyBufferToBuffer(buffers[0],0,copy,0,buffers[0].size)
      enc.copyBufferToBuffer(buffers[1],0,copy,buffers[0].size,pairBytes)
      device.queue.submit([enc.finish()])
      await copy.mapAsync(GPUMapMode.READ)
      const words=Array.from(new Uint32Array(copy.getMappedRange()))
      copy.unmap()
      copy.destroy()
      return words
    }
  },stateFloats*2*4)
  await p.addInitScript(()=>{
    let frame,queue,ms=1000
    const orig=GPUQueue.prototype.submit
    GPUQueue.prototype.submit=function(c){queue=this;return orig.call(this,c)}
    if(!location.search.includes("solver=avbd"))GPUBuffer.prototype.mapAsync=()=>{throw Error('Unexpected CPU feedback')}
    window.requestAnimationFrame=f=>{frame=f;return 1}
    window.paint=async(dt,save)=>{
      if(balance.dataset.failed)throw Error(document.getElementById('status').textContent)
      if(!frame)return false
      queue=null
      frame(ms+=dt)
      if(!queue)return false
      const result=save?balance.toDataURL('image/jpeg',.94):true
      await queue.onSubmittedWorkDone()
      return result
    }
  })
  const selected=process.env.LOOKS?process.env.LOOKS.split(','):looks
  // Specialist links retain access to old looks. Normal entry shows only everyday clothes.
  const first=selected.find(id=>!dailyLooks.includes(id))||selected[0]
  const menu=dailyLooks.includes(first)?dailyLooks:looks
  const paint=async(dt,id)=>{
    let image
    for(let i=0;i<500;i++){
      image=await p.evaluate(([dt,save])=>paint(dt,save),[dt,!!id])
      if(image)break
      await p.waitForTimeout(50)
    }
    assert.ok(image,'No frame for '+id)
    if(out&&id)writeFileSync(out+'/'+id+'.jpg',Buffer.from(image.split(',')[1],'base64'))
  }
  const ana=process.argv.includes('--ana')
  const impulse=process.argv.includes('--impulse')
  const replant=impulse||process.argv.includes('--replant')
  const clearance=process.argv.includes('--clearance')
  const settle=process.argv.includes('--settle')
  if(process.argv.includes('--yard')){
    for(const [planet,seed,trial,person] of [['earth',41,'seat','mira2'],['titan',41,'pushoff','ana'],['earth',902,'pushoff','mira2']]){
      const tag=planet+'-'+trial
      await p.setViewportSize({width:trial==='seat'?550:640,height:620})
      await p.goto(root+'reflex.html?solver=avbd&test='+trial+'&person='+person+'&model=human&stride=tendon&capture=2&push=-15&yard='+seed+'&planet='+planet+'&v=heath-alarm-1')
      await paint(0)
      await paint(80,tag+'-start')
      assert.ok((await p.getAttribute('#lab','href')).includes('yard='+seed))
      assert.ok((await p.getAttribute('#planetLink','href')).includes(planet==='earth'?'planet=titan':'planet=earth'))
      if(trial==='seat')await p.locator('#volley').tap()
      else{
        assert.equal(await p.inputValue('#capture'),'2')
        assert.equal(await p.innerText('#tennis'),'Push -15')
      }
      for(let i=0;i<(trial==='seat'?5:18);i++)await paint(80)
      await paint(80,tag+'-action')
      const data=await p.evaluate(()=>({...balance.dataset}))
      console.log(tag,data.fall,data.seat,data.hipX)
      if(trial==='seat')assert.ok(Math.abs(+data.offset-.2)<1e-6)
      else assert.ok(+data.hipX>0)
    }
  }else if(process.argv.includes('--alarm')){
    for(const [who,view] of [['mira2','whole'],['mira2','head'],['ana','head'],['ana','whole']]){
      if(process.env.VIEW&&process.env.VIEW!==who)continue
      await p.setViewportSize({width:view==='whole'?440:480,height:620})
      await p.goto(root+'reflex.html?solver=avbd&test=seat&person='+who+'&model=human&focus='+view+'&speed=.5&v=heath-alarm-1')
      const tag=who+'-'+view
      await paint(0)
      await paint(80,tag+'-before')
      await p.locator('#tennis').tap()
      for(let i=1;i<=22;i++){
        await paint(80,[5,8,10,11].includes(i)?tag+'-'+i:'')
        if(await p.getAttribute('#balance','data-fall')==='1')break
      }
      // Loss pauses rendering. Read the final buffer directly.
      const state=new Float32Array(new Uint32Array(await p.evaluate(()=>solverState())).buffer)
      assert.equal(await p.getAttribute('#balance','data-fall'),'1')
      console.log(tag,state[181],state[182])
      assert.ok(state[181]>.6&&state[182]>.15)
    }
  }else if(seat){
    for(const who of ['ana','mira2']){
      await p.setViewportSize(who==='ana'?{width:390,height:680}:{width:800,height:704})
      await p.goto(root+'reflex.html?solver=avbd&test=seat&person='+who+'&model=human&v=heath-seat-1')
      const tap=async id=>{
        const b=await p.locator('#'+id).boundingBox()
        assert.ok(b)
        await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
      }
      const data=()=>p.evaluate(()=>({...balance.dataset}))
      await paint(0)
      await paint(80)
      await paint(80,who+'-centred')
      assert.ok(+(await data()).seat>400)
      await tap('volley')
      for(let k=0;k<7;k++)await paint(80)
      await paint(80,who+'-edge')
      assert.ok(Math.abs(+(await data()).offset-.2)<1e-6)
      await tap('stop')
      const paused=await p.evaluate(()=>solverState())
      for(const value of ['2','3','12']){
        await p.evaluate(v=>{
          const m=document.getElementById('mode')
          m.value=v;m.onchange()
        },value)
        await paint(0,who+'-mode-'+value)
        assert.deepEqual(await p.evaluate(()=>solverState()),paused)
      }
      await tap('volley')
      for(let k=0;k<4;k++)await paint(80)
      assert.equal(+(await data()).offset,0)
      await tap('compare')
      await paint(80)
      assert.equal(await p.getAttribute('#compare','aria-pressed'),'false')
      await tap('tennis')
      for(let k=0;k<22&&(await data()).fall!=='1';k++)await paint(80)
      assert.equal(+(await data()).seat,0)
      assert.equal((await data()).fall,'1')
      await tap('standReset')
      await paint(80)
      await paint(80)
      assert.equal((await data()).fall,'0')
      console.log(who,paused.length,'words unchanged, reset passed')
    }
  }else if(propel||process.argv.includes('--footfall')){
    const trial=propel?'pushoff':'footfall'
    const record=process.argv.includes('--record')
    if(record)assert.ok(out,'Set HEATH_SHOTS for film frames')
    const views=recordRoll?[['mira2','human',448,600]]:record?[['ana','human',672,764]]:
      [['ana','human',390,680],['mira2','human',820,704],['mira2','sdf',390,680],['eli','splat',390,680]]
    for(const [who,view,width,height] of views){
      const prefix=who+'-'+view
      if(process.env.VIEW&&process.env.VIEW!==prefix)continue
      await p.setViewportSize({width,height})
      const extra=view==='human'&&!recordRoll?'':'&focus=legs'
      await p.goto(root+'reflex.html?person='+who+'&solver=avbd&test='+trial+'&model='+view+extra+(tendons?'&stride=tendon':heelResponse?'&stride=heel':smoothTransfer?'&stride=smooth':longStride?'&stride=long':(forefoot?'&toe=1':'')+(loading?'&loading=1':''))+(effort?'&capture=1&leg=R&rate=85&shinN=1400':'')+'&v=heath-effort-1')
      await paint(0)
      if(recordRoll){
        assert.ok(out,'Set HEATH_SHOTS for film frames')
        // Both views start from identical inputs. Skip the first step.
        for(let k=0;k<20;k++)await paint(1000/16+.00001)
        // Draw a second binding of each exact solver state, without
        // advancing the clock or running a second simulation.
        const bind=mode=>p.evaluate(value=>{
          const menu=document.getElementById('mode')
          menu.value=value
          menu.onchange()
        },mode)
        for(let k=0;k<120;k++){
          const id=String(k).padStart(3,'0')
          await bind('12')
          await paint(1000/60+.00001,'human'+id)
          await bind('2')
          await paint(0,'sdf'+id)
        }
        const info=await p.evaluate(()=>({...balance.dataset}))
        console.log(view,info.contacts,info.hipX,info.roll,info.toeBend)
        if(forefoot)assert.ok(Number.isFinite(+info.toeBend))
        assert.ok(+info.contacts>=3&&+info.fall===0&&info.roll==='full')
        continue
      }
      if(record){
        for(let k=0;k<144;k++)await paint(1000/24+.00001,'step'+String(k).padStart(3,'0'))
        const info=await p.evaluate(()=>({...balance.dataset}))
        console.log(info)
        assert.ok(+info.contacts>=5&&+info.fall===0)
        continue
      }
      const tick=async n=>{
        for(let i=0;i<n;i++)await paint(1000/16+.00001)
      }
      const tap=async id=>{
        const box=await p.locator('#'+id).boundingBox()
        assert.ok(box&&box.x>=0&&box.x+box.width<=width&&box.y+box.height<=height,id+' clipped')
        await p.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
        await p.evaluate(()=>paint(0,false))
      }
      await tick(25)
      if(out)await p.screenshot({path:out+'/'+prefix+'-start.png'})
      await p.mouse.move(176,308);await p.mouse.down()
      await p.mouse.move(view==='human'?256:133,318);await p.mouse.up()
      await tick(15)
      const initial=await p.evaluate(()=>({...balance.dataset,link:lab.href}))
      console.log(prefix,initial)
      assert.ok(initial.link.includes('test='+trial)&&initial.person===who)
      if(forefoot){
        assert.ok(initial.link.includes('toe=1')&&Number.isFinite(+initial.toeBend))
        assert.ok(!(await p.getAttribute('#compareToe','href')).includes('toe=1'))
        assert.match(await p.getAttribute('#pushoffGuide a[download] >> nth=0','href'),tendons?/tendon\.mp4/:heelResponse?/heel-response\.mp4/:smoothTransfer?/liftoff.mp4/:longStride?/stride.mp4/:loading?/loading.mp4/:/forefoot.mp4/)
        assert.equal(initial.link.includes('stride=long'),longStride&&!smoothTransfer)
        assert.equal(initial.link.includes('stride=smooth'),smoothTransfer&&!heelResponse)
        assert.equal(initial.link.includes('stride=heel'),heelResponse&&!tendons)
        assert.equal(initial.link.includes('stride=tendon'),tendons)
        if(heelResponse)assert.ok((await p.getAttribute('#compareTendon','href')).includes(tendons?'stride=heel':'stride=tendon'))
        if(tendons&&view==='sdf'){
          const info=await p.textContent('#ankleInfo')
          assert.match(info,/Calf [0-9]+ N · [0-9.]+ mm\nShin [0-9]+ N · [0-9.]+ mm/)
          assert.ok((await p.getAttribute('#marketFeet','href')).includes('stride=tendon'))
        }
        if(smoothTransfer)assert.ok((await p.getAttribute('#compareHeel','href')).includes(heelResponse?'stride=smooth':'stride=heel'))
        assert.ok((await p.getAttribute('#compareTransfer','href')).includes(smoothTransfer?'stride=long':'stride=smooth'))
        assert.equal((await p.getAttribute('#compareStride','href')).includes('stride=long'),!longStride)
        assert.equal(initial.link.includes('loading=1'),loading)
        assert.equal((await p.getAttribute('#compareLoading','href')).includes('loading=1'),!loading)
      }
      const compare=await p.getAttribute(propel?'#compareStep':'#comparePush','href')
      assert.ok(compare.includes(propel?'test=footfall':'test=pushoff')&&compare.includes('person='+who))
      assert.ok(+initial.contacts>=2&&+initial.hipX>.22&&+initial.fall===0)
      if(out)await p.screenshot({path:out+'/'+prefix+'-turn.png'})
      if(longStride&&view==='sdf'){
        const pose=await p.evaluate(()=>solverState())
        assert.ok(pose.some(Boolean))
        for(const mode of ['12','3','2']){
          await p.selectOption('#mode',mode,{force:true})
          await paint(0,out?prefix+'-mode'+mode:undefined)
          assert.deepEqual(await p.evaluate(()=>solverState()),pose,'view changed the solved body')
        }
        await tick(1)
        assert.notDeepEqual(await p.evaluate(()=>solverState()),pose,'frozen body')
        console.log('AVBD state held across clothing, splats and SDF, words:',pose.length)
      }
      if(effort){
        const q=new URL(initial.link).searchParams
        assert.equal(q.get('capture'),'1')
        assert.equal(q.get('rate'),'85')
        assert.equal(q.get('leg'),'R')
        assert.equal(q.get('shinN'),'1400')
        assert.ok(!new URL(await p.getAttribute('#compareTendon','href')).searchParams.has('rate'))
        await tap('menu')
        await p.waitForTimeout(240)
        await tick(1)
        assert.equal(await p.inputValue('#speed'),'1')
        assert.ok(await p.isVisible('#effortPanel'))
        assert.ok(await p.evaluate(()=>drawer.scrollWidth<=drawer.clientWidth))
        if(out)await p.screenshot({path:out+'/'+prefix+'-controls.png'})
        const state=await p.evaluate(()=>solverState())
        const floats=words=>new Float32Array(new Uint32Array(words).buffer)
        const right=state.length-2*stateFloats
        assert.ok(floats(state)[right+16]>0,'the right calf must be pulling before the cut')
        await p.evaluate(()=>{
          const input=document.getElementById('calfN')
          input.value='0'
          input.dispatchEvent(new Event('input'))
        })
        await p.evaluate(()=>paint(0,false))
        assert.deepEqual(await p.evaluate(()=>solverState()),state,'moving slider directly set a pose')
        await tick(2)
        // Both sides are in the same state buffer, selected by solved side.
        const pose=floats(await p.evaluate(()=>solverState()))
        assert.equal(pose[right+16],0,'right calf has no force')
        assert.ok(pose[right+7]>floats(state)[right+7],'clock must advance through the cut')
        assert.equal(await p.textContent('#calfValue'),'0 N')
        await p.evaluate(()=>document.getElementById('restoreEffort').click())
        assert.equal(await p.inputValue('#shinN'),'3400')
        await tap('close')
        console.log('Right calf',3400*floats(state)[right+16],'N to zero without resetting the body')
        continue
      }
      if(view==='splat'){
        await tap('tennis')
        await tick(40)
        assert.ok(+(await p.getAttribute('#balance','data-contacts'))>=4)
      }else{
        await tap('volley')
        await tick(40)
        assert.equal(await p.getAttribute('#balance','data-phase'),'0')
        assert.equal(await p.getAttribute('#balance','data-fall'),'0')
        const count=+(await p.getAttribute('#balance','data-contacts'))
        await tap('volley')
        await tick(46)
        assert.ok(+(await p.getAttribute('#balance','data-contacts'))>count)
      }
      assert.equal(await p.getAttribute('#balance','data-fall'),'0')
      await tap('standReset')
      await tick(4)
      assert.equal(await p.getAttribute('#balance','data-contacts'),'0')
    }
  }else if(process.argv.includes('--record-bank')){
    assert.ok(out,'Set HEATH_SHOTS for film frames')
    await p.setViewportSize({width:464,height:600})
    for(const active of [false,true]){
      const label=active?'sensed':'control'
      const url=impulse?'reflex.html?person=mira2&solver=avbd&test=impulse&rise=36&sweeps=64&v=heath-impulse-1':
        replant?'reflex.html?person=eli&solver=avbd&test=replant&rise=30&v=heath-margin-1':
        clearance?'reflex.html?person=ana&solver=avbd&test=clearance&rise=30&v=heath-edge-1':
        'reflex.html?solver=avbd&person=mira2&test='+(settle?'settle':'bank')+'&rise=-20&v=heath-edge-1'
      await p.goto(root+url+(active?'':impulse?'&lift=off':replant?'&retry=off':clearance?'&guard=off':settle?'&steady=off':'&reflex=off'))
      await paint(0)
      await p.mouse.move(175,318);await p.mouse.down()
      await p.mouse.move(201,318);await p.mouse.up()
      await p.evaluate(()=>volley.click())
      if(replant)await paint(0)
      for(let k=0;k<36;k++)await paint(75)
      const frameId=k=>label+String(k).padStart(3,'0')
      for(let k=1;k<=(replant?164:134);k++){
        if(k===19&&!replant){
          assert.ok(await p.isEnabled('#tip'))
          await p.evaluate(()=>tip.click())
        }
        // A failed trial stops the renderer. Hold its last rendered
        // frame while the same simulated interval finishes on the right.
        if(k>1&&await p.evaluate(()=>+balance.dataset.fall===1)){
          assert.ok(!active&&!settle,'Unexpected loss of balance')
          copyFileSync(out+'/'+frameId(k-1)+'.jpg',out+'/'+frameId(k)+'.jpg')
        }else await paint(1000/60+.000001,frameId(k))
      }
      // A fall pauses drawing. Let the last diagnostic complete without
      // requiring a further rendered frame from a paused body.
      await p.evaluate(()=>paint(80,false))
      await p.waitForFunction(flag=>+balance.dataset.fall===flag,active||settle?0:1,{polling:40,timeout:4000})
      const state=await p.evaluate(()=>({...balance.dataset}))
      console.log(label,state)
      assert.equal(+state.fall,active||settle?0:1)
      if(impulse){
        assert.equal(+state.retried,1)
        assert.equal(+state.sweeps,64)
        assert.ok(+state.errorNs>0)
        if(active)assert.ok(+state.right>150&&+state.left>150)
      }else if(replant){
        assert.equal(+state.retried,Number(active))
        if(active)assert.ok(+state.right>180&&+state.left>180)
      }else if(clearance){
        assert.ok(active?+state.firstVy<-.25:+state.firstVy>.4)
        if(active)assert.ok(Math.abs(+state.level-.030)<.002)
      }else assert.ok(Math.abs(+state.level+(active||settle?.020:0))<.003)
      if(settle)assert.equal(+state.unloaded,active?2:53)
    }
  }else if(replant){
    await p.setViewportSize({width:390,height:680})
    for(const [who,view,rise,side] of [['eli','human',impulse?32:30,'volley'],['mira2','sdf',36,'tennis'],['ana','splat',30,'volley']]){
      const prefix=who+'-'+view
      if(process.env.VIEW&&process.env.VIEW!==prefix)continue
      const part=view==='sdf'?'&focus=legs':''
      const test=impulse?'impulse':'replant'
      await p.goto(root+'reflex.html?person='+who+'&solver=avbd&test='+test+'&rise='+rise+'&model='+view+part+'&v=heath-impulse-1')
      await paint(0)
      const tap=async id=>{
        const box=await p.locator('#'+id).boundingBox()
        assert.ok(box&&box.x>=0&&box.x+box.width<=390,id+' clipped')
        await p.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
        await p.evaluate(()=>paint(0,false))
      }
      await tap(side)
      await p.mouse.move(180,320);await p.mouse.down()
      await p.mouse.move(view==='sdf'?262:167,317);await p.mouse.up()
      // Push after 3 simulated seconds even on a display with irregular frames.
      for(let i=0;i<83;i++){
        await paint([75,63,80][i%3],i===50?prefix+'-push':null)
        if(await p.getAttribute('#balance','data-fall')==='1')break
      }
      const state=await p.evaluate(()=>({...balance.dataset,text:landingResult.innerText}))
      console.log(prefix,state)
      if(out)await p.screenshot({path:out+'/'+prefix+'-meter.png'})
      assert.equal(+state.fall,0)
      assert.equal(+state.retried,who==='ana'||impulse&&who==='eli'?0:1)
      if(impulse){
        assert.ok(+state.sweeps>=16&&+state.sweeps<32)
        assert.ok(+state.errorNs>0&&+state.errorNs<.08)
        assert.equal(await p.inputValue('#bankHeight'),String(rise))
      }
      assert.ok(+state.right>120&&+state.left>120)
      assert.equal(+state.samples,60)
      assert.equal(state.text.includes('Margin'),!!+state.retried)
      await tap('compare')
      assert.equal(await p.getAttribute('#compare','aria-pressed'),'false')
      if(impulse){
        assert.ok((await p.getAttribute('#lab','href')).includes('&test=impulse&rise='+rise+'&sweeps=adaptive&lift=off'))
        await p.selectOption('#sweepBudget','32')
        await p.waitForFunction(()=>document.querySelector('#lab').href.includes('&sweeps=32&lift=off'),null,{polling:40})
        assert.ok(await p.isHidden('#solverWork'))
      }else assert.ok((await p.getAttribute('#lab','href')).includes('&test=replant&rise='+rise+'&retry=off'))
      await tap('standReset')
    }
  }else if(process.argv.includes('--catch')||process.argv.includes('--record-catch')){
    const record=process.argv.includes('--record-catch')
    const bank=clearance||settle||process.argv.includes('--bank')
    const soft=bank||process.argv.includes('--soft')
    if(record)assert.ok(out,'Set HEATH_SHOTS for film frames')
    const views=recordRoll?[['mira2','human',448,600]]:record?[['ana','human',1],['mira2','human',1]]:[
      ['ana','human',1],['mira2','sdf',-1],['ana','splat',1]]
    for(const [who,model,direction] of views){
      const prefix=who+'-'+model
      if(process.env.VIEW&&prefix!==process.env.VIEW)continue
      await p.setViewportSize(record?{width:464,height:600}:{width:390,height:680})
      const experiment=clearance?'clearance':settle?'settle':bank?'bank':'catch'
      const settings=balanced?'&arms=balance':bank?(clearance?'&rise=30':'&rise=-20')+(model==='sdf'?'&focus=legs':''):soft?'&landing=soft':''
      await p.goto(root+'reflex.html?solver=avbd&person='+who+'&test='+experiment+'&model='+model+settings+'&v=heath-seat-1')
      await paint(0)
      assert.ok((await p.getAttribute('#lab','href')).includes('&test='+experiment))
      if(balanced)assert.ok((await p.getAttribute('#lab','href')).includes('&arms=balance'))
      const press=async id=>{
        assert.ok(await p.isEnabled('#'+id),id+' disabled')
        if(record)await p.evaluate(id=>document.getElementById(id).click(),id)
        else{
          const box=await p.locator('#'+id).boundingBox()
          assert.ok(box&&box.x>=0&&box.x+box.width<=390,id+' clipped')
          await p.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
        }
        await p.evaluate(()=>paint(0,false))
      }
      const values=()=>p.evaluate(()=>[balance.dataset.right,balance.dataset.left,balance.dataset.centre,balance.dataset.fall,balance.dataset.stage].map(Number))
      await press(direction===1?'volley':'tennis')
      await p.mouse.move(180,320);await p.mouse.down()
      await p.mouse.move(record?206:model==='sdf'?263:163,317);await p.mouse.up()
      const hop=async capture=>{
        for(let k=0;k<36;k++)await paint(75)
        const a=await values()
        console.log(prefix,'hold',a)
        assert.ok(a[direction===1?1:0]===0&&direction*a[2]>.08&&a[3]===0)
        const frames=[18,28,39,48,70,108]
        for(let k=1;k<=108;){
          if(k===19)await press('tip')
          // Exercise irregular frame batching on the uneven mat, retaining
          // the same impulse and capture ticks as the 60 Hz recording.
          const count=bank&&!record?Math.min(4,frames.find(f=>f>=k)-k+1):1
          const frame=k+count-1
          const save=capture&&(record||frames.includes(frame))
          await paint(count*1000/60+.000001,save?prefix+String(frame).padStart(3,'0'):null)
          k+=count
        }
        if(settle||clearance)for(let k=0;k<14;k++)await paint(75)
      }
      await hop(true)
      const b=await values()
      console.log(prefix,'landing',b)
      assert.ok(b[3]===0&&b[4]===6&&direction*b[2]>.12&&Math.min(b[0],b[1])>120)
      const meter=await p.evaluate(()=>({...balance.dataset,text:landingResult.innerText}))
      console.log(prefix,meter.text)
      assert.equal(meter.landing,soft?'soft':'firm')
      assert.equal(+meter.samples,60)
      assert.ok(+meter.peak>1700&&+meter.peak<4100)
      assert.ok(meter.text.includes(soft?'Soft peak':'Firm peak'))
      if(bank){
        const panel=await p.locator('#reaction').boundingBox()
        assert.ok(direction>0?panel.x>195:panel.x+panel.width<195,'panel covers landing side')
        if(await p.isVisible('#change')){
          const picker=await p.locator('#change').boundingBox()
          assert.ok(panel.x+panel.width<=picker.x||panel.y>=picker.y+picker.height,'panel covers wardrobe')
        }
      }
      if(out&&!record)await p.screenshot({path:out+'/'+prefix+'-meter.png'})
      await press('compare')
      // The tap already renders reset. Give both modes the same time
      // on one leg and no extra standing ticks before the comparison.
      if(settle||clearance)await p.waitForFunction(()=>+balance.dataset.stage===0,null,{polling:40,timeout:8000})
      else await paint(80)
      assert.equal((await values())[4],0)
      if(bank){
        assert.ok(Math.abs(+meter.level-direction*(clearance?.03:-.02))<.003,'wrong level estimate')
        assert.equal(await p.getAttribute('#compare','aria-pressed'),'false')
        assert.ok((await p.getAttribute('#lab','href')).includes(clearance?'&guard=off':settle?'&steady=off':'&reflex=off'))
        if(clearance){
          assert.equal(await p.innerText('#compare'),'Clearance off')
          assert.ok(meter.text.includes(+meter.firstVy>0?'Touch ↑':'Touch ↓'))
          assert.ok(who==='ana'?+meter.firstVy<0:+meter.firstVy>0)
          await press('compare')
          assert.equal(await p.innerText('#compare'),'Clearance on')
        }else if(settle){
          assert.ok(+meter.unloaded<=10&&meter.text.includes('Unloaded '),'missing duration')
          assert.equal(await p.innerText('#compare'),'Steady rise off')
          await press(direction===1?'volley':'tennis')
          // Preserve the exact GPU dispatch boundaries as well as elapsed time.
          await hop(false)
          const original=await p.evaluate(()=>({...balance.dataset}))
          assert.equal(+original.fall,0)
          assert.ok(+original.unloaded>+meter.unloaded,'steady rise did not reduce loss of support')
          assert.ok(Math.abs(+original.peak-Number(meter.peak))<.01,original.peak+' vs '+meter.peak)
          assert.ok(Math.abs(+original.level+direction*.020)<.003)
          console.log(prefix,'unloaded ticks',original.unloaded,'to',meter.unloaded)
          if(out)await p.screenshot({path:out+'/'+prefix+'-original.png'})
          await press('compare')
          await paint(80)
          assert.equal(await p.innerText('#compare'),'Steady rise on')
        }else if(model==='sdf'){
          await press('tennis')
          for(let k=0;k<36;k++)await paint(75)
          await press('tip')
          for(let k=0;k<50&&(await values())[3]===0;k++)await paint(75)
          assert.equal((await values())[3],1,'expected lost support without level feedback')
          await press('compare')
          await p.selectOption('#bankHeight','10')
          await paint(80)
          assert.ok((await p.getAttribute('#lab','href')).includes('&rise=10'))
          await press('volley')
          for(let k=0;k<36;k++)await paint(75)
          await press('tip')
          for(let k=0;k<25;k++)await paint(75)
          assert.equal((await values())[3],0)
          assert.ok(Math.abs(+(await p.getAttribute('#balance','data-level'))-.01)<.002)
          if(out)await p.screenshot({path:out+'/'+prefix+'-up.png'})
        }
        await press('standReset')
        continue
      }
      assert.equal(await p.getAttribute('#balance','data-landing'),soft?'firm':'soft')
      assert.equal((await p.getAttribute('#lab','href')).includes('&landing=soft'),!soft)
      if(model==='sdf'&&soft){
        await press('tennis')
        for(let k=0;k<36;k++)await paint(75)
        await press('tip')
        for(let k=0;k<20;k++)await paint(75)
        const firm=await p.evaluate(()=>({...balance.dataset,text:landingResult.innerText}))
        assert.ok(firm.text.includes('Firm peak')&&+firm.samples===60&&+firm.peak>+meter.peak)
        console.log(prefix,'after switching',firm.text)
      }
      await press('standReset')
    }
  }else if(process.argv.includes('--record-transfer')){
    assert.ok(out,'Set HEATH_SHOTS to a temporary directory')
    await p.setViewportSize({width:464,height:600})
    for(const model of ['human','sdf']){
      const focus=model==='sdf'?'&focus=legs':''
      await p.goto(root+'reflex.html?solver=avbd&person=ana&test=transfer&model='+model+focus+'&v=heath-transfer-1')
      await paint(0)
      // See the knee and sole from the unloaded side.
      if(model==='sdf'){
        await p.mouse.move(175,318);await p.mouse.down();await p.mouse.move(231,322);await p.mouse.up()
      }else{
        await p.mouse.move(175,318);await p.mouse.down();await p.mouse.move(201,318);await p.mouse.up()
      }
      await paint(0,model+'000')
      for(let k=1;k<=144;k++){
        if(k===1||k===73){
          await p.evaluate(()=>document.getElementById('volley').click())
          await p.evaluate(()=>paint(0,false))
        }
        await paint(1000/24+.000001,model+String(k).padStart(3,'0'))
        if(k===72||k===144){
          const a=await p.evaluate(()=>[+balance.dataset.right,+balance.dataset.left,+balance.dataset.centre])
          console.log(model,k,a)
          assert.ok(k===72?a[1]===0&&a[2]>.085:a[1]>300&&a[2]<.015)
        }
      }
    }
  }else if(process.argv.includes('--transfer')){
    for(const [who,model,direction] of [['ana','human',1],['mira2','sdf',-1],['ana','splat',1]]){
      const prefix=who+'-'+model
      await p.goto(root+'reflex.html?solver=avbd&person='+who+'&test=transfer&model='+model+'&v=heath-transfer-1')
      await paint(0,prefix+'-start')
      const button=direction===1?'volley':'tennis'
      async function press(id){
        await p.evaluate(id=>document.getElementById(id).click(),id)
        await p.evaluate(()=>paint(0,false))
      }
      const values=()=>p.evaluate(()=>[balance.dataset.right,balance.dataset.left,balance.dataset.centre,balance.dataset.fall].map(Number))
      await press(button)
      for(let k=1;k<=38;k++)await paint(80,k===15?prefix+'-lift':k===38?prefix+'-hold':null)
      const a=await values()
      console.log(prefix,'hold',a)
      assert.ok(a[direction===1?1:0]===0&&direction*a[2]>.08&&a[3]===0)
      await p.mouse.move(217,304);await p.mouse.down();await p.mouse.move(119,289);await p.mouse.up()
      await paint(0,prefix+'-side')
      if(model==='splat')continue
      await press('nudge')
      for(let k=1;k<=25;k++)await paint(80)
      assert.ok(direction*(await values())[2]>.08)
      await press(button)
      for(let k=1;k<=40;k++)await paint(80)
      const r=await values()
      console.log(prefix,'return',r)
      assert.ok(Math.min(r[0],r[1])>300&&Math.abs(r[2])<.02)
    }
  }else if(process.argv.includes('--record-footing')){
    assert.ok(out,'Set HEATH_SHOTS to a temporary directory')
    await p.setViewportSize({width:480,height:600})
    for(const reflex of ['off','on']){
      await p.goto(root+'reflex.html?solver=avbd&person=ana&test=drop&model=sdf&reflex='+reflex+'&v=heath-footing-1')
      await paint(0)
      assert.equal(await p.getAttribute('#balance','data-mode'),'2')
      assert.equal(await p.getAttribute('#compare','aria-pressed'),String(reflex==='on'))
      await p.mouse.move(210,330);await p.mouse.down();await p.mouse.move(176,309);await p.mouse.up()
      await paint(0,reflex+'000')
      await p.evaluate(()=>document.getElementById('volley').click())
      // The input resets the render clock. Prime it, then capture one
      // complete 120 Hz step per frame at quarter speed. No interpolation.
      await p.evaluate(()=>paint(0,false))
      for(let k=1;k<=120;k++)await paint(1000/30+.000001,reflex+String(k).padStart(3,'0'))
      const right=Number(await p.getAttribute('#balance','data-right'))
      console.log(reflex,'last sampled right load',right)
      assert.ok(reflex==='on'?right>250:right===0)
    }
  }else if(process.argv.includes('--foot-sdf')){
    await p.goto(root+'reflex.html?solver=avbd&person=mira2&test=drop&model=sdf&v=heath-footing-1')
    await paint(0)
    assert.equal(await p.getAttribute('#balance','data-mode'),'2')
    await p.evaluate(()=>document.getElementById('speed').value='1')
    await paint(80,'sdf-level')
    await p.evaluate(()=>document.getElementById('volley').click())
    await paint(80)
    await paint(80,'sdf-air')
    assert.ok(Number(await p.getAttribute('#balance','data-right'))<1)
    for(let i=0;i<15;i++)await paint(80)
    await paint(80,'sdf-bend')
    assert.ok(Number(await p.getAttribute('#balance','data-right'))>430)
    await p.evaluate(()=>document.getElementById('stop').click())
    await p.mouse.move(205,320);await p.mouse.down();await p.mouse.move(118,317);await p.mouse.up()
    await paint(0,'sdf-side')
    await p.evaluate(()=>{mode.value='12';mode.onchange()})
    await paint(0,'outfit-side')
    assert.equal(await p.getAttribute('#balance','data-mode'),'12')
  }else if(process.argv.includes('--footing')){
    const click=id=>p.evaluate(id=>document.getElementById(id).click(),id)
    const state=async()=>p.evaluate(()=>[+balance.dataset.right,+balance.dataset.left,standState.innerText])
    for(const id of ['ana','mira2']){
      await p.goto(root+'reflex.html?solver=avbd&person='+id+'&test=drop&v=heath-footing-1')
      await paint(0)
      await paint(80,id+'-level')
      await p.waitForFunction(()=>balance.dataset.right!==undefined,null,{polling:100})
      const rest=await state()
      assert.ok(rest[0]>300&&Math.abs(rest[0]-rest[1])<1)
      await click('volley')
      for(let i=0;i<6;i++)await paint(80)
      await paint(80,id+'-air')
      const air=await state()
      assert.ok(air[0]<1&&air[1]>rest[1]*1.6)
      for(let i=0;i<43;i++)await paint(80)
      await paint(80,id+'-recovered')
      const after=await state()
      assert.ok(after[0]>rest[0]*.8&&after[0]<rest[0]*1.2)
      await click('stop')
      await p.mouse.move(205,320);await p.mouse.down();await p.mouse.move(268,325);await p.mouse.up()
      await paint(0,id+'-front')
      await p.evaluate(()=>{region.value='0';region.onchange()})
      await paint(0,id+'-whole')
      await click('standReset')
      await paint(0)
      await paint(80)
      await click('tennis')
      for(let i=0;i<6;i++)await paint(80)
      const left=await state()
      assert.ok(left[1]<1&&left[0]>rest[0]*1.6)
      await click('compare')
      await paint(0)
      await paint(80)
      assert.equal(await p.getAttribute('#compare','aria-pressed'),'false')
      await click('volley')
      for(let i=0;i<51;i++)await paint(80)
      const noReflex=await state()
      console.log(id,{rest,air,after,left,noReflex})
      assert.ok(noReflex[0]<rest[0]*.6)
    }
  }else if(process.argv.includes('--bindings')){
    await p.goto(root+'reflex.html?solver=avbd&person=ana&model=sdf&v=heath-footing-1')
    await paint(0)
    assert.equal(await p.getAttribute('#balance','data-mode'),'2')
    for(let i=0;i<28;i++)await paint(75)
    await paint(80,'sdf-rest')
    const trunk=async()=>Number(await p.getAttribute('#balance','data-trunk'))
    const rest=await trunk()
    await p.evaluate(()=>document.getElementById('tennis').click())
    for(let i=0;i<7;i++)await paint(75)
    await paint(75,'sdf-push')
    const angle=await trunk()
    assert.ok(angle>rest+.015)
    await p.evaluate(()=>document.getElementById('stop').click())
    for(const [value,name] of [['3','splats'],['5','street'],['7','titan'],['12','mesh'],['2','sdf']]){
      await p.evaluate(v=>{const el=document.getElementById('mode');el.value=v;el.onchange()},value)
      await paint(80,name)
      if(await p.getAttribute('#balance','data-mode')!==value)await paint(80,name)
      assert.equal(await p.getAttribute('#balance','data-mode'),value)
      assert.equal(await trunk(),angle)
      assert.equal(await p.getAttribute('#balance','data-person'),'ana')
      await p.mouse.move(225,230);await p.mouse.down();await p.mouse.move(330,230);await p.mouse.up()
      await paint(0,name+'-turned')
      await p.mouse.down();await p.mouse.move(225,230);await p.mouse.up()
      await paint(0)
    }
    console.log('All five views held pitch',angle,'rad from rest',rest)
  }else if(process.argv.includes('--matched')){
    for(const id of ['ana','mira2']){
      await p.goto(root+'reflex.html?person='+id+'&exercise=walk&outfit=linen')
      await paint(0)
      for(let i=0;i<8;i++)await paint(55)
      await paint(10,id+'-walk')
      await p.mouse.move(215,220);await p.mouse.down();await p.mouse.move(100,220);await p.mouse.up()
      await paint(0,id+'-side')
    }
  }else if(process.argv.includes('--standing')){
    for(const id of ['ana','mira2']){
      await p.goto(root+'reflex.html?solver=avbd&person='+id)
      await paint(0)
      assert.equal(await p.getAttribute('#balance','data-solver'),'avbd')
      for(let i=0;i<31;i++)await paint(65)
      await paint(65,id+'-rest')
      const state=async()=>p.evaluate(()=>[Number(balance.dataset.trunk),Number(balance.dataset.load),standState.innerText])
      const rest=await state()
      await p.evaluate(()=>document.getElementById('tennis').click())
      for(let i=0;i<9;i++)await paint(66)
      await paint(66,id+'-push')
      const push=await state()
      console.log(id,rest,push)
      assert.ok(push[0]>rest[0]+.014)
      await p.evaluate(()=>document.getElementById('standReset').click())
      await paint(25)
      await p.evaluate(()=>document.getElementById('volley').click())
      for(let i=0;i<7;i++)await paint(66)
      await paint(66,id+'-back')
    }
  }else if(ana||process.argv.includes('--mira2')){
    await p.goto(root+'reflex.html?person='+(ana?'ana':'mira2')+'&exercise=walk')
    await paint(0,'start')
    assert.equal(await p.getAttribute('#balance','data-person'),ana?'ana':'mira2')
    assert.equal(await p.getAttribute('#balance','data-garment'),ana?'flight':'terracotta')
    let angle=1.07
    for(const [id,exercise] of ana?[['flight','walk'],['linen','run']]:[['terracotta','walk'],['saffron','run']]){
      await p.selectOption('#exercise',exercise)
      await p.evaluate(id=>{
        const c=document.getElementById('outfit')
        c.value=id;c.dispatchEvent(new Event('change'))
      },id)
      for(const [i,a] of [1.07,.03,2.96,4.34].entries()){
        const x=215
        await p.mouse.move(x,220);await p.mouse.down();await p.mouse.move(x+Math.round((a-angle)/.009),220);await p.mouse.up()
        angle=a
        for(let j=0;j<5;j++)await paint(55)
        await paint(20,id+i)
        assert.equal(await p.getAttribute('#balance','data-garment'),id)
      }
    }
  }else if(heads){
    const ids=process.env.CAST?.split(',')??cast.map(p=>p.id)
    await p.goto(root+'reflex.html?person='+ids[0]+'&exercise=walk'+(process.env.MATCH?'&outfit=linen':''))
    await paint(0)
    await p.evaluate(()=>document.getElementById('stop').click())
    const choice=(id,v)=>p.evaluate(([id,v])=>{
      const c=document.getElementById(id);c.value=v;c.dispatchEvent(new Event('change'))
    },[id,v])
    await choice("region",'5')
    let angle=cast.find(p=>p.id===ids[0]).look?1.07:cast.find(p=>p.id===ids[0]).form==='F' ? .08 : Math.PI/2
    const move=async a=>{
      const x=260
      await p.mouse.move(x,220);await p.mouse.down();await p.mouse.move(x+Math.round((a-angle)/.009),220);await p.mouse.up()
      angle=a
    }
    await p.mouse.move(268,266)
    await p.mouse.wheel(0,-230)
    for(const [i,id] of ids.entries()){
      if(i){
        await choice('person',id)
        await p.waitForFunction(id=>balance.dataset.failed||balance.dataset.person===id,id,{polling:100,timeout:90000})
      }
      for(const [angle,label] of [[0,'side'],[.85,'oblique'],[1.55,'front']]){
        await move(angle)
        await paint(0,id+'-'+label)
      }
      console.log(id)
    }
  }else{
    for(const [form,exercise] of [['F','walk'],['M','run']]){
      const query=form==='F'?'outfit='+first+'&form=F':'demo=1&model=human&form=M&exercise=run&outfit='+first
      await p.goto(root+'reflex.html?'+query+'&v=wardrobe')
      await paint(0)
      assert.equal(await p.inputValue('#exercise'),exercise)
      assert.equal(await p.getAttribute('#balance','data-outfit'),first)
      assert.ok(await p.isVisible('#change'))
      assert.deepEqual(await p.locator('#outfit option').evaluateAll(items=>items.map(x=>x.value)),['',...menu])
      assert.equal(await p.inputValue('#mass'),'110')
      assert.equal(await p.inputValue('#power'),'20')
      for(let k=0;k<9;k++)await paint(70)
      await p.evaluate(()=>document.getElementById('stop').click())
      for(const [view,dx] of [['front',0],['side',206],['back',150]]){
        if(dx){
          await p.mouse.move(120,220);await p.mouse.down()
          await p.mouse.move(120+dx,216);await p.mouse.up()
        }
        for(const look of selected){
          await p.evaluate(([value,view])=>{
            const item=document.getElementById(view==='front'?'quickOutfit':'outfit')
            item.value=value
            item.dispatchEvent(new Event('change'))
          },[look,view])
          await paint(0,form+'-'+view+'-'+look)
          assert.equal(await p.inputValue('#quickOutfit'),look)
          assert.equal(await p.inputValue('#outfit'),look)
          assert.equal(await p.getAttribute('#balance','data-outfit'),look)
          assert.ok((await p.getAttribute('#lab','href')).endsWith('&outfit='+look))
          assert.equal(await p.textContent('#stop'),'Resume')
        }
        console.log(form,exercise,view,'passed',selected.length,'outfits')
      }
      await p.evaluate(()=>document.getElementById('volley').click())
      for(let k=0;k<8;k++)await paint(70)
      assert.equal(await p.getAttribute('#balance','data-failed'),null)
    }
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
