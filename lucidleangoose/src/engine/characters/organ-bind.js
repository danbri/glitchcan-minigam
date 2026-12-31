// The lung, heart and diaphragm share the moving rib cage. The brain
// moves in the skull. These cavities have their own interior motion
// (breathing.js). Surface shear from a shoulder or hip cannot drive it.
// Abdominal organs retain their distributed trunk and tissue bindings.
import { boneIndex } from './layer-rig.js'

export function organData({muscles,a}) {
  const indices=muscles.bones.map(b=>boneIndex(b.replace(/\/1$/,''),b.endsWith('/1')?1:0))
  const bone=new Uint8Array(2*a.bone.length), share=a.share.slice()
  const cavity=new Uint8Array(a.corner.length/3)
  const chest=boneIndex('chest'), head=boneIndex('head')
  const walls=new Map([['lungs',chest],['heart',chest],['diaphragm',chest],['brain',head]])
  for(const g of muscles.groups) {
    const frame=walls.get(g.name)
    if(frame===undefined)continue
    for(const i of a.cell.subarray(8*g.first,8*(g.first+g.count)))cavity[i]=frame
  }
  for(let i=0;i<cavity.length;i++) {
    const j=4*i
    if(cavity[i])share.set([255,0,0,0],j)
    // Quantised influences must sum to unity under world translation.
    let sum=0,largest=j
    for(let k=0;k<4;k++) {
      const b=a.bone[j+k]
      bone[8*i+k]=bone[8*i+4+k]=cavity[i] || (b===255?head:indices[b])
      sum+=share[j+k]
      if(share[j+k]>share[largest])largest=j+k
    }
    share[largest]+=255-sum
  }
  return {muscles,a:{...a,bone,share},cavity}
}
