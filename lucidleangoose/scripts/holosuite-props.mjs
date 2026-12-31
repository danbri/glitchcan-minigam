// Exercise the room's actual storage buffer and compute pass independently of Ana.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { build } from 'esbuild'

const bundle = await build({entryPoints:['src/holosuite/room.js'],bundle:true,write:false,format:'esm'})
const browser = await chromium.launch({
  executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan'],
})
try {
  const page = await browser.newPage()
  await page.route('**/*', r => r.request().url()==='https://room.test/room.js'
    ? r.fulfill({body:bundle.outputFiles[0].text,contentType:'text/javascript'})
    : r.fulfill({body:'<!doctype html>',contentType:'text/html'}))
  await page.goto('https://room.test/')
  const result = await page.evaluate(async()=>{
    const {build,roomState,spawn} = await import('/room.js')
    const room = roomState()
    const device = await (await navigator.gpu.requestAdapter()).requestDevice()
    device.pushErrorScope('validation')
    const U = GPUBufferUsage
    let weights
    function asset(label,data,usage) {
      const buffer = device.createBuffer({label,size:data.byteLength,usage:usage|U.COPY_DST})
      device.queue.writeBuffer(buffer,0,data)
      if(label==='Weights') weights=buffer
      return buffer
    }
    const site = await build({device,asset},{state:{}},room)
    const read = device.createBuffer({size:weights.size,usage:U.MAP_READ|U.COPY_DST})
    async function run(frames) {
      for(let i=0;i<frames;i++) {
        room.dt=1/60
        const cmd=device.createCommandEncoder()
        site.prepare(cmd)
        if(i===frames-1) cmd.copyBufferToBuffer(weights,0,read,0,weights.size)
        device.queue.submit([cmd.finish()])
      }
      await read.mapAsync(GPUMapMode.READ)
      const data=new Float32Array(read.getMappedRange().slice(0))
      read.unmap()
      return room.objects.map(({id})=>Array.from(data.slice(8*id,8*id+8)))
    }
    room.water=.4
    spawn(room,6,false)
    spawn(room,60,false)
    spawn(room,1,true)
    const rest=await run(900)
    room.kick=[6,0,0,0]
    const light=await run(1)
    room.kick=[6,0,0,1]
    const heavy=await run(1)
    const error=await device.popErrorScope()
    if(error) throw Error(error.message)
    return {heights:rest.map(b=>b[1]),light:light[0][4],heavy:heavy[1][4],fixed:heavy[2][4]}
  })
  console.log(result)
  const [floating,sunk,anchor]=result.heights
  const depth = .4 + .2 - floating
  const displaced = 1000*Math.PI*depth*depth*(.2-depth/3)
  assert.ok(Math.abs(displaced-6)<.5, `Displaced ${displaced} kg after 15 seconds`)
  assert.ok(Math.abs(sunk-.2)<.001 && Math.abs(anchor-.2)<.001)
  assert.ok(result.light>.8 && result.light<1)
  assert.ok(result.heavy>.09 && result.heavy<.101)
  assert.equal(result.fixed,0)
} finally { await browser.close() }
