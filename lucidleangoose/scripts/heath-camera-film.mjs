// Capture the actual street renderer at exactly five physics ticks per
// video frame. Native controls are HTML siblings of the captured canvas.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const out=process.env.HEATH_SHOTS
assert.ok(out,'Set HEATH_SHOTS to a temporary frame directory')
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage({viewport:{width:800,height:640}})
  await page.route('https://heath.test/**',r=>{
    const file=new URL(r.request().url()).pathname.slice(1)
    if(!['streets.html','streets.js','heath-human-F.bin','heath-human-M.bin','wharf-walk.jpg','titan-walk.jpg'].includes(file))
      return r.fulfill({status:404})
    return r.fulfill({path:'docs/studies/picture-house/'+file})
  })
  await page.addInitScript(()=>{
    let frame,queue,ms=1000
    const submit=GPUQueue.prototype.submit
    GPUQueue.prototype.submit=function(cmd){queue=this;return submit.call(this,cmd)}
    window.requestAnimationFrame=f=>{frame=f;return 1}
    window.capture=async save=>{
      if(plaza.dataset.failed)throw Error(document.getElementById('message').textContent)
      if(!frame)return false
      queue=null
      frame(ms+=1000/24+.00001)
      if(!queue)return false
      const shot=save?plaza.toDataURL('image/jpeg',.96):true
      await queue.onSubmittedWorkDone()
      return shot
    }
  })
  await page.goto('https://heath.test/streets.html?scene=titan&solver=avbd&test=pushoff&stride=tendon&view=pair')
  // Wait for the first real frame and pass the staggered start.
  for(let k=-13;k<120;k++){
    let image
    for(let attempt=0;attempt<1200&&!image;attempt++){
      image=await page.evaluate(save=>capture(save),k>=0)
      if(!image)await page.waitForTimeout(100)
    }
    assert.ok(image,'No frame at '+k)
    if(k>=0)writeFileSync(out+'/titan'+String(k).padStart(3,'0')+'.jpg',Buffer.from(image.split(',')[1],'base64'))
  }
  const result=await page.evaluate(()=>({...plaza.dataset}))
  console.log(result)
  assert.ok(+result.anaSteps>=5&&+result.mira2Steps>=5&&result.stride==='tendon'&&!result.failed)
}finally{await browser.close()}
