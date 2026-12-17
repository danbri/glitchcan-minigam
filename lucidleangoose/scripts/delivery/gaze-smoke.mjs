// CHROMIUM=/usr/bin/chromium node scripts/delivery/gaze-smoke.mjs [output directory]
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { fileURLToPath } from 'node:url'
import { mkdirSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const out=process.argv[2],errors=[]
if(out)mkdirSync(out,{recursive:true})
const root=new URL('../../docs/studies/05-figures/',import.meta.url)
const server=process.env.PAGES?null:await createServer({root:fileURLToPath(root),configFile:false,
  optimizeDeps:{noDiscovery:true},server:{host:'127.0.0.1',port:0}})
let browser
try{
  await server?.listen()
  const base=server?server.resolvedUrls.local[0]:'https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/'
  browser=await chromium.launch({executablePath:process.env.CHROMIUM,
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
  const page=await browser.newPage({viewport:{width:1280,height:850},hasTouch:true})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.location().url+' '+m.text())})
  const $=s=>page.locator(s)
  const save=async (el,name)=>{
    const downloading=page.waitForEvent('download')
    await el.click()
    const saved=await downloading
    assert.deepEqual(readFileSync(await saved.path()),readFileSync(new URL(name,root)))
    console.log('Download matches',name)
  }
  async function snap(name){
    if(name!=='live')await $('#right').evaluate(img=>img.decode())
    if(out)await page.screenshot({path:out+'/'+name+'.png',fullPage:true})
  }
  await page.goto(base+'gaze.html')
  await $('#readout').filter({hasText:'Tick 192'}).waitFor()
  await snap('compare')
  await $('#slide').focus()
  await page.keyboard.press('Home')
  assert.equal(await $('#slide').getAttribute('aria-valuetext'),'0% before')
  await page.keyboard.press('End')
  assert.equal(await $('#slide').getAttribute('aria-valuetext'),'100% before')
  await $('#slide').fill('59')
  for(const id of ['front','three','release','turn','reverse']){
    await $('[data-view="'+id+'"]').click()
    await $('#left').evaluate(img=>img.decode())
    await $('#right').evaluate(img=>img.decode())
    assert.equal(await $('#left').getAttribute('src'),'gaze/before-'+id+'.jpg')
    assert.equal(await $('#right').getAttribute('src'),'gaze/after-'+id+'.jpg')
  }
  await $('[data-plate=art]').click()
  await page.reload()
  await snap('art')
  assert.equal(await $('#right').getAttribute('src'),'gaze/concept.png')
  await save($('#save'),'gaze/before-release.jpg')
  for(const name of ['gaze/concept.png','gaze/capture.json','return.mp4']){
    await save($('a[href="'+name+'"]'),name)
  }
  for(const width of [320,360,390]){
    await page.setViewportSize({width,height:820})
    await $('[data-plate=after]').tap()
    await $('[data-view=three]').tap()
    await $('[data-plate=split]').tap()
    await snap('phone-'+width)
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  }
  await $('#live').tap()
  await $('canvas[data-face=surface]').waitFor()
  await $('#step:visible').waitFor()
  await snap('live')
  await $('#step').tap()
  assert.equal(new URL(page.url()).searchParams.get('pickup'),'193')
  if(server){
    await page.route('**/ape-face.bin',route=>route.fulfill({status:204}))
    await page.reload()
    await $('canvas[data-face=primitives]').waitFor()
    await $('#step:visible').waitFor()
  }
  assert.deepEqual(errors,[])
  console.log('Five views, slider, deep links and live portrait passed')
}finally{
  await browser?.close()
  await server?.close()
}
