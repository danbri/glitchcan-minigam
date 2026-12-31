import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readHeadSdf } from '../src/engine/characters/skin-shell.js'
import { skinOf } from '../src/engine/characters/soft-bind.js'
import { handTables } from '../src/engine/ana/hand-volume.js'
import { boundary } from '../src/engine/ana/inspect-gpu.js'
import { ANA_BODY } from '../src/engine/characters/skin-shapes.js'

const read = name => readHeadSdf(readFileSync(new URL('../public/characters/ana-'+name+'.bin', import.meta.url)))
const [file,volume,arms] = await Promise.all(['hand-volume','tissue','arms'].map(read))
const {a,armCount}=file
const offset=500, count=offset+2*armCount
const table=handTables(file,offset,count)

for(const side of [0,1])test(['Right','Left'][side]+' hand cells have positive rest volume, with only SDF skin and wrist cap exposed',()=>{
  const x=a['node'+side], tet=a['tet'+side], skin=a['skin'+side]
  const arm=a['arm'+side], wrist=a['wrist'+side], cap=a['cap'+side]
  assert.equal(armCount,arms.a.position.length/3)
  assert.equal(new Set(arm).size,arm.length)
  arm.forEach((j,i)=>{
    for(let k=0;k<3;k++){
      const p=arms.a.position[3*j+k]+ANA_BODY.joints.wrist[k]
      assert.ok(Math.abs(x[3*i+k]-(side && k===2?-p:p))<.0001)
    }
  })
  wrist.forEach((j,i)=>{
    for(let k=0;k<3;k++)assert.ok(Math.abs(x[3*(arm.length+i)+k]-1000*volume.a.node[3*j+k])<.0001)
  })
  const faces=new Map(), key=(i,j,k)=>[i,j,k].sort((a,b)=>a-b).join('/')
  let ml=0
  for(let t=0;t<tet.length;t+=4){
    const [p,q,r,s]=tet.subarray(t,t+4)
    const edge=j=>[0,1,2].map(k=>x[3*j+k]-x[3*p+k])
    const [u,v,w]=edge(q),[d,e,f]=edge(r),[g,h,i]=edge(s)
    const det=u*(e*i-f*h)-v*(d*i-f*g)+w*(d*h-e*g)
    assert.ok(det>0)
    ml+=det/6000
    for(const k of [key(p,q,r),key(p,q,s),key(p,r,s),key(q,r,s)])faces.set(k,(faces.get(k)??0)+1)
  }
  assert.ok(ml>300 && ml<320)
  const remove=k=>{assert.equal(faces.get(k),1);faces.delete(k)}
  for(let t=0;t<skin.length;t+=3)remove(key(...skin.subarray(t,t+3)))
  for(const t of cap)remove(key(...[0,1,2].map(k=>{
    const i=wrist.indexOf(volume.a.skin[3*t+k])
    assert.ok(i>=0)
    return arm.length+i
  })))
  for(const n of faces.values())assert.equal(n,2)
})

test('Tets uses a single closed surface with shared wrist indices and both live hand buffers',()=>{
  const skin=skinOf(volume)
  const {nodes,faces}=boundary({volume,skin},{file,offset})
  assert.equal(faces.length,volume.a.skin.length-3*(a.cap0.length+a.cap1.length)+a.skin0.length+a.skin1.length)
  const edge=new Map()
  for(let t=0;t<faces.length;t+=3){
    for(let j=0;j<3;j++){
      const x=faces[t+j],y=faces[t+(j+1)%3]
      assert.ok(x<nodes.length/12 && x!==y)
      const id=Math.min(x,y)*nodes.length+Math.max(x,y)
      edge.set(id,(edge.get(id)??0)+1)
    }
  }
  for(const n of edge.values())assert.equal(n,2)
  const ids=Array.from(table.vertices).filter(i=>i>=0)
  for(let i=0;i<ids.length;i++)assert.equal(nodes[12*(skin.node.length+i)+3],1+ids[i])
})

test('Every GPU batch has independent writers and complete incident cells',()=>{
  const {cells,vertices,refs,batches}=table
  const group=new Int32Array(vertices.length).fill(-1)
  batches.forEach(([start,n],batch)=>{
    for(const i of refs.subarray(start,start+n)){
      assert.equal(group[i],-1)
      group[i]=batch
      assert.ok(refs[i+1]>refs[i])
      for(let j=refs[i];j<refs[i+1];j++)assert.equal(cells[refs[j]],i)
    }
  })
  assert.ok(!group.includes(-1))
  for(let j=0;j<cells.length;j+=4)assert.equal(new Set(cells.subarray(j,j+4).map(i=>group[i])).size,4)
  assert.throws(()=>handTables(file,offset,count-1),/caches differ/)
})

test('Exposed hand faces clear the palm and each rigid digit SDF at rest',async()=>{
  const {readBricks}=await import('../src/engine/brick-sdf.js')
  const {bodies}=await read('body-bones')
  const hard=bodies.filter(b=>b.name==='palm' || b.name.startsWith('finger:'))
  assert.equal(hard.length,16)
  for(const side of [0,1]){
    const x=a['node'+side], skin=a['skin'+side]
    let least=Infinity, at
    const sample=p=>{
      if(side)p[2]*=-1
      for(const b of hard){
        if(p.some((v,k)=>v<b.lo[k] || v>b.lo[k]+8*b.h*b.size[k]))continue
        const d=1000*readBricks(b,p)
        if(d<least){least=d;at=[b.name,...p.map(v=>(1000*v).toFixed(1))]}
      }
    }
    for(let i=0;i<skin.length;i+=3){
      const p=[0,1,2].map(j=>[0,1,2].map(k=>.001*x[3*skin[i+j]+k]))
      sample(p[0].map((v,k)=>(v+p[1][k]+p[2][k])/3))
      for(let j=0;j<3;j++)sample(p[j].map((v,k)=>(v+p[(j+1)%3][k])/2))
    }
    for(const i of new Set(skin))sample([0,1,2].map(k=>.001*x[3*i+k]))
    console.log(side?'Left':'Right','minimum sampled separation in mm',least,at)
    assert.ok(Number.isFinite(least) && least>0,at+' clearance '+least)
  }
})
