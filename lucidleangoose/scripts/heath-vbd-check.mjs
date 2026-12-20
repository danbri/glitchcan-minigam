// CHROMIUM=/usr/bin/chromium node scripts/heath-vbd-check.mjs
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {reference} from './vbd-reference.mjs'
import {readFileSync} from 'node:fs'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage()
  page.on('console',m=>console.log(m.text().slice(0,500)))
  await page.route('https://vbd.test/**',r=>{
    const path=new URL(r.request().url()).pathname
    if(path==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html>'})
    if(!/^\/[\w-]+\.js$/.test(path))return r.abort()
    return r.fulfill({contentType:'text/javascript',body:readFileSync('src/engine/characters'+path)})
  })
  await page.goto('https://vbd.test/')
  const mesh={points:[[0,0,0],[.12,.01,0],[.02,.11,.003],[-.01,.003,.10],[.11,.12,.09]],
    fixed:[0,1],tets:[[0,1,2,3],[4,2,1,3]]}
  const settings={mu:3300,lambda:12000,rho:1010,dt:1/120,initialVelocity:[.03,-.1,.08],gravity:[.4,-9.81,-.2],steps:20,kd:.0004,iterations:6}
  const run=async(m,o,drive={},id=null)=>page.evaluate(async ({mesh,options,drive,id})=>{
    const {createVBD}=await import('/vertex-block-descent.js')
    const dev=window.dev??=await (await navigator.gpu.requestAdapter()).requestDevice()
    dev.pushErrorScope('validation')
    const solver=await createVBD(dev,mesh,options)
    solver.drive(drive)
    const enc=dev.createCommandEncoder(),size=solver.positions.size
    solver.encode(enc,options.steps)
    const copy=dev.createBuffer({size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
    enc.copyBufferToBuffer(solver.positions,0,copy,0,size)
    const start=performance.now()
    dev.queue.submit([enc.finish()])
    await copy.mapAsync(GPUMapMode.READ)
    const ms=performance.now()-start
    const err=await dev.popErrorScope()
    if(err)throw Error(err.message)
    const x=Array.from(new Float32Array(copy.getMappedRange())).filter((_,i)=>i%4!==3)
    copy.unmap();copy.destroy();solver.destroy()
    if(!x.every(Number.isFinite))throw Error('Non-finite vertices')
    return {x,colors:solver.colors,ms}
  },{mesh:m,options:o,drive,id})
  for(const change of [{iterations:1,steps:1,kd:0},{},{iterations:12,kd:0,steps:8}]){
    const o={...settings,...change}
    const {x,colors}=await run(mesh,o)
    const cpu=reference({...mesh,colors},o)
    const error=Math.max(...x.map((p,i)=>Math.abs(cpu[i]-p)))
    console.log('max position error (m)',o.steps,o.iterations,error)
    assert.ok(error<3e-6)
  }
}finally{await browser.close()}
