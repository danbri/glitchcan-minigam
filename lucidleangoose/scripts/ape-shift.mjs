// Hold the final pitch and rearward offset fixed. Change when Crumb shifts
// towards them. Run after scripts/ape-release.mjs.
// node scripts/ape-shift.mjs > docs/studies/05-figures/ape-shift.json
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { checkRelease } from './ape-release.mjs'
import { encode } from './ape-handover.mjs'

export const shifts = {
  early:{start:1.45,duration:.98},
  slow:{start:1.65,duration:.98},
  long:{start:1.45,duration:1.20}
}

export function shiftTrial(timing, row) {
  if (!Object.hasOwn(shifts,timing)) throw Error('Unknown shift timing')
  const {top,phase,side,hz,actualPhase,go,free,held,limited,peakPad,bad,gaps,ok,trace} =
    checkRelease('both',row,shifts[timing])
  if (+actualPhase.toFixed(8)!==row.actualPhase || go!==row.go || free!==row.free)
    throw Error('Motion changed before shift')
  return {timing,top,phase,side,hz,actualPhase,go,free,held,limited,peakPad,bad,gaps,ok,late:trace?.late}
}

if(import.meta.url===pathToFileURL(process.argv[1]??'').href){
  const controls=JSON.parse(readFileSync(new URL('../docs/studies/05-figures/ape-release.json',import.meta.url)))
    .filter(r=>r.id==='both')
  // Screen three timings on seven failures, then test the last on all other stops.
  const results=Object.keys(shifts).flatMap(id=>controls.filter(r=>!r.ok||id==='long').map(r=>shiftTrial(id,r)))
  console.log(encode({shifts,results}))
}
