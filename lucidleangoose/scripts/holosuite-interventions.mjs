import assert from 'node:assert/strict'
import { existsSync,readFileSync } from 'node:fs'
import { resolve,sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
const root=resolve(process.argv[2]??'../ana-preview/holosuite')
const {latest,rounds}=JSON.parse(readFileSync(root+'/weights/index.json'))
const viewOnly=process.argv.includes('--view')
const requested=process.argv[3]==='--view'?null:process.argv[3]
const round=Number(requested??latest)
assert.ok(rounds[round],'Choose a published round')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage({viewport:{width:390,height:674},hasTouch:true,reducedMotion:'reduce'})
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,500))})
  page.on('pageerror',e=>console.error(e.message))
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),p=resolve(root,decodeURIComponent(u.pathname.slice(1)))
    if(u.origin==='https://suite.test'&&p.startsWith(root+sep)&&existsSync(p))return r.fulfill({path:p})
    return r.abort()
  })
  const entry=existsSync(root+'/holosuite.html')?'holosuite.html':'index.html'
  const pin=requested?'&ppo='+round:''
  await page.goto('https://suite.test/'+entry+'?lab=1&levels=1&paused=1'+pin)
  await page.waitForSelector('#stage[data-layer="Tets"]',{timeout:240000})
  const call=(key,args)=>page.evaluate(async([key,args])=>{
    const reply=await window.holosuite.call('holosuite_'+key,args)
    if(reply.isError)throw Error(reply.content[0].text)
    return reply.structuredContent
  },[key,args])
  const step=ticks=>call('trial',{action:'step',ticks})
  const rewind=tick=>call('rewind',{tick})
  const edit=input=>call('edit',input)
  const push=()=>call('push',{direction:'back',newtonSeconds:5})
  const muscles=()=>call('muscles',{limit:150})
  const branch=async label=>{
    await push()
    const frames=[]
    for(const ticks of [36,48,48]){
      const s=await step(ticks)
      const {muscles:m}=await muscles()
      const {nodes}=await call('neural',{bank:'excitation',limit:150})
      for(const {drive} of nodes){
        assert.ok(Math.abs(drive.bias+drive.self+drive.central+drive.feedback-drive.sum)<1e-5)
      }
      const {head,hips}=s.levels
      console.log(JSON.stringify({label,tick:s.tick,hip:hips.at[1],vx:s.velocityMS[0],pitch:head.pitch,
        roll:head.roll,knees:s.kneeFlexDeg,feet:s.support?.normalShare,
        silentTargets:nodes.filter(n=>n.drive.sum<=0).length,neck:nodes[35].drive,soleus:nodes[26].drive,
        right:[m[26],m[35]].map(x=>[x.excitation,x.activation,x.tension])}))
      frames.push({s,m})
    }
    return frames
  }
  console.log('Loaded',await page.evaluate(()=>window.holosuite.list()))
  const initial=await call('balance')
  assert.equal(initial.layer,'Tets')
  assert.equal(initial.activation,true)
  assert.equal(initial.activationVisible,false)
  const early=await step(12)
  assert.ok(early.activationVisible)
  assert.equal(early.ppo,round)
  if(process.env.RECIPE){
    const {labRecipe}=await import('./ana-feedback-lab.mjs')
    const recipe=labRecipe(process.env.RECIPE,pathToFileURL(root+sep),true,true)
    assert.equal(recipe.round,round)
    await edit(recipe.input)
    const {isolated,changes,clamps}=await call('neural',{})
    assert.deepEqual(isolated,recipe.input.isolate.map(x=>x.id))
    assert.equal(changes.length,recipe.input.parameters.length)
    assert.deepEqual(clamps,[])
    const elbows=[]
    for(const cue of ['quiet','guard','reach']){
      await call('trial',{action:'restart',strengthPercent:100,limp:false,cues:cue==='quiet'?{}:{[cue]:1}})
      for(let i=1;i<=7;i++){
        const s=await step(48)
        assert.equal(s.tick,i*48)
        assert.ok(s.modified&&s.activationVisible)
        const joints=await call('joints',{match:'elbow'})
        const angles=joints.joints.map(j=>j.angleDeg)
        if(i===1)elbows.push(angles)
        console.log(JSON.stringify({cue,tick:s.tick,angles,head:s.levels.head,hips:s.levels.hips,
          support:s.support,velocity:s.velocityMS}))
        if(process.env.CAPTURE&&(i===2||i===7)){
          const file=page.waitForEvent('download',{timeout:120000})
          await page.evaluate(()=>document.querySelector('[data-action="capture"]').click())
          await (await file).saveAs(process.env.CAPTURE+'-'+cue+'-'+s.tick+'.png')
        }
      }
    }
    for(const i of [0,1]){
      assert.ok(elbows[1][i]>elbows[0][i]+10)
      assert.ok(elbows[2][i]<elbows[0][i]-10)
    }
    if(process.argv.includes('--switch')){
      // Match the entire history through 800 ms. Compare the reversal to
      // continuing that same cue on the same body with no reset at the swap.
      for(const first of ['guard','reach']){
        const other=first==='guard'?'reach':'guard'
        let prefix,control
        for(const next of [first,other]){
          await call('trial',{action:'restart',strengthPercent:100,limp:false,cues:{}})
          await step(48)
          await step(48)
          await call('trial',{action:'step',ticks:48,cues:{[first]:1}})
          const before=await step(48)
          assert.equal(before.tick,192)
          if(prefix)assert.deepEqual(before,prefix)
          prefix=before
          const samples=[]
          for(let i=1;i<=6;i++){
            const s=await call('trial',{action:'step',ticks:24,cues:{[next]:1}})
            assert.equal(s.tick,192+24*i)
            assert.equal(s.cues[next],1)
            const {joints}=await call('joints',{match:'elbow'})
            const angles=joints.map(j=>j.angleDeg)
            samples.push(angles)
            console.log(JSON.stringify({first,next,tick:s.tick,angles,support:s.support,
              velocity:s.velocityMS,head:s.levels.head}))
          }
          if(control){
            const sign=next==='guard'?1:-1
            for(const i of [0,1])assert.ok(sign*(samples[3][i]-control[3][i])>10)
          }
          control=samples
        }
      }
    }
    await edit({reset:true})
    await call('trial',{action:'restart',cues:{}})
    assert.deepEqual(await step(12),early)
    console.log('Verified matched intent changes and full reset at PPO',round)
  }else if(viewOnly){
    const capture=async label=>{
      if(process.env.CAPTURE)await page.screenshot({path:process.env.CAPTURE+'-'+label+'.png'})
    }
    const pause=options=>call('trial',{action:'pause',...options})
    const before=await muscles()
    await capture('on')
    const off=await pause({activation:false})
    assert.equal(off.activationVisible,false)
    assert.equal(new URL(page.url()).searchParams.get('activation'),'0')
    await capture('off')
    assert.equal((await pause({layer:'Bones'})).layer,'Bones')
    const back=await pause({layer:'Tets',activation:true})
    assert.deepEqual(back,early)
    assert.deepEqual(await muscles(),before)
    console.log('Verified mobile Tets, activation toggle and same-tick layer switching for PPO',round)
  }else{
    const [base]=await branch('natural')
    await rewind(27) // inside the pulse and a previous multi-tick submission
    assert.deepEqual(await step(21),base.s)
    assert.deepEqual((await muscles()).muscles,base.m)
    const neck=[35,71],calves=[24,25,26,60,61,62]
    const pins=bank=>[...neck,...calves].map(id=>({bank,id,value:neck.includes(id)?.14:.22}))
    for(const bank of ['excitation','activation']){
      assert.deepEqual(await rewind(12),early)
      await edit({clamps:pins(bank)})
      const [first]=await branch(bank)
      assert.equal(first.m[35][bank],.14)
      assert.equal(first.m[26][bank],.22)
      assert.deepEqual(await rewind(48),first.s)
      assert.equal((await muscles()).muscles[35][bank],.14)
    }
    assert.deepEqual(await rewind(12),early)
    const parameters=neck.map(id=>({target:'muscle',id,field:'bias'}))
    console.log('bias',await call('neural',{parameters}))
    await edit({parameters:parameters.map(p=>({...p,value:.14}))})
    await branch('neck-bias')
    await edit({clamps:[{bank:'sensor',id:0,value:-.5},{bank:'central',id:8,value:.75}]})
    await step(1)
    for(const [bank,offset,value] of [['sensor',0,-.5],['central',8,.75]]){
      const {nodes}=await call('neural',{bank,offset,limit:1})
      assert.equal(nodes[0].value,value)
    }
    await edit({reset:true})
    assert.equal((await call('neural')).modified,false)
    assert.equal((await rewind(0)).tick,0)
    assert.deepEqual(await step(12),early)
    await call('trial',{action:'play'})
    const editFrame=await edit({clamps:[{bank:'excitation',id:26,value:.18}]})
    assert.equal(editFrame.running,true)
    const paused=await call('trial',{action:'pause'})
    assert.ok(paused.tick>=editFrame.effectiveTick)
    assert.equal((await muscles()).muscles[26].excitation,.18)
    await edit({releaseAll:true})
    assert.equal((await call('neural')).modified,false)
    console.log('Verified matched rewind, edited weights, four clamp banks and reset for PPO',round)
  }
}finally{await browser.close()}
