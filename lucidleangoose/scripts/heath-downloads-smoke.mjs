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
  assert.deepEqual(links.sort(),[...mp4s,'ankle-films.zip'].sort())
  for(const [width,height] of [[320,640],[390,815],[1040,840]]){
    await page.setViewportSize({width,height})
    assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
    if(process.env.HEATH_SHOTS)await page.screenshot({path:process.env.HEATH_SHOTS+'/films-'+width+'.jpg'})
  }
  for(const file of ['ankle-films.zip','tendon.mp4','heel-response.mp4']){
    const [item]=await Promise.all([page.waitForEvent('download'),page.tap('a[download="'+file+'"]')])
    assert.equal(item.suggestedFilename(),file)
    assert.equal(await item.failure(),null,file)
    assert.ok(readFileSync(await item.path()).equals(readFileSync(root+file)))
  }
  console.log(mp4s.length,'MP4 links, 3 widths, 3 byte-matched downloads')
}finally{await browser.close();server.close()}
