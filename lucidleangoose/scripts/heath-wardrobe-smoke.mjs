// Exercise each fitted garment in WebGPU without mapping a simulation buffer.
// Save contact sheets via HEATH_SHOTS. Render a pose from two axes.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {soloCast as cast} from './heath-presets.mjs'
import {looks,dailyLooks} from './heath-wardrobe.mjs'
const heads=process.argv.includes('--heads')
const remote=process.argv.includes('--remote')
const out=process.env.HEATH_SHOTS
if(out)mkdirSync(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try{
  const base='docs/studies/picture-house/'
  const root=remote?'https://danbri.github.io/glitchcan-minigam/lucidleangoose/'+base:'https://heath.test/'
  const p=await browser.newPage({viewport:heads?{width:564,height:485}:{width:446,height:630}})
  if(!remote)await p.route(root+'**',r=>{
    const name=new URL(r.request().url()).pathname.slice(1)
    if(!['reflex.html','reflex.js','heath-body.bin','heath-envelope.bin','heath-human-F.bin','heath-human-M.bin'].includes(name))return r.fulfill({status:404})
    return r.fulfill({path:base+name})
  })
  const errors=[]
  p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,450));errors.push(m.text())}})
  await p.addInitScript(()=>{
    let frame,queue,ms=1000
    const orig=GPUQueue.prototype.submit
    GPUQueue.prototype.submit=function(c){queue=this;return orig.call(this,c)}
    if(!location.search.includes("solver=avbd"))GPUBuffer.prototype.mapAsync=()=>{throw Error('Unexpected CPU feedback')}
    window.requestAnimationFrame=f=>{frame=f;return 1}
    window.paint=async(dt,save)=>{
      if(balance.dataset.failed)throw Error(document.getElementById('status').textContent)
      if(!frame)return false
      queue=null
      frame(ms+=dt)
      if(!queue)return false
      const result=save?balance.toDataURL('image/jpeg',.94):true
      await queue.onSubmittedWorkDone()
      return result
    }
  })
  const selected=process.env.LOOKS?process.env.LOOKS.split(','):looks
  // Specialist links retain access to old looks. Normal entry shows only everyday clothes.
  const first=selected.find(id=>!dailyLooks.includes(id))||selected[0]
  const menu=dailyLooks.includes(first)?dailyLooks:looks
  const paint=async(dt,id)=>{
    let image
    for(let i=0;i<500;i++){
      image=await p.evaluate(([dt,save])=>paint(dt,save),[dt,!!id])
      if(image)break
      await p.waitForTimeout(50)
    }
    assert.ok(image,'No frame for '+id)
    if(out&&id)writeFileSync(out+'/'+id+'.jpg',Buffer.from(image.split(',')[1],'base64'))
  }
  const ana=process.argv.includes('--ana')
  if(process.argv.includes('--bindings')){
    await p.goto(root+'reflex.html?solver=avbd&person=ana&model=sdf&v=heath-ensemble-2')
    await paint(0)
    assert.equal(await p.getAttribute('#balance','data-mode'),'2')
    for(let i=0;i<28;i++)await paint(75)
    await paint(80,'sdf-rest')
    const trunk=async()=>Number(await p.getAttribute('#balance','data-trunk'))
    const rest=await trunk()
    await p.evaluate(()=>document.getElementById('tennis').click())
    for(let i=0;i<7;i++)await paint(75)
    await paint(75,'sdf-push')
    const angle=await trunk()
    assert.ok(angle>rest+.015)
    await p.evaluate(()=>document.getElementById('stop').click())
    for(const [value,name] of [['3','splats'],['5','street'],['7','titan'],['12','mesh'],['2','sdf']]){
      await p.evaluate(v=>{const el=document.getElementById('mode');el.value=v;el.onchange()},value)
      await paint(80,name)
      if(await p.getAttribute('#balance','data-mode')!==value)await paint(80,name)
      assert.equal(await p.getAttribute('#balance','data-mode'),value)
      assert.equal(await trunk(),angle)
      assert.equal(await p.getAttribute('#balance','data-person'),'ana')
      await p.mouse.move(225,230);await p.mouse.down();await p.mouse.move(330,230);await p.mouse.up()
      await paint(0,name+'-turned')
      await p.mouse.down();await p.mouse.move(225,230);await p.mouse.up()
      await paint(0)
    }
    console.log('All five views held pitch',angle,'rad from rest',rest)
  }else if(process.argv.includes('--matched')){
    for(const id of ['ana','mira2']){
      await p.goto(root+'reflex.html?person='+id+'&exercise=walk&outfit=linen')
      await paint(0)
      for(let i=0;i<8;i++)await paint(55)
      await paint(10,id+'-walk')
      await p.mouse.move(215,220);await p.mouse.down();await p.mouse.move(100,220);await p.mouse.up()
      await paint(0,id+'-side')
    }
  }else if(process.argv.includes('--standing')){
    for(const id of ['ana','mira2']){
      await p.goto(root+'reflex.html?solver=avbd&person='+id)
      await paint(0)
      assert.equal(await p.getAttribute('#balance','data-solver'),'avbd')
      for(let i=0;i<31;i++)await paint(65)
      await paint(65,id+'-rest')
      const state=async()=>p.evaluate(()=>[Number(balance.dataset.trunk),Number(balance.dataset.load),standState.innerText])
      const rest=await state()
      await p.evaluate(()=>document.getElementById('tennis').click())
      for(let i=0;i<9;i++)await paint(66)
      await paint(66,id+'-push')
      const push=await state()
      console.log(id,rest,push)
      assert.ok(push[0]>rest[0]+.014)
      await p.evaluate(()=>document.getElementById('standReset').click())
      await paint(25)
      await p.evaluate(()=>document.getElementById('volley').click())
      for(let i=0;i<7;i++)await paint(66)
      await paint(66,id+'-back')
    }
  }else if(ana||process.argv.includes('--mira2')){
    await p.goto(root+'reflex.html?person='+(ana?'ana':'mira2')+'&exercise=walk')
    await paint(0,'start')
    assert.equal(await p.getAttribute('#balance','data-person'),ana?'ana':'mira2')
    assert.equal(await p.getAttribute('#balance','data-garment'),ana?'flight':'terracotta')
    let angle=1.07
    for(const [id,exercise] of ana?[['flight','walk'],['linen','run']]:[['terracotta','walk'],['saffron','run']]){
      await p.selectOption('#exercise',exercise)
      await p.evaluate(id=>{
        const c=document.getElementById('outfit')
        c.value=id;c.dispatchEvent(new Event('change'))
      },id)
      for(const [i,a] of [1.07,.03,2.96,4.34].entries()){
        const x=215
        await p.mouse.move(x,220);await p.mouse.down();await p.mouse.move(x+Math.round((a-angle)/.009),220);await p.mouse.up()
        angle=a
        for(let j=0;j<5;j++)await paint(55)
        await paint(20,id+i)
        assert.equal(await p.getAttribute('#balance','data-garment'),id)
      }
    }
  }else if(heads){
    const ids=process.env.CAST?.split(',')??cast.map(p=>p.id)
    await p.goto(root+'reflex.html?person='+ids[0]+'&exercise=walk'+(process.env.MATCH?'&outfit=linen':''))
    await paint(0)
    await p.evaluate(()=>document.getElementById('stop').click())
    const choice=(id,v)=>p.evaluate(([id,v])=>{
      const c=document.getElementById(id);c.value=v;c.dispatchEvent(new Event('change'))
    },[id,v])
    await choice("region",'5')
    let angle=cast.find(p=>p.id===ids[0]).look?1.07:cast.find(p=>p.id===ids[0]).form==='F' ? .08 : Math.PI/2
    const move=async a=>{
      const x=260
      await p.mouse.move(x,220);await p.mouse.down();await p.mouse.move(x+Math.round((a-angle)/.009),220);await p.mouse.up()
      angle=a
    }
    await p.mouse.move(268,266)
    await p.mouse.wheel(0,-230)
    for(const [i,id] of ids.entries()){
      if(i){
        await choice('person',id)
        await p.waitForFunction(id=>balance.dataset.failed||balance.dataset.person===id,id,{polling:100,timeout:90000})
      }
      for(const [angle,label] of [[0,'side'],[.85,'oblique'],[1.55,'front']]){
        await move(angle)
        await paint(0,id+'-'+label)
      }
      console.log(id)
    }
  }else{
    for(const [form,exercise] of [['F','walk'],['M','run']]){
      const query=form==='F'?'outfit='+first+'&form=F':'demo=1&model=human&form=M&exercise=run&outfit='+first
      await p.goto(root+'reflex.html?'+query+'&v=wardrobe')
      await paint(0)
      assert.equal(await p.inputValue('#exercise'),exercise)
      assert.equal(await p.getAttribute('#balance','data-outfit'),first)
      assert.ok(await p.isVisible('#change'))
      assert.deepEqual(await p.locator('#outfit option').evaluateAll(items=>items.map(x=>x.value)),['',...menu])
      assert.equal(await p.inputValue('#mass'),'110')
      assert.equal(await p.inputValue('#power'),'20')
      for(let k=0;k<9;k++)await paint(70)
      await p.evaluate(()=>document.getElementById('stop').click())
      for(const [view,dx] of [['front',0],['side',206],['back',150]]){
        if(dx){
          await p.mouse.move(120,220);await p.mouse.down()
          await p.mouse.move(120+dx,216);await p.mouse.up()
        }
        for(const look of selected){
          await p.evaluate(([value,view])=>{
            const item=document.getElementById(view==='front'?'quickOutfit':'outfit')
            item.value=value
            item.dispatchEvent(new Event('change'))
          },[look,view])
          await paint(0,form+'-'+view+'-'+look)
          assert.equal(await p.inputValue('#quickOutfit'),look)
          assert.equal(await p.inputValue('#outfit'),look)
          assert.equal(await p.getAttribute('#balance','data-outfit'),look)
          assert.ok((await p.getAttribute('#lab','href')).endsWith('&outfit='+look))
          assert.equal(await p.textContent('#stop'),'Resume')
        }
        console.log(form,exercise,view,'passed',selected.length,'outfits')
      }
      await p.evaluate(()=>document.getElementById('volley').click())
      for(let k=0;k<8;k++)await paint(70)
      assert.equal(await p.getAttribute('#balance','data-failed'),null)
    }
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
