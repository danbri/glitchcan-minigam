// Bake a scalar transverse compliance per thigh from the same SDF volume
// and passive shear matrix used by the high-resolution surface solver.
import {readFileSync,writeFileSync} from 'node:fs'
import {readHeadSdf} from '../../src/engine/characters/skin-shell.js'
import {swingTables} from '../../src/engine/characters/swing.js'
import {tissueSetup} from '../../src/engine/characters/tissue.js'
import {COUNT} from '../../src/engine/characters/layer-rig.js'

export function thighModes(file) {
  const {a,volume}=file
  const {tables}=tissueSetup(file,COUNT)
  const {N,node,start,to,own,K,mass,values}=swingTables(file)
  // Assign each node once, including fixed tissue in the denominator.
  const owner=Int32Array.from(tables.mass,(_,i)=>{
    let best=4*i
    for(let k=best+1;k<4*i+4;k++) if(a.share[k]>a.share[best]) best=k
    return a.bone[best]
  })
  return ['femur','femur/1'].map(name=>{
    const bone=volume.bones.indexOf(name)
    const ids=Array.from({length:N},(_,i)=>i).filter(i=>owner[node[i]]===bone)
    const total=tables.mass.reduce((s,m,i)=>owner[i]===bone ? s+m : s,0)
    if(!ids.length || !(total>0)) throw Error('Missing tetrahedra for '+name)
    // Static unit acceleration K u = M 1. Outside this region the
    // displacement vanishes, so all cross-boundary stiffness stays in Kii.
    const x=new Float64Array(N), r=x.slice(), p=x.slice(), y=x.slice()
    const dot=(v,w)=>ids.reduce((s,i)=>s+v[i]*w[i],0)
    for(const i of ids){ r[i]=mass[i]; p[i]=r[i]/own[i] }
    let rr=dot(r,p)
    const initial=rr
    for(let it=0;it<ids.length && rr>initial*1e-18;it++){
      for(const i of ids){
        y[i]=own[i]*p[i]
        for(let k=start[i];k<start[i+1];k++) y[i]+=K[k]*p[to[k]]
      }
      const step=rr/dot(p,y)
      let next=0
      for(const i of ids){
        x[i]+=step*p[i]
        r[i]-=step*y[i]
        next+=r[i]*r[i]/own[i]
      }
      for(const i of ids) p[i]=r[i]/own[i]+next/rr*p[i]
      rr=next
    }
    // Normalize the mode to a moving fraction and a stationary core.
    // (1ᵀMu)²/(uᵀMu) is the participating mass, uᵀKu = 1ᵀMu.
    const one=dot(mass,x), two=ids.reduce((s,i)=>s+mass[i]*x[i]**2,0)
    const fraction=one*one/(two*total), omega2=one/two
    if(!(rr<initial*1e-16 && fraction>0 && fraction<1 && omega2>0)) throw Error('Invalid thigh mode')
    return {bone:name,nodes:ids.length,fraction,omega2,damping:values.a+values.b*omega2}
  })
}

if(process.argv[1]===new URL(import.meta.url).pathname){
  const data=readFileSync(new URL('../../public/characters/ana-tissue.bin',import.meta.url))
  const modes=thighModes(await readHeadSdf(data.buffer.slice(data.byteOffset,data.byteOffset+data.length)))
  const text=JSON.stringify(modes,null,2)+'\n'
  if(process.argv.includes('--write')) writeFileSync(new URL('../../src/engine/ana/thigh-modes.json',import.meta.url),text)
  console.log(text)
}
