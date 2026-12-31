import test from 'node:test'
import assert from 'node:assert/strict'
import '../scripts/garments/figure-node.mjs'
import { massMotion, momentum } from '../src/engine/ana/studio-motor.js'
import { readAna } from '../src/engine/ana/anatomy.js'
import cervical from '../src/engine/characters/muscle-body/cervical.json' with {type:'json'}
import handTable from '../src/engine/ana/hand-table.json' with {type:'json'}
import { grasp } from '../src/engine/ana/grasp.js'
const { controller } = await import('../src/engine/ana/controller.js')

test('a weighted articulated actor has one mass budget and all joint axes have leverage', async () => {
  const w = await controller()
  w.ana_who(0)
  w.ana_body(2)
  assert.equal(w.gpu_stand(1,3,0),1)
  assert.equal(w.ana_tick(1),0)
  const hand = grasp(w,512,w.ana_rest)
  const p = w.gpu_begin()
  const a = new Float32Array(w.memory.buffer,p,w.gpu_frame_words()).slice()
  const axes = new Set()
  for (let i=0;i<150;i++) {
    const j = 1112+5*i
    assert.ok(a[j+1]>0)
    for (let k=0;k<a[j+2];k++) if (Math.abs(a[a[j+3]+1+2*k])>1e-6) axes.add(a[a[j+3]+2*k])
  }
  assert.equal(axes.size,82)
  assert.deepEqual(hand.rest[16],cervical.pivot)
  const tilt=128+12*31
  for(const sign of [-1,1])
    assert.ok(Math.abs(a[tilt+(sign===1?3:2)]-sign*40*Math.PI/180*(1-.25*(a[tilt-24]/a[tilt-21])**2))<1e-5)
  const moment=(path,axis)=>{
    const base=1112+5*path
    for(let k=0;k<a[base+2];k++){
      const edge=a[base+3]+2*k
      if(a[edge]===axis) return a[edge+1]
    }
    return 0
  }
  for(const path of [34,35]){
    assert.ok(moment(path,31)>.01)
    assert.ok(Math.abs(moment(path,31)+moment(path+36,31))<1e-5)
    assert.ok(Math.abs(moment(path,29)-moment(path+36,29))<1e-5)
  }
  const out = new Float32Array(w.memory.buffer,w.gpu_output(),150)
  out.fill(0)
  out[141]=1.01
  assert.equal(w.gpu_commit(),-1)
  out[141]=.55
  out[0]=.35
  assert.equal(w.gpu_commit(),0)
  assert.equal(w.ana_tick(1),0)
  const state = hand.read(w.ana_tick(0))
  const replay=hand.sample(state.slice(),state,.5,0)
  const frames=hand.fingers(replay)
  for(const group of frames) {
    assert.equal(group.arch.length,2)
    for(const ray of group.arch) assert.ok(Math.abs(ray.determinant()-1)<1e-5)
  }
  for(const i of [23,26,40,43]) for(let k=0;k<3;k++){
    const j=512+12*i+k
    assert.ok(Math.abs(replay[j]-state[j])<1e-5)
  }
  const links = hand.links(state)
  const info = readAna({ real:true, links, network:hand.network(state), massMotion:massMotion(w), momentum:momentum(w),
    handAnatomy:point => hand.inspect(state,point) }, (i,v) => v.map((x,j) => x+links[12*i+j]))
  assert.equal(info.joints.filter(j=>j.name.includes('cupping')).length,4)
  assert.equal(info.muscles.filter(m=>m.joint.includes('cupping')).length,14)
  assert.equal(info.joints.length,82)
  assert.equal(new Set(info.joints.map(j=>j.id)).size,82)
  assert.equal(info.joints.find(j=>j.id==='hinge31').name,'Neck side bend right')
  assert.equal(info.muscles.length,150)
  const preview = readAna({ real:true, links, network:hand.network(state),
    handAnatomy:point => hand.inspect(state,point) }, (i,v) => v.map((x,j) => x+links[12*i+j]))
  for (const b of [1,56,57,58,59]) {
    const mass = preview.bones.find(bone=>bone.id==='link'+b).mass
    assert.ok(mass>0 && Math.abs(mass-info.massMotion[b].mass)<1e-6)
  }
  assert.equal(info.muscles.filter(m=>/upper trapezius|pectoralis minor/.test(m.name)).length,4)
  assert.equal(info.bones.filter(b=>b.name.includes('proximal carpal row')).length,2)
  assert.equal(info.joints.filter(j=>j.name.includes('carpal flexion')).length,4)
  for(const [a,b] of [[8,9],[52,53]]) {
    let crossing=0
    for(let i=72;i<150;i++) {
      assert.equal(moment(i,a),moment(i,b))
      if(moment(i,a)) crossing++
    }
    assert.ok(crossing>=16)
  }
  const thumb=info.muscles.filter(m=>m.name.includes('opponens pollicis'))
  assert.equal(thumb.length,2)
  for(const [side,m] of thumb.entries()){
    const axes=handTable.sides[side].joints.slice(19,21).map(([j])=>j)
    assert.equal(m.sites.length,2)
    assert.match(m.joint,/across the palm/)
    assert.match(m.joint,/away from the palm/)
    const span=handTable.pulls[22][3]
    const bones=handTable.sides[side].links
    for(const [end,b] of [bones[15][0],bones[12][0]].entries()){
      const [x,y,z]=end ? span.insertion : span.origin
      for(let k=0;k<3;k++){
        const o=12*b+3+3*k
        const expected=links[12*b+k]+links[o]*x+links[o+1]*y+links[o+2]*z*(side?-1:1)
        assert.ok(Math.abs(expected-m.sites[end][k])<1e-6)
      }
    }
    for(const axis of axes)assert.ok(moment(94+35*side,axis)>.003)
  }
  const odm=info.muscles.filter(m=>m.name.includes('opponens digiti minimi'))
  assert.equal(odm.length,2)
  for (const [side,m] of odm.entries()) {
    assert.equal(m.sites.length,2)
    assert.ok(m.sites.flat().every(Number.isFinite))
    assert.match(m.joint,/little metacarpal cupping/)
    assert.ok(moment(side ? 141 : 106, side ? 68 : 43)>.004)
    assert.equal(moment(side ? 141 : 106, side ? 43 : 68),0)
  }
  const biceps=info.muscles.filter(m=>m.name.includes('Biceps brachii'))
  assert.equal(biceps.length,4)
  for(const muscle of biceps){
    const i=Number(muscle.id.slice(4)), right=muscle.name.startsWith('Right')
    assert.match(muscle.joint,/forearm supination/)
    assert.ok(moment(i,right?6:16)>0)
    assert.ok(moment(i,right?7:51)<-.003)
    assert.equal(moment(i,right?51:7),0)
  }
  assert.ok(info.muscles[0].force>0 && info.muscles[141].force>0)
  for (let side=0;side<2;side++){
    const j=78+side, offset=142+4*side
    assert.ok(moment(offset,j)>0 && moment(offset+1,j)<0)
    assert.equal(moment(offset,79-side),0)
    assert.ok(moment(6+36*side,j)!==0 && moment(7+36*side,j)!==0)
    assert.equal(moment(0+36*side,j),0)
    const joint=info.joints.find(x=>x.id==='hinge'+j)
    assert.equal(info.muscles.filter(x=>x.joint.includes(joint.name)).length,4)
    assert.ok(moment(offset+2,j+2)>0 && moment(offset+3,j+2)<0)
    assert.equal(moment(offset,j+2),0)
    assert.equal(moment(offset+2,81-side),0)
    assert.equal(w.hand_parent(58+side),56+side)
    assert.equal(w.hand_parent(side?8:2),58+side)
    assert.equal(w.hand_parent(56+side),1)
  }
  assert.equal(info.massMotion.length,60)
  assert.equal(new Set(info.bones.flatMap(b=>b.links)).size,60)
  assert.ok(Math.abs(info.bones.reduce((m,b)=>m+b.mass,0)-77)<1e-8)
  assert.ok(Math.abs(info.momentum.mass-77)<1e-8)
  assert.ok(info.massMotion.every(r=>r.mass>0 && r.worldVelocity.every(Number.isFinite) && r.bodyVelocity.every(Number.isFinite)))
  assert.ok(info.massMotion[12].mass-info.massMotion[15].mass>2.999)
  assert.ok(Math.abs(info.massMotion.reduce((e,r)=>e+r.linearEnergy+r.rotationalEnergy,0)-info.momentum.kineticEnergy)<1e-9)
})

test('each WebGPU body exports its local finger pad depths with mirrored signs', async () => {
  const { digitBase } = await import('../src/engine/ana/hand-gpu.js')
  const w = await controller(), scales = new Set()
  for (let person = 0; person < 12; person++) {
    w.ana_who(person)
    w.ana_body(2)
    assert.equal(w.gpu_stand(1,0,0),1)
    const ptr = w.gpu_model()
    const m = new Float32Array(w.memory.buffer,ptr,w.gpu_model_words())
    const mm = m[digitBase]
    assert.ok(mm > .0005 && mm < .0015)
    scales.add(mm)
    assert.equal(m[digitBase+1],Math.fround(.65))
    assert.equal(m[digitBase+2],3.5)
    const depths = m.subarray(digitBase+3,digitBase+3+60)
    assert.equal(depths.filter(x=>x!==0).length,28)
    for (const [side,{links}] of handTable.sides.entries()) {
      for (const [i,[b]] of links.entries()) {
        const mm = i===12 || i===15 ? 0 : i%3===2 ? 1.85 : 1.35
        assert.ok(Math.abs(depths[b] - (side ? -mm : mm)) < 1e-6)
      }
    }
  }
  assert.ok(scales.size>1)
})

test('registering the anatomy provider before the first frame does not read mass data', async () => {
  const { anaAnatomy } = await import('../src/engine/ana/anatomy.js')
  const world = {}
  const provider = anaAnatomy(world, {})
  assert.equal(world.anatomy.get('ana'), provider)
})

test('each parallel chain owns its axes and every muscle is visited exactly once', async () => {
  const w = await controller()
  w.ana_body(2)
  for (let person=0; person<12; person++) {
    w.ana_who(person)
    assert.equal(w.gpu_stand(1,0,0),1)
    const ptr=w.gpu_begin()
    const frame=new Float32Array(w.memory.buffer,ptr,w.gpu_frame_words())
    const seen=new Set(), owner=new Map()
    for (let lane=0; lane<8; lane++) {
      let i=frame[80+lane]
      while (i<150) {
        assert.ok(!seen.has(i))
        seen.add(i)
        const j=1112+5*i, start=frame[j+3]
        for (let k=0;k<frame[j+2];k++) {
          const axis=frame[start+2*k]
          assert.equal(owner.get(axis) ?? lane,lane)
          owner.set(axis,lane)
        }
        const next=frame[j+4]
        assert.ok(next>i)
        i=next
      }
    }
    assert.equal(seen.size,150)
    assert.equal(owner.size,82)
    w.gpu_abort()
    assert.ok(w.gpu_supported())
    assert.equal(w.gpu_output(),0)
    assert.equal(w.motor_read(0,0),0)
  }
})

test('Relax all muscles leaves elastic joint properties intact across bodies', async () => {
  const {jointCount}=await import('../src/engine/ana/anatomy-gpu.js')
  const {stopCount}=await import('../src/engine/ana/contacts-gpu.js')
  assert.equal(stopCount,jointCount+4) // two scapular supporting planes per side
  const w=await controller()
  for(const body of [0,2,6]){
    w.ana_who(body);w.ana_body(2)
    assert.equal(w.gpu_stand(1,0,0),1)
    const model=()=>{
      const ptr=w.gpu_model()
      return new Float32Array(w.memory.buffer,ptr,w.gpu_model_words()).slice()
    }
    const m=model()
    for(let j=0;j<jointCount;j++){
      const band=m[8412+j]
      assert.ok(m[7920+6*j]>0 && m[7921+6*j]>0, 'damping and end stop on axis '+j)
      const rest=m[7924+6*j]
      assert.ok(band>0 && m[7923+6*j]>0)
      assert.ok(m[171+12*j]<rest && rest<m[172+12*j])
    }
    w.ana_limp(1)
    const ptr=w.gpu_mailbox()
    assert.equal(new Float32Array(w.memory.buffer,ptr,1)[0],0)
    assert.deepEqual(model(),m)
    w.ana_limp(0)
  }
})

test('the WebGPU model carries anterior and posterior hip guides from the authored routes',async()=>{
  const {tendonBase}=await import('../src/engine/ana/anatomy-gpu.js')
  const {articulatedPaths}=await import('../src/engine/characters/muscle-body/paths.js')
  const {person}=await import('../src/engine/characters/muscle-body/model.js')
  const paths=articulatedPaths(person()),w=await controller()
  w.ana_who(0)
  w.ana_body(2)
  assert.equal(w.gpu_stand(1,0,0),1)
  const ptr=w.gpu_model(),table=new Float32Array(w.memory.buffer,ptr,w.gpu_model_words())
  let guides=0
  for(const [i,path] of paths.entries())for(const [j,segment] of path.segments.entries()){
    if(!segment.hip)continue
    const at=tendonBase-32*(paths.length-i)+8+12*j
    assert.deepEqual([...table.slice(at+8,at+12)],[0,Math.fround(segment.hip.r),Math.fround(segment.hip.start),-4])
    guides++
  }
  assert.equal(guides,4)
})
