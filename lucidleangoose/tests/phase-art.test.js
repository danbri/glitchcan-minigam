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
