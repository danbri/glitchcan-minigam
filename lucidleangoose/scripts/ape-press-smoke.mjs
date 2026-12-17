// CHROMIUM=/usr/bin/chromium node scripts/ape-press-smoke.mjs
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({
  configFile:false, root:fileURLToPath(new URL('../docs/studies/05-figures/',import.meta.url)),
  optimizeDeps:{noDiscovery:true}, server:{host:'127.0.0.1',port:0}
})
const errors = []
let browser
try {
  await server.listen()
  const url = new URL('press.html',server.resolvedUrls.local[0])
  browser = await chromium.launch({executablePath:process.env.CHROMIUM})
  const page = await browser.newPage()
  page.on('pageerror',e=>errors.push(String(e)))
  const movie = page.locator('#film')
  const wait = () => page.waitForFunction(()=>{
    const v=document.getElementById('film')
    return !v.seeking && v.readyState>=2 && v.currentTime>0 && !document.getElementById('levers').hidden
  })
  for (const width of [1280,390]) {
    await page.setViewportSize({width,height:width===390?844:880})
    await page.goto(url.href)
    await wait()
    assert.ok(await page.isVisible('#playback'))
    assert.ok(!await movie.evaluate(v=>v.controls))
    assert.deepEqual(await movie.evaluate(v=>[v.videoWidth,v.videoHeight,v.duration]), [1280,720,24])
    assert.equal(await page.locator('#known i').count(),168)
    assert.equal(await page.locator('#known .gain').count(),4)
    assert.equal(await page.locator('#reserve .loss').count(),1)
    assert.equal(await page.locator('#reserve i').count(),72)
    assert.equal(await page.getAttribute('#pressFilm','download'),'Crumb-through-the-floor.mp4')
    await page.screenshot({path:'/tmp/glass-'+width+'.png'})
    for (const [i,[t,a,b]] of [[182,'0 N','1,668 N'],[4570,'0 N','93 N'],
      [2551,'2.30 mm out','3.24 mm out'],[216,'497 N','0 N']].entries()) {
      await page.locator('#choices button').nth(i).click()
      await wait()
      assert.equal(await page.inputValue('#tick'),String(t))
      assert.equal(await page.textContent('#plain'),a)
      assert.equal(await page.textContent('#press'),b)
      assert.equal(await movie.evaluate(v=>Math.floor(v.currentTime/6)),i)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }
    await page.click('#next')
    await wait()
    assert.equal(await page.inputValue('#tick'),'217')
    const share = new URL(await page.getAttribute('#pin','href'),url)
    assert.equal(share.search,'?scene=reserve&tick=217')
    await page.goto(share.href)
    await wait()
    assert.equal(await page.inputValue('#tick'),'217')
    await page.click('#prev')
    assert.equal(await page.inputValue('#tick'),'216')
    await page.focus('#tick')
    await page.keyboard.press('End')
    assert.equal(await page.inputValue('#tick'),'720')
    assert.ok(await page.isDisabled('#next'))
    await page.click('#focus')
    await wait()
    assert.equal(await page.inputValue('#tick'),'216')
    await page.locator('#frame').evaluate(e=>{e.value='288';e.dispatchEvent(new Event('input'))})
    await page.waitForFunction(()=>document.querySelector('#tick').value==='2191')
    await page.click('#play')
    await page.waitForFunction(()=>Number(document.querySelector('#tick').value)>2200)
    await page.click('#play')
    assert.ok(await movie.evaluate(v=>v.paused))
    await movie.evaluate(v=>{v.currentTime=18.01})
    await page.waitForFunction(()=>document.querySelector('#tick').value==='0')
    assert.deepEqual(errors,[])
    console.log('Passed all four chapters, individual steps, links and playback at',width)
  }
} finally {
  await browser?.close()
  await server.close()
}
