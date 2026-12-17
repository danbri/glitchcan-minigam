import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { handover, encode } from '../scripts/ape-handover.mjs'
import { diagnose, drawTriangle } from '../scripts/ape-triangle.mjs'
import { createApeStance } from '../src/worlds/crumb-ape-reach.js'

const read = name => JSON.parse(readFileSync(new URL('../docs/studies/05-figures/ape-' + name + '.json',import.meta.url)))
const rows = read('handover')
const key = r => [r.top, r.hz, r.phase, r.side].join('/')
const old = r => [1.3,1.5,1.7,1.9].includes(r.top)

test('takeover changes only the limb angle request, leaving support torque, velocity feedback and pose intact', () => {
  function request(aimWeight) {
    const {sim,wb} = createApeStance()
    wb.goals.reach.foreL={point:[.27,.8,.88],wait:0}
    let drive
    sim.step = (dt, options) => { drive=options.drive }
    const initial = sim.joints.map(j=>j.angle)
    wb.step(1/72,{aimWeight})
    assert.deepEqual(sim.joints.map(j=>j.angle),initial)
    return { drive, initial: Object.fromEntries(sim.joints.filter(j=>j.limb).map(j=>[j.name,j.angle])) }
  }
  const {drive,initial} = request()
  assert.deepEqual(request(1).drive,drive)
  const half=request(.5).drive
  assert.deepEqual(drive.pd,half.pd)
  assert.deepEqual(drive.torque,half.torque)
  assert.notDeepEqual(drive.angle,half.angle)
  for (const [n,x] of Object.entries(initial)) assert.ok(Math.abs(half.angle[n]-(x+drive.angle[n])/2)<1e-12)
  for(const bad of [-.1,1.1,NaN,'0.5']) assert.throws(()=>request(bad),RangeError)
})

test('the paired readings at all four original speeds retain the previous lift criteria', () => {
  const control=read('transfer')
  const original=rows.filter(r=>r.id==='original' && old(r))
  assert.deepEqual(original.map(key),control.map(key))
  for(const [i,r] of original.entries()){
    const c=control[i].start
    for(const k of ['low','held','ok','go','free','doubleLoss'])assert.equal(r[k],c[k])
    assert.equal(r.bad[0],c.bad)
  }
  assert.equal(rows.length,392)
  for(const r of rows){
    assert.equal(r.ok,r.pass && r.ready && !r.low)
    assert.equal(!!r.low,r.min<.02)
    assert.ok(r.held && !r.limited && r.peak < 500)
    assert.ok(r.max >= r.min && r.min >= 0)
  }
  const batch=(id,known)=>rows.filter(r=>r.id===id && old(r)===known)
  for (const known of [true,false]) {
    const a=batch('original',known), b=batch('both',known)
    const list=rs=>rs.map(r=>[key(r),r.actualPhase])
    assert.deepEqual(list(a),list(b))
    assert.equal(new Set(a.map(key)).size,known?72:48)
    assert.ok(b.every(r=>r.ready && !r.low))
    assert.equal(b.filter(r=>r.ok).length,known?67:44)
    assert.equal(b.filter((r,i)=>!r.ok && a[i].ok).length,known?4:3)
    if(known) for(const id of ['ease','still'])assert.deepEqual(list(batch(id,true)),list(a))
  }
  const zero=batch('zero',true)
  const selected=batch('both',true).filter(r=>r.top===1.5 && r.hz===72)
  assert.equal(zero.length,8)
  assert.deepEqual(zero.map(key),selected.map(key))
  assert.ok([...zero,...selected].every(r=>r.ok))
})

test('three loaded pads can still put the mass outside their triangle', () => {
  const failed=diagnose('both'), passed=diagnose('still')
  assert.equal(failed.start.tick,0)
  assert.deepEqual(failed.start.centre,failed.start.aim)
  assert.equal(Math.round(failed.start.planned*1000),41)
  assert.equal(Math.round(failed.start.measured*1000),-98)
  assert.deepEqual(failed.masks,{'hindL+hindR+foreR':2160})
  assert.equal(failed.outside,2160)
  assert.equal(failed.ok,false)
  assert.ok(passed.start.measured>0 && passed.ok && !passed.outside)
  const svg=readFileSync(new URL('../docs/studies/05-figures/triangle.svg',import.meta.url),'utf8')
  assert.equal(drawTriangle(failed)+'\n',svg)
})

test('the six 3D plates come from the recorded rig and the contact clock', () => {
  const records=rows.filter(r=>r.trace)
  assert.equal(records.length,2)
  for(const r of records){
    const {poses,force}=r.trace
    assert.equal(force.length,216)
    assert.deepEqual(poses.map(p=>p.tick),[0,71,180,2160,3960,4752])
    assert.deepEqual(poses.map(p=>p.parcel?.state),[undefined,undefined,'ready','held','held','landed'])
    for(const p of poses){
      assert.deepEqual(p.pads.map(v=>v.name),['hindL','foreL','hindR','foreR'])
      if(p.event==='stop')assert.deepEqual(p.pads.map(v=>Math.round(v.n)),force[p.tick])
      assert.equal(Object.keys(p.channels).length,308)
      assert.ok(Object.values(p.channels).flat().every(Number.isFinite))
    }
    assert.deepEqual(JSON.parse(encode(handover(r.id,r,true))),r)
  }
  assert.ok(records[0].trace.force[71].every(v=>v===0))
  assert.ok(records[1].trace.force[71].reduce((a,b)=>a+b)>2900)
})
