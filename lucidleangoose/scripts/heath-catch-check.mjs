import assert from 'node:assert/strict'
import {ana,mira2,streetCast} from './heath-presets.mjs'
import {trial,recoveryTrace} from './heath-recovery-fixture.mjs'
const trials=[ana,mira2].flatMap(p=>[
  ...[15,12,18,-15,30,3].map(k=>trial(p,k)),
  trial(p,15,-1),trial(p,15,1,{recover:false}),trial(p,15,1,{recover:false,limitRoll:true}),
])
for(const [i,p] of streetCast.entries())trials.push(trial(p,15,i%2?-1:1))
for(const p of [ana,mira2])trials.push(trial(p,15,1,{early:true}),trial(p,15,-1,{late:true}))
const all=await recoveryTrace(trials)
const catches=[]
let residual=0
for(const [i,rows] of all.entries()){
  const t=trials[i],end=rows.at(-1),name=i+' '+t.name,dir=t.transfer
  const lost=r=>r.y<.99||Math.abs(r.roll)>.6||Math.abs(r.pitch)>.65
  const max=f=>Math.max(...rows.map(f))
  const first=rows[1]
  const force=t.massKg*9.81
  const measured=t.massKg*(first.v-rows[0].v)-first.shear/120
  residual=Math.max(residual,Math.abs(measured-t.impulse))
  const foot=dir>0?'rz':'lz',height=dir>0?'right':'left'
  assert.ok(rows[0][dir>0?'l':'r']===0&&rows[0][dir>0?'left':'right']>.025,name+' missing single support')
  assert.equal(first.mode,0,name+' anticipated kick')
  if(!t.recover){
    assert.ok(lost(end)&&rows.every(x=>x.mode===0),name+' revisit control')
    console.log(name,t.limitRoll?'limit only':'transfer','lost at',rows.findIndex(lost))
    continue
  }
  if(Math.abs(t.impulse)===30){
    console.log(name,'30 N·s stress, loss tick (-1 if upright)',rows.findIndex(lost))
    continue
  }
  assert.ok(rows.every(r=>!lost(r)),name+' fell')
  if(t.impulse===3){
    assert.ok(rows.every(r=>r.mode===0)&&end.l===0&&Math.abs(end.v)<.002,name+' small correction')
    continue
  }
  assert.ok(end.mode===6&&Math.abs(end.r+end.l-force)<.03*force&&
    Math.min(end.r,end.l)>.28*force&&Math.abs(end.v)<.005,name+' failed to settle')
  if(t.impulse*dir<0){
    assert.ok(rows.every(r=>r.mode===0||r.mode===6),name+' hopped inward')
    continue
  }
  const flight=rows.findIndex(r=>r.l+r.r===0)
  const land=rows.findIndex((r,k)=>k>flight&&r.l+r.r>0)
  const distance=dir*(end[foot]-rows[0][foot])
  const gap=-max(r=>-r.gap)
  const clearance=max(r=>r[height])
  const depth=max(r=>-Math.min(r.right,r.left))
  const peak=max(r=>(r.r+r.l)/force)
  const pins=max(r=>r.pins)
  const slip=max(r=>r.slip)
  const arm=max(r=>r.arm)
  const excess=dir*(first.z+.32*first.v-first.edge)
  const impulse=rows.slice(land,land+12).reduce((v,r)=>v+(r.r+r.l)/120,0)
  const phases=Array.from(new Set(rows.map(r=>Math.floor(r.mode))))
  assert.deepEqual(phases,[0,1,2,3,4,5,6],name+' sequence')
  assert.ok(flight>10&&land>flight+5&&land<90&&clearance>.01&&arm>.15,name+' takeoff')
  assert.ok(distance>.1&&distance<.3&&gap>.035&&max(r=>r.ankle)<.36,name+' placement')
  assert.ok(depth<.001&&pins<.001&&peak<5.5&&slip<.008&&impulse<2.6*force*.1,name+' impact')
  catches.push({flight,land,distance,gap,clearance,depth,peak,pins,slip,arm,excess,impulse})
  if(i===0||i===9)console.log(name,catches.at(-1))
  if(t.impulse===-15&&!t.late&&i<18){
    const other=all[trials.findIndex(v=>v.name===t.name&&v.impulse===15)]
    assert.ok(rows.every((r,k)=>Math.abs(r.z+other[k].z)<.001),name+' mirrored mass centre')
  }
}
console.log(catches.length,'outward recoveries, maximum impulse residual N·s',residual)
for(const key of Object.keys(catches[0])){
  const values=catches.map(r=>r[key])
  console.log(key,Math.min(...values),Math.max(...values))
}
assert.ok(residual<.1)
