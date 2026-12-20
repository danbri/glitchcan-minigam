// CHROMIUM=/usr/bin/chromium node scripts/entry-smoke.mjs [--public]
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { createServer } from 'vite'
const dir=new URL('../docs/studies/05-figures/',import.meta.url)
const server=process.argv.includes('--public') ? null : await createServer({
  configFile:false, root:fileURLToPath(new URL('../',import.meta.url)),
  optimizeDeps:{noDiscovery:true}, server:{host:'127.0.0.1',port:0,hmr:false,watch:null}
})
let browser
try {
  await server?.listen()
  const site=server?.resolvedUrls.local[0] || 'https://danbri.github.io/glitchcan-minigam/lucidleangoose/'
  browser=await chromium.launch({executablePath:process.env.CHROMIUM,
    args:['--enable-unsafe-swiftshader']})
  const page=await browser.newPage({acceptDownloads:true,hasTouch:true,reducedMotion:'reduce'})
  page.setDefaultTimeout(90000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const time=page.locator('#time')
  const scrub=page.locator('#scrub')
  const file='../../people-body/entry.json'
  const {clips,rows}=JSON.parse(await readFile(new URL(file,dir),'utf8'))
  for (const width of [320,390,1280]) {
    await page.setViewportSize({width,height:844})
    await page.goto(site+'docs/studies/05-figures/entry.html?walker=99&frame=425&view=raised')
    await page.waitForFunction(()=>document.querySelector('#time').value==='Frame 425')
    assert.equal(await page.inputValue('#walker'),'99')
    assert.equal(await page.inputValue('#view'),'raised')
    assert.equal(await page.locator('td').nth(2).textContent(),'86.3')
    for(const clip of clips) {
      const trial=rows.find(([hz,id,carry,d,name])=>
        hz===clip.hz && id===clip.seed && !carry && d===clip.direction && name==='appear')
      await page.selectOption('#walker',String(clip.seed))
      const at=4*clip.hz
      assert.equal(await time.textContent(),'Frame '+at)
      assert.equal(await page.locator('td').first().textContent(),trial[5].toFixed(1))
      assert.equal(new URL(page.url()).searchParams.get('walker'),String(clip.seed))
      await page.click('#next')
      assert.equal(await time.textContent(),'Frame '+(at+1))
      await page.click('#prev')
      assert.equal(await time.textContent(),'Frame '+at)
      for(const [id,f] of [['step',trial[10]],['peak',trial[14]],['entry',at]]) {
        await page.click('#'+id)
        assert.equal(await time.textContent(),'Frame '+f)
        assert.equal(new URL(page.url()).searchParams.get('frame'),String(f))
      }
      for (const view of ['plan','raised']) {
        await page.selectOption('#view',view)
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        assert.equal(new URL(page.url()).searchParams.get('view'),view)
        if(clip.seed===112 && process.env.ENTRY_PROOF) {
          await page.screenshot({path:process.env.ENTRY_PROOF+'-'+width+'-'+view+'.jpg',fullPage:true})
        }
        await scrub.evaluate((slider,clip)=>{
          if (+slider.max - slider.min + 1 !== clip.appear.length) throw Error('Missing frames')
          const cells=document.querySelectorAll('td')
          for (let i=0;i<clip.appear.length;i++) {
            const f=clip.appear[i].f
            slider.value=f
            slider.dispatchEvent(new Event('input'))
            if(document.querySelector('#time').value!=='Frame '+f) throw Error('Lost frame '+f)
            for(const [j,frames] of [clip.appear,clip.approach].entries()){
              const {feet,force}=frames[i]
              const mm=Math.max(...feet.map(v=>v?.[3]??-1))
              if(cells[j+2].textContent!==(mm<0?'—':mm.toFixed(1))||
                cells[j+4].textContent!==force.toFixed(2)+'×') throw Error('Mismatch '+f)
            }
          }
        },clip)
      }
    }
    await page.click('#play')
    await page.waitForFunction(()=>document.querySelector('#scrub').value!==document.querySelector('#scrub').max)
    await page.click('#play')
    assert.equal(await page.textContent('#play'),'Play ¼×')
    assert.equal(new URL(page.url()).searchParams.get('frame'),await scrub.inputValue())
    console.log(width,'px, all frames, readings, walkers, angles and playback')
  }
  for (const file of ['../../people-body/entry.json','entry.mp4']){
    const [d]=await Promise.all([page.waitForEvent('download'),page.click('a[download][href="'+file+'"]')])
    const bytes=await readFile(await d.path())
    assert.ok(bytes.equals(await readFile(new URL(file,dir))))
    console.log('Exact download',file,bytes.length)
  }
  await page.goto(site+'docs/studies/picture-house/?film=entry')
  await page.locator('#screen').click()
  assert.equal(await page.locator('#source').getAttribute('download'),'Lucid-Goose-the-first-frame.mp4')
  await page.click('#study')
  const replay=page.frameLocator('#project > iframe')
  await replay.getByText('Frame 360',{exact:true}).waitFor()
  await replay.locator('#walker').selectOption('166')
  await replay.locator('#view').selectOption('raised')
  await replay.locator('#peak').click()
  const link=new URL(await page.locator('#source').getAttribute('href'),page.url())
  assert.equal(link.pathname,new URL('docs/studies/05-figures/entry.html',site).pathname)
  assert.deepEqual(Object.fromEntries(link.searchParams),{walker:'166',view:'raised',frame:'326'})
  console.log('Picture House Open page preserves the selected walker, camera and peak.')
  assert.deepEqual(errors,[])
} finally {
  await browser?.close()
  await server?.close()
}
