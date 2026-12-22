import test from 'node:test'
import assert from 'node:assert/strict'
import {beatFloats,beatObservation,beatStart} from '../src/engine/characters/run-beat.js'
import {bodyHz} from '../src/engine/characters/avbd-body.js'

test('a tempo can be infeasible, while its pace request stays bounded',()=>{
  for(const bpm of [60,200,208,240,300]){
    const row=beatStart({bpm})
    assert.equal(row.length,beatFloats)
    assert.equal(row[1],bpm)
    assert.ok(row[0]>=Math.fround(2.4)&&row[0]<=Math.fround(2.9))
    assert.equal(beatObservation(row,false).lateMS,null)
  }
  assert.equal(beatStart({bpm:240})[0],Math.fround(2.9))
  for(const bpm of [null,-1,0,301,NaN,Infinity,'208'])assert.throws(()=>beatStart({bpm}),RangeError)
  assert.throws(()=>beatStart({bpm:208,mode:'force'}),RangeError)
})

test('a script sees signed phase error, including missed beats and lost support',()=>{
  const row=beatStart({bpm:208})
  row[4]=-1
  assert.equal(beatObservation(row,false).status,'listening')
  row[7]=1
  for(const [ticks,status] of [[-3,'early'],[-2,'on beat'],[0,'on beat'],[2,'on beat'],[43,'late']]){
    row[12]=ticks
    const observation=beatObservation(row,false)
    assert.equal(observation.foot,'L')
    assert.equal(observation.lateMS,ticks*1000/bodyHz)
    assert.equal(observation.status,status)
  }
  row[14]=1
  assert.equal(beatObservation(row,false).status,'repeated foot')
  assert.equal(beatObservation(row,true).status,'support lost')
})
