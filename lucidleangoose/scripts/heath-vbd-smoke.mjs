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
    if(!['vbd.html','vbd.js'].includes(file))return r.abort()
    return r.fulfill({path:folder+file})
  })
  const shot=async(name,steps=12)=>{
    await p.waitForFunction(n=>specimen.dataset.failed||+specimen.dataset.ticks>=n,steps,{timeout:90000})
    assert.equal(await p.getAttribute('canvas','data-failed'),null,await p.textContent('#note'))
    console.log(name,await p.innerText('#ruler'))
    if(out)await p.screenshot({path:out+'/'+name+'.jpg',quality:96})
  }
  const next=async(name,n=18)=>shot(name,+(await p.getAttribute('canvas','data-ticks'))+n)
  await p.goto(base+'vbd.html')
  await shot('cutaway',40)
  await p.tap('#release')
  await next('relax',80)
  const relaxed=+(await p.getAttribute('canvas','data-length'))
  await p.tap('#contract')
  await next('contract',85)
  const active=+(await p.getAttribute('canvas','data-length'))
  assert.ok(relaxed-active>.027)
  await p.selectOption('#view',{index:1})
  await p.locator('#press').fill('12')
  await next('probe',36)
  await p.tap('#hold')
  await p.selectOption('#view',{index:2})
  await next('cloud')
  await p.selectOption('#view',{index:3})
  await next('field')
  await p.setViewportSize({width:390,height:845})
  await p.selectOption('#view',{index:0})
  await next('phone',60)
  await p.tap('#pause')
  assert.equal(await p.innerText('#pause'),'Resume')
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
}finally{await browser.close()}
