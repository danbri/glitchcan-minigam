// Run from lucidleangoose with CHROMIUM set, after bundling inside.mjs.
import { chromium } from 'playwright'
import { resolve } from 'node:path'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'

const root=resolve('docs/studies/05-figures')
const browser=await chromium.launch({ executablePath:process.env.CHROMIUM, args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'] })
const encoder=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','24','-vcodec','mjpeg','-i','-',
  '-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2','-c:v','libx264','-threads','4','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',
  '-metadata','title=Lucid Goose · Inside a stride',process.argv[2]||root+'/stride.mp4'],{stdio:['pipe','inherit','inherit']})
const done=once(encoder,'close')
try{
  const page=await browser.newPage({viewport:{width:1008,height:960},deviceScaleFactor:1.25})
  await page.route('**/*',r=>{
    const {origin,pathname}=new URL(r.request().url())
    if(origin!=='https://study.test'||!/^\/(stride\.(js|html)|walk\/[a-zA-Z]+\.(bin|json))$/.test(pathname))return r.abort()
    return r.fulfill({path:root+pathname})
  })
  for (const [figure,angle,speed,step] of [['Rest',52,'1.15',1.5],['II',-32,'1.15',1.5],['Salute',90,'1.40',1.5]]){
    await page.goto('https://study.test/stride.html?film=1&play=0&angle='+angle+'&speed='+speed+'&figure='+figure)
    await page.waitForFunction(()=>!!window.expose)
    const frames=await page.evaluate(()=>{
      const slider=document.querySelector('#seek')
      return slider.max-slider.min+1
    })
    console.log(figure,angle,speed,frames+' input poses')
    for(let i=0;i<frames;i+=step){
      const jpeg=await page.evaluate(n=>window.expose(n),Math.floor(i))
      if(!encoder.stdin.write(Buffer.from(jpeg,'base64')))await once(encoder.stdin,'drain')
    }
  }
}finally{
  encoder.stdin.end()
  await browser.close()
}
assert.equal((await done)[0],0)
