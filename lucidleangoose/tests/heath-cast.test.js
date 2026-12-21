import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ana,mira2,soloCast,cast,presets,chestSupport,chestTransfer} from '../scripts/heath-presets.mjs'
import {cutSource,materials,shellId} from '../scripts/heath-cut.mjs'
import {buildWardrobe,dressSource,looks} from '../scripts/heath-wardrobe.mjs'
import {regionIds} from '../src/engine/characters/reflex-tissue.js'
import {faceFor} from '../scripts/heath-faces.mjs'

const root=new URL('../docs/studies/picture-house/',import.meta.url)
const defaults={F:'mira',M:'leon'}

test('the two new portraits have separate identities and default looks on the F scan',()=>{
  assert.deepEqual(soloCast.slice(0,12),cast)
  const source=readFileSync(new URL('heath-human-F.bin',root))
  const data=source.buffer.slice(source.byteOffset,source.byteOffset+source.byteLength)
  const faces=[cast[0],mira2,ana].map(p=>faceFor(p))
  assert.deepEqual(faces.map(f=>f.id),['mira','mira2','ana'])
  assert.equal(new Set(faces.map(f=>f.code)).size,3)
  // The same garments must still receive different silhouette and motor inputs.
  assert.ok(ana.shape[0]<mira2.shape[0]&&ana.shape[2]>mira2.shape[2])
  assert.ok(ana.shape[3]<mira2.shape[3]&&ana.shape[6]<mira2.shape[6])
  assert.ok(ana.pace>mira2.pace&&ana.swing>mira2.swing)
  for(const [person,look] of [[ana,'flight'],[mira2,'terracotta']]){
    assert.equal(person.look,look)
    assert.equal(person.form,'F')
    assert.equal(soloCast.find(p=>p.id===person.id),person)
    const {indices}=dressSource(data,'F',look,person.id)
    assert.ok(indices.length/3<50000)
    assert.equal(faceFor(person,1).id,faceFor(cast[0],1).id)
  }
})

test('each named head is repeatable and stays on its own source mesh',()=>{
  for(const p of cast){
    assert.equal(faceFor(p).id,p.id)
    for(const seed of [1,3,13,99999]){
      const face=faceFor(p,seed)
      assert.deepEqual(faceFor(p,seed),face)
      assert.equal(cast[face.code%12].id,face.id)
      assert.equal(cast[face.code%12].form,p.form)
    }
  }
})

test('the F scan keeps the face and hair joined where its UV islands meet',()=>{
  const data=Uint8Array.from(readFileSync(new URL('heath-human-F.bin',root))).buffer
  for(const {id} of soloCast.filter(p=>p.form==='F')){
    const {bytes}=cutSource(data,true,'trench',id)
    const positions=new Map(),v=new DataView(bytes.buffer)
    for(let i=0;i<bytes.length;i+=24){
      const [x,y,z]=[0,2,4].map(k=>v.getInt16(i+k,true))
      if(y<13940)continue
      const point=[x,y,z].join(',')
      const island=v.getUint16(i+12,true)<0x36e0?1:2
      positions.set(point,(positions.get(point)||0)|island)
    }
    // The original model has 54 coincident pairs. Cutting the collar
    // can remove some below the neckline. All remaining copies must fit.
    const joined=[...positions.values()].filter(mask=>mask===3).length
    assert.ok(joined>=50,id+' joined only '+joined+' points')
  }
})

test('the twelve adults fit the mass control, lens uniforms and tissue limits',()=>{
  const ids='mira leon robin ruth eli anya nell omar jules ian alma finn'.split(' ')
  assert.equal(cast.length,12)
  assert.deepEqual(new Set(cast.map(p=>p.id)),new Set(ids))
  const html=readFileSync(new URL('reflex.html',root),'utf8')
  const mass=html.match(/<input id="mass"[^>]*>/)[0]
  assert.match(mass,/min="50" max="120" step="1" value="74"/)
  for(const {id,name,form,kg,impulse,shape,depth} of cast){
    assert.equal(name.toLowerCase(),id)
    assert.ok(form==='M'||form==='F')
    assert.ok(Number.isInteger(kg)&&kg>=50&&kg<=120,id)
    assert.equal(impulse,presets.human[form].impulse)
    assert.equal(shape.length,12)
    assert.ok(Number.isFinite(shape[0])&&Math.abs(shape[0])<=100,id)
    assert.ok(shape.slice(1).every(v=>Number.isFinite(v)&&v>=.5&&v<=1.5),id)
    assert.deepEqual(Object.keys(depth).sort(),[...regionIds].sort())
    assert.ok(regionIds.every(k=>Number.isFinite(depth[k])&&depth[k]>=.25&&depth[k]<=2.5),id)
  }
  for(const [form,id] of Object.entries(defaults)){
    const first=cast.find(p=>p.form===form)
    assert.equal(first.id,id)
    assert.equal(first.kg,110)
    assert.equal(first.kg,presets.human[form].kg)
    assert.deepEqual(first.depth,presets.human[form].depth)
    assert.deepEqual(first.shape,[0,...Array(11).fill(1)])
  }
})

test('support overrides are independent of automatic support and garment transfer',()=>{
  for(const form of ['F','M'])for(const exercise of ['balance','shift','walk','run']){
    const run=exercise==='run'
    const auto=form==='M'?.2:run?1.6:.64
    assert.equal(chestSupport(form,exercise),auto)
    for(const [choice,gain] of Object.entries({auto,none:0,light:.2,everyday:.64,sport:1.6}))
      assert.equal(chestSupport(form,exercise,choice),gain)
    for(const look of ['',...looks]){
      const structured=['fatigues','police','fire','surgeon','baker'].includes(look)
      const expected=form==='M'?1:run&&structured?.81:run||structured?.9:1
      assert.equal(chestTransfer(form,exercise,look),expected,[form,exercise,look].join(' '))
    }
  }
})

for(const [form,id] of Object.entries(defaults)){
  const data=Uint8Array.from(readFileSync(new URL('heath-human-'+form+'.bin',root))).buffer

  test(form+' Titan keeps source skin separate from the shell and flexible suit',()=>{
    const source=cutSource(data,form==='F','titan',id)
    assert.ok(source.indices.length>0)
    for(let d=0;d<source.bytes.length;d+=24){
      assert.notEqual(source.bytes[d+11],shellId)
      assert.equal(source.bytes[d+22],0)
    }
    const {bytes}=buildWardrobe(form,'titan',id)
    const parts=new Set()
    for(let d=0;d<bytes.length;d+=24){
      const part=bytes[d+11]
      parts.add(part)
      assert.equal(bytes[d+22],part===shellId?255:232)
    }
    // Head, body and pack share one rigid frame. Arms, legs, feet and waist still bend.
    assert.deepEqual(parts,new Set([shellId,4,5,6,12]))
  })

  test(form+' original outfits keep valid triangles, grounded shoes and fitted hair',()=>{
    for(const subject of cast.filter(p=>p.form===form)){
      const {bytes,indices}=dressSource(data,form,'',subject.id)
      assert.equal(bytes.length%24,0)
      assert.equal(indices.length%3,0)
      assert.ok(indices.length>0&&indices.length<150000)
      assert.ok(indices.every(i=>i<bytes.length/24))
      const v=new Int16Array(bytes.buffer)
      const feet=new Set()
      let crown=0
      for(let i=0;i<v.length;i+=12){
        const y=v[i+1],layer=Math.abs(v[i+3])-2
        assert.ok(y>=-820&&y<=20000,subject.id)
        assert.ok(layer>=-1&&layer<16+256*materials.length)
        if(y===-820){
          assert.equal(bytes[2*i+18],255)
          feet.add(Math.sign(v[i+2]))
        }
        if(y>17000&&layer===(form==='F'?0:4))crown++
      }
      assert.deepEqual(feet,new Set([-1,1]))
      assert.ok(crown>0,subject.id+' keeps the textured crown')
      for(let i=0;i<indices.length;i+=3){
        const a=12*indices[i],b=12*indices[i+1],c=12*indices[i+2]
        const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2]
        const u=v[c]-v[a],w=v[c+1]-v[a+1],t=v[c+2]-v[a+2]
        assert.ok(y*t!==z*w||z*u!==x*t||x*w!==y*u,subject.id)
      }
    }
  })
}
