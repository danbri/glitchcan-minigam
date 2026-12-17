// CHROMIUM=/usr/bin/chromium node scripts/ape-swing-smoke.mjs [--frames /tmp/step]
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
  const entry = 'https://lucid.test/swing.html'
  await page.route('**/*', route => {
    const file = new URL(route.request().url()).pathname.slice(1)
    if (!['swing.html','swing.js','drive-plate.js','ape-swing.json'].includes(file)) return route.abort()
    return route.fulfill({ path:fileURLToPath(new URL(file, root)) })
  })
  const go = async (url=entry) => {
    await page.goto(url)
    await page.waitForSelector('#frame:enabled', {timeout:5000})
  }
  for(const width of [390,1160]) {
    await page.setViewportSize({width,height:900})
    await go()
    await page.screenshot({path:'/tmp/swing-'+width+'.png',fullPage:true})
    assert.equal(await page.textContent('#firstValue'),'68 cm · 0 N')
    assert.equal(await page.textContent('#secondValue'),'0 cm · 794 N')
    assert.equal(await page.locator('#results tr').count(),5)
    assert.equal(await page.getAttribute('#film','download'),'Crumb-the-last-step.mp4')
    await page.click('#halt')
    assert.equal(await page.inputValue('#frame'),'93')
    await page.click('#peak')
    assert.equal(await page.inputValue('#frame'),'200')
    await page.click('#chart')
    assert.ok(Math.abs(+await page.inputValue('#frame')-120)<=1)
    await page.locator('#frame').press('Home')
    await page.click('#play')
    await page.waitForFunction(() => document.getElementById('frame').valueAsNumber > 4)
    await page.locator('#frame').press('End')
    assert.equal(await page.textContent('#play'),'Replay')
    for(const id of ['refit','timed','rest','taper','ease']) {
      await page.click('#'+id+' button')
      assert.equal(await page.inputValue('#left'),id)
      await page.selectOption('#right',id)
      assert.equal(await page.textContent('#firstValue'),await page.textContent('#secondValue'))
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    }
    await page.selectOption('#left','refit')
    await page.click('#halt')
    await go(new URL(await page.getAttribute('#pin','href'),entry).href)
    assert.equal(await page.inputValue('#left'),'refit')
    assert.equal(await page.inputValue('#right'),'ease')
    assert.equal(await page.inputValue('#frame'),'93')
    await go(entry+'?a=constructor&b=invalid&frame=-20')
    assert.equal(await page.inputValue('#left'),'timed')
    assert.equal(await page.inputValue('#frame'),'200')
    console.log(width,'controls, five tracks, peak, film, time, chart, link, fallback')
  }
  assert.deepEqual(errors,[])
  if (frames) {
    mkdirSync(frames,{recursive:true})
    await page.evaluate(async () => {
      const {illustrate}=await import('./drive-plate.js')
      const data=await fetch('ape-swing.json').then(r=>r.json())
      const tracks=['timed','ease'].map(id=>data.changes.find(t=>t.id===id && t.trace).trace)
      const canvas=(width,height)=>Object.assign(document.createElement('canvas'),{width,height}).getContext('2d')
      const ctx=canvas(1600,900), plate=canvas(800,570)
      const paper='#f3eddd', ink='#102832', amber='#ffbb72', aqua='#88edcf'
      function text(t,x,y,col,font,align='left') {
        ctx.font=font
        ctx.textAlign=align
        ctx.fillStyle=col
        ctx.fillText(t,x,y)
      }
      window.render=i=>{
        // 60 poses/s at 24 fps with a two-second hold on the highest hand.
        const tick=i<200?i:i<248?200:i-48
        ctx.fillStyle=paper
        ctx.fillRect(0,0,1600,900)
        text('The last step',36,70,ink,'54px Georgia')
        text('CRUMB    /    3.1 m/s',600,62,ink,'22px monospace')
        text('LUCID GOOSE     +     SOUTH DOCK',1560,62,ink,'22px monospace','right')
        ctx.fillStyle='#081d28'
        ctx.fillRect(0,100,1600,688)
        for(const [j,track] of tracks.entries()){
          const ox=j*800, colour=j?aqua:amber
          illustrate(plate,track,tick,.46,j?'B   /   Ease down':'A   /   Room and timing')
          ctx.drawImage(plate.canvas,ox,100)
          const x=t=>ox+36+t*3.04, y=t=>750-103*Math.max(0,track.height[t])
          ctx.fillStyle='#29434b'
          ctx.fillRect(x(93),673,x(239)-x(93),77)
          ctx.fillStyle='#719598'
          ctx.fillRect(x(0),750,x(239)-x(0),1)
          ctx.lineWidth=3
          ctx.strokeStyle=colour
          ctx.beginPath()
          for(let k=0;k<240;k++)ctx.lineTo(x(k),y(k))
          ctx.stroke()
          ctx.fillStyle=paper
          ctx.fillRect(x(tick)-1,670,2,84)
          ctx.fillStyle=colour
          ctx.beginPath()
          ctx.arc(x(tick),y(tick),6,0,Math.PI*2)
          ctx.fill()
          text('HAND CLEARANCE',ox+36,776,'#a8c5c3','18px monospace')
          text('STOP',x(93),776,'#a8c5c3','18px monospace','center')
          text((tick/60).toFixed(2)+' s',ox+760,776,colour,'bold 22px monospace','right')
        }
        ctx.fillStyle='#46646a'
        ctx.fillRect(799,100,2,688)
        const caption=tick<93?'The belt slows. Watch the right hand as Crumb takes the last step.' :
          tick<155?'At zero speed the step clock stops. On the left the muscles still try to lift the hand.' :
          tick<200?'On the right the lift fades as the belt slows. At rest the walking command ends.' :
          tick===200?'The hand on the left is 68 cm above the floor. The hand on the right supports 794 N.' :
          'Both hands return to the ground.'
        text(caption,800,853,ink,'31px Georgia','center')
        return ctx.canvas.toDataURL('image/jpeg',.96).split(',')[1]
      }
    })
    for(let i=0;i<288;i++){
      const jpeg=await page.evaluate(i=>window.render(i),i)
      writeFileSync(frames+'/'+String(i).padStart(4,'0')+'.jpg',Buffer.from(jpeg,'base64'))
    }
  }
} finally {
  await browser.close()
}
