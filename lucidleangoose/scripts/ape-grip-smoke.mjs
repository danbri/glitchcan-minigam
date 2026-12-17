// CHROMIUM=/usr/bin/chromium node scripts/ape-grip-smoke.mjs [--frames /tmp/catch]
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'

const { values: { frames } } = parseArgs({ options: { frames: {type:'string'} } })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', event => { if (event.type() === 'error') errors.push(event.text()) })
  const root = new URL('../docs/studies/05-figures/', import.meta.url)
  const entry = 'https://lucid.test/grip.html'
  await page.route('**/*', route => {
    const file = new URL(route.request().url()).pathname.slice(1)
    if (!['grip.html','grip-plate.js','ape-grip.json','ape-transfer.json'].includes(file)) return route.abort()
    return route.fulfill({path:fileURLToPath(new URL(file, root))})
  })
  const go=async(url=entry)=>{
    await page.goto(url)
    await page.waitForSelector('#frame:enabled',{timeout:5000})
  }
  for(const width of [390,1200]){
    await page.setViewportSize({width,height:900})
    await go()
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    assert.match(await page.textContent('#desc'),/46.2 mm.*2.0 mm/)
    assert.equal(await page.locator('#rows tr').count(),4)
    assert.equal(await page.getAttribute('#film','download'),'Crumb-forty-six-millimetres.mp4')
    await page.screenshot({path:'/tmp/grip-'+width+'.png'})
    await page.waitForSelector('#balance:not([hidden])')
    assert.equal(await page.locator('#matrix button').count(),72)
    assert.equal(await page.locator('#matrix .gain').count(),7)
    assert.equal(await page.locator('#matrix .lost').count(),5)
    await page.locator('#matrix .lost').first().click()
    assert.match(await page.textContent('#result'),/Original shift — Pass.*Slower shift — Fail/)
    await page.locator('#balance').screenshot({path:'/tmp/grip-balance-'+width+'.png'})
    await page.selectOption('#choice','wrist')
    assert.match(await page.textContent('#desc'),/1.2 mm/)
    await page.click('#release')
    assert.equal(await page.inputValue('#frame'),'180')
    await page.selectOption('#choice','fine')
    await go(new URL(await page.getAttribute('#pin','href'),entry).href)
    assert.equal(await page.inputValue('#choice'),'fine')
    assert.equal(await page.inputValue('#frame'),'180')
    await page.click('#close')
    await page.click('#play')
    await page.waitForFunction(()=>+document.querySelector('#frame').value>90)
    await page.click('#play')
    assert.equal(await page.textContent('#play'),'Play')
    await go(entry+'#balance')
    await page.waitForSelector('#balance:not([hidden])')
    assert.ok(await page.locator('#matrix').evaluate(el=>el.getBoundingClientRect().top<innerHeight))
  }
  if (frames) {
    mkdirSync(frames,{recursive:true})
    await page.evaluate(async()=>{
      const {plate}=await import('./grip-plate.js')
      const rows=await (await fetch('ape-grip.json')).json()
      const pair=['free','track'].map(id=>rows.find(r=>r.id===id&&r.trace))
      const make=(w,h)=>{
        const c=document.createElement('canvas')
        c.width=w;c.height=h
        return c.getContext('2d')
      }
      const c=make(1600,900), panel=make(1600,1320)
      const text=(s,x,y,font,align='left')=>{
        c.font=font
        c.fillStyle='#11272e'
        c.textAlign=align
        c.fillText(s,x,y)
      }
      window.render=i=>{
        const tick=i<90?i:i<168?90:i-78
        c.fillStyle='#f6efdb'
        c.fillRect(0,0,1600,900)
        text('Forty-six millimetres',32,73,'56px Georgia')
        text('CRUMB    /    SOUTH DOCK',810,65,'24px monospace')
        text('LUCID GOOSE',1565,65,'24px monospace','right')
        for(let j=0;j<2;j++){
          plate(panel,pair[j],tick,!!j)
          c.drawImage(panel.canvas,800*j,110,800,660)
        }
        c.fillStyle='#638585'
        c.fillRect(799,110,2,660)
        const caption=tick<35?'Crumb stops and reaches for the handle. Look at the wrist.':
          tick<90?'The ring shows how close the hand must come. The cross marks the handle.':
          tick===90?'The grip closes. One hand is 46 mm low. The other is within 2.1 mm of the handle.':
          tick<150?'The parcel on the left falls. The hand on the right takes the weight.':
          tick<180?'The wrist stays turned. The elbow has room to open.':
          'Crumb lets go. Both parcels come to rest on the floor.'
        text(caption,800,849,'34px Georgia','center')
        return c.canvas.toDataURL('image/jpeg',.97).split(',')[1]
      }
    })
    for(let i=0;i<288;i++){
      const jpeg=await page.evaluate(i=>window.render(i),i)
      writeFileSync(frames+'/'+String(i).padStart(4,'0')+'.jpg',Buffer.from(jpeg,'base64'))
    }
  }
  assert.deepEqual(errors,[])
  console.log('Passed narrow and wide layouts, arm choices, replay and saved frame.')
} finally {
  await browser.close()
}
