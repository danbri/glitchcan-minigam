import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {everyday,cast} from '../scripts/heath-presets.mjs'
import {looks,dailyLooks,dressSource} from '../scripts/heath-wardrobe.mjs'
import {sole,soleHalfWidth} from '../src/engine/characters/reflex-balance.js'
import {halfStance,ankleShift} from '../src/engine/characters/reflex-lateral.js'
import {materials} from '../scripts/heath-cut.mjs'

const root=new URL('../docs/studies/picture-house/',import.meta.url)
test('the outfit menu and share links use the same pattern names',()=>{
  const html=readFileSync(new URL('reflex.html',root),'utf8')
  const list=html.split('id="outfit">')[1].split('</select>')[0]
  assert.deepEqual([...list.matchAll(/value="([^"]+)"/g)].map(m=>m[1]),looks)
  assert.equal(new Set(looks).size,27)
  assert.equal(new Set(everyday).size,cast.length)
  assert.equal(everyday[0],'linen')
  assert.deepEqual(new Set([...everyday,'raincoat','trench','terracotta','saffron','flight']),new Set(dailyLooks))
  const home=readFileSync(new URL('index.html',root),'utf8')
  assert.match(home,/outfit=rollneck/)
  for(const scene of ['wharf','titan'])assert.ok(home.includes('streets.html?scene='+scene))
})

for(const form of ['F','M'])test(form+' changes outfit without altering the original body or losing shoe contact',()=>{
  const source=readFileSync(new URL('heath-human-'+form+'.bin',root))
  const data=source.buffer.slice(source.byteOffset,source.byteOffset+source.byteLength)
  const counts=[]
  for(const look of looks){
    const {bytes,indices}=dressSource(data,form,look)
    const v=new DataView(bytes.buffer)
    assert.equal(bytes.length%24,0)
    assert.equal(indices.length%3,0)
    const soles=[[],[]]
    let head=0,garment=0,forearm=0,ankle=0
    for(let offset=0;offset<bytes.length;offset+=24){
      const x=v.getInt16(offset,true),y=v.getInt16(offset+2,true)
      const tag=v.getInt16(offset+6,true),layer=Math.abs(tag)-2
      assert.ok(y>=-820&&y<=20000,look+' height')
      assert.ok(layer>=-1&&layer<16+256*materials.length)
      const total=bytes[offset+16]+bytes[offset+17]+bytes[offset+18]+bytes[offset+19]+bytes[offset+20]
      assert.ok(total<=256)
      if(layer<16&&y>15000)head++
      if(layer>=16)garment++
      if(Math.floor((layer-16)/256)===materials.indexOf('skin')){
        if(y>8500&&y<11700&&Math.abs(v.getInt16(offset+4,true))>1700)forearm++
        if(y>200&&y<700)ankle++
      }
      if(y===-820){
        assert.equal(bytes[offset+18],255,look+' sole must stay on foot')
        soles[+(tag>0)].push([x,Math.abs(v.getInt16(offset+4,true))])
      }
    }
    for(const foot of soles){
      const centre=Math.round((halfStance-ankleShift)*10000)
      const x=foot.map(a=>a[0]),z=foot.map(a=>Math.abs(a[1]-centre))
      assert.deepEqual([Math.min(...x),Math.max(...x)],sole.map(a=>Math.round(a*10000)),look)
      assert.equal(Math.max(...z),Math.round(soleHalfWidth*10000),look)
      for(const edge of [-1,0,1]){
        const lateral=centre+edge*Math.round(soleHalfWidth*10000)
        assert.ok(foot.some(([a,b])=>a===1000&&b===lateral),look+' missing ball vertex')
      }
      for(const end of sole)assert.ok(foot.some(([a,b])=>a===Math.round(end*10000)&&b===centre),look)
    }
    if(['linen','breton'].includes(look))assert.ok(forearm>30&&ankle>10,look+' exposed arms and ankles')
    assert.ok(head>500&&garment>4000)
    assert.ok(indices.every(i=>i<bytes.length/24))
    counts.push(indices.length/3)
  }
  assert.ok(Buffer.from(data).equals(source))
  assert.ok(Math.max(...counts)<50000)
  console.log(form,'triangles per pass',Math.min(...counts),Math.max(...counts))
})
