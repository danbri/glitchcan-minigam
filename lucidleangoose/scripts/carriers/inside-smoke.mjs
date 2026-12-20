import {chromium} from 'playwright'
import { readFileSync,existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import path from 'node:path'
const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const offline=process.argv.find(x=>x.endsWith('.html'))
const remote=process.argv.includes('--remote')
try{
const root=remote?'https://danbri.github.io/glitchcan-minigam/lucidleangoose/':'https://lab.test/'
const page=await b.newPage({viewport:{width:1040,height:948}})
page.setDefaultTimeout(25000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')console.log('error',m.text())})
if(offline){
 await page.context().setOffline(true)
 await page.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({path:offline}):r.abort())
}
else if(!remote)await page.route('**/*',r=>{
 const u=new URL(r.request().url())
 if(!/^\/docs\/studies\/05-figures\/(stride\.(html|js)|walk\/[a-zA-Z]+\.(bin|json))$/.test(u.pathname))return r.abort()
 const f=path.join(process.cwd(),u.pathname)
 return existsSync(f)?r.fulfill({path:f}):r.fulfill({status:404})
})
await page.goto((root+'docs/studies/05-figures/stride.html')+'?play=0&frame=27')
try{await page.waitForSelector('#paper[data-take]',{timeout:11000})}catch(e){console.log(await page.locator('#status').textContent());throw e}
const shot=async id=>{
 if(process.env.STRIDE_SHOTS)await page.screenshot({path:path.join(process.env.STRIDE_SHOTS,'inside-'+id+'.jpg'),quality:95,type:'jpeg'})
}
await shot(0)
const sample=async()=>page.evaluate(()=>document.querySelector('#paper').getContext('2d').getImageData(100,90,730,350).data.reduce((a,x)=>a+x,0))
const first=await sample()
await page.selectOption('#drive','0')
await page.waitForSelector('[data-take="Rest/1.15/0"]')
assert.notEqual(await sample(),first)
assert.equal(await page.inputValue('#seek'),'27')
await page.selectOption('#angle','90')
await page.selectOption('#drive','1')
await page.selectOption('#figure','Rest')
await page.waitForSelector('[data-take="Rest/1.15/1"]')
await page.click('#next')
await shot(1)
const [dl]=await Promise.all([page.waitForEvent('download'),page.click('#save')])
const graph=JSON.parse(readFileSync(await dl.path()))
assert.equal(graph.tissues.length,8)
assert.equal(graph.calfModel.materials.length,2)
assert.equal(graph.calfModel.materials[0].shared,false)
assert.equal(graph.samples[0].calves[1].branches.length,3)
assert.equal(graph.schema,'lucid-goose/walking-tissue/2')
for(const paths of graph.calfModel.paths){
  assert.equal(paths.length,3)
  for(const path of paths)for(const sample of graph.samples){
    const points=path.map(id=>sample.nodes[id])
    assert.ok(points.every(p=>p.length===3&&p.every(Number.isFinite)))
    const span=points.slice(1).reduce((d,p,j)=>d+Math.hypot(...p.map((v,k)=>v-points[j][k])),0)
    const {length}=sample.calves[graph.calfModel.paths.indexOf(paths)].branches[paths.indexOf(path)]
    assert.ok(Math.abs(span-length)<1e-6)
  }
}
assert.equal(graph.samples.length,graph.last-graph.first+1)
console.log(graph.figure,graph.frame,graph.samples.length,graph.samples[0].fibres[0])
await page.selectOption('#figure','V')
await page.selectOption('#speed','1.40')
await page.waitForSelector('[data-take="V/1.40/1"]')
await page.selectOption('#angle','155')
await page.selectOption('#leg','left')
await page.click('#gap')
assert.equal(await page.inputValue('#seek'),'181')
await shot(3)
await page.selectOption('#tendon','shared')
await page.waitForSelector('[data-tendon="shared"]')
assert.equal(await page.inputValue('#seek'),'181')
const [shared]=await Promise.all([page.waitForEvent('download'),page.click('#save')])
const trial=JSON.parse(readFileSync(await shared.path()))
assert.ok(trial.calfModel.materials.every(m=>m.shared))
assert.ok(trial.samples.every(s=>s.calves.every(c=>Math.abs(c.residual)<1e-5)))
await page.selectOption('#leg','both')
await page.setViewportSize({width:390,height:844})
await page.selectOption('#angle','155')
await page.selectOption('#figure','II')
await page.selectOption('#speed','1.40')
await page.waitForSelector('[data-take="II/1.40/1"]')
await shot(2)
await page.selectOption('#leg','left')
await page.click('#play')
const val=await page.inputValue('#seek')
await page.waitForFunction(n=>document.getElementById('seek').value!==n,val)
await page.click('#play')
console.log(page.url())
assert.deepEqual(errors,[])
assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
}finally{await b.close()}
