import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { unpack } from '../docs/studies/faces/face.js'
import { facialSweeps } from '../src/engine/ana/facial-fibres.js'

import { pack } from '../src/engine/ana/analytic-head-data.js'
import { headAt } from '../src/engine/ana/head-pick.js'
import { headOriginMm } from '../src/engine/ana/model.js'

const load=name=>unpack(Uint8Array.from(readFileSync(new URL('../docs/studies/faces/'+name+'.bin',import.meta.url))).buffer)
const common=load('face'), person=load('ana')
const head=JSON.parse(readFileSync(new URL('../public/characters/ana-head.json',import.meta.url)))
const paths=facialSweeps({common,person},head)

test('each facial channel has a bilateral path and valid skull, jaw or skin attachments',()=>{
  assert.equal(common.muscles.length,25)
  assert.equal(paths.length,220)
  for(const [i,muscle] of common.muscles.entries()){
    const a=paths.filter(p=>p.channel===2*i)
    const b=paths.filter(p=>p.channel===2*i+1)
    assert.ok(a.length>0,muscle.id)
    assert.equal(a.length,b.length)
    for(const [j,p] of a.entries()){
      assert.equal(p.id,muscle.id)
      assert.ok(p.width>0 && p.width<.015)
      for(const end of p.c?['a','b','c','d']:['a','b']){
        const u=p[end],v=b[j][end]
        assert.ok([...u,...v].every(Number.isFinite))
        if(u[3]<0){
          assert.equal(u[3],v[3])
          assert.ok(u[1]>1.35 && u[1]<1.8)
          assert.ok(Math.abs(u[2]+v[2]-(u[3]===-3?0:2*person.hard[2][3]))<.002)
        }else{
          assert.ok(u[3]<common.points && v[3]<common.points)
          assert.equal(v[3],common.a.mirror[u[3]])
        }
      }
    }
  }
})

test('lips and eyes trace adjacent landmarks and the jaw carries its own insertions',()=>{
  for(const [i,m] of common.muscles.entries()){
    const set=paths.filter(p=>p.channel===2*i)
    if(m.lips || m.ring || m.lid){
      assert.equal(set.length,m.at.length-1)
      for(const [j,p] of set.entries())assert.deepEqual([p.a[3],p.b[3]],m.at.slice(j,j+2))
    }
    if(m.group==='Jaw')assert.ok(set.every(p=>p.b[3]===-2))
    if(m.id==='platysma'){
      assert.ok(set.every(p=>p.a[3]<=-3 && p.b[3]!==-1))
      assert.ok(set[0].a[2]-set.filter(p=>p.a[3]===-3).at(-1).c[2]>.06)
    }
    if(m.jaw)assert.ok(set.every(p=>p.a[3]===-2))
  }
})

test('the neck, brow and jaw fans share adjacent boundaries on each side',()=>{
  for(const name of ['platysma','frontalisInner','frontalisOuter','temporalis','masseter']){
    for(const side of [0,1]){
      const set=paths.filter(p=>p.id===name && p.side===side)
      assert.ok(set.length>=2)
      for(let i=1;i<set.length;i++){
        if(set[i].a!==set[i-1].c){
          // The next row starts at the end of a previous row's first edge.
          assert.ok(set.slice(0,i).some(p=>p.b===set[i].a && p.d===set[i].c))
          continue
        }
        assert.deepEqual(set[i].a,set[i-1].c)
        assert.deepEqual(set[i].b,set[i-1].d)
      }
    }
  }
})

test('forehead and under-jaw guides sit inside the analytic head at rest',()=>{
  const parts=pack(head)
  for(const side of [0,1]){
    const guides=paths.filter(p=>p.side===side && (p.id==='platysma'||p.id.startsWith('frontalis')))
      .flatMap(p=>[p.a,p.b,p.c,p.d]).filter(p=>p[3]<-3)
    assert.ok(guides.length>0)
    for(const p of guides){
      const q=headOriginMm.map((v,i)=>1000*p[i]-v)
      assert.ok(Math.abs(headAt(parts,q).distance+4)<.02)
    }
  }
})
