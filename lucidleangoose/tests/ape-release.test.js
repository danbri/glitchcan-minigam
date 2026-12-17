import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { policies, cases, checkRelease } from '../scripts/ape-release.mjs'
import { encode } from '../scripts/ape-handover.mjs'
import { diagnose } from '../scripts/ape-triangle.mjs'
import { aims } from '../scripts/ape-grip.mjs'
import { shifts, shiftTrial } from '../scripts/ape-shift.mjs'

const read = name => JSON.parse(readFileSync(new URL('../docs/studies/05-figures/ape-'+name+'.json',import.meta.url)))
const rows = read('release')
const batch = id => rows.filter(r => r.id===id)
const key = r => [r.top,r.phase,r.hz,r.side].join('/')
const planned = batch('planned')

test('each support policy replays the same 168 approaches including the published 120 stops', () => {
  const original = read('handover').filter(r=>r.id==='both')
  assert.equal(original.length,120)
  assert.equal(rows.length,672)
  assert.equal(new Set(cases().map(key)).size,168)
  for (const [i,r] of original.entries()) {
    const s=planned[i]
    assert.equal(key(s),key(r))
    for (const k of ['actualPhase','ready','low','go','free','doubleLoss','bad','held','limited','peakPad','ok'])
      assert.deepEqual(s[k],r[k],key(r)+' '+k)
  }
  const scores={planned:[67,44,46],measured:[68,41,42],both:[71,44,46],commit:[71,44,46]}
  for (const id of Object.keys(policies)) {
    const b=batch(id)
    assert.deepEqual(b.map(key),cases().map(key))
    assert.deepEqual(b.map(r=>r.actualPhase),planned.map(r=>r.actualPhase))
    assert.deepEqual([b.slice(0,72),b.slice(72,120),b.slice(120)].map(s=>s.filter(r=>r.ok).length),scores[id])
    for (const r of b) {
      assert.equal(r.ok,r.ready && !r.low && r.pass)
      assert.equal(r.bad[0],r.missing+r.recontact+r.outside)
      assert.equal(r.doubleLoss,r.gaps.reduce((s,[x,y])=>s+y-x,0))
      assert.ok(r.held && !r.limited && !r.release.timeout)
      if (r.release.candidate) {
        if (id!=='measured')assert.ok(r.release.planned>=.04)
        if (id!=='planned')assert.ok(r.release.measured>=.04)
      }
    }
  }
  const both=batch('both')
  assert.ok(both.every((r,i)=>!planned[i].ok || r.ok))
  assert.equal(both.filter(r=>r.free<r.go).length,167)
  assert.equal(both.filter(r=>!r.release.candidate).length,116)
  assert.equal(both.filter(r=>r.doubleLoss>0).length,6)
  assert.ok(both.every(r=>r.withdrawals===0))
  assert.deepEqual(batch('commit').map(r=>({...r,id:'both'})),both)
})

test('both replay windows follow individual contact ticks, hands and reach commands', () => {
  const traces=rows.filter(r=>r.trace)
  assert.equal(traces.length,12)
  for (const r of traces) {
    const {ticks,late}=r.trace
    assert.equal(ticks.length,361)
    assert.equal(late.length,361)
    assert.equal(ticks.findIndex(t=>!t[1]),r.lost)
    assert.equal(ticks.findIndex(t=>!t[2]),r.free)
    assert.equal(ticks.findIndex(t=>t[0]),r.go)
    for (const [frames,offset] of [[ticks,0],[late,1620]]) for(const [i,t] of frames.entries()) {
      assert.equal(t.length,14)
      assert.equal(t[4]!==null,t[13]===7)
      const neither=!t[2] && !(t[13] & (r.side>0?4:2))
      assert.equal(neither,r.gaps.some(([start,end])=>start<=offset+i && offset+i<end))
    }
  }
  const fast=traces.find(r=>r.top===2 && r.id==='both')
  assert.deepEqual([fast.free,fast.lost,fast.go],[164,224,230])
  assert.deepEqual(fast.trace.ticks[164].slice(0,4),[0,1,0,0])
  assert.deepEqual(fast.gaps,[[1764,1924]])
  assert.deepEqual(JSON.parse(encode(checkRelease('both',fast))),fast)
})

test('the remaining 60 Hz left hold has three loaded pads but a short negative margin', () => {
  const r=batch('both').find(r=>r.bad[1])
  assert.equal(key(r),'1.3/0.5625/60/1')
  const d=diagnose('both',r,{...aims.track,...policies.both})
  assert.equal(d.outside,241)
  assert.equal(d.missing+d.recontact,0)
  assert.equal(Math.round(d.range[0]*10000),-24)
})

test('the posture comparison changes timing only after the initial reach', () => {
  const data=read('shift')
  assert.deepEqual(data.shifts,shifts)
  assert.equal(data.results.length,182)
  const control=batch('both')
  for (const timing of Object.keys(shifts)) {
    const trials=data.results.filter(r=>r.timing===timing)
    const reference=control.filter(r=>!r.ok || timing==='long')
    assert.deepEqual(trials.map(key),reference.map(key))
    for(const [i,r] of trials.entries()){
      for(const k of ['go','free','actualPhase']) assert.equal(r[k],reference[i][k])
      if(r.late)assert.equal(r.late.length,361)
    }
  }
  const fast=control.find(r=>r.top===2 && r.trace)
  const long=data.results.filter(r=>r.timing==='long')
  assert.equal(long.filter(r=>r.ok).length,163)
  assert.equal(long.filter((r,i)=>r.ok && !control[i].ok).length,4)
  assert.deepEqual(long.filter((r,i)=>!r.ok && control[i].ok).map(key),
    ['1.55/0.8125/60/-1','1.55/0.8125/90/-1'])
  assert.ok(long.every(r=>r.held && !r.limited))
  const replay=data.results.find(r=>r.timing==='long' && key(r)===key(fast))
  assert.deepEqual(JSON.parse(encode(shiftTrial('long',fast))),replay)
  assert.equal(fast.trace.late[144][13],5)
  assert.equal(replay.late[144][13],7)
  assert.ok(replay.ok && !fast.ok)
})
