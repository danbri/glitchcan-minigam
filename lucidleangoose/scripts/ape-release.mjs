// node scripts/ape-release.mjs > docs/studies/05-figures/ape-release.json
// Inspect pressure, the solver's contact candidate and the reach command separately.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { hull, supportMargin } from '../src/engine/characters/whole-body.js'
import { bodyFor, choices } from './ape-swing.mjs'
import { stopTrial } from './ape-stop.mjs'
import { aims } from './ape-grip.mjs'
import { encode, variants } from './ape-handover.mjs'

export const policies = {
  planned: {},
  measured: {support:'measured'},
  both: {support:'both'},
  commit: {support:'both',commit:true}
}
export function cases() {
  const rows = JSON.parse(readFileSync(new URL('../docs/studies/05-figures/ape-handover.json',import.meta.url)))
    .filter(r=>r.id==='both').map(({top,phase,hz,side})=>({top,phase,hz,side}))
  for (const top of [1.35,1.55,1.75,1.95]) for (const hz of [60,72,90])
    for (const side of [-1,1]) for (const phase of [5/16,13/16]) rows.push({top,phase,hz,side})
  return rows
}

export function checkRelease(id,{top,phase,side,hz},shift) {
  if (!Object.hasOwn(policies,id)) throw Error('Unknown release rule')
  const record = (top===1.3 && phase===9/16 && side===1 && (hz===60 || hz===72)) ||
    (top===2 && phase===11/16 && side===-1 && hz===72)
  const trace = record ? {ticks:[],late:[]} : undefined
  const gaps = []
  const name = side>0 ? 'foreL' : 'foreR'
  let step=0, go=null, free=null, lost=null, withdrawals=0, previous=false, release=null
  let outside=0, missing=0, recontact=0, early=0, doubleLoss=0
  let sample, waited=0
  const result = stopTrial({top,phase,side,hz,method:'short',base:bodyFor('ease'),lead:choices.ease.lead,
    aim:{...aims.track,...policies[id]},...variants.both,shift,
    beforeReach({sim,wb}) {
      // Read the exact state seen by the controller before each command.
      // The next contact solve can change both the flag and the force.
      const advance = wb.step
      const others = sim.limbs.filter(l=>l.name!==name)
      const hand = sim.limb(name)
      if(trace) trace.target = others.map(l=>[wb.goals.holds[l.name][0], wb.goals.holds[l.name][2]])
      wb.step = (dt,options) => {
        if (go===null) {
          waited+=dt
          const c=wb.centreOfMass()
          const measured=others.every(l=>l.contact && l.force[1]>.01*wb.weight) ?
            supportMargin(hull(others.map(l=>[l.end[0],l.end[2]])),[c[0],c[2]]) : null
          sample={candidate:!!hand.contact,force:hand.force[1],measured,timeout:waited>=wb.goals.reach[name].wait}
        }
        return advance(dt,options)
      }
    },
    observe({sim,wb,loaded},stage) {
      const hand=sim.limb(name), carrying=loaded(hand), command=wb.state.going[name]
      if (go===null && command) {
        go=step
        release={...sample,planned:wb.state.margin}
      }
      if (previous && !command) withdrawals++
      previous=command
      if (!carrying) free??=step
      if (!hand.contact) lost??=step
      if (stage==='reach' && !carrying && !command) early++
      if (stage==='reach' && !carrying && !loaded(sim.limb(side>0?'foreR':'foreL'))) {
        doubleLoss++
        const last = gaps.at(-1)
        if (last && last[1]===step) last[1]++
        else gaps.push([step,step+1])
      }
      // Most failures occur as the postural shift ends, long after the
      // first reach command. Keep a second half second at full resolution.
      const draw = record && (step<=360 || (step>=1620 && step<=1980))
      if (draw || (stage==='reach' && !carrying)) {
        const c=wb.centreOfMass()
        const pads=sim.limbs.filter(l=>l.name!==name)
        const ready=pads.every(loaded)
        const points=pads.map(l=>[l.end[0],l.end[2]])
        const margin=ready ? supportMargin(hull(points),[c[0],c[2]]) : null
        if (stage==='reach' && !carrying) {
          if (!ready) missing++
          else if (!(margin>0)) outside++
        }
        if (draw) {
          const mm=v=>Math.round(1000*v)
          // command, contact flag, above threshold, vertical N, margin mm,
          // body x,z and three remaining pad pairs in mm, loaded mask.
          const frames = step<=360 ? trace.ticks : trace.late
          frames.push([+command,+!!hand.contact,+carrying,Math.round(hand.force[1]),
            ready?mm(margin):null,mm(c[0]),mm(c[2]),...points.flat().map(mm),
            pads.reduce((m,l,i)=>m|(+loaded(l)<<i),0)])
        }
      }
      if (stage==='reach' && carrying && step>=1800) recontact++
      step++
    }
  })
  const {actualPhase,ready,transfer,trial,ok}=result
  const {held,limited,initialPad,peakPad,pass}=trial
  const bad=[trial.phases.reach.bad,trial.bad,trial.phases.release.bad]
  if (bad[0]!==missing+outside+recontact) throw Error('Unclassified approach sample')
  return {id,top,phase,side,hz,actualPhase,ready,low:transfer.low,go,free,lost,release,withdrawals,
    early,doubleLoss,gaps,outside,missing,recontact,bad,held,limited,initialPad,peakPad,pass,ok,trace}
}
export function run(id) {
  return cases().map(r=>checkRelease(id,r))
}
if (import.meta.url===pathToFileURL(process.argv[1]??'').href) {
  const ids=process.argv.length>2 ? process.argv.slice(2) : Object.keys(policies)
  console.log(encode(ids.flatMap(run)))
}
