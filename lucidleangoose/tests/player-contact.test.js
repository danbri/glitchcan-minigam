// Exercise the mount boundaries, including the conversion to data metres.
// node --test tests/player-contact.test.js
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { Crowd } from '../src/engine/characters/crowd.js'
import { createPlayerContact } from '../src/engine/characters/motion-sample.js'
import { mountLanternMarket } from '../src/worlds/lantern-market.js'
import { mountStreetCrowd } from '../src/worlds/street-crowd.js'

const close = (a,b) => assert.ok(Math.abs(a-b)<1e-9, a+' vs '+b)
test('a continuous crossing keeps its speed at each display rate, in either direction', ()=>{
  for (const hz of [6,30,60,72,90]) for (const direction of [-1,1]) {
    const contact = createPlayerContact()
    const eye = [10,1.7,0]
    const speed = direction * 1.65
    for (let i=0;i<=hz;i++) {
      eye[0] = 10 + speed * i/hz
      const sample = contact(eye,1.7,1/hz)
      close(sample.vx,i ? speed : 0)
      close(sample.vz,0)
    }
    assert.equal(contact(eye,2.4,1/hz),null)
  }
})

const fixture = (t,market) => {
  const camera = new PerspectiveCamera()
  const old = globalThis.player
  const update = [], cleanup = []
  t.after(()=>{
    if (old === undefined) delete globalThis.player
    else globalThis.player = old
    cleanup.forEach(f=>f())
  })
  const scale = market ? .1 : .25
  const world = { revision:0, add: (_,o)=>o, animate:f=>update.push(f), cleanup:f=>cleanup.push(f) }
  const options = { count:1, hour:13, rate:1, lod:{} }
  if (market) mountLanternMarket(world,options,{ground:2,scale})
  else {
    world.mirror = { toData(v) { v.x = -v.x } }
    mountStreetCrowd(world,{options,scale,groundAt:()=>2,points:[[0,0],[100,0],[100,100],[0,100]]})
  }
  let person
  world.characterSystem.system.update = (_,input)=>{ person = input.personBody }
  world.characterSystem.bodies.update = ()=>{}
  return (x,y,z,dt=1/90)=>{
    globalThis.player = { camera:x == null ? null : camera }
    camera.position.set(market ? x*scale : -x*scale,(y+2)*scale,z*scale)
    update.forEach(f=>f(0,dt))
    return person
  }
}

for (const market of [false,true]) {
  const scene = market ? 'lantern market' : 'mirrored street'
  test(scene+' separates an overlap on entry without a camera flight impulse', t=>{
    const sample = fixture(t,market)
    assert.equal(sample(-4,9,0),null)
    const person = sample(0,1.65,0)
    const walker = { active:true, x:.35, z:0, r:.25, vx:0, vz:0, mass:70 }
    const crowd = new Crowd()
    const events = crowd.solve([walker],person,2)
    close(walker.x,.55)
    assert.equal(events.length,0,'spurious closing speed '+person.vx+' m/s')
    close(person.vx,0)
    const next = sample(.02,1.65,-.01)
    close(next.vx,1.8)
    close(next.vz,-.9)
    close(next.x,.02)
    close(next.z,-.01)
    assert.equal(next,person)
    const second = { ...walker, x:.37, z:-.01, touchingPerson:false }
    close(crowd.solve([second],next,2)[0].speed,1.8)
  })
  test(scene+' starts afresh after a view jump, a missing camera or a paused update', t=>{
    const sample = fixture(t,market)
    close(sample(0,1.5,0).vx,0)
    close(sample(5,1.5,0).vx,0)
    close(sample(5.01,1.5,0).vx,.9)
    assert.equal(sample(null,0,0),null)
    close(sample(5.03,1.5,0).vx,0)
    close(sample(5.06,1.5,0,0).vx,0)
    close(sample(5.07,1.5,0).vx,.9)
    assert.equal(sample(5.08,2.5,0),null)
    close(sample(5.09,1.5,0).vx,0)
  })
}
