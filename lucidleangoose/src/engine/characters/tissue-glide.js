// The scapula slides over the thorax. A single connected soft volume
// cannot be welded to both sides of that sliding interface. Diffuse its
// reference attachments through nearby tets, leaving spine and upper
// arm pins fixed. Only the support of the deformable volume changes.
// The original SDF weights still define reference offsets for every view.
import {boneIndex} from './layer-rig.js'

export function slidingSupports({N,matrices,tet,node,bone,share,hold}){
  const mobile=new Set([0,1].flatMap(s=>[boneIndex('scapula',s),boneIndex('clavicle',s)]))
  const shoulder=new Set([...mobile,boneIndex('humerus'),boneIndex('humerus',1)])
  const sites=[],adj=Array.from({length:N},()=>new Set())
  const data=new Float32Array(5*N),ids=new Uint32Array(data.buffer)
  const channels=[...new Set(bone)]
  const weights=Array.from({length:N},()=>new Float64Array(matrices))
  for(let i=0;i<N;i++){
    let area=0
    for(let k=4*i;k<4*i+4;k++){
      weights[i][bone[k]]+=share[k]
      if(shoulder.has(bone[k]))area+=share[k]
    }
    if(area>.001 && (!hold[i] || mobile.has(bone[i*4])))sites.push(i)
  }
  for(let t=0;t<tet.length;t+=4)for(let i=t;i<t+4;i++){
    for(let j=t;j<t+4;j++)if(i!==j)adj[tet[i]].add(tet[j])
  }
  // A sheet spanning the lower ribs and iliac crest must also slide
  // when the gap closes in a side bend. Detect that interface from
  // adjacent influences, without selecting vertices by rest position.
  const pelvis=boneIndex('pelvis'),chest=boneIndex('chest')
  const waist=new Set()
  for(let i=0;i<N;i++){
    if(![pelvis,chest].includes(bone[4*i]))continue
    const across=bone[4*i]===pelvis?chest:pelvis
    if([...adj[i]].some(j=>weights[j][across]>.1)){
      waist.add(i)
      if(!sites.includes(i))sites.push(i)
    }
  }
  // Inverse squared distance at the waist. Give short shoulder edges
  // an extra inverse length factor at the thin scapular interface.
  const links=sites.map(i=>[...adj[i]].map(j=>{
    let d=0
    for(let k=0;k<3;k++)d+=(node[i*3+k]-node[j*3+k])**2
    return [j,1/Math.max(1e-10,waist.has(i)?d:d*Math.sqrt(d))]
  }))
  const tmp=sites.map(()=>new Float64Array(matrices))
  for(let pass=0;pass<8;pass++){
    sites.forEach((i,n)=>{
      const out=tmp[n]
      if(pass>=4 && !waist.has(i))return
      out.fill(0)
      let total=0
      for(const [j,w] of links[n]){
        for(const b of channels)out[b]+=weights[j][b]*w
        total+=w
      }
      for(const b of channels)out[b]=.5*(weights[i][b]+out[b]/total)
    })
    sites.forEach((i,n)=>weights[i].set(tmp[n]))
  }
  for(const i of sites){
    const w=weights[i]
    const bones=channels.slice().sort((a,b)=>w[b]-w[a]).slice(0,4)
    const sum=bones.reduce((v,b)=>v+w[b],0)
    bones.forEach((b,k)=>{
      ids[5*i]|=b<<(8*k)
      data[5*i+1+k]=w[b]/sum
    })
  }
  return ids
}
