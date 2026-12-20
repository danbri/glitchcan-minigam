import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const folder='docs/studies/picture-house/',out=process.env.HEATH_SHOTS
if(out)mkdirSync(out,{recursive:true})
const base='https://vbd.test/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try{
  const p=await browser.newPage({viewport:{width:1080,height:760},hasTouch:true})
  p.on('console',m=>console.log(m.text().slice(0,380)))
  p.on('pageerror',e=>console.error(e.message))
  await p.route(base+'**',r=>{
    const file=new URL(r.request().url()).pathname.slice(1)
    if(!['lever.html','lever.js'].includes(file))return r.abort()
    return r.fulfill({path:folder+file})
  })
  const value=async id=>parseFloat(await p.innerText('#'+id))
  async function shot(name,tick){
    await p.waitForFunction(t=>stage.dataset.failed||Number(stage.dataset.sampled)>=t,tick,{timeout:90000})
    assert.equal(await p.getAttribute('canvas','data-failed'),null,await p.innerText('#note'))
    console.log(name,(await p.innerText('#values')).replaceAll('\n',' '))
    if(out)await p.screenshot({path:out+'/'+name+'.jpg',quality:96})
  }
  async function next(name,n){
    await shot(name,Number(await p.getAttribute('canvas','data-sampled'))+n)
  }
  await p.goto(base+'lever.html')
  await shot('gravity',48)
  await shot('pull',240)
  assert.ok(await value('angle')>65&&await value('torque')>.12)
  await p.tap('#rest')
  await next('released',150)
  assert.ok(await value('angle')<10)
  await p.tap('#hold')
  await next('hold',300)
  assert.ok(Math.abs(await value('angle')-60)<2)
  const lastDrive=await value('drive')
  await p.tap('#lock')
  await p.locator('#mass').fill('120')
  await next('frozen',240)
  assert.ok(await value('angle')<52&&Math.abs(await value('drive')-lastDrive)<.3)
  await p.tap('#lock')
  await next('heavy',300)
  assert.ok(Math.abs(await value('angle')-60)<2&&await value('force')>8)
  await p.mouse.move(335,350);await p.mouse.down();await p.mouse.move(420,350);await p.mouse.up()
  await p.selectOption('#view',{index:2})
  await next('splats',15)
  await p.selectOption('#view',{index:3})
  await next('field',15)
  await p.setViewportSize({width:390,height:845})
  await p.selectOption('#view',{index:0})
  await next('mobile',24)
  await p.selectOption('#pin','0')
  await p.waitForURL('**/*pin=0*')
  await shot('pivot',240)
  assert.ok(await value('force')>10)
  assert.equal(await value('torque'),0)
  assert.ok(await value('angle')<1)
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await p.tap('#pause')
  assert.equal(await p.innerText('#pause'),'Resume')
  await p.tap('#reset')
  assert.equal(await p.innerText('#pause'),'Pause')
  await p.selectOption('#pin','24')
  await p.waitForURL('**/*pin=24*')
  await shot('short',250)
  assert.ok(await value('torque')>0)
}finally{await browser.close()}
