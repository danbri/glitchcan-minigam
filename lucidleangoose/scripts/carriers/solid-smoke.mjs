import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {volumeMesh} from '../../src/engine/characters/muscle-volume.js'

const remote=process.argv.includes('--remote')
const base='docs/studies/05-figures/soleus'
const root=remote?'https://danbri.github.io/glitchcan-minigam/lucidleangoose/':'https://soleus.test/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
try{
  const page=await browser.newPage({viewport:{width:1120,height:1000}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  if(!remote){
    await page.context().setOffline(true)
    await page.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({path:base+'.html'}):r.abort())
  }
  await page.goto(root+base+'.html?frame=59&play=0')
  const check=async (tag)=>{
    assert.deepEqual(errors,[])
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    if(process.env.SOLID_SHOTS)await page.screenshot({path:process.env.SOLID_SHOTS+'/soleus-'+tag+'.jpg',quality:94})
  }
  const download=async id=>{
    const [f]=await Promise.all([page.waitForEvent('download'),page.click(id)])
    return readFileSync(await f.path())
  }
  await check('base')
  assert.equal(await page.inputValue('#seek'),'59')
  const active=JSON.parse(await download('#mesh'))
  assert.equal(active.cells.length,192)
  assert.equal(active.state.N,0)
  assert.ok(active.source.N>300)
  assert.deepEqual(active.points,volumeMesh(active.state.q).points)
  for(const [mode,gap] of [['spindle','4.93'],['focused','2.41'],['matched','0.17']]){
    await page.selectOption('#outline',mode)
    assert.ok((await page.innerText('#compare')).includes('Gap '+gap+' mm'))
    assert.equal(await page.inputValue('#seek'),'59')
    await check(mode)
  }
  const matched=JSON.parse(await download('#mesh'))
  assert.equal(matched.lineSections.length,18)
  assert.deepEqual(active.points,matched.points)
  assert.deepEqual(active.state,matched.state)
  assert.equal(new URL(await page.locator('#walk').getAttribute('href')).searchParams.get('shape'),'matched')
  await page.selectOption('#model','section')
  await page.locator('#seek').evaluate(slider=>{slider.value='264';slider.dispatchEvent(new Event('input'))})
  const mean=JSON.parse(await download('#mesh'))
  assert.ok(mean.state.j0<.77&&Math.abs(mean.state.volume-1)<.001)
  await check('pressure')
  await page.selectOption('#model','active')
  await page.click('#land')
  assert.equal(await page.inputValue('#seek'),'102')
  await page.click('#roll')
  await page.selectOption('#model','fine')
  const fine=JSON.parse(await download('#mesh'))
  assert.equal(fine.cells.length,384)
  assert.ok(Math.abs(fine.state.N-666.417)<.01)
  assert.equal(new URL(await page.locator('#walk').getAttribute('href')).searchParams.get('frame'),'102')
  await check('fine')
  await page.setViewportSize({width:390,height:844})
  await page.selectOption('#model','passive')
  await check('phone')
  const passive=JSON.parse(await download('#mesh'))
  assert.equal(passive.state.N,0)
  await page.selectOption('#model','free')
  await page.click('#off')
  await page.click('#next')
  assert.equal(await page.inputValue('#seek'),'60')
  await page.click('#play')
  await page.waitForFunction(()=>+document.getElementById('seek').value>62)
  await page.click('#play')
  await check('other')
  if(remote){
    for(const [id,ext] of [['#offline','html'],['a[href$="soleus.mp4"]','mp4']]){
      assert.ok((await download(id)).equals(readFileSync(base+'.'+ext)))
      console.log('Verified download',ext)
    }
  }
  console.log('Soleus checks passed',remote?'live':'offline')
}finally{await browser.close()}
