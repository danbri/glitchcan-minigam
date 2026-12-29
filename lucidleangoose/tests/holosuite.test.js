import test from 'node:test'
import assert from 'node:assert/strict'
import { capacity, clearRoom, roomState, spawn } from '../src/holosuite/room.js'
import { cameraView, layers } from '../src/holosuite/view.js'
import { LAYERS } from '../src/engine/person-layers.js'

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
