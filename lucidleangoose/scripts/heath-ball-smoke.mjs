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
  await p.goto(base+'elbow.html?test=tennis&world=far')
  await shot('tennis',305)
  assert.equal(await p.inputValue('#site'),'far')
  await shot('return',321)
  assert.ok(Math.abs(await value('contact')-.178)<.005)
  await shot('recovered',520)
  assert.ok(Math.abs(await value('angle')-60)<2)
  // Compare both render paths from the same paused solver buffers.
  await p.tap('#pause')
  const pausedAt=Number(await p.getAttribute('#stage','data-paused-at'))
  assert.ok(pausedAt>=520)
  let frozen
  for(const [index,name] of [[2,'far-splats'],[3,'far-sdf']]){
    await p.evaluate(()=>{delete stage.dataset.sampled})
    await p.selectOption('#view',{index})
    await shot(name,pausedAt)
    const pose=await p.evaluate(()=>[stage.dataset.sampled,angle.value,contact.value])
    assert.equal(+pose[0],pausedAt)
    if(frozen)assert.deepEqual(pose,frozen)
    frozen=pose
  }
  await p.selectOption('#view',{index:0})
  await p.tap('#pause')
  await p.locator('#aim').fill('1.4')
  await p.tap('#throw')
  await next('miss',47)
  assert.ok(await value('contact')===0&&Math.abs(await value('angle')-60)<2)
  await p.locator('#aim').fill('0')
  await p.selectOption('#test','volley')
  await next('volley',7)
  // Assert on a single sample. While capturing a screenshot the page
  // continues simulating and the lever can already be on the rebound.
  await p.waitForFunction(()=>parseFloat(document.querySelector('#angle').value)<25&&
    parseFloat(document.querySelector('#contact').value)>.25,undefined,{timeout:12000})
  await shot('deflect',0)
  await p.tap('#pause')
  await p.selectOption('#view',{index:3})
  await p.tap('#throw')
  await p.tap('#pause')
  await next('sdf',8)
  await p.setViewportSize({width:390,height:845})
  await p.selectOption('#view',{index:0})
  await p.selectOption('#test','press')
  assert.equal(await p.isVisible('#ball'),true)
  await p.tap('#throw')
  await next('mobile',6)
  assert.equal(await p.inputValue('#test'),'tennis')
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await p.selectOption('#method','vbd')
  await p.waitForURL('**/*solver=vbd*')
  await shot('replay',328)
  assert.equal(await p.inputValue('#site'),'far')
  assert.ok(await value('contact')>.15)
  await p.selectOption('#site','local')
  await p.waitForURL(url=>!url.searchParams.has('world'))
  await shot('local',328)
  assert.ok(Math.abs(await value('contact')-.178)<.005)
}finally{await browser.close()}
