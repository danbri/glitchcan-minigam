import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
const root='docs/studies/picture-house/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
try{
  const page=await browser.newPage({viewport:{width:390,height:815},isMobile:true,hasTouch:true})
  await page.route('**/*',r=>{
    const file=new URL(r.request().url()).pathname.slice(1)
    return /^[a-z-]+\.html$/.test(file)||file==='gestures.js'?r.fulfill({path:root+file}):r.abort()
  })
  const session=await page.context().newCDPSession(page)
  const size=()=>page.evaluate(()=>[visualViewport.scale,innerWidth,innerHeight])
  for(const file of readdirSync(root).filter(f=>f.endsWith('.html'))){
    await page.goto('https://heath.test/'+file)
    const before=await size()
    for(const y of [320,40]){
      for(const [i,gap] of [30,60,100,50,30].entries()){
        await session.send('Input.dispatchTouchEvent',{type:i===0?'touchStart':'touchMove',
          touchPoints:[{x:195-gap,y,id:1},{x:195+gap,y,id:2}]})
        assert.deepEqual(await size(),before)
      }
      await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    }
    assert.ok(await page.evaluate(()=>['gesturestart','gesturechange','gestureend'].every(type=>
      !document.dispatchEvent(new Event(type,{cancelable:true})))))
    console.log(file,before)
  }
}finally{await browser.close()}
