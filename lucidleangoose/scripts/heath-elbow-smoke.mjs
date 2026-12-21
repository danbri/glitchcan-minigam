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
    if(!['elbow.html','elbow.js','gestures.js','gestures.css'].includes(file))return r.abort()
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
  await p.goto(base+'elbow.html?action=yield')
  await shot('aim',265)
  assert.ok(Math.abs(await value('angle')-60)<3)
  await shot('press',410)
  assert.ok(await value('angle')<39&&await value('contact')>.35)
  await shot('recover',710)
  assert.ok(Math.abs(await value('angle')-60)<2&&await value('contact')===0)
  await p.locator('#ball').fill('51')
  assert.equal(await p.isChecked('#loop'),false)
  await p.tap('#hold')
  await next('held',175)
  assert.ok(await value('contact')>1.4)
  await p.tap('#yield')
  await next('give',245)
  assert.ok(await value('contact')<1)
  await p.tap('#extend')
  await next('extend',112)
  assert.ok(await value('rear')>19&&await value('angle')<10)
  await p.locator('#ball').fill('108')
  await next('clear',48)
  await p.tap('#flex')
  await next('flex',132)
  assert.ok(await value('front')>29&&await value('angle')>55)
  await p.mouse.move(335,350);await p.mouse.down();await p.mouse.move(420,350);await p.mouse.up()
  for(const [id,name] of ['fat','splats','sdf','volume'].entries()){
    await p.selectOption('#view',{index:id+1})
    await next(name,12)
  }
  await p.setViewportSize({width:390,height:845})
  await p.selectOption('#view',{index:0})
  await next('mobile',18)
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await p.tap('#pause')
  assert.equal(await p.innerText('#pause'),'Resume')
  await p.tap('#reset')
  assert.equal(await p.innerText('#pause'),'Pause')
  await p.tap('#yield')
  await p.locator('#ball').fill('51')
  await p.selectOption('#method','vbd')
  await p.waitForURL('**/*solver=vbd*')
  await shot('vbd',300)
  assert.ok(await value('angle')<39&&await value('contact')>.4)
}finally{await browser.close()}
