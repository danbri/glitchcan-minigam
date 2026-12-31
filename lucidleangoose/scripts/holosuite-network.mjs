import { chromium } from 'playwright'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { resolve,sep } from 'node:path'
import assert from 'node:assert/strict'

const root=resolve(process.argv[2]),out=resolve(process.argv[3])
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan'],
})
try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'})
  page.setDefaultTimeout(480000)
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,320))}})
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),p=resolve(root,decodeURIComponent(u.pathname.slice(1)))
    if(u.origin==='https://suite.test'&&p.startsWith(root+sep)&&existsSync(p))return r.fulfill({path:p})
    return r.abort()
  })
  await page.goto('https://suite.test/holosuite.html?network=spectral')
  await page.waitForSelector('#stage[data-layer], #viewer #loading')
  assert.deepEqual(errors,[])
  assert.equal(await page.locator('#node option').count(),785)
  await page.tap('[data-action=step]')
  await page.waitForFunction(()=>Number(document.querySelector('#network').dataset.tick)>0)
  const net=page.locator('#network')
  const tick=await net.getAttribute('data-tick')
  console.log(tick,await net.getAttribute('aria-label'))
  await page.screenshot({path:out+'/spectral.png'})
  await page.tap('#density')
  await page.waitForFunction(()=>document.querySelector('#network').ariaLabel.includes('94724 links'))
  await page.tap('#density')
  await page.selectOption('#network-layout','physical')
  await page.waitForSelector('#network[data-layout=physical]')
  await page.screenshot({path:out+'/physical.png'})
  await page.selectOption('#node-bank','joint')
  assert.equal(await page.locator('#node option').count(),411)
  await page.selectOption('#node','147')
  await page.waitForFunction(()=>document.querySelector('#network').ariaLabel.includes('R knee flexion'))
  await page.screenshot({path:out+'/knee.png'})
  await page.tap('#stage')
  assert.equal(await page.inputValue('#node'),'147')
  await page.selectOption('#node-bank','cell')
  await page.selectOption('#node','494')
  await page.waitForFunction(()=>document.querySelector('#network').ariaLabel.includes('Central 1'))
  assert.equal(await net.getAttribute('data-tick'),tick)
  console.log(await net.getAttribute('aria-label'))
  await page.screenshot({path:out+'/focus.png'})
  await page.tap('#weights')
  assert.equal(await page.locator('#rows div').count(),905)
  await page.tap('#coefficients button')
  {
    const download=page.waitForEvent('download')
    await page.tap('[data-action=capture]')
    await (await download).saveAs(out+'/capture.png')
    const png=readFileSync(out+'/capture.png'),area=await page.locator('#viewer').boundingBox()
    assert.ok(Math.abs(png.readUInt32BE(16)*area.height/area.width-png.readUInt32BE(20))<1)
  }
  await page.tap('#network-bar [data-action=network]')
  assert.equal(await net.isVisible(),false)
  await page.tap('nav [data-val=Body]')
  await page.tap('#panel [data-action=network]')
  assert.equal(await net.isVisible(),true)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
