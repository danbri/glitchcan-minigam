import test from 'node:test'
import assert from 'node:assert/strict'
import '../scripts/garments/figure-node.mjs'
import { massMotion, momentum } from '../src/engine/ana/studio-motor.js'
import { readAna } from '../src/engine/ana/anatomy.js'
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
  const a = new Float32Array(w.memory.buffer,p,5632)
  const axes = new Set()
  for (let i=0;i<140;i++) {
    const j = 1264+20*i
    assert.ok(a[j+1]>0)
    for (let k=0;k<a[j+2];k++) if (Math.abs(a[j+5+2*k])>1e-6) axes.add(a[j+4+2*k])
  }
  assert.equal(axes.size,71)
  const out = new Float32Array(w.memory.buffer,w.gpu_output(),140)
  out.fill(0)
  out[139]=1.01
  assert.equal(w.gpu_commit(),-1)
  out[139]=.55
  out[0]=.35
  assert.equal(w.gpu_commit(),0)
  assert.equal(w.ana_tick(1),0)
  const state = hand.read(w.ana_tick(0))
  const links = hand.links(state)
  const info = readAna({ real:true, links, network:hand.network(state), massMotion:massMotion(w), momentum:momentum(w),
    handAnatomy:point => hand.inspect(state,point) }, (i,v) => v.map((x,j) => x+links[12*i+j]))
  assert.equal(info.muscles.length,140)
  assert.ok(info.muscles[0].force>0 && info.muscles[139].force>0)
  assert.equal(info.massMotion.length,49)
  assert.equal(new Set(info.bones.flatMap(b=>b.links)).size,49)
  assert.ok(Math.abs(info.bones.reduce((m,b)=>m+b.mass,0)-77)<1e-8)
  assert.ok(Math.abs(info.momentum.mass-77)<1e-8)
  assert.ok(info.massMotion.every(r=>r.mass>0 && r.worldVelocity.every(Number.isFinite) && r.bodyVelocity.every(Number.isFinite)))
  assert.ok(info.massMotion[12].mass-info.massMotion[15].mass>2.999)
  assert.ok(Math.abs(info.massMotion.reduce((e,r)=>e+r.linearEnergy+r.rotationalEnergy,0)-info.momentum.kineticEnergy)<1e-9)
})

test('registering the anatomy provider before the first frame does not read mass data', async () => {
  const { anaAnatomy } = await import('../src/engine/ana/anatomy.js')
  const world = {}
  const provider = anaAnatomy(world, {})
  assert.equal(world.anatomy.get('ana'), provider)
})
