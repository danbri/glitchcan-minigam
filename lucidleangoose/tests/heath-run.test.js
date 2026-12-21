import test from 'node:test'
import assert from 'node:assert/strict'
import {runningRig,runStride} from '../src/engine/characters/avbd-run.js'
import {sole,soleDrop} from '../src/engine/characters/reflex-balance.js'
import {ana,mira2} from '../scripts/heath-presets.mjs'
import {referenceBank} from '../src/engine/characters/run-control.js'
import policy from '../src/engine/characters/run-policy.json' with {type:'json'}
import training from '../docs/people-body/run-training.json' with {type:'json'}
import motion from '../docs/people-body/run-reference.json' with {type:'json'}

for(const p of [ana,mira2])test(p.id+' starts at rest, with closed pins and one grounded toe',()=>{
  const {links,mass,rig,rest,rise}=runningRig(p)
  const parents=new Uint32Array(rig.buffer)
  const near=(a,b)=>assert.ok(Math.abs(a-b)<2e-7,a+' != '+b)
  assert.equal(mass,p.kg)
  assert.equal(rest.length,runStride)
  assert.equal(links.filter(l=>l[1]>0).length,12)
  near(links.reduce((s,l)=>s+l[1],0),1)
  near(links[15][1],.082)
  near(links[15][6],.552+rise)
  function world(i,x,y){
    const a=rest[16*i+2],s=Math.sin(a),c=Math.cos(a)
    return [rest[16*i]+x*c+y*s,rest[16*i+1]+y*c-x*s]
  }
  for(const [i,[parent,fraction,r]] of links.entries()){
    if(!fraction)continue
    assert.equal(parents[8*i],parent)
    near(rig[8*i+1],fraction)
    near(rig[8*i+2],r*r)
    assert.ok(r>0)
    assert.ok(rest.slice(16*i+4,16*i+7).every(x=>x===0))
    if(!i)continue
    const joint=world(i,rig[8*i+4],rig[8*i+5])
    world(parent,rig[8*i+6],rig[8*i+7]).forEach((value,k)=>near(value,joint[k]))
  }
  const pads=[5,6].flatMap(i=>sole.map(x=>world(i,x-links[i][3],-soleDrop-links[i][4])[1]))
  near(Math.min(...pads),0)
  assert.equal(pads.filter(h=>h<1e-5).length,1)
  assert.equal(pads.indexOf(Math.min(...pads))%2,1)
})

test('live policy uses the fitted actor and only the two training recordings',()=>{
  assert.equal(policy.actor.length,22)
  assert.deepEqual(policy.actor,training.withPrior.actor)
  assert.equal(training.testClip,'16_35')
  const rows=[]
  for(const name of ['02_03','09_01']){
    const {frames,hz}=motion.clips.find(c=>c.id===name)
    for(let i=1;i+4<frames.length;i+=2)for(const side of [0,1]){
      const pose=j=>frames[j].filter((_,k)=>k%2===side)
      const rate=k=>hz*(pose(i+1)[k]-pose(i-1)[k])/2
      rows.push(...pose(i),.06*rate(0),.08*rate(1),Number(name==='09_01'),...pose(i+2),...pose(i+4))
    }
  }
  assert.equal(referenceBank.length,rows.length)
  rows.forEach((x,i)=>assert.ok(Math.abs(x-referenceBank[i])<6e-7,'Reference mismatch at '+i))
})
