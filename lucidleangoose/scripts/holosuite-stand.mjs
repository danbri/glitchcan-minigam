// Open the published viewer with its default weights and step a quiet trial.
//   CHROMIUM=... node scripts/holosuite-stand.mjs <picture.png> [seconds] [weights key] ['{"right":0.7}' from 2 s]
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { resolve,sep } from 'node:path'
import assert from 'node:assert/strict'
const [, ,picture,seconds=10,key,cues]=process.argv,root=resolve('../ana-preview/holosuite')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage({viewport:{width:390,height:674},deviceScaleFactor:2,hasTouch:true,reducedMotion:'reduce'})
  page.on('pageerror',e=>console.error(e.message))
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),p=resolve(root,decodeURIComponent(u.pathname.slice(1)))
    if(u.origin==='https://suite.test'&&p.startsWith(root+sep)&&existsSync(p))return r.fulfill({path:p})
    return r.abort()
  })
  await page.goto('https://suite.test/index.html?lab=1&levels=1&paused=1'+(key?'&ppo='+key:''))
  await page.waitForSelector('#stage[data-layer="Tets"]',{timeout:240000})
  const label=await page.locator('.ppo b').textContent()
  const call=(name,args)=>page.evaluate(async([name,args])=>{
    const reply=await window.holosuite.call('holosuite_'+name,args)
    if(reply.isError)throw Error(reply.content[0].text)
    return reply.structuredContent
  },[name,args])
  let frame
  for(let tick=48;tick<=240*seconds;tick+=48){
    await call('trial',{action:'step',ticks:48,...(cues&&tick>480?{cues:JSON.parse(cues)}:{})})
    ;({frames:[frame]}=await call('stance',{}))
    assert.equal(frame.tick,tick)
    if(tick%480===0)console.log(label,(tick/240)+' s','load R, L',frame.stance.loadBW.map(v=>v.toFixed(2)).join(', '),'head pitch',frame.headPitchDeg.toFixed(1))
  }
  await page.screenshot({path:picture})
}finally{await browser.close()}
