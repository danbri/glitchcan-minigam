// CHROMIUM=/usr/bin/chromium node scripts/delivery/film.mjs /tmp/return [--board] [--strike]
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const strike=process.argv.includes('--strike')
const {frames,shots}=await import(strike?'./strike.mjs':'./return.mjs')

const out=process.argv[2],board=process.argv.includes('--board')
if(!out)throw Error('Supply an output directory')
mkdirSync(out,{recursive:true})
const picks=new Set(shots.flatMap(([i],n)=>{
  const last=(shots[n+1]?.[0]??frames)-1
  return [i,Math.floor((i+last)/2),last]
}))
const source=await build({loader:{'.bin':'binary'},stdin:{resolveDir:fileURLToPath(new URL('.',import.meta.url)),contents:strike?`
  import { makeScene } from './scene.mjs'
  import { cameraFor, take } from './strike.mjs'
  import { volley } from '../../src/worlds/crumb-volley.js'
  import doc from '../../docs/studies/05-figures/ape.json'
  import face from '../../docs/studies/05-figures/ape-face.bin'
  const canvas=document.querySelector('canvas'),scene=makeScene(canvas,doc,false,face.buffer,volley.radius)
  if(scene.flat)throw Error('The take requires WebGL2')
  const pictures=new Map()
  const picks=${board?JSON.stringify([...picks]):'null'}
  const next=take((game,i,shot)=>{
    if(picks&&!picks.includes(i))return
    game.elapsed=shot.step/720
    scene.render(game,cameraFor(shot))
    pictures.set(i,canvas.toDataURL('image/jpeg',.975).split(',')[1])
  })
  window.expose=i=>{
    while(!pictures.has(i))next()
    const jpeg=pictures.get(i)
    for(const key of pictures.keys())if(key<=i)pictures.delete(key)
    return jpeg
  }
`:`
  import { makeScene } from './scene.mjs'
  import { mark, advance, cameraFor } from './return.mjs'
  import { createDelivery } from '../../src/worlds/crumb-delivery.js'
  import doc from '../../docs/studies/05-figures/ape.json'
  const canvas=document.querySelector('canvas'),scene=makeScene(canvas,doc)
  if(scene.flat)throw Error('The take requires WebGL2')
  const game=createDelivery({carry:true})
  window.expose=i=>{
    const shot=mark(i)
    advance(game,scene.sample,shot.tick)
    scene.render(game,cameraFor(shot))
    if(i>=260&&game.score!==1)throw Error('Missed deck')
    return canvas.toDataURL('image/jpeg',.975).split(',')[1]
  }
`},bundle:true,write:false,format:'iife'})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
  const page=await browser.newPage({viewport:board?{width:640,height:360}:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.setContent('<style>body{margin:0}canvas{width:100vw;height:100vh}</style><canvas></canvas>')
  await page.addScriptTag({content:source.outputFiles[0].text})
  for(let i=0;i<frames;i++){
    if(board&&!picks.has(i))continue
    if(errors.length)throw Error(errors.join('\n'))
    const jpeg=await page.evaluate(i=>window.expose(i),i)
    writeFileSync(out+'/'+String(i).padStart(4,'0')+'.jpg',Buffer.from(jpeg,'base64'))
    if(i%24===0)console.log(i)
  }
  if(errors.length)throw Error(errors.join('\n'))
}finally{await browser.close()}
