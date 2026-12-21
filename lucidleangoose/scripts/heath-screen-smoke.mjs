import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

const remote=process.argv.includes('--remote')
const out=process.env.HEATH_SHOTS
if(out)mkdirSync(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--enable-unsafe-webgpu',
  '--use-vulkan=swiftshader','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try{
  const p=await browser.newPage({viewport:{width:1090,height:790}})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,400))})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.location().url+' '+m.text().slice(0,430))})
  await p.addInitScript(()=>{
    window.submits=0
    const orig=GPUQueue.prototype.submit
    GPUQueue.prototype.submit=function(c){window.submits++;return orig.call(this,c)}
    GPUBuffer.prototype.mapAsync=()=>{throw Error('Unexpected CPU feedback')}
  })
  const base='docs/studies/picture-house/'
  if(!remote)await p.route('https://heath.test/**',r=>{
    const file=new URL(r.request().url()).pathname.slice(1)
    if(!['gestures.js','gestures.css','reflex.html','reflex.js','heath-body.bin','heath-envelope.bin','heath-human-F.bin','heath-human-M.bin'].includes(file))return r.fulfill({status:404})
    return r.fulfill({path:base+file})
  })
  const address=(remote?'https://danbri.github.io/glitchcan-minigam/lucidleangoose/'+base:'https://heath.test/')+'reflex.html'
  const shot=async id=>{
    if(out)await p.screenshot({path:out+'/'+id+'.jpg',type:'jpeg',quality:93})
  }
  const ready=async (exercise,mode,n=2,kg=exercise==='balance'?74:mode===12?110:109)=>{
    const goal=await p.evaluate(n=>window.submits+n,n)
    await p.waitForFunction(([id,mode,goal,kg])=>balance.dataset.failed||(
      balance.dataset.exercise===id&&balance.dataset.mode===String(mode)&&
      balance.dataset.mass===String(kg)&&window.submits>=goal),[exercise,mode,goal,kg],{timeout:80000})
    assert.equal(await p.getAttribute('#balance','data-failed'),null,(await p.textContent('#status')).slice(0,750))
  }
  const drawer=()=>p.click('#menu')
  const close=()=>p.click('#close')
  const fill=async(id,value)=>p.locator(id).fill(String(value))
  const bounds=async()=>{
    assert.ok(await p.evaluate(()=>{
      const rect=balance.getBoundingClientRect()
      const bar=document.getElementById('demo-tools').getBoundingClientRect()
      return !drawer.open && rect.width===innerWidth && rect.height===innerHeight &&
        bar.x>=0&&bar.right<=innerWidth&&bar.bottom<=innerHeight&&
        document.documentElement.scrollWidth===innerWidth&&document.documentElement.scrollHeight===innerHeight
    }))
  }
  const human=process.argv.includes('--human')
  if(human){
    await p.setViewportSize({width:720,height:900})
    await p.goto(address+'?demo=1&exercise=walk&form=F&model=human')
    await ready('walk',12,7)
    await bounds()
    await p.click('#stop')
    for(const form of ['F','M']){
      if(form==='M'){
        await drawer()
        await p.selectOption('#form','M')
        await close()
        await p.waitForFunction(()=>balance.dataset.form==='M'||balance.dataset.failed)
      }
      await p.waitForFunction(look=>balance.dataset.garment===look,form==='F'?'trench':'oxford')
      assert.equal(await p.locator('#quickOutfit option').count(),13)
      await shot(form+'-walk')
      const orbit=async dx=>{
        await p.mouse.move(270,340)
        await p.mouse.down();await p.mouse.move(270+dx,340);await p.mouse.up()
      }
      await orbit(-9)
      await shot(form+'-side')
      await orbit(174)
      await drawer()
      await p.selectOption('#region','5')
      await close()
      await shot(form+'-face')
      await drawer()
      await p.click('#faceNext')
      assert.equal(new URL(await p.locator('#lab').evaluate(el=>el.href)).searchParams.get('face'),'1')
      await p.click('#faceReset')
      assert.equal(new URL(await p.locator('#lab').evaluate(el=>el.href)).searchParams.has('face'),false)
      await p.selectOption('#region','0')
      assert.equal(new URL(await p.locator('#lab').evaluate(el=>el.href)).searchParams.get('model'),'human')
      await close()
      assert.equal(await p.textContent('#stop'),'Resume')
      await orbit(-165)
    }
    await p.selectOption('#exercise','run')
    await ready('run',12,9)
    await shot('M-run')
    await p.click('#volley')
    await ready('run',12,6)
    await shot('M-volley')
    await drawer()
    await p.selectOption('#mode','0')
    await close()
    await ready('run',0,2,110)
    await drawer()
    await p.selectOption('#mode','12')
    await p.selectOption('#form','F')
    await close()
    await p.setViewportSize({width:390,height:844})
    await p.click('#tennis')
    await ready('run',12,6)
    await bounds()
    await shot('F-tennis')
    assert.deepEqual(errors,[])
    console.log('Clothed human, both forms, orbit, head, walk, run, impact, mobile and hot swap passed',remote?'hosted':'local')
  }
  if(!human)await checkOriginalViews()
  async function checkOriginalViews(){
  const defaults=async (form,clothed=false)=>{
    const kg=clothed?'110':'109',impulse=clothed?'20':'22',mode=clothed?'12':'11'
    await p.waitForFunction(([f,m,k])=>balance.dataset.form===f&&balance.dataset.mode===m&&
      balance.dataset.mass===k,[form,mode,kg],{timeout:80000})
    assert.equal(await p.inputValue('#mass'),kg)
    assert.equal(await p.textContent('#kg'),kg+' kg')
    assert.equal(await p.inputValue('#power'),impulse)
    assert.equal(await p.textContent('#force'),impulse+' N·s')
    assert.equal(await p.inputValue('#mode'),mode)
    assert.equal(await p.inputValue('#region'),'0')
    assert.equal(await p.inputValue('#form'),form)
    assert.equal(await p.inputValue('#feedback'),'on')
    assert.equal(await p.inputValue('#surface'),'.75')
    const mm=clothed
      ?form==='M'?['19.0','13.5','23.4','23.8','32.0','17.0','18.2']:['19.9','15.8','39.6','22.1','33.6','18.0','32.5']
      :form==='M'?['12.3','9.0','4.5','25.5','8.0','13.5','19.5']:['4.8','6.3','9.9','28.9','8.0','13.0','22.1']
    assert.deepEqual(await p.locator('#tissues output').allTextContents(),mm.map(x=>x+' mm'))
  }
  if(process.argv.includes('--profiles')){
    for(const [form,exercise,clothed] of [['F','walk',true],['M','walk',true],['M','walk',false],['F','run',false]]){
      const suffix=clothed?'&model=human':''
      const id=(clothed?'human-':'kit-')+form
      await p.goto(address+'?demo=1&exercise='+exercise+'&form='+form+suffix+'&v=profiles')
      await ready(exercise,clothed?12:11,8)
      await bounds()
      await p.click('#stop')
      await shot(id)
      await drawer()
      await defaults(form,clothed)
      await p.locator('#drawer').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
      await shot('preset-'+id)
      if(clothed){
        await fill('#fat-arm',1.75)
        await p.selectOption('#mode','11')
        await defaults(form)
        await p.selectOption('#mode','12')
        await p.waitForFunction(()=>balance.dataset.mode==='12'&&balance.dataset.mass==='110')
        assert.equal(await p.inputValue('#fat-arm'),'1.75')
        await p.click('#depthReset')
        await defaults(form,true)
        assert.equal(await p.textContent('#stop'),'Resume')
      }
      await p.click('#layer')
      await p.waitForFunction(()=>balance.dataset.mode==='0')
      assert.equal(await p.inputValue('#mode'),'0')
    }
    assert.deepEqual(errors,[])
    console.log('Both bodies in both models passed direct links, depth and control checks.',remote?'hosted':'local')
    return
  }
  await p.goto(address+'?demo=1&exercise=walk&form=F')
  await ready('walk',11,8)
  await bounds()
  await shot('walk')
  await p.click('#volley')
  await ready('walk',11,4)
  await shot('volley')
  await p.click('#stop')
  assert.equal(await p.textContent('#stop'),'Resume')
  await drawer()
  await defaults('F')
  assert.equal(await p.locator('#tissues input[type=range]').count(),7)
  await fill('#fat-abdomen',2.2)
  await fill('#fat-arm',1.75)
  await p.selectOption('#form','M')
  await defaults('M')
  await fill('#fat-thigh',1.2)
  await p.click('#depthReset')
  await defaults('M')
  await shot('preset-M')
  await p.selectOption('#form','F')
  assert.equal(await p.inputValue('#fat-arm'),'1.75')
  assert.equal(await p.inputValue('#fat-abdomen'),'2.2')
  await shot('drawer')
  await p.click('#depthReset')
  await defaults('F')
  await shot('preset-F')
  await p.keyboard.press('Escape')
  await p.click('#stop')
  await p.mouse.move(610,340);await p.mouse.down();await p.mouse.move(733,352,{steps:5});await p.mouse.up()
  await ready('walk',11)
  await shot('walk-front')
  await p.selectOption('#exercise','run')
  await ready('run',11,5)
  await p.click('#tennis')
  await ready('run',11,5)
  await shot('run')
  await p.click('#stop')
  await drawer()
  await p.selectOption('#form','M')
  await defaults('M')
  await fill('#mass',66)
  await close()
  await p.waitForFunction(()=>balance.dataset.mass==='66')
  assert.equal(await p.textContent('#stop'),'Resume')
  await p.click('#stop')
  await ready('run',11,7,66)
  await p.setViewportSize({width:390,height:844})
  await ready('run',11,5,66)
  await bounds()
  await shot('run-phone')
  await drawer()
  assert.equal(await p.textContent('#kg'),'66 kg')
  await p.selectOption('#mode','0')
  await close()
  await ready('run',0,2,66)
  await shot('anatomy-phone')
  // From the same paused pose, compare both sides of the stride in every
  // wardrobe. No GPU readback, including on a model or form change.
  await p.setViewportSize({width:624,height:640})
  await p.goto(address+'?demo=1&exercise=walk&form=F&model=coat')
  await ready('walk',6,5)
  await p.click('#stop')
  const looks=['casual','coat','loper','glider','android','exo','kit']
  for(const view of ['side','front']){
    if(view==='front'){
      await p.mouse.move(240,245);await p.mouse.down();await p.mouse.move(347,242,{steps:4});await p.mouse.up()
    }
    for(const [i,name] of looks.entries()){
      await drawer()
      await p.selectOption('#mode',String(5+i))
      assert.ok((await p.getAttribute('#lab','href')).endsWith('&model='+name))
      await close()
      await p.waitForFunction(m=>balance.dataset.mode===m||balance.dataset.failed,String(5+i))
      assert.equal(await p.getAttribute('#balance','data-failed'),null)
      assert.equal(await p.textContent('#stop'),'Resume')
      await shot(name+'-'+view)
    }
  }
  await p.click('#volley')
  await ready('walk',11,7)
  await shot('kit-volley')
  await drawer()
  await p.selectOption('#form','M')
  await p.selectOption('#mode','7')
  await close()
  await p.selectOption('#exercise','run')
  await ready('run',7,5)
  await p.click('#tennis')
  await ready('run',7,7)
  await shot('loper-tennis')
  await p.setViewportSize({width:390,height:844})
  await p.goto(address+'?demo=1&exercise=shift&form=F')
  await ready('shift',11,10)
  await shot('shift-phone')
  await p.setViewportSize({width:320,height:568})
  await ready('shift',11)
  await bounds()
  await p.setViewportSize({width:1000,height:760})
  await drawer();await p.click('#right')
  await ready('shift',11,7)
  await shot('transfer')
  for(const mode of [0,1,2,3]){
    await drawer();await p.selectOption('#mode',String(mode));await close()
    await ready('shift',mode)
    await shot('field-'+mode)
  }
  await p.goto(address)
  await ready('balance',0)
  await drawer();await p.click('#bend')
  await ready('balance',0,8)
  await shot('bend')
  await drawer()
  await p.selectOption('#feedback','off')
  await p.selectOption('#surface','0')
  await close()
  await p.selectOption('#exercise','walk')
  await ready('walk',11)
  assert.equal(await p.inputValue('#feedback'),'on')
  assert.equal(await p.inputValue('#surface'),'.75')
  // Keep the host scrollable so wheel chaining or a focus jump is observable.
  await p.route('https://frame.test/**',r=>r.fulfill({contentType:'text/html',body:`
    <!doctype html><link rel="icon" href="data:,"><body style="height:2000px">
    <script>window.resizes=0;addEventListener('resize',()=>window.resizes++)</script>
    <iframe style="width:390px;height:568px;border:0" src="${address}?demo=1&exercise=walk"></iframe>`}))
  await p.goto('https://frame.test/')
  const embedded=p.frames().find(f=>f.url().startsWith(address))
  await embedded.waitForFunction(()=>balance.dataset.ready,{},{timeout:80000})
  const outer=()=>p.evaluate(()=>[window.scrollY,innerWidth,innerHeight,visualViewport.scale,window.resizes])
  const before=await outer()
  assert.ok(await embedded.evaluate(()=>{
    const pinch=new WheelEvent('wheel',{bubbles:true,cancelable:true,ctrlKey:true,deltaY:120})
    const gesture=new Event('gesturestart',{bubbles:true,cancelable:true})
    const wheel=new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:120})
    return !balance.dispatchEvent(pinch)&&!balance.dispatchEvent(gesture)&&!balance.dispatchEvent(wheel)&&
      getComputedStyle(balance).touchAction==='none'
  }))
  await p.mouse.move(170,315)
  await p.mouse.wheel(0,380)
  await embedded.click('#menu')
  await embedded.click('#close')
  await embedded.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  assert.deepEqual(await outer(),before)
  assert.deepEqual(errors,[])
  console.log('Heath exercises, mass, layers, forms, balls, views, viewport sizes and embedding passed. Readback disabled.',remote?'hosted':'local')
  }
}finally{await browser.close()}
