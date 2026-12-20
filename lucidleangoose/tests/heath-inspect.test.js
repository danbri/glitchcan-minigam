import {test} from 'node:test'
import assert from 'node:assert/strict'
import {describePerson,names,pick} from '../scripts/heath-inspect.mjs'
import {initialPlaza} from '../scripts/heath-promenade.mjs'
import {plaza} from '../src/engine/characters/heath-plaza.js'

test('Every inspector entry resolves for all party combinations and both maps',()=>{
  assert.equal(new Set(names).size,16)
  for(const titan of [false,true])for(const party of [1,2,3,4]){
    const d=initialPlaza(titan,party)
    for(const i of names.keys()){
      const text=JSON.stringify(describePerson(d,i,titan,party,'crew'))
      assert.doesNotMatch(text,/undefined|NaN/)
      if(i===6)assert.match(text,/Robin/)
      if(i===12)assert.match(text,titan?/Noodles/:/Quay Coffee/)
      if(i===10&&!titan)assert.equal(text.includes('Join Anya'),party>=2)
    }
  }
})
test('Picking projects Nell above the café chair and excludes hidden people',()=>{
  const d=initialPlaza(true)
  d.set([0,1,2.96,1,0,0,-1,1,0,1,0,1,-1,0,0,0])
  assert.equal(pick(d,400,300,800,600),6)
  d[4*(plaza.activity+6)+3]=-8
  assert.notEqual(pick(d,400,300,800,600),6)
})
