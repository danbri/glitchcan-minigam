// CHROMIUM=/usr/bin/chromium node scripts/delivery/gaze.mjs <output directory>
// Recreate both sides of the study with the ordinary South Dock simulation.
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const out=process.argv[2]
if(!out)throw Error('Supply an output directory')
mkdirSync(out,{recursive:true})
const hash=data=>createHash('sha256').update(data).digest('hex')
const files=new URL('../../docs/studies/05-figures/',import.meta.url)
const source=await build({loader:{'.bin':'binary'},stdin:{resolveDir:fileURLToPath(new URL('.',import.meta.url)),contents:`
  import { REVISION } from 'three'
  import { makeScene } from './scene.mjs'
  import { mark, advance, cameraFor } from './return.mjs'
  import { angles, portrait } from './portrait.mjs'
  import { createDelivery } from '../../src/worlds/crumb-delivery.js'
  import doc from '../../docs/studies/05-figures/ape.json'
  import face from '../../docs/studies/05-figures/ape-face.bin'
  window.capture=after=>{
    const scene=makeScene(document.querySelector('canvas'),doc,false,after?face.buffer:null)
    if(scene.flat)throw Error('Requires WebGL2')
    const game=createDelivery({carry:true})
    const frames=[]
    for(const [view,i] of [['front',93],['three',93],['release',222],['turn',222],['reverse',222]]){
      const shot=mark(i)
      advance(game,scene.sample,shot.tick)
      let camera
      const {calls,triangles}=scene.render(game,(c,g)=>{
        if(view==='release')cameraFor(shot)(c,g)
        else portrait(c,g,angles[view])
        camera={position:c.position.toArray(),quaternion:c.quaternion.toArray(),fov:c.fov}
      })
      const jpg=document.querySelector('canvas').toDataURL('image/jpeg',.975).split(',')[1]
      frames.push({view,tick:game.tick,filmFrame:i,camera,head:[...game.ape.sim.headFrame.origin],
        parcel:[...game.parcel.position],hand:[...game.ape.pad],triangles,calls,jpg})
    }
    advance(game,scene.sample,580)
    if(game.score!==1)throw Error('The shot missed')
    return {three:REVISION,frames}
  }
`},bundle:true,write:false,format:'iife'})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
  const size={width:1280,height:720}
  const report={browser:browser.version(),size,renderer:'WebGL2 / SwiftShader',hz:72,inputs:{reach:0,grip:116,throw:470},
    sourceHash:hash(readFileSync(new URL('ape.json',files))),shellHash:hash(readFileSync(new URL('ape-face.bin',files)))}
  const errors=[]
  for(const mode of ['before','after']){
    const page=await browser.newPage({viewport:size})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.setContent('<style>body{margin:0}canvas{width:100vw;height:100vh}</style><canvas></canvas>')
    await page.addScriptTag({content:source.outputFiles[0].text})
    const {three,frames}=await page.evaluate(after=>window.capture(after),mode==='after')
    await page.close()
    assert.deepEqual(errors,[])
    report.three=three
    report[mode]=frames.map(({jpg,...frame})=>{
      const image=Buffer.from(jpg,'base64')
      writeFileSync(out+'/'+mode+'-'+frame.view+'.jpg',image)
      return {...frame,sha256:hash(image)}
    })
  }
  for(const [i,frame] of report.after.entries()){
    const prior=report.before[i]
    for(const key of ['tick','hand','head','parcel','camera'])assert.deepEqual(frame[key],prior[key])
    assert.ok(frame.triangles<=prior.triangles&&frame.calls<=prior.calls+1)
    console.log(frame.view,prior.triangles,frame.triangles,prior.calls,frame.calls)
  }
  writeFileSync(out+'/capture.json',JSON.stringify(report,null,2)+'\n')
}finally{await browser.close()}
