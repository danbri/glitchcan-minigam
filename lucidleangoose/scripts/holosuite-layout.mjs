// Layout only. Leave the GPU request pending so small screens can be
// checked without compiling the entire room again for each device.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { resolve,sep } from 'node:path'
import { mkdirSync } from 'node:fs'

const root=resolve(process.argv[2]),out=resolve(process.argv[3])
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
try {
  const page=await browser.newPage({hasTouch:true})
  await page.route('**/*',r=>{
    const url=new URL(r.request().url())
    const path=resolve(root,decodeURIComponent(url.pathname.slice(1)))
    return url.origin==='https://suite.test' && path.startsWith(root+sep)?r.fulfill({path}):r.abort()
  })
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'gpu',{value:{requestAdapter:()=>new Promise(()=>{})}})
    Object.defineProperty(document,'fullscreenEnabled',{value:false})
  })
  const problems=[]
  for(const [width,height] of [[320,568],[360,740],[390,844],[430,932],[667,375],[844,390],[731,768],[1024,768],[1280,800]]){
    await page.setViewportSize({width,height})
    await page.goto('https://suite.test/holosuite.html')
    await page.evaluate(()=>document.fonts.ready)
    await page.evaluate(()=>document.querySelector('#loading b').textContent='Preparing anatomical fields')
    for(const tab of ['Anatomy','Room','Body','Motion']){
      await page.tap('nav [data-val='+tab+']')
      const issues=await page.evaluate(tab=>{
        const $=q=>document.querySelector(q)
        const box=q=>$(q).getBoundingClientRect()
        const screen=box('#stage'),issues=[]
        for(const q of ['header','nav','.hud','#panel','footer']){
          const b=box(q)
          if(b.top<screen.bottom-.1 && b.bottom>screen.top+.1 && b.left<screen.right-.1 && b.right>screen.left+.1)issues.push(q+' overlaps')
          if($(q).scrollWidth>$(q).clientWidth+1)issues.push(q+' overflows '+($(q).scrollWidth-$(q).clientWidth))
        }
        if(screen.height<100)issues.push('height '+screen.height)
        const status=box('#loading')
        if(status.bottom>box('header').bottom || status.right>box('.top-tools').left)issues.push('loading obscures controls or view')
        const need=['play','step','restart','orbit','surface','home','explode']
        if(tab==='Motion')need.push('push')
        if(tab==='Room'&&!$('[data-key=grid]'))issues.push('missing grid')
        for(const id of need){
          const button=$('[data-action="'+id+'"]')
          if(!button || !button.offsetWidth)issues.push('missing '+id)
        }
        return issues
      },tab)
      if(issues.length)problems.push([width,tab,...issues])
      if(tab==='Anatomy'){
        await page.screenshot({path:out+'/dock-'+width+'.png'})
        await page.tap('[data-action=full]')
        const big=await page.locator('#stage').boundingBox()
        assert.ok(big.width===width && big.height>=height-48)
        await page.tap('[data-action=full]')
      }
    }
    await page.tap('header [data-action=network]')
    for(const layout of ['spectral','physical']){
      await page.selectOption('#network-layout',layout)
      const row=await page.locator('#network-bar').boundingBox()
      const stage=await page.locator('#stage').boundingBox()
      const graph=await page.locator('#network').boundingBox()
      const area=await page.locator('#viewer').boundingBox()
      if(area.width>area.height ? stage.x+stage.width>graph.x+.1 : stage.y+stage.height>graph.y+.1)
        problems.push([width,layout,'network obscures body'])
      if(graph.width<100||graph.height<75||graph.x+graph.width>area.x+area.width+.1||graph.y+graph.height>area.y+area.height+.1)
        problems.push([width,layout,'graph outside viewer'])
      const fits=await page.locator('#network-bar').evaluate(el=>el.scrollWidth<=el.clientWidth+1)
      if(!fits||row.y+row.height>stage.y+.1||stage.height<100)
        problems.push([width,layout,'network controls outside dock'])
    }
    await page.selectOption('#network-layout','physical-overlay')
    assert.deepEqual(await page.locator('#network').boundingBox(),await page.locator('#stage').boundingBox())
    await page.tap('#network-bar [data-action=network]')
    assert.deepEqual(await page.locator('#viewer').boundingBox(),await page.locator('#stage').boundingBox())
    // Exercise the extra dock row with the adapter still pending.
    await page.evaluate(()=>{
      document.querySelector('#suite').classList.add('inspecting','closed')
      document.querySelector('#parts').hidden=false
    })
    for (const expanded of [false,true]){
      if(expanded)await page.tap('[data-action=full]')
      const join=expanded?'[data-action=return]':'[data-action=explode]'
      for(const selector of ['[data-key=assembly]','[data-key=spread]',join]){
        const b=await page.locator(selector).boundingBox(),canvas=await page.locator('#stage').boundingBox()
        if(!b || b.x<0 || b.x+b.width>width || b.y+b.height>canvas.y+.1)problems.push([width,selector,'outside dock'])
      }
      await page.screenshot({path:out+(expanded?'/expanded-':'/strip-')+width+'.png'})
    }
  }
  console.log(JSON.stringify(problems))
  assert.equal(problems.length,0)
}finally{await browser.close()}
