// A kinematic hand for a transverse bar. Metres, seconds and radians.
// Three links per finger, opposed thumb. The two load sites in the
// dynamics still represent the combined reactions of the digits.
import { Quaternion, Vector3 } from 'three'

const deg=Math.PI/180
const mix=(a,b,t)=>a+(b-a)*t
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))

// Base locations and bone lengths in the grip frame. X increases
// towards the thumb, Y is dorsal, Z continues along the metacarpals.
// Each finger approaches the bar along its own flexion plane.
const layout=[
  ['index', .044,.035,-.036,.066,.044,.031, .015],
  ['middle',.0155,.036,-.039,.069,.047,.033, .015],
  ['ring',-.013,.035,-.037,.067,.045,.031, .0145],
  ['little',-.039,.031,-.032,.061,.041,.027, .0135]
]

function digit([name,x,y,z,l1,l2,l3,radius],index){
  return {name,index,radius,lengths:[l1,l2,l3],angles:[0,0,0],
    joints:[new Vector3(x,y,z),new Vector3(),new Vector3(),new Vector3()]}
}

// A tangent from the previous joint to the padded bar. Keep angles
// continuous across the branch cut at the far side of the grip.
function tangent(y,z,r){
  const theta=Math.atan2(-y,-z)+Math.asin(Math.min(1,r/Math.hypot(y,z)))
  return theta>Math.PI/2?theta-2*Math.PI:theta
}

function wrap(finger,centre,axis,opening){
  const {index,joints,lengths,angles,radius}=finger
  const x=joints[0].x
  const a=(x-centre.x)/Math.max(.5,axis.x)
  const y=centre.y+axis.y*a,z=centre.z+axis.z*a
  const spread=(1.5-index)*.092*opening**3
  const yaw=Math.sin(spread),forward=Math.cos(spread)
  let parent=0
  for(let i=0;i<3;i++){
    const p=joints[i],q=joints[i+1]
    const closed=tangent(p.y-y,p.z-z,radius+.0179-i*.001)
    const bend=i===0?clamp(closed,-.37,.28):clamp(closed-parent,-1.87,-.14)
    const out=(i===0?16-index*4:i===1?-8-index*5:-6-index*2)*deg
    const u=i===0?opening**3:opening
    angles[i]=mix(bend,out,u)
    parent+=angles[i]
    const run=lengths[i]*Math.cos(parent)
    q.set(p.x+run*yaw,p.y+lengths[i]*Math.sin(parent),p.z+run*forward)
  }
}

function oppose(joints,centre,axis,u,dir,pole){
  // The tip meets the near bottom quadrant of the moving bar. As
  // the thumb abducts, extend the two phalanges along the open ray.
  const a=mix(.39,1.04,u)
  const p=joints[0],q=joints[1],r=joints[2],s=joints[3]
  q.set(p.x+.042*Math.sin(a),p.y-.012,p.z+.042*Math.cos(a))
  const dist=(.031-centre.x)/Math.max(.5,axis.x)
  dir.copy(centre).addScaledVector(axis,dist)
  dir.y-=.014
  dir.z-=.030
  dir.sub(q).lerp(pole.set(.023,-.018,.060),u)
  // Swing below the grip before sweeping sideways past the upright.
  dir.y-=.036*u*(1-u)
  dir.z-=.024*u*(1-u)
  const length=clamp(dir.length(),.01,.0669)
  dir.normalize()
  const along=(.037**2-.030**2+length**2)/(2*length)
  pole.set(.55,-1,0)
  pole.addScaledVector(dir,-pole.dot(dir)).normalize()
  r.copy(q).addScaledVector(dir,along).addScaledVector(pole,Math.sqrt(.037**2-along**2))
  s.copy(q).addScaledVector(dir,length)
}

// Construct once. The same endpoints feed the field, shadow projection
// and contact checks. Transient vector storage is reused for each pose.
export function createBarHand(site,side,releaseAt=15/72,entry=[.5,.5,.5,.5]){
  const fingers=layout.map(digit)
  const thumb=[new Vector3(.039,-.013,-.115),new Vector3(),new Vector3(),new Vector3()]
  const o=new Vector3(),x=new Vector3(),y=new Vector3(),z=new Vector3()
  const centre=new Vector3(),axis=new Vector3(),q=new Quaternion()
  const exitPoint=new Vector3(),exitAxis=new Vector3(1,0,0)
  const dir=new Vector3(),pole=new Vector3()
  const v=new Vector3(),sample=[0,0,0],off=site.offset.slice()
  const links=[],channels={},children=[]
  function link(id,a,b,r1,r2,color){
    const start=id+'_a',end=id+'_b'
    const A=channels[start]=[0,0,0],B=channels[end]=[0,0,0]
    links.push({id,a,b,A,B,r1,r2})
    children.push({id,type:'taper',material:{color,finish:'belly'},
      params:{start:{var:start},end:{var:end},r1,r2}})
  }
  const hide=[.045,.032,.028],skin=[.071,.049,.041],pad=[.083,.057,.049]
  const wrist=new Vector3(0,-.026,-.132)
  for(const {name,joints:j,radius:r} of fingers){
    const heel=new Vector3(j[0].x*.77,-.017,-.097)
    link(name+'Heel',wrist,heel,.046,.039,hide)
    link(name+'Palm',heel,j[0],.037,.020,hide)
    link(name+'Prox',j[0],j[1],r+.002,r,skin)
    // Give each knuckle one outer cap. Repeating it on the next
    // segment produces coincident patches of skin in a mesh view.
    link(name+'Mid',j[1],j[2],r-.0006,r-.001,skin)
    link(name+'Tip',j[2],j[3],r-.0016,r-.002,pad)
  }
  link('thenar',new Vector3(.036,-.025,-.103),new Vector3(.045,.002,-.071),.036,.031,hide)
  link('thumbBase',thumb[0],thumb[1],.031,.025,hide)
  link('thumbProx',thumb[1],thumb[2],.024,.019,skin)
  link('thumbTip',thumb[2],thumb[3],.0184,.017,pad)
  const hand={fingers,thumb,links,channels,definition:{type:'smoothUnion',k:.006,children},
    opening:0,opposition:0,pose,release,offsetAt}
  function point(sim,out,k=-1,delta=0){
    if(k>=0)off[k]+=delta
    sim.segmentPoint(site.limb,site.segment,site.t??1,off,sample)
    if(k>=0)off[k]-=delta
    out.fromArray(sample)
    if(k>=0)out.sub(o).normalize()
  }
  function local(out){
    out.set(out.dot(x),out.dot(y),out.dot(z))
  }
  function world(p,out){
    v.copy(o).addScaledVector(x,p.x).addScaledVector(y,p.y).addScaledVector(z,p.z).toArray(out)
  }
  // Recover a segment-load offset from a point on the current hand.
  // This is the inverse of the three signed frame samples in pose().
  function offsetAt(p,out){
    v.fromArray(p).sub(o)
    out[0]=site.offset[0]-v.dot(x)
    out[1]=site.offset[1]-v.dot(z)
    out[2]=site.offset[2]+v.dot(y)
  }
  // During acquisition each finger starts partly open. A straight
  // finger would hit the case. Keep the index as the opening readout.
  function pose(sim,parcel,seconds,grasp){
    point(sim,o)
    point(sim,x,0,-1)
    point(sim,y,2,1)
    point(sim,z,1,-1)
    // Author the gesture in 1/72 s intervals around the release.
    // It is sampled in seconds independently of the render rate.
    const t=15+(seconds-releaseAt)*72
    if(parcel?.rotation&&(grasp!==undefined||parcel.state==='held')){
      q.fromArray(parcel.rotation)
      centre.set(0,parcel.height,0).applyQuaternion(q).add(v.fromArray(parcel.position)).sub(o)
      axis.set(-side,0,0).applyQuaternion(q)
      local(centre)
      local(axis)
      if(grasp!==undefined){
        centre.multiplyScalar(grasp)
        axis.multiplyScalar(grasp)
        axis.x+=1-grasp
      }
    }else{
      const u=smooth((t-15)/6)
      centre.copy(exitPoint).multiplyScalar(1-u)
      axis.copy(exitAxis).multiplyScalar(1-u)
      axis.x+=u
    }
    const returnCurl=1-.62*smooth((t-29)/33)-.38*smooth((t-144)/23)
    hand.opening=grasp===undefined?smooth((t-11)/10)*returnCurl:entry[0]*(1-grasp)
    hand.opposition=grasp===undefined?smooth((t-9)/8)*returnCurl:.96*(1-smooth((grasp-.25)/.75))
    for(let i=0;i<fingers.length;i++)
      wrap(fingers[i],centre,axis,grasp===undefined?hand.opening:entry[i]*(1-grasp))
    oppose(thumb,centre,axis,hand.opposition,dir,pole)
    for(let i=0;i<links.length;i++){
      const l=links[i]
      world(l.a,l.A)
      world(l.b,l.B)
    }
    return channels
  }
  function release(sim,parcel,seconds){
    pose(sim,parcel,seconds)
    exitPoint.copy(centre)
    exitAxis.copy(axis)
  }
  return hand
}
