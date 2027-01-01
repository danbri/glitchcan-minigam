// Fixed-weight perturbation study. CSV to stdout. No search or policy updates.
// Run from lucidleangoose with node scripts/ana-stance-response.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {openLab} from './ana-feedback-cma.mjs'
import {materialize} from './ana-feedback-evaluate.mjs'
import {quiet} from './ana-feedback-trials.mjs'
import {verifyMuscleTape} from './ana-muscle-ppo.mjs'
import {interval} from './ana-stability.mjs'

const onset=20*interval
const directions={quiet:[0,0],forward:[9,0],backward:[-9,0],right:[0,9],left:[0,-9]}
const tickets=Object.entries(directions).map(([id,impulse])=>({
  ...quiet()[0],id,shove:{block:20,impulse}
}))
// Bilateral means, except for right-minus-left gluteus medius.
const pools={vasti:[18,19,20],calf:[24,25,26],ta:[27],medRL:[15]}
function sample(s){
  const p=s.physics
  assert.ok(p.right+p.left>0 && p.other===0,'Need foot support')
  const row={
    vx:p.vx,vz:p.vz,copX:p.copX,copZ:p.copZ,rightShare:p.right/(p.right+p.left),
    kneeDeg:(p.kneeR+p.kneeL)*90/Math.PI,
    comHeight:p.com,headPitchDeg:p.headPitch*180/Math.PI,trunkUp:p.up,
    forwardSensor:s.x[0],headCell:s.h[45],offsetCell:s.h[13],speedCell:s.h[67]
  }
  for(const [label,ids] of Object.entries(pools)){
    for(const [kind,value] of [['U',i=>s.command[i]],['A',i=>s.local[4*i]]]){
      row[label+kind]=label==='medRL'?value(ids[0])-value(ids[0]+36):
        ids.reduce((sum,i)=>sum+value(i)+value(i+36),0)/(2*ids.length)
    }
  }
  return row
}
const lab=await openLab(tickets.length)
try{
  console.error(lab.adapter)
  let header=true
  for(const name of ['stand-2','stand-3']){
    const file=new URL('../docs/people-body/proprioception/feedback-'+name+'.json',import.meta.url)
    const actor=materialize(JSON.parse(readFileSync(file)))
    const runs=await lab.record(actor,tickets,31)
    const control=runs[0].path
    assert.equal(onset,480)
    for(const {ticket,path} of runs){
      verifyMuscleTape(actor,path)
      for(const s of path){
        assert.ok(Math.abs(s.seconds-1/240)<1e-8 && s.scale===0)
        if(s.tick<onset){
          assert.deepEqual(s.physics,control[s.tick].physics)
          assert.deepEqual(s.command,control[s.tick].command)
          continue
        }
        const dt=s.tick-onset
        if(dt>240 || dt%6)continue
        const row=sample(s)
        if(header){
          console.log(['recipe','trial','ms',...Object.keys(row)].join(','))
          header=false
        }
        console.log([name,ticket.id,dt*1000/240,...Object.values(row).map(v=>v.toFixed(6))].join(','))
      }
    }
  }
}finally{await lab.close()}
