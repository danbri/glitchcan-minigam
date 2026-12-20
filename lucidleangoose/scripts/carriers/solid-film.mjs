// The embedded page holds the real 72 Hz solve. Run after solid-pack.
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'

const base='docs/studies/05-figures/soleus'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
try{
  const page=await browser.newPage({viewport:{width:1132,height:980},deviceScaleFactor:1.5})
  await page.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({path:base+'.html'}):r.abort())
  await page.goto('https://soleus.test/?play=0&film=1')
  const span=await page.locator('#seek').evaluate(s=>[+s.min,+s.max])
  assert.deepEqual(span,[46,285])
  const encoder=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','24','-vcodec','mjpeg','-i','-',
    '-c:v','libx264','-threads','4','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',
    '-metadata','title=Lucid Goose · Inside the soleus',base+'.mp4'],{stdio:['pipe','inherit','inherit']})
  const done=once(encoder,'close')
  try{
    for(let i=span[0];i<=span[1];i++){
      // Hold the camera and pose still while changing only the drawing.
      const takes=i===59?[['spindle',24],['matched',25]]:[[i<59?'spindle':'matched',i===102?49:1]]
      for(const [mode,n] of takes){
        const jpeg=Buffer.from(await page.evaluate(([i,mode])=>window.recordSoleus(i,mode),[i,mode]),'base64')
        for(let j=0;j<n;j++){
          if(!encoder.stdin.write(jpeg))await once(encoder.stdin,'drain')
        }
      }
    }
  }finally{
    encoder.stdin.end()
  }
  assert.equal((await done)[0],0)
}finally{await browser.close()}
