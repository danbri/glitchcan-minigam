// CHROMIUM=/usr/bin/chromium node scripts/picture-house-tour.mjs /tmp/dock-frames
// ffmpeg -framerate 24 -i /tmp/dock-frames/%04d.jpg -frames:v 288 -vf scale=in_range=full:out_range=tv -c:v libx264 -preset medium -pix_fmt yuv420p -crf 21 -movflags +faststart docs/studies/picture-house/south-dock.mp4
// Record the actual production module at a fixed time step. Seek the projector
// from the same clock so slow GPU readback cannot change the film's speed.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../', import.meta.url))
const out = process.argv[2]
if (!out) throw Error('Supply a frame directory')
mkdirSync(out,{recursive:true})
const host=await createServer({root,configFile:false,server:{host:'127.0.0.1',port:0},optimizeDeps:{noDiscovery:true}})
await host.listen()
const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-timer-throttling']})
const page=await b.newPage({viewport:{width:1248,height:800},deviceScaleFactor:1})
page.on('pageerror',e=>console.log(e.message.slice(0,140)))
const fps=24,frames=12*fps
try{
  await page.addInitScript(()=>{
    const queue=new Map()
    let id=0
    window.t=0
    performance.now=()=>window.t
    window.requestAnimationFrame=cb=>{queue.set(++id,cb);return id}
    window.cancelAnimationFrame=k=>queue.delete(k)
    window.draw=()=>{
      const callbacks=[...queue.values()]
      queue.clear()
      for(const cb of callbacks)cb(t)
    }
    // The capture clock advances one frame per screenshot, including the projector.
    delete HTMLVideoElement.prototype.requestVideoFrameCallback
    HTMLVideoElement.prototype.play=async function(){
      window.reel=this
      this.dispatchEvent(new Event('play'))
    }
  })
  await page.goto(host.resolvedUrls.local[0]+'docs/studies/picture-house/',{waitUntil:'load'})
  await page.waitForFunction(()=>document.getElementById('view').dataset.projection==='poster',null,{polling:50})
  for(let i=0;i<frames;i++){
    await page.evaluate(async ([i,fps])=>{
      window.t=80+i*1000/fps
      const get=id=>document.getElementById(id)
      if(i===90){
        get('enter').click()
        await new Promise(ok=>reel.addEventListener('loadeddata',ok,{once:true}))
      }
      if(i>90){
        await new Promise(ok=>{
          reel.addEventListener('seeked',ok,{once:true})
          reel.currentTime=(i-90)/fps
        })
      }
      if(i===205)get('browse').click()
      if(i>=205)for(const animation of document.getAnimations()){
        animation.pause()
        animation.currentTime=Math.min(310,(i-205)/fps*1000)
      }
      if(i===245)document.querySelector('[data-filter=studies]').click()
      if(i>245)get('list').scrollTop=Math.round(298*(.5-.5*Math.cos(Math.PI*(i-245)/42)))
      window.draw()
    },[i,fps])
    await page.screenshot({path:out+'/'+String(i).padStart(4,'0')+'.jpg',quality:95,type:'jpeg',timeout:20000})
    if(i%24===0)console.log(i,new Date().toISOString())
  }
}finally{await b.close();await host.close()}
