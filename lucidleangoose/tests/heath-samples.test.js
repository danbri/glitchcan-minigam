import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {dressSource} from '../scripts/heath-wardrobe.mjs'
import {surfaceKeys} from '../src/engine/characters/heath-samples.js'

for(const [form,look,id] of [['F','flight','ana'],['F','terracotta','mira2'],['M','hoodie','eli']]){
  test(id+' LGH1 triangles have deterministic, ordered n² cells',()=>{
    const source=readFileSync(new URL('../docs/studies/picture-house/heath-human-'+form+'.bin',import.meta.url))
    assert.equal(source.toString('ascii',0,4),'LGH1')
    const data=source.buffer.slice(source.byteOffset,source.byteOffset+source.byteLength)
    const {bytes,indices}=dressSource(data,form,look,id)
    const keys=surfaceKeys(bytes,indices)
    assert.ok(keys instanceof Uint32Array)
    assert.deepEqual(surfaceKeys(bytes,indices),keys)
    let i=0
    for(let face=0;face<indices.length/3;face++){
      const width=(keys[i]>>>8)&15
      assert.ok(width>=1)
      for(let k=0;k<width*width;k++){
        assert.equal(keys[i++],face*4096+width*256+k)
      }
    }
    assert.equal(i,keys.length)
    assert.ok(i>indices.length/3,'larger faces must subdivide')
  })
}

test('surface keys respect LGH1 byte offsets and both width limits',()=>{
  const bytes=new Uint8Array(new ArrayBuffer(16+4*24),16)
  const points=new Int16Array(bytes.buffer,16)
  points[12]=1
  points[24+1]=1
  points[36+2]=10000
  const keys=surfaceKeys(bytes,new Uint32Array([0,1,2,0,1,3]))
  assert.equal(keys.length,1+15*15)
  assert.equal(keys[0],0x100)
  assert.equal(keys.at(-1),0x1f00+224)
})

test('surface keys reject incomplete streams, misalignment and missing vertices',()=>{
  const bytes=new Uint8Array(72),indices=new Uint32Array([0,1,2])
  for(const invalid of [new Uint8Array(),bytes.subarray(0,71),new Uint8Array(new ArrayBuffer(73),1)]){
    assert.throws(()=>surfaceKeys(invalid,indices),RangeError)
  }
  for(const invalid of [[],[0,1],[0,3,1]]){
    assert.throws(()=>surfaceKeys(bytes,new Uint32Array(invalid)),RangeError)
  }
})

test('surface keys stop at the GPU record budget',()=>{
  const bytes=new Uint8Array(72)
  assert.throws(()=>surfaceKeys(bytes,new Uint32Array([0,1,2,0,2,1]),1),RangeError)
})

test('Each packed cell selects an interior point, including the inverted cells',()=>{
  // Bounded part of VBD.sample_interior. Check GPU-style f32 row
  // recovery and integer offsets for every legal 4-bit grid width.
  for(let n=1;n<=15;n++){
    const centres=new Set()
    for(let k=0;k<n*n;k++){
      const row=Math.trunc(Math.fround(Math.sqrt(Math.fround(k+.25))))
      const offset=k-row*row
      assert.ok(row<n&&offset>=0&&offset<=2*row)
      const col=offset>>>1,odd=offset%2
      const u=3*col+1+odd,v=3*(row-col-odd)+1+odd
      assert.ok(u>0&&v>0&&u+v<3*n)
      centres.add(u*64+v)
    }
    assert.equal(centres.size,n*n)
  }
})
