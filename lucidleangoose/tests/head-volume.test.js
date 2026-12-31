import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readHeadSdf } from '../src/engine/characters/skin-shell.js'
import { skinOf } from '../src/engine/characters/soft-bind.js'
import { headTables } from '../src/engine/ana/head-volume.js'
import { boundary } from '../src/engine/ana/inspect-gpu.js'

const read=name=>readHeadSdf(readFileSync(new URL('../public/characters/ana-'+name+'.bin',import.meta.url)))
const [file,volume,hand,face,bones]=await Promise.all(['head-volume','tissue','hand-volume','head-skin','head-bones'].map(read))
const {a,exterior}=file
const skin=skinOf(volume)
const {nodes,faces,neck}=boundary({volume,skin},{file:hand,offset:500},file)
const table=headTables(file,nodes,neck)

test('Scalp and neck enclose a positive tissue volume with a distinct rigid skull cavity',()=>{
  const {node:x,tet}=a
  const key=t=>t.sort((a,b)=>a-b).join('/')
  const counts=new Map()
  let ml=0
  for(let t=0;t<tet.length;t+=4){
    const [p,q,r,s]=tet.subarray(t,t+4)
    const edge=j=>[0,1,2].map(k=>x[3*j+k]-x[3*p+k])
    const [u,v,w]=edge(q),[d,e,f]=edge(r),[g,h,i]=edge(s)
    const det=u*(e*i-f*h)-v*(d*i-f*g)+w*(d*h-e*g)
    assert.ok(det>0)
    ml+=det/6000
    for(const k of [[p,q,r],[p,q,s],[p,r,s],[q,r,s]].map(key))counts.set(k,(counts.get(k)??0)+1)
  }
  assert.ok(ml>2400 && ml<2600)
  function remove(t){
    const k=key(t)
    assert.equal(counts.get(k),1)
    counts.delete(k)
  }
  for(const surface of [a.skin,a.inner]){
    for(let j=0;j<surface.length;j+=3)remove([...surface.subarray(j,j+3)])
  }
  for(const j of a.cap)remove([0,1,2].map(k=>{
    const i=a.neck.indexOf(volume.a.skin[3*j+k])
    assert.ok(i>=0)
    return exterior+i
  }))
  for(const n of counts.values())assert.equal(n,2)
  for(const i of a.inner){
    assert.ok(i>=exterior+neck.length)
    assert.equal(table.nodes[24*i+23],2)
    assert.equal(file.fields[a.link[4*i]],'cranium')
  }
})

test('Both wrists and the cervical join leave a closed exterior with shared indices',()=>{
  const edges=new Map(), n=nodes.length/12
  for(let j=0;j<faces.length;j+=3)for(let k=0;k<3;k++){
    const x=faces[j+k],y=faces[j+(k+1)%3]
    assert.ok(x<n && y<n && x!==y)
    const id=Math.min(x,y)*n+Math.max(x,y)
    edges.set(id,(edges.get(id)??0)+1)
  }
  for(const count of edges.values())assert.equal(count,2)
  for(let i=0;i<exterior;i++)assert.equal(nodes[12*(n-exterior+i)+3],-1-i)
  assert.equal(new Set(neck).size,a.neck.length)
  neck.forEach((j,i)=>{
    assert.equal(skin.node[j],a.neck[i])
    const p=exterior+i
    for(let k=0;k<3;k++)assert.ok(Math.abs(a.node[3*p+k]-1000*nodes[12*j+k])<.0002)
    assert.equal(table.nodes[24*p+23],-1-j)
    assert.deepEqual(table.nodes.slice(24*p+4,24*p+12),nodes.slice(12*j+4,12*j+12))
  })
})

test('Cranial, jaw, cervical and facial attachments agree with the live caches',()=>{
  assert.deepEqual(file.fields,bones.bodies.map(b=>b.name).filter(n=>n!=='seams'))
  assert.equal(new Set(a.link).size,9)
  for(const w of [a.share,a.weight])for(let i=0;i<w.length;i+=4){
    assert.ok(Math.abs(w[i]+w[i+1]+w[i+2]+w[i+3]-1)<1e-6)
  }
  for(let i=0;i<exterior;i++)for(let k=0;k<3;k++){
    let base=0
    for(let j=4*i;j<4*i+4;j++)base+=1000*a.share[j]*face.a.base[3*a.landmark[j]+k]
    assert.ok(Math.abs(base-a.base[3*i+k])<.0003)
  }
  const {refs,batches,cells}=table
  const group=new Int32Array(a.node.length/3).fill(-1)
  batches.forEach(([start,n],id)=>{
    for(const i of refs.subarray(start,start+n)){
      assert.equal(group[i],-1)
      group[i]=id
      assert.ok(refs[i+1]>refs[i])
      for(let j=refs[i];j<refs[i+1];j++)assert.equal(cells[refs[j]],i)
    }
  })
  assert.ok(!group.includes(-1))
  for(let j=0;j<cells.length;j+=4)assert.equal(new Set(cells.subarray(j,j+4).map(i=>group[i])).size,4)
})

test('Remeshed neck and face clear the rigid bone fields at rest',async()=>{
  const {readBricks}=await import('../src/engine/brick-sdf.js')
  const rigid=bones.bodies.filter(b=>b.name!=='seams')
  let least=Infinity,where
  function sample(p){
    for(const b of rigid){
      if(p.some((v,k)=>v<b.lo[k] || v>b.lo[k]+8*b.h*b.size[k]))continue
      const gap=1000*readBricks(b,p)
      if(gap<least){least=gap;where=[b.name,...p.map(v=>Math.round(v*1000))]}
    }
  }
  const point=j=>[0,1,2].map(k=>.001*a.node[3*j+k])
  for(const i of new Set(a.skin))sample(point(i))
  for(let t=0;t<a.skin.length;t+=3){
    const p=[0,1,2].map(k=>point(a.skin[t+k]))
    sample(p[0].map((x,k)=>(x+p[1][k]+p[2][k])/3))
    for(let j=0;j<3;j++)sample(p[j].map((x,k)=>(x+p[(j+1)%3][k])/2))
  }
  console.log('Minimum sampled face/neck clearance in mm',least,where)
  assert.ok(least>0 && Number.isFinite(least))
})
