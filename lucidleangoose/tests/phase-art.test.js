import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { phaseArt, travel, support } from '../docs/studies/05-figures/phase-art.js'

const data=name=>JSON.parse(readFileSync(new URL('../docs/'+name+'.json',import.meta.url)))
const clips=data('studies/05-figures/phase')
const studies=[data('people-body/phase-positive'),data('people-body/phase-negative')]

test('paired poses keep the same player, pre-turn load and peak readings as the recorded study',()=>{
  for(const c of clips){
    const {rows}=studies.find(s=>Math.sign(s.turn[0])===c.sign)
    const row=rows.find(([hz,seed,carry,d,name])=>c.hz===hz&&c.seed===seed&&
      !!c.tapes[0][0].box===!!carry&&c.direction===d&&c.entry===name)
    const [a,b]=c.tapes
    assert.equal(a.length,3*c.hz+1)
    assert.deepEqual(a.map(s=>s.player),b.map(s=>s.player))
    assert.deepEqual(a[0].root,b[0].root)
    for(const [i,t] of c.tapes.entries()){
      const record=row[5+i]
      assert.equal(support(t[0]),{R:'Right',L:'Left',both:'Both',none:'None'}[record[3]])
      assert.equal(c.peak[i],record[6])
      assert.equal(travel(t[c.peak[i]-c.first]),record[5])
      assert.equal(Math.max(...t.slice(4*c.hz+1-c.first).map(travel)),record[5])
      for(const [j,state] of t.entries()){
        assert.equal(state.world.length,54)
        for(const [k,pad] of state.pads.entries()){
          if(pad?.[4]==null)continue
          const prior=t[j-1].pads[k]
          assert.equal(pad[2],prior[2])
          // Endpoints were rounded to a millimetre for drawing. The
          // reported step comes from the unrounded joint positions.
          assert.ok(Math.abs(Math.hypot(pad[0]-prior[0],pad[1]-prior[1])-pad[4])<1.5)
        }
      }
    }
  }
})

test('drawings are standalone from the first support sample through both peaks',()=>{
  for(const c of clips){
    for(const frame of [c.first,...c.peak,6*c.hz-1])for(const view of ['plan','side','oblique']){
      const svg=phaseArt(c,frame,view)
      assert.ok(svg.includes('FRAME '+frame))
      assert.ok(svg.includes(view.toUpperCase()))
      assert.doesNotMatch(svg,/NaN|Infinity|undefined|null|<script|href=/)
    }
  }
})

test('all pairs selected by either late peak have continuous forefoot timings for both trials',()=>{
  const traces=data('people-body/phase-ticks')
  const selected=studies.flatMap(({turn,rows})=>rows.filter(r=>Math.max(r[5][5],r[6][5])>60)
    .map(r=>[turn[0],r]))
  assert.equal(traces.length,selected.length)
  for(const [index,t] of traces.entries()){
    const [side,row]=selected[index]
    assert.equal(t.side,side)
    assert.deepEqual([t.hz,t.seed,t.carry,t.direction,t.entry],row.slice(0,5))
    for(const [i,run] of [t.original,t.half].entries()){
      const record=row[5+i]
      assert.deepEqual([run.travelMm,run.frame,run.side,2],record.slice(5,9))
      const {first,ticks}=run
      assert.ok(ticks.length>0 && first.tick>=1 && first.tick<=ticks.length)
      const frames=run.frame-first.frame-(first.tick-1)/ticks.length
      assert.ok(Math.abs(1000*frames/t.hz-run.ageMs)<.006)
      assert.ok(ticks.every(z=>z.load>=.02 && z.incoming.length===3 && z.outgoing.length===3))
    }
  }
})
