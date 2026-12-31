// Compare the shipped WebMCP measurements with a fresh, noise-free training
// tape for the same actor. No weight edits, training or pose overrides.
import assert from 'node:assert/strict'
import { existsSync,readFileSync } from 'node:fs'
import { resolve,sep } from 'node:path'
import { chromium } from 'playwright'
import { cohort } from './ana-cohort.mjs'
import { recordMuscles } from './ana-muscle-record.mjs'
import { interval } from './ana-stability.mjs'
import { muscleKind } from '../src/engine/ana/ctrnn-gpu.js'
import { stanceFeedback } from '../src/engine/ana/stance-feedback.js'

const root=resolve(process.argv[2]??'../ana-preview/holosuite')
const {latest,rounds}=JSON.parse(readFileSync(root+'/weights/index.json'))
const round=Number(process.argv[3]??latest)
assert.ok(rounds[round],'Choose a published round')
const bytes=readFileSync(root+'/weights/'+round+'.bin')
const weights=Array.from(new Float32Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/4))
const ticket={task:'balance',id:0,condition:cohort(1907,0,true)[0],seed:0,scale:0}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']})
try{
  const train=await browser.newPage()
  const [{path}]=await recordMuscles(train,{actor:{kind:muscleKind,weights},tickets:[ticket]},{blocks:7})
  await train.close()
  const page=await browser.newPage({viewport:{width:390,height:674},hasTouch:true,reducedMotion:'reduce'})
  page.on('pageerror',e=>console.error(e.message))
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),p=resolve(root,decodeURIComponent(u.pathname.slice(1)))
    if(u.origin==='https://suite.test'&&p.startsWith(root+sep)&&existsSync(p))return r.fulfill({path:p})
    return r.abort()
  })
  const entry=existsSync(root+'/holosuite.html')?'holosuite.html':'index.html'
  const pin=process.argv[3]?'&ppo='+round:''
  await page.goto('https://suite.test/'+entry+'?lab=1&levels=1&paused=1'+pin)
  await page.waitForSelector('#stage[data-layer="Dressed"]',{timeout:240000})
  const call=(key,args)=>page.evaluate(async([key,args])=>{
    const reply=await window.holosuite.call('holosuite_'+key,args)
    if(reply.isError)throw Error(reply.content[0].text)
    return reply.structuredContent
  },[key,args])
  const stride=interval/2
  for(let tick=stride;tick<path.length;tick+=stride){
    await call('trial',{action:'step',ticks:stride})
    const {ppo,frames:[frame]}=await call('stance',{})
    assert.equal(ppo,round)
    assert.equal(frame.tick,tick)
    const s=path[tick],p=s.physics,a=frame.stance
    const f=stanceFeedback(p,i=>s.local[4*i],s.tick*s.seconds)
    const near=(actual,expected,label,tolerance=.0002)=>{
      assert.ok(Number.isFinite(actual)&&Math.abs(actual-expected)<tolerance,
        'Tick '+tick+' '+label+' · lab '+actual+' vs tape '+expected)
    }
    for(const k of ['pressure','bend','head','calfCost','neckCost','bonus'])near(a.terms[k],f[k],k)
    for(const i of [0,1]){
      near(a.calf[i],f.calf[i],'calf')
      near(a.splenius[i],f.splenius[i],'splenius')
      near(a.loadBW[i],[p.right,p.left][i],'load')
      near(frame.kneeFlexDeg[i],[p.kneeR,p.kneeL][i]*180/Math.PI,'knee',.002)
      if(p.right+p.left>0)near(a.pressureMinusComXZ[i],[p.copX,p.copZ][i],'pressure offset')
      else assert.equal(a.pressureMinusComXZ,null)
    }
    near(frame.headPitchDeg,p.headPitch*180/Math.PI,'pitch',.002)
    console.log(JSON.stringify({ppo,...frame}))
  }
}finally{await browser.close()}
