// Check the built study on a narrow touch screen and in landscape.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const root='docs/studies/picture-house/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try{
  for(const [person,gait,width,height] of [['ana','matched',390,815],['mira2','matched',816,510],['ana','trial',390,815],['mira2','quick',390,815]]){
    const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.route('https://heath.test/**',r=>r.fulfill({path:root+new URL(r.request().url()).pathname.slice(1)}))
    await p.goto('https://heath.test/reflex.html?solver=avbd&test=pushoff&model=human&person='+person+'&gait='+gait)
    const wait=async()=> {
      await p.waitForFunction(()=>balance.dataset.failed||+balance.dataset.contacts>=2,null,{timeout:90000})
      const state=await p.locator('#balance').evaluate(e=>({...e.dataset}))
      assert.ok(!state.failed,await p.textContent('#status'))
      assert.equal(state.person,person)
      assert.ok(+state.hipX>0)
      console.log(person,gait,state.gait,state.playback,state.contacts,state.hipX)
      return state
    }
    const a=await wait()
    if(gait==='quick'){
      assert.equal(a.playback,'1.5')
      assert.equal(await p.textContent('#gait'),'Brisk')
      assert.ok(await p.locator('#reveal').isHidden())
      await p.tap('#gait')
      assert.equal(await p.textContent('#gait'),'Vary')
    }else{
      assert.equal(a.gait,'A')
      assert.equal(a.playback,'1')
      assert.ok(await p.locator('#forces').isHidden())
      assert.equal(await p.textContent('#intent'),'Which is quieter?')
      if(process.env.PICTURES)await p.screenshot({path:process.env.PICTURES+'/'+person+'-'+gait+'-a.jpg'})
      await p.tap('#otherGait')
      await p.waitForFunction(()=>+balance.dataset.contacts<2)
      const b=await wait()
      assert.equal(b.gait,'B')
      assert.equal(b.playback,a.playback)
      assert.ok(await p.locator('#lab').evaluate((e,gait)=>new URL(e.href).searchParams.get('gait')===gait,gait))
      await p.tap('#reveal')
      const label=await p.textContent('#intent')
      assert.match(label,/^B · (Quiet|Hurry)$/)
      assert.ok(await p.locator('#forces').isVisible())
      if(process.env.PICTURES)await p.screenshot({path:process.env.PICTURES+'/'+person+'-'+gait+'-b.jpg'})
      await p.tap('#gait')
      assert.equal(await p.textContent('#intent'),label.endsWith('Quiet')?'A · Hurry':'A · Quiet')
      await p.tap('#reveal')
      assert.equal(await p.textContent('#intent'),'Which is quieter?')
    }
    assert.deepEqual(errors,[])
    await p.close()
  }
}finally{await browser.close()}
