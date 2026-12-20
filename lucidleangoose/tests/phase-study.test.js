import test from 'node:test'
import assert from 'node:assert/strict'
import { phasePair, fields } from '../scripts/phase-study.mjs'

test('a half cycle changes the loaded leg before the turn while keeping the crossing player on the original line', () => {
  const poses=[[],[]]
  const initial=[]
  const [approach,appear]=phasePair(90,99,0,1,1,{
    capture:(offset,entry)=>entry==='appear'?(f,p,player)=>{
      poses[2*offset].push([player?.x,player?.z,p.x,p.z])
    }:undefined,
    before(offset,p){
      // The first step takes place at half a second. The settled walk is
      // observed at the end of frame 269, before the new steer packet.
      const {sim,body}=p.nearBody
      const load=side=>sim.limb(side).force[1]/(body.trunk.mass*9.81)
      initial.push([load('hindL'),load('hindR'),p.body.phase0,p.phase])
    }
  })
  assert.equal(initial.length,2)
  assert.equal(initial[0][2],initial[1][2])
  assert.ok(Math.abs(initial[1][3]-initial[0][3]-.5)<1e-10)
  assert.ok(initial[0][0]>.8 && initial[0][1]<.02)
  assert.ok(initial[1][0]<.02 && initial[1][1]>.8)
  assert.equal(poses[0].length,270)
  for(const [i,[x,z]] of poses[0].entries()){
    assert.equal(x,poses[1][i][0])
    assert.equal(z,poses[1][i][1])
  }
  assert.ok(poses[0][10][2]<0,'positive side begins towards negative world X')
  const mark=poses[0][90]
  assert.ok(mark[0]<mark[2] && poses[0][91][0]>mark[0])
  const gap=1000*Math.hypot(mark[2]-poses[1][90][2],mark[3]-poses[1][90][3])
  assert.ok(gap>0 && Math.abs(appear[7]-gap)<=.05)
  assert.ok(appear[8]>=appear[7])
  for(const row of [appear,approach]) {
    assert.equal(row[5].length,fields.length)
    assert.equal(row[5][3],'L')
    assert.equal(row[6][3],'R')
    assert.equal(row[5][13]+row[6][13],0)
  }
})

test('a parcel carrier starts both westbound crossings with the same measured support', () => {
  const [approach,appear]=phasePair(60,165,1,-1,-1)
  for(const i of [5,6]) {
    assert.deepEqual(approach[i].slice(0,4),appear[i].slice(0,4))
    assert.ok(Number.isFinite(approach[i][14]))
    assert.ok(approach[i][6]>240 && approach[i][6]<360)
  }
  assert.equal(approach[5][3],'R')
  assert.equal(approach[6][3],'L')
})
