import test from 'node:test'
import assert from 'node:assert/strict'
import {heading,strideWork,liftWindows,ballArrival} from '../scripts/heath-stride-work.mjs'
import {bodyHz} from '../src/engine/characters/avbd-body.js'

const person={id:'test',massKg:60}
function walk(){
  // Right accepts weight at tick 1, left releases at 11 and returns
  // at 41. Left's first stance and the last right stance are partial.
  return Array.from({length:91},(_,tick)=>{
    const legs=[tick>=1&&tick<51||tick>=81,tick<11||tick>=41&&tick<90].map(on=>({
      total:on?400:0,moment:0,ankle:0,fx:0}))
    if(tick===1){
      legs[0].fx=-30
      legs[1].fx=90
    }
    if(tick===11)legs[0].fx=-60
    if(tick===15)legs[0].moment=12
    if(tick>=15)legs[0].ankle=30
    return {tick,legs,cx:tick/bodyHz,vx:tick>=1&&tick<11?1+1/bodyHz:1}
  })
}

test('forward work uses midpoint velocity and separates ankle rotation and simultaneous forces',()=>{
  const lines=strideWork(walk(),person,'known')
  assert.equal(lines.length,1)
  const cells=lines[0].split(',')
  const row=Object.fromEntries(heading.split(',').map((label,i)=>[label,cells[i]]))
  assert.equal(row.foot,'R')
  assert.equal(+row.touchdown_tick,1)
  assert.equal(+row.other_touchdown_tick,41)
  assert.equal(+row.double_s,+((10/bodyHz).toFixed(6)))
  assert.equal(+row.single_s,+((30/bodyHz).toFixed(6)))
  const mid=1+.5/bodyHz
  assert.ok(Math.abs(+row.lead_double_J+mid*30/bodyHz)<1e-6)
  assert.ok(Math.abs(+row.trail_double_J-mid*90/bodyHz)<1e-6)
  assert.ok(Math.abs(+row.lead_single_J+mid*60/bodyHz)<1e-6)
  assert.ok(Math.abs(+row.lead_ankle_J-2*Math.PI)<1e-6)
  assert.equal(+row.delta_forward_KE_J,0)
  assert.equal(Math.abs(+row.work_residual_J),0)
})

test('a gap between contacts is not counted as single support',()=>{
  const samples=walk()
  for(let k=35;k<52;k++)samples[k].legs[0].total=0
  assert.throws(()=>strideWork(samples,person,'gap'),/support interrupted/)
})

test('lift windows use both feet, ignore startup and catch a delayed drop',()=>{
  const samples=Array.from({length:30},(_,tick)=>({
    tick,phase:tick<7||tick>=10&&tick<17?2:3,count:+(tick>10),
    legs:[{total:tick===20?0:4.905},{total:4.905}]
  }))
  assert.deepEqual(liftWindows(samples,1),[
    {tick:17,before:1,during:1,after:1,min:.5,max:1,jump:.5}
  ])
})

test('ball approach uses pre-contact speed and preserves signed timing of braking',()=>{
  const a=Array.from({length:11},(_,tick)=>({legs:[{},{
    foot:tick<4?-4:tick===4?-2:0,
    ball:tick<5?10:11,
    fx:tick===3?-24:tick===4?-12:tick===9?-300:5
  }]}))
  const interval={side:1,start:1,end:11}
  assert.deepEqual(ballArrival(a,interval),[1,'L',-4,4,240,240,-2,24,24/bodyHz+12/bodyHz])
  a[5].legs[1].foot=-1
  assert.equal(ballArrival(a,interval)[5],120)
  assert.equal(ballArrival(a,{...interval,start:4}),null)
  assert.equal(ballArrival(a,{...interval,end:5}),null)
})
