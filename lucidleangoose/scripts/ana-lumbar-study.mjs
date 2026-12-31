// Compare the shipped line with two experimental posterior guides.
// Operate on a private set of routes. Never write the app's body table.
import { person } from '../src/engine/characters/muscle-body/model.js'
import { articulatedPaths, pathState } from '../src/engine/characters/muscle-body/paths.js'
import { createPerson, kinematics } from '../src/engine/characters/muscle-body/solve.js'
import { pathToFileURL } from 'node:url'

export function lumbarRoutes(model,radiusMm){
  const paths=articulatedPaths(model).filter(p=>p.name==='Longissimus thoracis')
  if(radiusMm===0)return paths
  for(const p of paths){
    // Reuse the signed transverse wrap. The upper attachment stays in
    // the upper half-plane across the atan2 cut from the sacral origin.
    const seg=p.segments[0],a=seg.a,r=-radiusMm/1000
    if(!(r<0&&-r<Math.hypot(a[0],a[1])))throw RangeError('Invalid lumbar guide')
    const start=-Math.atan2(a[1],a[0])-2*Math.PI+Math.acos(-r/Math.hypot(a[0],a[1]))
    seg.hip={r,start}
  }
  return paths
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const s=createPerson(person())
  s.q.fill(0)
  for(const radiusMm of [0,32,42]){
    const paths=lumbarRoutes(s.model,radiusMm)
    let worst=-Infinity,angles
    for(let bend=-20;bend<=70;bend+=5)for(let lean=-30;lean<=30;lean+=5)for(let twist=-40;twist<=40;twist+=5){
      s.q.set([bend,lean,twist].map(v=>v*Math.PI/180))
      kinematics(s)
      for(const path of paths){
        const arm=pathState(path,s).arms[0]*1000
        if(arm>worst){worst=arm;angles=[bend,lean,twist]}
      }
    }
    console.log(JSON.stringify({radiusMm,leastExtensionArmMm:-worst,angles}))
  }
}
