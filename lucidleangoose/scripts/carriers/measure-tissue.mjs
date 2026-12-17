// node scripts/carriers/measure-tissue.mjs > docs/studies/05-figures/after-step.json
import { readFileSync } from 'node:fs'
import { trial } from './stride.mjs'
import { loopWindow } from './loop.mjs'
import { elbowMotion } from './elbows.mjs'
import { J } from '../../src/engine/characters/gait.js'
import { tissueSites } from '../../src/engine/characters/tissue-response.js'

const cast = JSON.parse(readFileSync(new URL('../../docs/studies/05-figures/walk/cast.json', import.meta.url)))
const round = n => Math.round(100*n)/100
const span = values => Math.max(...values)-Math.min(...values)
const rms = values => Math.sqrt(values.reduce((acc,x) => acc+x*x,0)/values.length)
const compliance = 1.65
function measure(profile,speed,hz) {
  const { report, series } = trial(profile, { kg:0, speed, hz, free:true, record:true, compliance })
  const { first,last } = loopWindow(series)
  const mm = f => round(span(series.map(f))*1000)
  const seam = Math.max(...[J.lAnkle,J.rAnkle,J.lWrist,J.rWrist,J.lToe,J.rToe].map(j => {
    const d = [0,1,2].map(k => series[first].joints[3*j+k]-series[last+1].joints[3*j+k])
    return Math.hypot(...d)
  }))
  const result = {
    id:profile.name,speed,hz,falls:report.falls,assist:round(report.assist),
    first,last,seamErrorMm:round(1000*seam),
    strides:round(series[last].phase-series[first].phase),
    pelvisMm:mm(f=>f.joints[3*J.pelvis]),
    wristMm:mm(f=>f.joints[3*J.lWrist+2]),
    leftElbow:elbowMotion(series,J.lShoulder,J.lElbow,J.lWrist),
    rightElbow:elbowMotion(series,J.rShoulder,J.rElbow,J.rWrist),
    bankDeg:round(span(series.map(f=>f.bank))*180/Math.PI),
    bellyMm:mm(f=>f.offset[1]),
    thighMm:mm(f=>f.offset[11]),
  }
  if (profile.name === 'II' && speed === 1.15) {
    const d = Math.round(.055 * hz)
    const acceleration = values => round(rms(values.slice(d,-d).map((x,i) =>
      (values[i+2*d] - 2*x + values[i])*(hz/d)**2)))
    result.sites = tissueSites.map(([name,a,b,t],site) => {
      const axis = site < 3 ? 1 : 2
      const base = series.map(f => (1-t)*f.joints[3*a+axis] + t*f.joints[3*b+axis])
      const travel = series.map((f,i) => base[i]+f.offset[site*3+axis])
      return { name,axis:'xyz'[axis], offsetMm:mm(f=>f.offset[3*site+axis]),
        baseRms:acceleration(base), responseRms:acceleration(travel) }
    })
  }
  return result
}
const runs = []
for (const profile of cast) for (const speed of [.9,1.15,1.4]) {
  for (const hz of profile.name==='II' && speed===1.15 ? [60,72,90] : [72])
    runs.push(measure(profile,speed,hz))
}
console.log(JSON.stringify({
  units:'SI except where marked. Four seconds per run, one second warm-up. Displacements are peak to peak.',
  source:'Soft tissue setting. Response centres before the surface weights. No gain for display.',
  acceleration:'Root mean square of the second difference in m/s² at ±55 ms rounded to samples. One axis per site.',
  seam:'Largest distance from the first replay sample to the next recorded sample after the loop end across both wrists, ankles and toes.',
  compliance,runs,
},null,2))
