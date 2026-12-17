// Geometric contact with a rounded rectangular grip. The kinematic
// fingers can tell us when to attach the load without inventing forces
// for each phalanx. The spring solver owns the reaction at the wrist.
import { Quaternion, Vector3 } from 'three'

// Minimise distance from a tapered link to the box core, minus the two
// radii. Convex in t. Outside the core, the gradient points from the
// clamped point to the sphere centre. A centre inside is a hard failure.
function gap(a,b,r1,r2,h,round){
  const u=b.x-a.x,v=b.y-a.y,w=b.z-a.z,s=r2-r1
  let lo=0,hi=1,result=Infinity
  for(let i=0;i<16;i++){
    const t=(lo+hi)*.5
    const x=a.x+u*t,y=a.y+v*t,z=a.z+w*t
    const dx=x-Math.min(h.x,Math.max(-h.x,x))
    const dy=y-Math.min(h.y,Math.max(-h.y,y))
    const dz=z-Math.min(h.z,Math.max(-h.z,z))
    const d=Math.sqrt(dx*dx+dy*dy+dz*dz)
    result=d-round-r1-s*t
    if(d===0)return result
    if(dx*u+dy*v+dz*w>d*s)hi=t
    else lo=t
  }
  return result
}

export function createBarContact(hand,box){
  const {size,round}=box.params
  const half=new Vector3().fromArray(size).addScalar(-round)
  const offset=new Vector3().fromArray(box.transform.translate)
  const center=new Vector3(),inverse=new Quaternion(),a=new Vector3(),b=new Vector3()
  const names=['little','ring','middle','index','thumb']
  const digits=names.map(name=>hand.links.filter(l=>l.id.startsWith(name)&&!/(Palm|Heel)$/.test(l.id)))
  const gaps=new Float64Array(names.length)
  gaps.fill(Infinity)
  const contact={names,gaps,count:0,mask:0,secure:false,sample}
  function sample(parcel){
    inverse.fromArray(parcel.rotation).invert()
    center.fromArray(parcel.position)
    let mask=0,count=0,deepest=0
    for(let i=0;i<digits.length;i++){
      let closest=Infinity
      for(const link of digits[i]){
        a.fromArray(link.A).sub(center).applyQuaternion(inverse).sub(offset)
        b.fromArray(link.B).sub(center).applyQuaternion(inverse).sub(offset)
        closest=Math.min(closest,gap(a,b,link.r1,link.r2,half,round))
      }
      gaps[i]=closest
      deepest=Math.min(closest,deepest)
      if(closest<=0){mask|=1<<i;count++}
    }
    contact.mask=mask
    contact.count=count
    contact.secure=count===5&&deepest>=-.003
    return contact
  }
  return contact
}
