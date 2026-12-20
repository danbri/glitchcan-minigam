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
    if(!['reflex.html','reflex.js','heath-body.bin','heath-envelope.bin'].includes(file))return r.fulfill({status:404})
    return r.fulfill({path:base+file})
  })
  const address=(remote?'https://danbri.github.io/glitchcan-minigam/lucidleangoose/'+base:'https://heath.test/')+'reflex.html'
  const shot=async id=>{
    if(out)await p.screenshot({path:out+'/'+id+'.jpg',type:'jpeg',quality:93})
  }
  await p.goto(address)
  const live=async mode=>{
    await p.waitForFunction(mode=>balance.dataset.failed||balance.dataset.mode===mode,mode,{timeout:40000})
    assert.equal(await p.getAttribute('#balance','data-failed'),null,(await p.textContent('#status')).slice(0,600))
  }
  await live('0')
  const step=async n=>{
    const after=await p.evaluate(n=>window.submits+n,n)
    await p.waitForFunction(a=>window.submits>=a,after)
  }
  await step(3)
  await shot('whole')
  await p.selectOption('#mode','4')
  await live('4')
  await shot('surface-m')
  await p.selectOption('#form','F')
  await step(2)
  await shot('surface-f')
  await p.selectOption('#site','abdomen')
  await p.locator('#thickness').press('End')
  await p.selectOption('#mass','66')
  await step(4)
  await p.selectOption('#region','4')
  await shot('torso')
  await p.selectOption('#form','M')
  await p.selectOption('#mass','74')
  await p.selectOption('#mode','0')
  await live('0')
  await p.selectOption('#region','3')
  await p.selectOption('#speed','.5')
  await p.click('#bend')
  await step(11)
  await p.click('#pause')
  await shot('flexion')
  await p.selectOption('#mode','1')
  await live('1')
  await shot('patella')
  await p.selectOption('#region','0')
  await p.selectOption('#mode','0')
  await live('0')
  await shot('bent')
  await p.click('#reset')
  await p.selectOption('#speed','.25')
  await p.click('#forward')
  await step(3)
  await p.click('#pause')
  await shot('pushed')
  await p.selectOption('#region','1')
  await p.selectOption('#mode','1')
  await live('1')
  await shot('leverage')
  await p.click('#reset')
  await p.selectOption('#mode','0')
  await live('0')
  await p.click('[data-stimulus="1"]')
  await step(3)
  await shot('calf')
  await p.selectOption('#region','2')
  await p.mouse.move(300,350);await p.mouse.down();await p.mouse.move(565,356,{steps:4});await p.mouse.up()
  await step(2)
  await shot('pelvis')
  await p.selectOption('#region','0')
  for(const mode of ['2','3']){
    await p.selectOption('#mode',mode)
    await live(mode)
    await shot('field-'+mode)
  }
  await p.setViewportSize({width:390,height:844})
  await p.selectOption('#mode','0')
  await live('0')
  await p.selectOption('#feedback','hold')
  await p.click('#backward')
  await step(4)
  await shot('phone')
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
  await p.goto(address+'?demo=1&form=F')
  await live('4')
  assert.equal(await p.inputValue('#form'),'F')
  await step(10)
  await p.click('#stop')
  await shot('demo-phone')
  await p.click('#layer')
  await live('0')
  await p.click('#layer')
  await live('4')
  await p.setViewportSize({width:1090,height:790})
  await step(0)
  await shot('demo-turned')
  await p.click('#stop')
  await step(4)
  await p.selectOption('#form','M')
  await step(3)
  await shot('demo-m')
  await p.click('#lab')
  await live('4')
  assert.equal(await p.inputValue('#form'),'M')
  assert.deepEqual(errors,[])
  console.log('Live balance passed',remote?'hosted':'local',await p.evaluate(()=>window.submits),'submissions with readback disabled')
}finally{await browser.close()}
