// Verify a saved pair search without touching the live training files.
// node scripts/ana-step-checkpoint.mjs <step-N.json> ...
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gains} from './ana-step-search.mjs'
import {wire} from './ana-feedback-lateral.mjs'
import {reference} from './ana-feedback-trials.mjs'
import {digest} from './ana-hardware-host.mjs'
import * as cma from './ana-cma.mjs'

export function check(run){
  const {seed,keys,history,from}=run
  assert.ok([121,122,123,124].includes(seed))
  assert.equal(keys.length,seed<=122?20:22)
  assert.equal(run.es.generation,history.length)
  let es=cma.create(keys.length,{seed,sigma:.5,lambda:12})
  const means=[]
  for(const [g,h] of history.entries()){
    assert.equal(h.blocks,60)
    assert.equal(h.generation,g)
    assert.equal(h.trials.length,12)
    assert.ok(Number.isFinite(h.seconds)&&h.seconds>0)
    const xs=cma.ask(es)
    if(g%4===0){
      assert.ok(Number.isFinite(h.mean.score))
      means.push({g,mean:es.mean.slice(),...h.mean})
    }
    const costs=h.trials.map((r,i)=>{
      assert.ok(Number.isFinite(r.score)&&r.falls>=0&&r.falls<=2)
      assert.equal(r.outside,gains(xs[i],from,keys).outside)
      return .05*r.outside-r.score
    })
    es=cma.tell(es,xs,costs)
    assert.equal(es.sigma,h.sigma)
  }
  assert.deepEqual(es,run.es)
  const actor=wire(reference(),gains(es.mean,from,keys).g)
  return {means,hash:digest(JSON.stringify(actor))}
}
if(import.meta.main)for(const file of process.argv.slice(2)){
  const run=JSON.parse(readFileSync(file))
  const {hash,means}=check(run)
  const slim=({g,score,lifts,falls})=>[g,+score.toFixed(4),lifts,falls]
  console.log(run.seed,run.es.generation,hash,'recent',means.slice(-3).map(slim),
    'best',slim(means.reduce((a,b)=>a.score>b.score?a:b)))
}
