import { forearmPaths } from './forearm-paths.js'

// Rest-space fit only. Each SDF muscle fraction is allocated once. A
// narrow Gaussian keeps antagonists on opposite sides of the forearm.
// The four nearest contributors bound the per-cell GPU workload.
function span({points,peak}, lane, rest) {
  const [a,b] = points.map(({body,at})=>at.map((v,k)=>v+rest[body][k]))
  const delta = b.map((v,k)=>v-a[k]), length = Math.hypot(...delta)
  if (!(length>0)) throw Error('Empty forearm span')
  const axis = delta.map(v=>v/length)
  // A 10 mm uncertainty in the coarse tet fit, plus the variance
  // along one diameter of a circular cross-section at 0.30 N/mm².
  const variance = .01**2 + peak/(4*Math.PI*300000)
  const prior = Math.log(peak/variance)
  return {lane,axis,score(x) {
    const d = x.map((v,k)=>v-a[k])
    const t = Math.max(0,Math.min(length,d.reduce((s,v,k)=>s+v*axis[k],0)))
    const squared = d.reduce((s,v,k)=>s+(v-t*axis[k])**2,0)
    return prior-squared/(2*variance)
  }}
}

export function forearmFibres(file,tables,rest) {
  const {node,tet,stuff,T,families} = tables
  const group = file.volume.groups.indexOf('forearm')
  if (group<0) throw Error('Missing forearm muscle volume')
  let muscles = tables.muscles
  const paths = [0,1].map(side=>forearmPaths(rest,side).map(p=>span(p,muscles++,rest)))
  const start = families.start.slice(), words = Array.from(families.data)
  for (let i=0;i<T;i++) {
    const g=file.a.group[i]
    if ((g>>1)!==group || !stuff[9*i+3]) continue
    if (start[i]) throw Error('Forearm already assigned')
    const x=[0,0,0]
    for(let j=0;j<4;j++)for(let k=0;k<3;k++)x[k]+=.25*node[3*tet[4*i+j]+k]
    const local=paths[g&1].map(p=>({...p,value:p.score(x)}))
      .sort((a,b)=>b.value-a.value).slice(0,4)
    const weights=local.map(p=>Math.exp(p.value-local[0].value))
    const total=weights.reduce((a,b)=>a+b)
    start[i]=words.length
    words.push(local.length)
    local.forEach(({lane,axis},j)=>words.push(lane,weights[j]/total,...axis))
  }
  return {...tables,muscles,families:{start,data:Float32Array.from(words)}}
}
