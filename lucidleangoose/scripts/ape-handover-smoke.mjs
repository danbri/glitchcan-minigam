// From lucidleangoose. Set CHROMIUM to the local Chrome binary.
// Pass --capture /tmp/plate to save the twelve illustrated poses.
import { chromium } from 'playwright'
import { parseArgs } from 'node:util'
import { fileURLToPath } from 'node:url'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'

const { values:{capture,quick} } = parseArgs({options:{capture:{type:'string'},quick:{type:'boolean'}}})
const root = new URL('../docs/studies/05-figures/',import.meta.url)
const browser = await chromium.launch({
  executablePath:process.env.CHROMIUM,
  args:['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan']
})
const errors=[]
try {
  const page = await browser.newPage({viewport:{width:1024,height:960}})
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/*',route=>{
    const path=new URL(route.request().url()).pathname.slice(1)
    if(path==='render')return route.fulfill({contentType:'text/html',body:'<style>body{margin:0}</style><canvas id="display" width="900" height="900"></canvas>'})
    if(!/^[a-z0-9.-]+\.(html|js|jpg|json|svg|mp4)$/.test(path))return route.abort()
    return route.fulfill({path:fileURLToPath(new URL(path,root))})
  })
  if(capture) {
    mkdirSync(capture,{recursive:true})
    await page.goto('https://lucid.test/render?offscreen')
    await page.evaluate(async()=>{
      const {openPlate}=await import('./room.js')
      const draw=await openPlate(document.querySelector('canvas'),e=>console.error(e.message||String(e)))
      const rows=await(await fetch('ape-handover.json')).json()
      window.show=async (id,index)=>{
        const pose=rows.find(r=>r.id===id&&r.trace).trace.poses[index]
        await draw(pose,-55,13,'body')
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
      }
    })
    for(const id of ['both','original'])for(const i of [4,1,2,3,0,5]){
      await page.evaluate(([id,i])=>window.show(id,i),[id,i])
      await page.locator('canvas').screenshot({path:capture+'/plate-'+id+'-'+i+'.jpg',quality:91})
      assert.deepEqual(errors,[])
      console.log('Captured',id,i)
    }
  } else {
    const url='https://lucid.test/plate.html?offscreen'
    for(const width of [1240,390]){
      await page.setViewportSize({width,height:900})
      await page.goto(url)
      await page.waitForFunction(()=>document.querySelector('#results').rows.length===4)
      await page.locator('#still').evaluate(img=>img.decode())
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      assert.match(await page.textContent('#loaded'),/3 loaded pads/)
      await page.screenshot({path:'/tmp/landing-'+width+'.png'})
      assert.equal(await page.getAttribute('#shiftFilm','download'),'Crumb-the-weight-of-a-hand.mp4')
      assert.equal(await page.getAttribute('#compareShift','href'),'plate.html?stop=fast&rule=both&tick=1764#release')
      assert.equal(await page.getAttribute('#film video','src'),'shift.mp4')
      await page.locator('#film').screenshot({path:'/tmp/shift-'+width+'.png'})
      await page.locator('#triangle img').evaluate(img=>img.decode())
      await page.locator('#triangle').screenshot({path:'/tmp/triangle-'+width+'.png'})
      await page.locator('#release').scrollIntoViewIfNeeded()
      await page.locator('#instrument').waitFor()
      await page.locator('#release').screenshot({path:'/tmp/release-'+width+'.png'})
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      assert.equal(await page.textContent('#hand'),'Right hand · 0 N')
      assert.equal(await page.textContent('#clock'),'227.8 ms')
      assert.equal(await page.locator('#policy tr').count(),4)
      assert.match(await page.getAttribute('#tick','aria-valuetext'),/0 N, contact flag on, waiting/)
      await page.click('#lost')
      assert.equal(await page.inputValue('#tick'),'224')
      await page.click('#go')
      assert.equal(await page.inputValue('#tick'),'230')
      await page.click('#late')
      assert.equal(await page.inputValue('#tick'),'1764')
      assert.equal(await page.textContent('#clock'),'2450.0 ms')
      assert.equal(await page.textContent('#edge'),'Incomplete support')
      assert.match(await page.getAttribute('#tick','aria-valuetext'),/other hand unloaded/)
      await page.locator('#reading').screenshot({path:'/tmp/release-late-'+width+'.png'})
      await page.check('#stretch')
      assert.equal(await page.inputValue('#tick'),'1764')
      assert.match(await page.getAttribute('#tick','aria-valuetext'),/other hand loaded/)
      assert.match(await page.textContent('#diagnosis'),/complete lift passes/)
      await page.locator('#reading').screenshot({path:'/tmp/release-long-'+width+'.png'})
      await page.goto(new URL(await page.getAttribute('#moment','href'),url).href)
      await page.locator('#instrument').waitFor()
      assert.equal(await page.inputValue('#tick'),'1764')
      assert.ok(await page.isChecked('#stretch'))
      await page.uncheck('#stretch')
      assert.equal(await page.textContent('#edge'),'Incomplete support')
      assert.equal(await page.getAttribute('#tick','min'),'1620')
      await page.click('#first')
      assert.equal(await page.inputValue('#tick'),'164')
      await page.locator('#gap button').first().click()
      assert.equal(await page.inputValue('#tick'),'1764')
      for (const stop of ['left','fast','slow']) for (const rule of ['planned','measured','both','commit']) {
        await page.selectOption('#stop',stop)
        await page.selectOption('#rule',rule)
        assert.equal(await page.inputValue('#tick'),'1764')
        assert.match(await page.textContent('#diagnosis'),/lift (passes|fails)/)
      }
      await page.selectOption('#stop','left')
      await page.selectOption('#rule','planned')
      await page.click('#go')
      assert.equal(await page.inputValue('#tick'),'0')
      assert.equal(await page.textContent('#edge'),'98 mm outside')
      assert.match(await page.textContent('#diagnosis'),/2,160 of 2,160/)
      await page.selectOption('#rule','both')
      await page.click('#go')
      assert.equal(await page.inputValue('#tick'),'220')
      assert.match(await page.textContent('#diagnosis'),/complete lift passes/)
      await page.goto(new URL(await page.getAttribute('#moment','href'),url).href)
      await page.locator('#instrument').waitFor()
      assert.equal(await page.inputValue('#tick'),'220')
      assert.equal(await page.inputValue('#stop'),'left')
      assert.equal(await page.inputValue('#rule'),'both')
      if(quick)continue
      for(const id of ['both','original']){
        await page.click('[data-take='+id+']')
        for(let i=0;i<6;i++){
          await page.locator('.steps button').nth(i).click()
          await page.locator('#still').evaluate(img=>img.decode())
          assert.equal(await page.getAttribute('#download','href'),'plate-'+id+'-'+i+'.jpg')
          if(i===1)assert.equal(await page.textContent('#total'),id==='original'?'0 N':'2,972 N')
        }
      }
      await page.goto(new URL(await page.getAttribute('#pin','href'),url).href)
      await page.waitForFunction(()=>document.querySelector('#weight').textContent.includes('landed'))
      assert.equal(await page.getAttribute('#download','href'),'plate-original-5.jpg')
    }
    if(!quick){
      await page.goto(url)
      await page.evaluate(()=>{const c=document.querySelector('canvas');c.width=c.height=144})
      await page.click('#turn')
      const wait=()=>page.waitForSelector('#display:not([aria-busy]):visible',{timeout:90000})
      await wait()
      const picture=()=>page.locator('#display').evaluate(c=>c.toDataURL())
      const initial=await picture()
      await page.selectOption('#detail','hand')
      await wait()
      assert.notEqual(await picture(),initial)
      await page.click('[data-take=original]')
      await page.locator('.steps button').nth(1).click()
      await wait()
      assert.equal(await page.textContent('#total'),'0 N')
      await page.click('#flat')
      assert.ok(await page.locator('#still').isVisible())
      await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
      await page.reload()
      await page.waitForSelector('#turn[hidden]',{state:'attached'})
      await page.locator('.steps button').nth(2).click()
      assert.equal(await page.getAttribute('#download','href'),'plate-both-2.jpg')
    }
    console.log('Passed the plate checks at 390 and 1240 px.')
  }
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
}
