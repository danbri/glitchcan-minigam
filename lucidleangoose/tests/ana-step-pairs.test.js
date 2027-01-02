import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {policy} from '../scripts/ana-foot-record.mjs'
import {phaseActor} from '../scripts/ana-step-phase.mjs'
import {pairedSources} from '../scripts/ana-step-pair-gpu.mjs'
import {advance,population,searchKeys} from '../scripts/ana-step-cohorts.mjs'
import {create} from '../scripts/ana-cma.mjs'
import {cells,features} from '../src/engine/ana/ctrnn-gpu.js'

test('phase rotation preserves the centre and touches only lift rows',()=>{
  const w=policy('twin')
  assert.deepEqual(phaseActor({}),w)
  const v=phaseActor({angle:30})
  const changed=v.weights.flatMap((value,i)=>w.weights[i]!==value?[i]:[])
  const at=i=>cells*(features+i)
  assert.deepEqual(changed,[37,40].flatMap(i=>[at(i)+7,at(i)+55]))
  for(const i of [37,40]){
    assert.ok(Math.abs(Math.hypot(v.weights[at(i)+7],v.weights[at(i)+55])-2)<1e-6)
  }
})

test('paired shader offsets every parameter read and keeps storage shared within a pair',()=>{
  const {files}=pairedSources()
  const shader=files.get('/src/engine/ana/ctrnn-gpu.js').toString()
  const indices=shader.split('neural[').slice(1)
  assert.ok(indices.length>10)
  assert.ok(indices.every(s=>s.startsWith('(row/2u)*')))
})

test('paired CMA uses the candidate pairs and excludes the control from the update',()=>{
  const from=JSON.parse(readFileSync(new URL('../docs/people-body/proprioception/cma/start-twin.json',import.meta.url))).gains
  const keys=searchKeys(121)
  const run=()=>({seed:121,keys,from,es:create(keys.length,{sigma:.5,lambda:12,seed:121}),history:[]})
  const p=population(run()),q=population(run())
  assert.deepEqual(p.tickets,q.tickets)
  assert.equal(p.tickets.length,26)
  assert.deepEqual(p.actors[0],policy('twin'))
  const rows=p.tickets.map((_,i)=>({score:{task:i/3,fall:null,lifts:1,right:1,credit:0,unload:0}}))
  advance(p,rows,100)
  rows[0].score.task=10
  advance(q,rows,100)
  assert.deepEqual(p.run.es,q.run.es)
  assert.notDeepEqual(p.run.history[0].mean,q.run.history[0].mean)
  assert.equal(population(p.run).tickets.length,24)
})
test('new populations use the settled 1 s cue, legacy replays keep 0.5 s',()=>{
  const from=JSON.parse(readFileSync(new URL('../docs/people-body/proprioception/cma/start-twin.json',import.meta.url))).gains
  for(const seed of [122,123]){
    const keys=searchKeys(seed)
    const {tickets}=population({seed,keys,from,es:create(keys.length,{sigma:.5,lambda:12,seed})})
    assert.ok(tickets.every(t=>t.request.from===(seed===122?5:10)))
  }
})
