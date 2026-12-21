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
  const crew=process.argv.includes('--ana')
  const guest=crew||process.argv.includes('--guest')
  if(guest||process.argv.includes('--arms')){
    await p.goto(base+'streets.html?scene=wharf&view=cafe&arms=avbd&paused=1'+(crew?'&guest=ana':guest?'&guest=mira2':''))
    const buttons=p.locator('#armLoad button')
    const read=async()=>{
      const result=await buttons.evaluateAll(list=>list.map(b=>[b.innerText,b.title,b.getAttribute('aria-pressed')]))
      console.log(result)
      assert.equal(result.length,2)
      for(const [label] of result)assert.match(label,/^(Robin|Nell|Mira2|Ana) \d+°$/)
    }
    await frame('wharf',1,'rest')
    if(guest){
      assert.match(await buttons.first().innerText(),/Mira2/)
      assert.match(await p.getAttribute('#solo','href'),crew?/person=ana.*flight/:/person=mira2.*terracotta/)
      if(crew)assert.match(await buttons.last().innerText(),/Ana/)
    }
    await read()
    await p.tap('#roster')
    await p.tap('[data-page=body]')
    await p.waitForFunction(()=>document.querySelector('#readings').innerText.includes('AVBD'),null,{timeout:90000})
    assert.match(await p.innerText('#readings'),/Left elbow\s+69°/)
    await p.selectOption('#person','6')
    await p.waitForFunction(()=>document.querySelector('#readings').innerText.includes('Right elbow'),null,{timeout:90000})
    await p.tap('#close')
    await buttons.last().tap()
    const start=Number(await p.getAttribute('#plaza','data-frames'))
    await frame('wharf',start+7,'load')
    await read()
    await frame('wharf',start+18,'gesture')
    await read()
    await p.tap('#pause')
    await p.tap('#titan')
    await frame('titan',1,'market')
    if(guest){
      const before=await p.getAttribute('#plaza','data-triangles')
      await p.selectOption('#guestLook','saffron')
      assert.match(await p.getAttribute('#solo','href'),crew?/person=ana.*flight/:/person=mira2.*saffron/)
      assert.notEqual(await p.getAttribute('#plaza','data-triangles'),before)
      assert.equal(await buttons.last().getAttribute('aria-pressed'),'true')
    }
    const market=Number(await p.getAttribute('#plaza','data-frames'))
    await buttons.first().tap()
    await frame('titan',market+6,'both')
    await read()
    await p.setViewportSize({width:390,height:815})
    await buttons.last().tap()
    await frame('titan',market+10,'phone')
    await read()
    assert.equal(await buttons.first().getAttribute('aria-pressed'),'true')
    assert.equal(await buttons.last().getAttribute('aria-pressed'),'false')
  }else if(process.argv.includes('--titan-view')){
    await p.goto(base+'streets.html?scene=titan&view=cafe&paused=1&person=nell')
    await frame('titan',1,'nell')
    await p.waitForSelector('#marker')
    assert.equal(await p.innerText('#marker'),'Nell')
    await p.tap('#close')
    await p.touchscreen.tap(365,332)
    await p.waitForSelector('#readings dd',{timeout:90000})
    assert.equal(await p.inputValue('#person'),'6')
    await p.selectOption('#person','11')
    await p.tap('[data-page=plan]')
    await p.waitForFunction(()=>document.querySelector('#readings').innerText.includes('Reserved Fruit'))
    await p.tap('#fruit')
    await p.waitForFunction(()=>document.querySelector('#readings').innerText.includes('Fruit closed'),null,{timeout:90000})
    assert.doesNotMatch(await p.innerText('#readings'),/Reserved Fruit/)
    await p.tap('#pause')
    await frame('titan',2,'closed')
    await p.goto(base+'streets.html?scene=titan&view=crossing&paused=1&person=mira&strip=1')
    await frame('titan',1,'strip')
    await p.tap('[data-page=body]')
    await p.waitForFunction(()=>document.querySelector('#cable').textContent.includes('Remove'))
    await p.tap('#cable')
    await p.waitForFunction(()=>document.querySelector('#cable').textContent.includes('Place'),null,{timeout:90000})
    await frame('titan',2,'flat')
  }else if(process.argv.includes('--inspect')){
    await p.setViewportSize({width:820,height:548})
    await p.goto(base+'streets.html?scene=wharf&view=coffee&party=4&paused=1&person=alma')
    const ready=async(name)=>{
      await p.waitForFunction(name=>document.querySelector('#person option:checked')?.text===name&&
        document.querySelector('#readings dd'),name,{timeout:90000})
      const s=await p.innerText('#readings')
      assert.doesNotMatch(s,/NaN|undefined/)
      console.log(name,s.replaceAll('\n',' '))
    }
    await frame('wharf',1,'alma')
    await ready('Alma')
    assert.equal(await p.locator('#person option').count(),16)
    assert.equal(await p.innerText('#marker'),'Alma')
    await p.touchscreen.tap(326,252)
    await ready('Anya')
    assert.equal(new URL(p.url()).searchParams.get('person'),'anya')
    await p.tap('[data-page=plan]')
    assert.match(await p.innerText('#readings'),/Present the phone/)
    await p.selectOption('#person','12')
    await ready('Dev')
    assert.match(await p.innerText('#readings'),/Serve customers at Quay Coffee/)
    await p.tap('[data-page=body]')
    assert.match(await p.innerText('#readings'),/N·m/)
    await frame('wharf',2,'staff')
    await p.setViewportSize({width:360,height:690})
    await p.selectOption('#person','10')
    await ready('Alma')
    await p.tap('#find')
    await p.waitForFunction(()=>Math.abs(parseFloat(document.querySelector('#marker').style.left)-180)<5)
    await frame('wharf',3,'phone')
    assert.ok(await p.evaluate(()=>['nav','footer','#inspector'].every(selector=>{
      const el=document.querySelector(selector)
      return el.scrollWidth<=innerWidth&&el.getBoundingClientRect().left>=0
    })))
    const before=+(await p.getAttribute('#plaza','data-frames'))
    await p.mouse.move(110,180)
    await p.mouse.down()
    await p.mouse.move(205,215)
    await p.mouse.up()
    await frame('wharf',before+1,'orbit')
    assert.equal(await p.inputValue('#person'),'10')
    await p.tap('#close')
    assert.ok(await p.isHidden('#inspector'))
    await p.tap('#roster')
    await ready('Anya')
    await p.tap('[data-page=now]')
    await p.tap('#pause')
    await p.waitForFunction(()=>document.querySelector('#readings').innerText.includes('Dev'),null,{timeout:90000})
    await frame('wharf',before+2,'running')
  }else if(process.argv.includes('--visibility')){
    await p.setViewportSize({width:820,height:548})
    const expected=new Map()
    for(const mode of [0,1]){
      await p.goto(base+'streets.html?scene=wharf&view=coffee&party=4&paused=1&stats=1&cull='+mode)
      let n=0
      for(const camera of ['coffee','entrance','plaza','gifts','cafe','market']){
        if(camera==='market'){
          await p.selectOption('#view','entrance')
          await frame('wharf',++n,'back'+mode)
          await p.click('#titan')
        }else if(n)await p.selectOption('#view',camera)
        await frame(camera==='market'?'titan':'wharf',++n,camera+mode)
        const seen=await p.locator('#plaza').evaluate(c=>({...c.dataset}))
        const jpg=await p.screenshot({quality:95,type:'jpeg'})
        if(!mode){
          assert.equal(+seen.submitted,2*seen.triangles)
          expected.set(camera,jpg)
        }else{
          assert.ok(jpg.equals(expected.get(camera)),camera+' changed with culling')
          if(camera!=='plaza')assert.ok(+seen.submitted<2*seen.triangles)
        }
      }
    }
  }else if(counter){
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
