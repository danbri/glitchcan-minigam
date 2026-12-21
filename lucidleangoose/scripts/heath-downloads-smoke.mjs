// Check that the public links work without WebGPU or client-side scripting.
import {createServer} from 'node:http'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
const root='docs/studies/picture-house/'
const files=readdirSync(root)
const server=createServer((req,res)=>{
  const file=req.url.slice(1)
  const mime={html:'text/html',zip:'application/zip',mp4:'video/mp4',jpg:'image/jpeg'}[file.split('.').pop()]
  if(!mime||!files.includes(file)){res.writeHead(404);res.end();return}
  res.setHeader('Content-Type',mime)
  res.end(readFileSync(root+file))
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
try{
  const page=await browser.newPage({hasTouch:true,javaScriptEnabled:false})
  await page.goto('http://127.0.0.1:'+server.address().port+'/walks.html')
  const links=await page.locator('a[download]').evaluateAll(anchors=>anchors.map(a=>a.download))
  const mp4s=files.filter(name=>name.endsWith('.mp4'))
  assert.deepEqual(links.sort(),[...mp4s,'walks.zip'].sort())
  for(const [width,height] of [[320,640],[1040,840],[390,815]]){
    await page.setViewportSize({width,height})
    assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
    if(process.env.HEATH_SHOTS)await page.screenshot({path:process.env.HEATH_SHOTS+'/films-'+width+'.jpg'})
  }
  for(const file of ['walks.zip','titan-walk.mp4','tendon.mp4','heel-response.mp4']){
    const [item]=await Promise.all([page.waitForEvent('download'),page.tap('a[download="'+file+'"]')])
    assert.equal(item.suggestedFilename(),file)
    assert.equal(await item.failure(),null,file)
    assert.ok(readFileSync(await item.path()).equals(readFileSync(root+file)))
  }
  // Exercise the handoff to a mock Web Share target. Never open a real
  // share sheet or send a file. Check that the tap grants fresh activation.
  const mobile=await browser.newPage({hasTouch:true,viewport:{width:390,height:815}})
  await mobile.addInitScript(()=>{
    Object.defineProperty(navigator,'canShare',{value:({files})=>files.length===1&&files[0].type==='video/mp4'})
    Object.defineProperty(navigator,'share',{value:async({files:[file]})=>{
      window.shared={name:file.name,size:file.size,gesture:navigator.userActivation.isActive}
    }})
  })
  await mobile.goto(page.url())
  for(const row of await mobile.locator('.actions').all()){
    const name=await row.locator('[download]').getAttribute('download')
    await row.getByText('Prepare to share').tap()
    await row.getByText('Share video…').tap()
    assert.deepEqual(await mobile.evaluate(()=>window.shared),{name,size:readFileSync(root+name).length,gesture:true})
  }
  assert.ok(await mobile.evaluate(()=>document.body.scrollWidth<=innerWidth))
  console.log(mp4s.length,'MP4 links, 3 widths, 4 byte-matched downloads')
}finally{await browser.close();server.close()}
