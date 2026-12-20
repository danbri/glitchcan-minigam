// node scripts/entry-mirror.mjs > docs/people-body/entry-mirror.json
// Reverse lateral steering and the crossing direction. Keep the same
// seed, carry choice, starting foot, frame rate and timing.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { crossing } from './walker-response.mjs'
import { recordEntry } from './entry-study.mjs'

const reference=JSON.parse(readFileSync(new URL('../docs/people-body/entry.json',import.meta.url)))
const columns=[...reference.columns,'laterLeftMm','laterRightMm','leftFrame','rightFrame','resets']
const rows=[]

function observe(hz) {
  const entry=recordEntry(hz)
  const max=[0,0], frame=[null,null]
  return {
    inspect(f,p,player,feet,force) {
      entry.inspect(f,p,player,feet,force)
      if(f<=4*hz) return
      for(let i=0;i<2;i++) {
        const travel=feet[i]?.step??0
        if(travel>max[i]) {max[i]=travel; frame[i]=f}
      }
    },
    finish(trial) {
      const measure=entry.finish(trial)
      const mm=max.map(x=>Math.round(x*10000)/10)
      assert.equal(Math.max(...mm),measure[4])
      return [...measure,...mm,...frame,trial.falls[0]]
    }
  }
}

for(let i=0;i<reference.rows.length;i+=2) {
  const [hz,seed,carry,d]=reference.rows[i]
  const appear=observe(hz), approach=observe(hz)
  const trials=crossing(hz,seed,carry,-d,{appear:appear.inspect,approach:approach.inspect},-.6)
  for(const [name,observer] of [['approach',approach],['appear',appear]]) {
    assert.deepEqual(reference.rows[rows.length].slice(0,5),[hz,seed,carry,d,name])
    rows.push([hz,seed,carry,-d,name,...observer.finish(trials[name])])
  }
}
console.log(JSON.stringify({turn:[-.6,.85],columns,rows}))
