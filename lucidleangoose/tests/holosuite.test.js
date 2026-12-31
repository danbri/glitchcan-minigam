import test from 'node:test'
import assert from 'node:assert/strict'
import { groundStrip } from '../src/worlds/place-studio.js'
import { capacity, clearRoom, roomState, spawn } from '../src/holosuite/room.js'
import { cameraView, frameActor, initialLayer, initialActivation, initialGesture, layers, presetLevels, assemblies, views } from '../src/holosuite/view.js'
import { LAYERS, planOf, resolveFigure } from '../src/engine/person-layers.js'

test('gesture links restore the hand command only in the Hands exercise', () => {
  for (const [k,id] of ['rest','Fist','open','point'].entries()) {
    assert.equal(initialGesture('?move=hands&view=left&gesture='+id),String(k))
  }
  for (const q of ['?move=hands','?move=hands&gesture=foo','?move=star&gesture=fist','?gesture=open'])
    assert.equal(initialGesture(q),'0')
})

test('the room sends inverse masses and independent world positions to the GPU', () => {
  const room = roomState()
  spawn(room, 1, false, [1,0,2])
  spawn(room, 80, false)
  spawn(room, 5, true)
  assert.deepEqual(room.commands.map(c => c.data[7]), [1,1/80,0])
  const [a,b,c] = room.commands.map(c => c.data)
  assert.ok(Math.abs(Math.hypot(a[0]-1,a[2]-2)-1.18)<1e-8)
  assert.equal(c[1],c[3])
  assert.ok(b[1]>b[3])
  assert.equal(room.selected,2)
  assert.equal(roomState().objects.length,0)
})

test('sphere buffers are bounded and clearing cancels outstanding GPU commands', () => {
  const room = roomState()
  for(let i=0;i<capacity+2;i++) spawn(room,6,false)
  assert.equal(room.objects.length,capacity)
  assert.equal(room.commands.length,capacity)
  room.kick = [0,8,0,0]
  clearRoom(room)
  assert.equal(room.objects.length,0)
  assert.equal(room.commands.length,0)
  assert.equal(room.selected,-1)
  assert.equal(room.kick,null)
  spawn(room,2,false)
  assert.equal(room.commands[0].id,0)
})

test('whole-body presets use shared compositor IDs and individual sliders stay independent', () => {
  assert.equal(layers('Dressed'),null)
  for(const preset of ['Muscles','Fat','Bones','Organs']) {
    const p = layers(preset)
    assert.deepEqual(Object.keys(p), LAYERS.map(l => l.id))
    assert.equal(p.skin.show.clear,0)
    assert.equal(p.hair.show.clear,0)
    assert.equal(p.shirt.show.clear,0)
    assert.equal(p.bones.show.clear,1)
    assert.equal(p.muscles.show.clear, +['Muscles','Fat'].includes(preset))
    assert.equal(p.heart.show.clear, +(preset==='Organs'))
    assert.equal(p.fat.show.clear, +(preset==='Fat'))
  }
  const p = layers('Muscles',{bones:.34, hair:.22})
  assert.equal(p.bones.show.clear,.34)
  assert.equal(p.hair.show.clear,.22)
  assert.equal(p.fat.show.clear,0)
  assert.equal(layers('Muscles').bones.show.clear,1)
})

test('orbit and pan keep the camera orthonormal, including the top view', () => {
  const target = [3,.9,-5]
  const dot = (a,b) => a.reduce((v,x,i)=>v+x*b[i],0)
  for (const yaw of [0,-.57,Math.PI,4.1]) for (const pitch of [-.15,0,1.48]) {
    const {fw,rt,up,eye} = cameraView(target,yaw,pitch,4.7,.25)
    for (const a of [fw,rt,up]) assert.ok(Math.abs(dot(a,a)-1)<1e-10)
    for (const d of [dot(fw,rt),dot(rt,up),dot(up,fw)]) assert.ok(Math.abs(d)<1e-10)
    const offset = eye.map((x,i)=>x-target[i])
    assert.ok(Math.abs(dot(offset,fw)+4.7)<1e-10)
    assert.ok(Math.abs(dot(offset,rt)-.25)<1e-10)
  }
})

test('Holosuite opens on Tets with activation, preserving explicit presets and activation choices',()=>{
  for(const search of ['', '?lab=1', '?layer=unknown', '?stance=1', '?move=fall&lab=1']){
    assert.equal(initialLayer(search),'Tets')
    assert.equal(initialActivation(search),true)
  }
  assert.equal(initialLayer('?lab=1&layer=dressed'),'Dressed')
  assert.equal(initialActivation('?lab=1&layer=dressed'),false)
  assert.equal(initialActivation('?lab=1&layer=skin'),true)
  assert.equal(initialActivation('?layer=skin'),false)
  for(const layer of views){
    for(const activation of [0,1]){
      const q=new URLSearchParams({lab:'1',layer,activation})
      assert.equal(initialLayer(q),layer)
      assert.equal(initialActivation(q),!!activation)
    }
  }
})

test('Skin is a shareable whole-body view with the shared surface, hair and no wardrobe', () => {
  assert.equal(initialLayer('?layer=skin'),'Skin')
  const live=Object.fromEntries(LAYERS.map(({id})=>[id,'live']))
  const parts=layers('Skin')
  for(const {id,group} of LAYERS)assert.equal(parts[id].show.clear,+(group==='surface'),id)
  for(const tier of ['desktop','phone']) {
    const plan=planOf(resolveFigure('ana',parts,{live,tier}),{bones:true,muscles:true})
    assert.ok(plan.skin.top && plan.skin.legs && plan.skin.feet && plan.closedHands)
    assert.equal(plan.shade,'skin')
    assert.equal(plan.inside,false)
    assert.equal(plan.fat,null)
    assert.equal(plan.linen,null)
    for(const skin of [0,.33,1]) {
      const list=resolveFigure('ana',layers('Skin',{skin}),{live,tier})
      const p=planOf(list,{bones:true,muscles:true})
      assert.equal(p.on.skin,skin)
      assert.equal(p.on.hair,1)
      assert.equal(p.fat,null)
    }
  }
})

test('slider defaults match every Holosuite preset and can overlay skin on muscle', () => {
  for(const name of views) {
    assert.equal(initialLayer('?layer='+name.toLowerCase()),name)
    const levels=presetLevels(name)
    assert.equal(levels.skin,['Dressed','Skin'].includes(name)?100:0)
    assert.equal(levels.hair,levels.skin)
    const override=Object.fromEntries(Object.entries(levels).map(([id,v])=>[id,v/100]))
    if(name!=='Dressed')assert.deepEqual(layers(name,override),layers(name))
  }
  const deep=layers('Muscles',{sinew:0,joints:.25})
  assert.equal(deep.sinew.show.clear,0)
  assert.equal(deep.joints.show.clear,.25)
  assert.equal(deep.muscles.show.clear,1)
  assert.equal(deep.bones.show.clear,1)
  const mix=layers('Muscles',{skin:.4})
  assert.equal(mix.skin.show.clear,.4)
  assert.equal(mix.muscles.show.clear,1)
  assert.equal(mix.shirt.show.clear,0)
})

test('explosion uses the real anatomical layers and can isolate each family',()=>{
  const visible=name=>LAYERS.filter(l=>layers(name)[l.id].show.clear).map(l=>l.id)
  assert.deepEqual(visible('Skeleton'),['bones','joints'])
  assert.deepEqual(visible('Fibres'),['sinew','muscles'])
  assert.deepEqual(visible('Viscera'),LAYERS.filter(l=>l.group==='organs').map(l=>l.id))
  const families=Object.keys(assemblies).slice(1).flatMap(visible)
  assert.deepEqual(visible('Assembly').sort(),families.sort())
})

test('full body and paired hands keep extended fingers in frame across falls and phone rotations',()=>{
  const fingers=[19,22,25,28,31,36,39,42,45,48]
  for(const tilt of [0,.7,1.5]){
    const end=y=>[y*Math.sin(tilt),.12+(y+.75)*Math.cos(tilt),0]
    const point=i=>i===16?end(.65):i===12||i===15?end(-.75):
      fingers.includes(i)?[...end(.23).slice(0,2),i<33?.84:-.84]:end(0)
    const ana={state:{},point,pivot:()=>[0,.55,0]}
    for(const aspect of [.52,1,2])for(const yaw of [-1.5,0,.8])for(const view of ['body','hands']){
      const cam=frameActor(ana,view,aspect,yaw,.16,view==='body'?3.72:1.4,1,0,0)
      for(const i of view==='body'?[12,15,16,...fingers]:fingers){
        const v=point(i).map((x,k)=>x-cam.eye[k])
        const dot=a=>a.reduce((s,x,k)=>s+x*v[k],0)
        assert.ok(Math.abs(dot(cam.rt))<aspect*cam.f*dot(cam.fw))
        assert.ok(Math.abs(dot(cam.up))<cam.f*dot(cam.fw))
      }
    }
  }
})

test('the one-sided floor faces up so the hand orbits can inspect a pinned palm from below',()=>{
  for(const terrain of [null,[[0,0],[.16,.02],[.32,-.01]]]){
    const strip=groundStrip(terrain)
    for(let i=0;i+17<strip.length;i+=6){
      const [x,,z]=strip.subarray(i)
      const normalY=(strip[i+8]-z)*(strip[i+12]-x)-(strip[i+6]-x)*(strip[i+14]-z)
      assert.ok((i%12?-1:1)*normalY>=0)
    }
  }
  for(const view of ['right','left']){
    const ana={pivot:()=>[0,.04,0]}
    const cam=frameActor(ana,view,1,1,-.89,.47,1,0,0)
    assert.ok(cam.eye[1]<0)
    assert.ok(Math.abs(cam.eye[1]+.47*cam.fw[1]-.04)<1e-6)
  }
})
