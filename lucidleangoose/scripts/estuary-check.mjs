// The only readback is here in the test harness. Compare GPU skin matrices with
// the real solved links after moving and applying an impulse.
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
const entry = `
export {motion} from './src/estuary/motion.js'
export {person} from './src/engine/characters/muscle-body/model.js'
export {actors,hall,humans} from './src/estuary/hall.js'
`
const {outputFiles:[code]}=await build({stdin:{contents:entry,resolveDir:process.cwd()},write:false,bundle:true,format:'esm'})
const browser=await chromium.launch({executablePath:['/opt/pw-browsers/chromium','/usr/bin/chromium'].find(existsSync),args:['--no-sandbox','--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage()
  page.on('console',m=>console.log(m.text().slice(0,1100)))
  await page.route('**/*',r=>r.fulfill(r.request().url().endsWith('cast.js')?{contentType:'text/javascript',body:code.text}:{contentType:'text/html',body:'<!doctype html>'}))
  await page.goto('https://test.local/')
  await page.evaluate(async n=>{
    const {motion,person,hall,actors,humans}=await import('/cast.js')
    const device=await (await navigator.gpu.requestAdapter()).requestDevice()
    device.onuncapturederror=e=>console.error(e.error.message)
    const body=person(),game=await motion(device,body,hall().solids)
    const grab=async src=>{
      const b=device.createBuffer({size:src.size,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
      const cmd=device.createCommandEncoder();cmd.copyBufferToBuffer(src,0,b,0,b.size);device.queue.submit([cmd.finish()])
      await b.mapAsync(GPUMapMode.READ);const out=new Float32Array(b.getMappedRange().slice(0));b.destroy()
      if(!out.every(Number.isFinite))throw Error('Non-finite GPU state')
      return out
    }
    for(let tick=0;tick<n;tick+=4){
      if(tick===80)game.gust()
      const cmd=device.createCommandEncoder()
      game.step(cmd,4,tick>=80?1:0);device.queue.submit([cmd.finish()])
      if(tick!==0&&tick!==76&&tick!==n-4)continue
      const palette=await grab(game.pose),state=await grab(game.cast)
      let error=0
      for(let i=0;i<humans;i++){
        const g=await game.g.read(i)
        if(g.lost||g.down)throw Error('Contact loss or fall')
        for(const [j,{rest}] of body.links.entries()){
          const k=16*(17*i+j),[x,y,z]=g.links.slice(12*j,12*j+3)
          for(const [m,val] of [-z,y,x].entries()){
            const t=k+m
            error=Math.max(error,Math.abs(palette[t+12]+palette[t]*rest[0]+palette[t+4]*rest[1]+palette[t+8]*rest[2]-val))
          }
        }
      }
      if(!(error<.00001))throw Error('Skin detached by '+error)
      const moved=actors.filter((a,i)=>i>=humans&&Math.hypot(state[i*16]-a[1],state[i*16+2]-a[2])>.001).length
      console.log('tick '+(tick+4)+' worst joint error (m) '+error+' animals moved '+moved)
      if(tick>40&&moved!==actors.length-humans)throw Error('Static wildlife')
    }
  },Number(process.argv[2]??120))
}finally{await browser.close()}
