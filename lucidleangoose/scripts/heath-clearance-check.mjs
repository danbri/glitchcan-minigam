// Contact on ascent vs a landing. Record actual WebGPU states, including
// contacts that do not trigger a change of recovery state.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {ana,mira2,streetCast} from './heath-presets.mjs'
import {trial,recoveryTrace} from './heath-recovery-fixture.mjs'
const hold=process.argv.includes('--hold')
const trials=[]
function add(p,mm,side=1,config={}){
  trials.push(trial(p,15,side,{id:p.id,softLanding:true,settle:true,clearance:true,
    bank:{start:.165,width:.05,rise:mm*.001},...config}))
}
for(const p of [ana,mira2]){
  for(const side of [1,-1]){
    if(hold){add(p,30,side);continue}
    add(p,30,side,{clearance:false})
    for(const mm of [30,0,10,-20])add(p,mm,side)
  }
  if(hold)continue
  add(p,30,1,{early:true})
  add(p,30,1,{late:true})
  for(const mm of [28,32,34,36])add(p,mm,1,{stress:true})
}
if(!hold)for(const p of streetCast)add(p,30,1,{stress:true})
const all=await recoveryTrace(trials,hold?20:5)
const lost=r=>r.y<.99||Math.abs(r.roll)>.6||Math.abs(r.pitch)>.65
let passed=0,street=0,brushes=0,rejected=0,error=0
const lines=['trial,id,kg,side,rise_mm,hold_s,clearance,fall_tick,touch_tick,touch_m_s,absorb_tick,peak_N,gap_mm,slip_mm,depth_mm,share_pct,speed_mm_s,level_mm,launch_mm']
console.log(lines[0])
for(const [i,rows] of all.entries()){
  const t=trials[i],s=rows.at(-1),weight=t.massKg*9.81
  const label=[i,t.id,t.massKg,t.transfer,Math.round(t.bank.rise*1000),
    t.early?1.5:t.late?4.5:3,t.clearance].join(',')
  const max=f=>Math.max(...rows.map(f)),min=f=>Math.min(...rows.map(f))
  const land=rows.findIndex(r=>r.samples===1),absorb=rows.findIndex(r=>r.mode===4)
  const fall=rows.findIndex(lost)
  const support=Math.min(s.r,s.l)/weight
  assert.ok(land>0&&absorb>land,label+' no landing')
  assert.equal(s.firstVy,rows[land].footV,label+' touch velocity')
  const dip=rows.findIndex(r=>r.mode===1)
  assert.ok(dip>0&&Math.abs(rows[dip].launch-rows[dip-1].leadY)<1e-6,label+' reference')
  assert.ok(max(r=>r.pins)<.001&&max(r=>r.depth)<.001,label+' gap or penetration')
  const lead=r=>t.transfer>0?r.r:r.l
  // Independent check of the transition and both pressure filters.
  for(let k=1;k<rows.length;k++){
    const prev=rows[k-1],r=rows[k]
    if(lost(prev))break
    if(prev.mode===3&&lead(prev)>.2*weight){
      if(t.clearance&&prev.footV>=0){
        assert.equal(r.mode,3,label+' ascent at '+k)
        rejected++
      }else assert.equal(r.mode,4,label+' descent at '+k)
    }
    let expected=prev.level
    if(r.mode>=4&&Math.min(prev.r,prev.l)>.036*weight){
      const h=Math.abs(prev.sensed)>.001?Math.max(-.05,Math.min(.05,prev.sensed)):0
      expected+=.24*(h-expected)
    }else if(t.clearance&&r.mode>=4&&!prev.run&&prev.samples>0&&lead(prev)>.2*weight){
      const dy=prev.leadY-prev.launch
      expected+=.24*((dy>.001?t.transfer*Math.min(dy,.045):0)-expected)
    }
    error=Math.max(error,Math.abs(expected-r.level))
    assert.ok(error<1e-6,label+' height at '+k+' error '+error)
  }
  if(t.clearance&&s.firstVy>0)brushes++
  if(t.clearance&&!t.stress){
    assert.ok(rows[absorb-1].footV<0,label+' absorbed an upward contact')
    assert.ok(fall<0&&support>.35&&Math.abs(s.v)<.015,label+' unbalanced')
    assert.ok(min(r=>r.gap)>.06&&max(r=>r.slip)<.008,label+' shoe contact')
    assert.ok(Math.abs(s.level-t.transfer*t.bank.rise)<.002,label+' surface estimate')
    if(t.bank.rise>0){
      const sensed=rows.findIndex(r=>r.level!==0)
      assert.ok(sensed>=absorb&&sensed<rows.findIndex(r=>r.run>0),label+' late height')
    }
    if(t.bank.rise===0)assert.equal(max(r=>Math.abs(r.level)),0)
    if(hold){
      const tail=rows.slice(600)
      const excursion=f=>Math.max(...tail.map(f))-Math.min(...tail.map(f))
      const lighter=Math.min(...tail.map(r=>Math.min(r.r,r.l)/weight))
      const drift=Math.max(excursion(r=>r.rz),excursion(r=>r.lz))
      const speed=Math.max(...tail.map(r=>Math.abs(r.v)))
      console.log('From 5 to 20 seconds',{lighter,drift,speed})
      assert.ok(lighter>.25&&drift<.005&&speed<.025,label+' did not hold')
    }
    passed++
  }else if(!t.clearance&&t.name===ana.name){
    assert.ok(s.firstVy>0&&fall>0,label+' expected a trip in the control')
  }else if(t.stress&&t.bank.rise===.03&&fall<0&&support>.35&&Math.abs(s.v)<.015)street++
  const metrics=[s.peak,min(r=>r.gap)*1e3,max(r=>r.slip)*1e3,max(r=>r.depth)*1e3,
    support*100,s.v*1e3,s.level*1e3,s.launch*1e3]
  lines.push([label,fall<0?'':fall,land,s.firstVy.toFixed(3),absorb,...metrics.map(x=>x.toFixed(2))].join(','))
  console.log(lines.at(-1))
}

if(!hold){
  assert.ok(brushes&&rejected,'Missing upward brushes or force-qualified upward contacts')
  assert.ok(street>=15,'More than one street profile failed')
}
console.log({passed,street,brushes,rejected,maxHeightErrorMetres:error})
if(process.env.TABLE)writeFileSync(process.env.TABLE,lines.join('\n')+'\n')
