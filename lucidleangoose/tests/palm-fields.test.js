import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { palmFields, bindPalms } from '../src/engine/ana/palm-fields.js'
import { pathGroups } from '../src/engine/ana/tissue-drive.js'
import table from '../src/engine/ana/hand-table.json' with {type:'json'}
import { skinShapes, BONE_INDEX } from '../src/engine/characters/skin-shapes.js'
import { wristField } from '../src/engine/characters/body-tape.js'
import { readHeadSdf } from '../src/engine/characters/skin-shell.js'
import { readBricks } from '../src/engine/brick-sdf.js'

test('both hands cover the intrinsic pulls exactly, with independent links and no long flexor bellies',()=>{
  const groups=pathGroups(['hand'])
  for(const k of [.89,1,1.11]){
    const rows=bindPalms([1,-1].map(s=>({at:[-.018,.864,.235*s],k})))
    assert.equal(rows.length,38)
    for(const side of [0,1]){
      const half=rows.slice(side*19,side*19+19)
      assert.deepEqual(new Set(half.map(f=>f.channel)),new Set(groups[side]))
      assert.equal(half.filter(f=>f.name.includes('interosseous')).length,7)
      assert.equal(half.filter(f=>f.name.startsWith('Lumbrical')).length,4)
      const fifth=half.find(f=>f.name==='Opponens digiti minimi')
      assert.equal(fifth.b[3],BONE_INDEX.hypothenar[side])
      assert.equal(fifth.a[3],BONE_INDEX.palm[side])
      const span=table.pulls[34][3]
      for(let j=0;j<3;j++){
        const delta=span.insertion[j]+table.sides[0].arch[1].origin[j]-span.origin[j]
        assert.ok(Math.abs(fifth.b[j]-fifth.a[j]-k*(side&&j===2?-1:1)*delta)<1e-12)
      }
    }
    for(let i=0;i<19;i++){
      const r=rows[i], l=rows[i+19]
      assert.equal(l.channel-r.channel,table.pulls.length)
      for(const end of ['a','b']){
        const [x,y,z,slot]=r[end]
        assert.deepEqual(l[end],[x,y,-z,slot+32])
        assert.ok(slot>=45 && slot<=61)
      }
    }
  }
})

test('straight palm fields fit within the skin and between the baked bones',async t=>{
  const body=skinShapes(),skin=wristField(body,true)
  const file=await readHeadSdf(readFileSync(new URL('../public/characters/ana-body-bones.bin',import.meta.url)))
  const bones=file.bodies.filter(b=>/^(finger:|palm)/.test(b.name))
  assert.equal(bones.length,16)
  let count=0,closest=Infinity,inside=0,deep=0,belly=0
  for(const {name,a,b,width,depth} of palmFields()){
    const u=new Vector3(...a),v=new Vector3(...b)
    const axis=v.clone().sub(u).normalize()
    const x=new Vector3(0,0,1).cross(axis).normalize(),y=axis.clone().cross(x)
    // Sample the continuous resting field independently of triangle density.
    for(let j=0;j<=20;j++)for(let i=0;i<28;i++){
      const t=j/20,theta=i*Math.PI/14,r=2*Math.sqrt(t*(1-t))
      const p=u.clone().lerp(v,t).addScaledVector(x,width*r*Math.cos(theta)).addScaledVector(y,depth*r*Math.sin(theta))
      const q=body.joints.wrist.map((s,i)=>s+p.getComponent(i))
      const margin=-skin(q),m=q.map(x=>x/1000)
      const d=1000*Math.min(...bones.map(b=>readBricks(b,m)))
      assert.ok(margin>.35,name+' exits the palm envelope, margin '+margin)
      count++
      closest=Math.min(closest,margin)
      if(d<0)inside++
      deep=Math.max(deep,-d)
      if(t>.2 && t<.8)belly=Math.max(belly,-d)
    }
  }
  t.diagnostic(JSON.stringify({count,closest,inside,deep,belly}))
  // Allow the insertions to contact bone. Keep a tighter tolerance for
  // the middle 60% of the belly, where it should pass between the rays.
  assert.ok(inside/count<.05)
  assert.ok(deep<2.4 && belly<1.2)
})

test('the hand volume uses the rendered muscle sites, cross-sections and channels in each palm',async()=>{
  const {palmMaterial}=await import('../src/engine/ana/palm-material.js')
  const {ANA_BODY}=await import('../src/engine/characters/skin-shapes.js')
  const {data,muscleCount,pull}=palmMaterial()
  const rows=bindPalms([1,-1].map(sign=>({
    at:ANA_BODY.joints.wrist.map((x,k)=>x*.001*(k===2?sign:1)),k:1,
  })))
  assert.equal(data.length,16*rows.length)
  assert.ok(pull>0)
  assert.equal(muscleCount,150)
  const near=(x,y)=>assert.ok(Math.abs(x-y)<.0001,x+' vs '+y)
  for(const [i,{a,b,width,depth,channel}] of rows.entries()){
    const h=data.subarray(i*16,i*16+16)
    assert.equal(h[12],channel)
    near(1/h[7],width*1000)
    near(1/h[11],depth*1000)
    near(Math.hypot(...h.subarray(4,7)),1)
    near(Math.hypot(...h.subarray(8,11)),1)
    near(h[4]*h[8]+h[5]*h[9]+h[6]*h[10],0)
    for(const k of [0,1,2]){
      near(h[k]-h[4+k]/h[3],a[k]*1000)
      near(h[k]+h[4+k]/h[3],b[k]*1000)
    }
  }
})
