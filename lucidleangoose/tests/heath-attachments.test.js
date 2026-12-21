import test from 'node:test'
import assert from 'node:assert/strict'
import {stanceModel} from '../src/engine/characters/reflex-bind.js'
import {paths,kneeOffset} from '../src/engine/characters/reflex-balance.js'

test('both distal knee tendon anchors enter the shank shape on each side',()=>{
  const model=stanceModel()
  for(const side of [-1,1])for(const path of paths.slice(4,6)){
    const x=kneeOffset[0]+path.from[0],y=kneeOffset[1]+path.from[1],z=side*path.lateral[0]
    let best=Infinity
    for(let i=0;i<model.length;i+=12){
      if(model[i]!==1)continue
      const a=model[i+7],c=Math.cos(a),s=Math.sin(a)
      const dx=x-model[i+1],dy=y-model[i+2],dz=z-model[i+3]
      best=Math.min(best,Math.hypot((c*dx-s*dy)/model[i+4],(s*dx+c*dy)/model[i+5],dz/model[i+6]))
    }
    assert.ok(best<1,path.id+' misses shank on side '+side)
  }
})
