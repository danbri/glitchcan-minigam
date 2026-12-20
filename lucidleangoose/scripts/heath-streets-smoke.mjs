import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const counter=process.argv.includes('--counter')
const publicPage=process.argv.includes('--remote')
const folder='docs/studies/picture-house/'
const base=publicPage?'https://danbri.github.io/glitchcan-minigam/lucidleangoose/'+folder:'https://heath.test/'
const out=process.env.HEATH_SHOTS
if(out)mkdirSync(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try{
  const p=await browser.newPage({viewport:counter?{width:360,height:690}:{width:1060,height:690},hasTouch:true})
  p.on('pageerror',e=>console.error(e.message))
  p.on('console',e=>{if(e.type()==='error')console.error(e.text().slice(0,650))})
  if(!publicPage)await p.route(base+'**',r=>{
    const path=new URL(r.request().url()).pathname.slice(1)
    if(process.argv.includes('--posters')&&path.endsWith('-walk.jpg'))return r.fulfill({status:204})
    if(!['streets.html','streets.js','heath-human-F.bin','heath-human-M.bin','wharf-walk.jpg','titan-walk.jpg'].includes(path))return r.fulfill({status:404})
    return r.fulfill({path:folder+path})
  })
  const frame=async(scene,n,name)=>{
    await p.waitForFunction(([scene,n])=>plaza.dataset.failed||plaza.dataset.scene===scene&&+plaza.dataset.frames>=n,[scene,n],{timeout:180000})
    assert.equal(await p.getAttribute('#plaza','data-failed'),null,await p.textContent('#message'))
    console.log(name,await p.locator('#plaza').evaluate(c=>({...c.dataset})))
    if(out){
      const poster=process.argv.includes('--posters')&&['wharf','titan-plaza'].includes(name)
      const style=poster&&await p.addStyleTag({content:'nav,footer{visibility:hidden}'})
      await p.screenshot({path:out+'/'+(poster?scene+'-walk':name)+'.jpg',quality:poster?89:95,timeout:120000})
      if(style)await style.evaluate(el=>el.remove())
    }
  }
  if(counter){
    await p.goto(base+'streets.html?scene=wharf&view=coffee&party=4')
    await frame('wharf',1,'four')
    assert.equal(await p.inputValue('#party'),'4')
    const fits=()=>p.evaluate(()=>['nav','footer'].every(selector=>{
      const bar=document.querySelector(selector)
      return bar.scrollWidth<=innerWidth&&bar.getBoundingClientRect().left>=0
    }))
    assert.ok(await fits(),'Place and camera controls fit on the screen')
    await p.tap('#pause',{timeout:90000})
    await p.selectOption('#party','1')
    assert.equal(new URL(p.url()).searchParams.get('party'),'1')
    assert.equal(await p.textContent('#pause'),'Pause')
    await frame('wharf',+(await p.getAttribute('#plaza','data-frames'))+1,'solo')
    await p.selectOption('#view','gifts')
    await p.tap('#replay',{timeout:90000})
    await frame('wharf',+(await p.getAttribute('#plaza','data-frames'))+1,'replay')
    assert.ok(await fits()&&await p.isHidden('#party'))
  }else{
    await p.goto(base+'streets.html?scene=wharf')
    await frame('wharf',1,'wharf')
    await p.click('#pause',{timeout:120000})
    for(const [scene,camera] of [['wharf','entrance'],['wharf','cafe'],['wharf','coffee'],['wharf','gifts'],['wharf','eye'],['titan','eye'],['titan','entrance'],['titan','plaza'],['titan','above']]){
      const before=+(await p.getAttribute('#plaza','data-frames'))
      if((await p.getAttribute('#plaza','data-scene'))!==scene)await p.click('#'+scene)
      else await p.selectOption('#view',camera)
      await frame(scene,before+1,scene+'-'+camera)
    }
    await p.click('#pause')
    await frame('titan',+(await p.getAttribute('#plaza','data-frames'))+3,'moving')
  }
}finally{await browser.close()}
