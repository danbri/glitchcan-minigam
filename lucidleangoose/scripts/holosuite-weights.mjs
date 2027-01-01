// Verify the actual buffer sent to WebGPU in both the initial and switched trials.
import { chromium } from 'playwright'
import { existsSync,readFileSync } from 'node:fs'
import { resolve,sep } from 'node:path'
import assert from 'node:assert/strict'

const root=resolve(process.argv[2]??'dist/holosuite')
const {latest,rounds,recipes={},default:standard=String(latest)}=JSON.parse(readFileSync(root+'/weights/index.json'))
const other=Object.keys(rounds).find(r=>r!==standard)
assert.ok(other)
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'})
  page.on('pageerror',e=>console.error(e.message))
  page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,160))})
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),p=resolve(root,decodeURIComponent(u.pathname.slice(1)))
    if(u.origin==='https://suite.test'&&p.startsWith(root+sep)&&existsSync(p))return r.fulfill({path:p})
    return r.abort()
  })
  await page.addInitScript(()=>{
    const write=GPUQueue.prototype.writeBuffer
    GPUQueue.prototype.writeBuffer=function(buffer,off,data,...args){
      if(buffer.label==='Ana · continuous feedback'){
        crypto.subtle.digest('SHA-256',data).then(hash=>{
          window.uploaded=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')
        })
      }
      return write.call(this,buffer,off,data,...args)
    }
  })
  async function check(round){
    await page.waitForFunction(()=>window.uploaded||document.querySelector('#suite.failed'),null,{timeout:210000})
    assert.equal(await page.evaluate(()=>window.uploaded),recipes[round]?.sha256??rounds[round])
    assert.equal(await page.inputValue('#ppo'),String(round))
    console.log('GPU policy confirmed',round)
    await page.waitForSelector('#ppo',{timeout:240000})
    assert.equal(await page.locator('.ppo b').textContent(),recipes[round]?.label??'PPO '+round)
    for(const width of [320,390,768,1024,1366]){
      await page.setViewportSize({width,height:844})
      assert.ok(await page.evaluate(()=>{
        const box=document.querySelector('#ppo').getBoundingClientRect()
        return box.width>0&&box.left>=0&&box.right<=document.querySelector('.top-tools').getBoundingClientRect().left&&
          document.querySelector('.top-tools').getBoundingClientRect().right<=innerWidth
      }), 'Header overflow at '+width)
    }
    await page.setViewportSize({width:390,height:844})
    if(process.argv[3])await page.screenshot({path:process.argv[3]+'/weights-'+round+'.png',clip:{x:0,y:0,width:390,height:105}})
  }
  await page.goto('https://suite.test/holosuite.html')
  await check(standard)
  await Promise.all([page.waitForURL('**?ppo='+other),page.selectOption('#ppo',String(other))])
  await check(other)
}finally{await browser.close()}
