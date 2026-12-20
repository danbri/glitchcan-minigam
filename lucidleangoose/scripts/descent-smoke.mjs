// CHROMIUM=/usr/bin/chromium node scripts/descent-smoke.mjs [--public]
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { createServer } from 'vite'
const dir=new URL('../docs/studies/05-figures/',import.meta.url)
const server=process.argv.includes('--public') ? null : await createServer({
  configFile:false, root:fileURLToPath(new URL('../',import.meta.url)),
  optimizeDeps:{noDiscovery:true}, server:{host:'127.0.0.1',port:0}
})
let browser
try {
  await server?.listen()
  const site=server?.resolvedUrls.local[0] || 'https://danbri.github.io/glitchcan-minigam/lucidleangoose/'
  browser=await chromium.launch({executablePath:process.env.CHROMIUM})
  const page=await browser.newPage({acceptDownloads:true,hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const time=page.locator('#time')
  const scrub=page.locator('#scrub')
  const data=JSON.parse(await readFile(new URL('descent.json',dir),'utf8'))
  for (const width of [320,390,1280]) {
    await page.setViewportSize({width,height:844})
    await page.goto(site+'docs/studies/05-figures/descent.html?walker=75')
    await page.waitForFunction(()=>document.querySelector('#time').value==='Frame 348')
    assert.equal(await page.inputValue('#walker'),'75')
    for (const clip of data) {
      await page.selectOption('#walker',String(clip.seed))
      const start=clip.hit-clip.hz/2
      assert.equal(await time.textContent(),'Frame '+clip.after.first[0])
      assert.equal(new URL(page.url()).searchParams.get('walker'),String(clip.seed))
      await page.click('#next')
      assert.equal(await time.textContent(),'Frame '+(clip.after.first[0]+1))
      await page.click('#prev')
      assert.equal(await time.textContent(),'Frame '+clip.after.first[0])
      for (const [i,tape] of [clip.before,clip.after].entries()) {
        await page.locator('td button').nth(i).click()
        assert.equal(await time.textContent(),'Frame '+tape.peak[0])
      }
      for (const view of ['profile','angle']) {
        await page.selectOption('#view',view)
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        if (clip.seed===9 && process.env.DESCENT_PROOF) {
          await scrub.fill(String(clip.after.peak[0]-start))
          await page.screenshot({path:process.env.DESCENT_PROOF+'-'+width+'-'+view+'.jpg',fullPage:true})
        }
        await scrub.evaluate((slider,{start,hz})=>{
          if (+slider.max!==hz-1) throw Error('Missing frames')
          for (let i=0;i<hz;i++) {
            slider.value=i
            slider.dispatchEvent(new Event('input'))
            if(document.querySelector('#time').value!=='Frame '+(start+i)) throw Error('Lost frame '+i)
          }
        },{start,hz:clip.hz})
      }
    }
    await page.click('#play')
    await page.waitForFunction(()=>+document.querySelector('#scrub').value<59)
    await page.click('#play')
    assert.equal(await page.textContent('#play'),'Play ¼×')
    console.log(width,'px, all frames, walkers, angles and playback')
  }
  for (const file of ['descent.json','descent.mp4']){
    const [d]=await Promise.all([page.waitForEvent('download'),page.click('a[download][href="'+file+'"]')])
    const bytes=await readFile(await d.path())
    assert.ok(bytes.equals(await readFile(new URL(file,dir))))
    console.log('Exact download',file,bytes.length)
  }
  assert.deepEqual(errors,[])
} finally {
  await browser?.close()
  await server?.close()
}
