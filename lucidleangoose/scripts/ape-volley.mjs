// node --no-warnings scripts/ape-volley.mjs > docs/studies/05-figures/ape-volley.json
import assert from 'node:assert/strict'
import { createVolley,volley } from '../src/worlds/crumb-volley.js'

const r=n=>Math.round(1e5*n)/1e5
const samples=[]
function take(tick){
  const g=createVolley(),{ape,strike,parcel:ball}=g,solve=ape.sim.solve
  const contact=solve.onContactStep
  let minPads=4,maxDepth=0,steps=0,contactSteps=0,firstLink=null
  const impulse=[0,0,0],v0=[]
  solve.onContactStep=h=>{
    assert.ok(Math.abs(h-1/720)<1e-12)
    steps++
    if(ball.state==='air'){
      for(let i=0;i<3;i++){
        impulse[i]-=h*strike.force[i]
        const expected=v0[i]+impulse[i]/ball.mass-(i===1?steps*h*9.81:0)
        assert.ok(Math.abs(expected-ball.velocity[i])<1e-9)
      }
    }
    if(strike.normalN>0){
      firstLink??=strike.normal.id
      maxDepth=Math.max(maxDepth,strike.depth)
      contactSteps++
      if(tick===volley.replay)samples.push({step:steps,link:strike.normal.id,
        normalN:r(strike.normalN),handForceN:strike.force.map(r),depthMm:r(strike.depth*1000),
        ballVelocityAfter:ball.velocity.map(r),spinAfter:ball.rate.map(r)})
    }
    minPads=Math.min(minPads,ape.sim.limbs.filter(ape.loaded).length)
    contact(h)
  }
  assert.ok(g.fire())
  v0.push(...ball.velocity)
  let green=false
  while(g.tick<200&&g.phase!=='done'){
    if(g.tick===tick){
      green=g.cue
      assert.ok(g.fire())
      assert.ok(!g.fire())
    }
    g.step()
  }
  assert.equal(g.phase,'done')
  assert.equal(steps,g.tick*10)
  assert.equal(g.arrival.hit,green)
  assert.equal(minPads,3)
  return {strikeTick:tick,green,firstLink,contactSteps,startMs:g.first==null?null:r(g.first*1000),
    peakNormalN:r(g.peak),maxOverlapMm:r(maxDepth*1000),impulseNs:impulse.map(r),spinRadS:r(g.spin),minPads,
    deckMs:r(g.arrival.time*1000),offsetMm:[g.arrival.x,g.arrival.z].map(q=>r(q*1000)),
    result:g.score?'bot':g.arrival.water?'water':'quay'}
}
const trials=[take(null)]
for(let t=0;t<56;t++)trials.push(take(t))
const hits=trials.filter(t=>t.result==='bot').map(t=>t.strikeTick)
assert.deepEqual(hits,[32,33,34,35,36,37,38,39])
console.log(JSON.stringify({title:'Return serve',units:'SI except where indicated',
  controlHz:72,physicsHz:720,ballKg:volley.mass,radiusM:volley.radius,gravity:9.81,
  hits,replay:{strikeTick:volley.replay,samples},trials},null,2))
