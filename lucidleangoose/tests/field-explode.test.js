import { test } from 'node:test'
import assert from 'node:assert/strict'
import { flight, turnField, latticeFlights } from '../src/engine/characters/field-explode.js'

const apply=(m,p)=>[0,4,8].map(i=>m[i+3]+p.reduce((v,x,k)=>v+x*m[i+k],0))
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
const origin=[.08,1.33,.21]
const unit=[1,0,0,0,0,1,0,0,0,0,1,0]
test('each side travels a different curved path, rotating rigidly around the posed pivot',()=>{
  const paths=new Set()
  for(const sign of [1,-1])for(let id=0;id<20;id++){
    const m=[...unit]
    m[10]=sign
    m[3]=.75
    const start=apply(m,origin)
    const at=value=>{
      const row=[...m]
      turnField(row,0,origin,flight('muscle','muscle',sign,id,origin,value))
      assert.ok(Math.abs(dist(apply(row,[0,1,0]),apply(row,[0,0,1]))-Math.SQRT2)<1e-8)
      return row
    }
    assert.ok(dist(m,at(0))<1e-12)
    const mid=apply(at(.5),origin), end=apply(at(1),origin)
    assert.ok(sign*(end[2]-start[2])>.35)
    assert.ok(dist(mid,start)+dist(end,mid)>dist(end,start)+1e-6)
    assert.notEqual(at(1)[0],1)
    paths.add(mid.join())
  }
  assert.equal(paths.size,40)
})

test('brick mapping keeps one pivot per field per side, including shared corners',()=>{
  const groups=[{name:'a',first:0,count:2},{name:'b',first:2,count:1}]
  const cell=Uint32Array.from({length:24},(_,i)=>i%8)
  const corner=Float32Array.from({length:24},(_,i)=>i/100)
  const paths=latticeFlights({groups,cell,corner,single:false})
  const ids=new Uint32Array(paths.data.buffer)
  assert.deepEqual([...ids.slice(0,5)],[0,2,0,0,1])
  assert.equal(paths.fields.length,4)
  paths.update(.5)
  assert.equal(ids[0],1)
  const [a,b,c]=paths.fields
  assert.equal(ids[c.offset+12]-ids[a.offset+12],8)
  assert.notDeepEqual(paths.data.slice(a.offset,a.offset+12),paths.data.slice(b.offset,b.offset+12))
  paths.update(0)
  assert.equal(ids[0],0)
  assert.equal(latticeFlights({groups,cell,corner,single:true}).fields.length,2)
})
