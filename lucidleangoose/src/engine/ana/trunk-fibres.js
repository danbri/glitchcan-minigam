// Split the active fraction of each SDF muscle tet over its local paths.
// This is a rest-space estimate. No per-frame sampling or GPU readback.
import { articulatedPaths } from '../characters/muscle-body/paths.js'
import { person } from '../characters/muscle-body/model.js'
import { girdlePaths } from './girdle-paths.js'
import { pathGroups, trunkGroups, trunkChannels } from './tissue-drive.js'

const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const sub=(a,b)=>a.map((v,i)=>v-b[i])
export function trunkFibres(file,tables,rest){
  const paths=articulatedPaths(person())
  for(const side of [0,1])for(const p of girdlePaths(rest,side))paths[p.channel]=p
  const groups=pathGroups(trunkGroups)
  const {node,tet,stuff,muscles,T}=tables
  const regions=new Map()
  let lane=muscles
  for(const [r,channels] of groups.entries()){
    const name=trunkGroups[r>>1],index=file.volume.groups.indexOf(name)
    if(index<0)throw Error('Missing tissue region '+name)
    regions.set(2*index+(r&1),channels.map(channel=>{
      const {points,peak}=paths[channel]
      if(points.length!==2)throw Error('Expected a single trunk span')
      const [a,b]=points.map(p=>p.at.map((v,k)=>v+rest[p.body][k]))
      const d=sub(b,a),length=Math.hypot(...d),axis=d.map(x=>x/length)
      if(!(length>0))throw Error('Invalid trunk span')
      // Reference cross-section from peak tension at 0.30 N/mm².
      // Convolve with the 50 mm neighbourhood used in the volume bake
      // to represent uncertainty in the width of each broad muscle.
      const variance=.05**2+peak/(300000*Math.PI)
      return {lane:lane++,axis,score(x){
        const u=sub(x,a),t=Math.max(0,Math.min(length,dot(u,axis)))
        const delta=u.map((v,k)=>v-t*axis[k])
        return Math.log(peak)-dot(delta,delta)/(2*variance)
      }}
    }))
  }
  if(lane!==muscles+trunkChannels.length)throw Error('Unexpected trunk channel count')
  // Zero marks an ordinary one-direction cell. Each additional family
  // stores a recruitment lane, share of active muscle and unit direction.
  const start=new Uint32Array(T),words=[0]
  for(let i=0;i<T;i++){
    const routes=regions.get(file.a.group[i])
    if(!routes || !stuff[9*i+3])continue
    const x=[0,0,0]
    for(let j=0;j<4;j++)for(let k=0;k<3;k++)x[k]+=.25*node[3*tet[4*i+j]+k]
    const scores=routes.map(r=>r.score(x)),max=Math.max(...scores)
    const weights=scores.map(v=>Math.exp(v-max)),total=weights.reduce((a,b)=>a+b)
    start[i]=words.length
    words.push(routes.length)
    routes.forEach(({axis,lane},j)=>words.push(lane,weights[j]/total,...axis))
  }
  return {...tables,muscles:lane,families:{start,data:Float32Array.from(words)}}
}
