// node scripts/heath-city-reference.mjs > docs/people-body/heath-city-reference.json
// CPU-only test of the shared Wharf and Titan City gait at Earth gravity.
// Compare planner and solved joints. No rendering or far-mesh animation.
// Seed 11 is the reference adult in tests/people-stance.test.js.
import assert from 'node:assert/strict'
import { bodyParams, J, gaitShape } from '../src/engine/characters/gait.js'
import { createCharacters, placeIndex } from '../src/engine/characters/system.js'
import { measureContact } from './person-body-measure.mjs'

const hz = 72, dt = 1/hz, speed = 1.03, warm = 2, seconds = 6, bumpFrame = 4*hz
const closing = .60
const b = bodyParams(11), gait = gaitShape(b,speed)
const deg = (x,y) => Math.atan2(x,y)*180/Math.PI
function sample(p) {
  const a = p.pose
  const line = (l,r) => deg(a[3*r+2]-a[3*l+2], a[3*l]-a[3*r])
  const centre = k => (a[3*J.lShoulder+k]+a[3*J.rShoulder+k]-a[3*J.lHip+k]-a[3*J.rHip+k])/2
  const hipYawDeg = line(J.lHip,J.rHip), shoulderYawDeg = line(J.lShoulder,J.rShoulder)
  return {
    pitchDeg:deg(centre(2),centre(1)), hipYawDeg, shoulderYawDeg, twistDeg:shoulderYawDeg-hipYawDeg,
    pelvisYmm:1000*a[3*J.pelvis+1], toeYmm:1000*a[3*J.lToe+1],
    phase:p.phase, speedMps:p.speed, rootZmm:1000*p.z, pushSpeedMps:p.pushSpeed, stumbleMm:1000*p.stumble[1]
  }
}
function trial(bodies,push){
  const places = placeIndex([{ id:'home:test',kind:'home',x:0,z:0 }],{x0:-20,x1:20,z0:-20,z1:20})
  const sys = createCharacters({ count:1,seed:11,brain:'agent',hoursPerSecond:0,places,lod:{bodies} })
  const p = sys.people[0]
  const scale = b.weight*b.H/1.7
  Object.assign(p,{ body:b,phase:b.phase0,r:.19+.08*scale,mass:45+50*scale,indoors:false,
    x:0,z:0,heading:0,speed,carry:0,bag:false,coat:false,dress:{outfit:'casual',features:0} })
  p.w.walk = 1
  const rows = []
  for(let i=0;i<(warm+seconds)*hz;i++){
    if(i%(3*hz)===0)sys.steer(p.id,{move:[0,speed/(1.2*b.pace)],duration_s:5})
    // One frame of rear contact at 0.60 m/s closing speed, 8.33 mm overlap.
    const personBody = push && i===bumpFrame
      ? {x:0,z:p.z+(speed+closing)*dt-p.r-.30,r:.30,vx:0,vz:speed+closing}:null
    sys.update(dt,{personBody})
    if(i>=warm*hz) {
      assert.equal(Boolean(p.nearBody),Boolean(bodies))
      assert.ok(Math.abs(p.heading)<1e-9 && Math.abs(p.speed-speed)<1e-9)
      rows.push(sample(p))
    }
  }
  const bumps = sys.events.filter(e=>e.kind==='bump').length
  assert.equal(bumps,Number(push))
  assert.equal(p.nearBody?.falls ?? 0,0)
  sys.dispose()
  return {rows,bumps}
}
function compare(bodies){
  const base=trial(bodies,false), hit=trial(bodies,true)
  const summarize = (keys,f) => Object.fromEntries(keys.map(k=>[k,f(k)]))
  const range = summarize(['pitchDeg','hipYawDeg','shoulderYawDeg','twistDeg','pelvisYmm','toeYmm'],k=>{
    const a=base.rows.map(r=>r[k]), lo=Math.min(...a),hi=Math.max(...a)
    return {min:lo,max:hi,span:hi-lo}
  })
  const d = (i,k)=>hit.rows[i][k]-base.rows[i][k]
  const at=bumpFrame-warm*hz
  const fields = ['pitchDeg','twistDeg','pelvisYmm','toeYmm','phase','speedMps','rootZmm','pushSpeedMps','stumbleMm']
  const peakAbsDelta=summarize(fields,k=>Math.max(...hit.rows.slice(at,at+hz).map((_,i)=>Math.abs(d(at+i,k)))))
  const cycles = base.rows.at(-1).phase-base.rows[0].phase
  return {stepsPerMinute:120*cycles*hz/(base.rows.length-1),range,bumps:hit.bumps,peakAbsDelta,
    deltaAt1s:summarize(['pitchDeg','phase','rootZmm','stumbleMm'],k=>d(at+hz,k))}
}
const results={speedMps:speed,hz,warmupS:warm,sampleS:seconds,body:{seed:b.seed,heightM:b.H,paceMps:b.pace},
  strideM:gait.Lc,stanceFraction:gait.beta,rearPush:{frame:bumpFrame,frames:1,closingMps:closing},
  planner:compare(0),near:compare(1),
  standaloneContact:measureContact(b,{seconds,warm,dt,speed,roll:true})}
console.log(JSON.stringify(results,(_,x)=>typeof x==='number'?+x.toFixed(6):x,2))
