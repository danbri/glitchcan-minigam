import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compareRoutes, replayRoute } from '../scripts/phase-replay.mjs'

const routes=JSON.parse(readFileSync(new URL('../docs/people-body/phase-routes.json',import.meta.url)))

test('the handback keeps early and late foot contact, arrivals, resets and parcel controls',()=>{
  const seeds=routes.map(r=>r.seed)
  assert.equal(new Set(seeds).size,routes.length)
  for(const id of [41,75,57,165,99,112,120,166,9,142,122,51,88])assert.ok(seeds.includes(id))
  for(const {mark} of routes)assert.ok(Number.isFinite(mark.x)&&Number.isFinite(mark.z))
})

test('a different player line changes the replay without silently following the walker',()=>{
  const route=routes.find(r=>r.seed===112)
  const mark={x:0,z:12}
  const {changes,runs}=compareRoutes([{...route,mark}])
  assert.equal(runs.length,4)
  const arrival=changes.find(c=>c.entry==='appear'&&c.phase==='A'&&c.metric==='firstMm')
  assert.equal(arrival.before,211.5)
  assert.ok(arrival.now<arrival.before)
  assert.throws(()=>replayRoute({...route,mark:{x:0}}),/Missing player mark/)
})

test('the replay reports a change to a rounded parcel gap even when both phases finish',()=>{
  const r=routes.find(r=>r.seed===142)
  const {runs,changes}=compareRoutes([{...r,mark:{...r.mark,z:12}}])
  assert.equal(runs.length,4)
  assert.ok(runs.every(run=>Number.isFinite(run.roundedMm)&&run.roundedMm>0))
  const gap=changes.find(c=>c.entry==='appear'&&c.phase==='B'&&c.metric==='roundedMm')
  assert.equal(gap.before,-5.91)
  assert.ok(gap.now>0)
})

test('the offset table preserves both approaches, both phases and the published centre lines',()=>{
  const read=id=>JSON.parse(readFileSync(new URL('../docs/people-body/phase-'+id+'.json',import.meta.url)))
  const studies=[read('positive'),read('negative')]
  const {columns,measures,rows}=read('offsets')
  assert.deepEqual(columns.slice(4),['-10 mm','0 mm','10 mm'])
  assert.equal(rows.length,4*routes.length)
  for(const r of routes){
    const study=studies.find(s=>Math.sign(s.turn[0])===r.sign)
    const cases=rows.filter(([seed,hz])=>seed===r.seed&&hz===r.hz)
    assert.deepEqual(cases.map(c=>c[2]+c[3]).sort(),['appearA','appearB','approachA','approachB'])
    for(const [seed,hz,name,phase,...trials] of cases){
      const ref=study.rows.find(([h,id,c,d,e])=>h===hz&&id===seed&&c===r.carry&&d===r.direction&&e===name)
      for(const t of trials){
        assert.equal(t.length,measures.length)
        assert.equal(Number.isFinite(t[measures.indexOf('roundedMm')]),!!r.carry)
      }
      for(const [i,key] of measures.entries()){
        const j=study.fields.indexOf(key)
        if(j!==-1)assert.equal(trials[1][i],ref[phase==='A'?5:6][j])
      }
    }
  }
})
