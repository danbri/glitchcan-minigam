// Read-only counterparts to detect() and ground() in contacts-gpu.js.
// Pass the condition returned by bodies(module)(ticket.condition). Units are metres.
import {terrain} from '../src/engine/ana/anatomy-gpu.js'
import {sensors,sensorFeedback,sensorTau} from '../src/engine/ana/ctrnn-gpu.js'

export const ankles={right:12,left:15}
export const linkOffset=id=>terrain+64+18*id
const both=f=>Object.fromEntries(Object.entries(ankles).map(([side,id])=>[side,f(id)]))
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const xyz=(v,i)=>[v[i],v[i+1],v[i+2]]

export function soleReader({physical:m,terrain:g}){
  const points=both(()=>[])
  for(let k=0;k<m[7819];k++){
    const o=10000+6*k,kind=m[o],i=m[o+1],a=9000+10*i
    if(kind!==0&&kind!==1)continue
    const id=kind===0?i:m[a+7]
    const foot=id===12?points.right:id===15?points.left:null
    if(foot)foot.push({key:k+1,local:xyz(m,kind===0?o+2:a+3*m[o+2]),r:kind===0?0:m[a+6]+m[o+3]})
  }
  if(!points.right.length||!points.left.length||g.length!==100||!(m[0]>0))throw Error('Invalid body or terrain')
  const scale=m[0]
  // Keep signed gaps, including penetration. On slopes the solver uses the
  // local normal at the sample, not a world-Y ray from the capsule bottom.
  function samples(report){
    if(report.length!==4096)throw Error('Expected a complete Ana display report')
    return both(id=>{
      const a=linkOffset(id)
      const transform=(p,i)=>report[a+i]+dot(xyz(report,a+3+3*i),p)
      return (id===12?points.right:points.left).map(({key,local,r})=>{
        const x=transform(local,0),y=transform(local,1),z=transform(local,2)
        const s=Math.max(0,Math.min(99,x/.16)),k=Math.min(98,Math.floor(s))
        const dy=g[k+1]-g[k],height=g[k]+(s-k)*dy
        const gap=((y-height)/Math.hypot(1,dy/.16)-r)*scale
        if(!Number.isFinite(gap+z))throw Error('Invalid foot pose')
        return {key,x:x*scale,y:(y-r)*scale,z:z*scale,gap}
      })
    })
  }
  const least=(a,b)=>a.gap<=b.gap?a:b
  function lowest(report){
    const p=samples(report)
    return {right:p.right.reduce(least),left:p.left.reduce(least)}
  }

  // Ordinary muscleTape omits the link transforms. On level ground we only
  // need the world-up row in each link's frame. Reconstruct it from adjacent
  // sensor samples and the same joint order and oblique axes as place().
  function fromTape(frame,previous){
    if(!g.every(v=>v===g[0]))throw Error('Use a display report for uneven terrain')
    if(!previous||previous.tick+1!==frame.tick||previous.body!==frame.body)throw Error('Need consecutive frames of one body')
    const alpha=-Math.expm1(-frame.seconds/sensorTau)
    function raw(name,unit=false){
      const i=sensors.indexOf(name),old=previous.x[i],v=old+(frame.x[i]-old)/alpha
      if(unit&&Math.abs(v)>=.99999&&Math.abs(v)<1.00001)return Math.sign(v)*Infinity
      if(!Number.isFinite(v)||Math.abs(v)>=.99999)throw Error('Unavailable or clipped '+name)
      return v-sensorFeedback*old
    }
    // Feedback can clip the dominant gravity component. The other two
    // determine its magnitude because gravity is a unit vector here.
    const up=['X','Y','Z'].map(axis=>-raw('Pelvis gravity '+axis,true))
    const clipped=up.findIndex(v=>!Number.isFinite(v))
    if(clipped>=0){
      const sum=up.reduce((s,v,i)=>s+(i===clipped?0:v*v),0)
      if(!(sum<1))throw Error('Unresolved gravity')
      up[clipped]=Math.sign(up[clipped])*Math.sqrt(1-sum)
    }
    if(Math.abs(dot(up,up)-1)>1e-4)throw Error('Invalid gravity')
    return both(id=>{
      const links=[]
      for(let i=id;i>0;i=m[16384+24*i+3])links.unshift(16384+24*i)
      let y=frame.physics.hip,row=up
      function turn(axis,q){
        const i=(axis+1)%3,j=(axis+2)%3,c=Math.cos(q),s=Math.sin(q),a=row[i],b=row[j]
        row[i]=c*a+s*b
        row[j]=c*b-s*a
      }
      for(const l of links){
        y+=dot(row,xyz(m,l))
        row=[0,1,2].map(i=>dot(row,[m[l+12+i],m[l+15+i],m[l+18+i]]))
        for(let j=m[l+21];j<m[l+21]+m[l+22];j++){
          const skew=m[7920+6*j+5]
          turn(2,skew)
          turn(m[168+12*j],raw('J'+j+' Angle')*Math.PI*m[169+12*j])
          turn(2,-skew)
        }
      }
      return (id===12?points.right:points.left).map(({key,local,r})=>
        ({key,gap:(y+dot(row,local)-r)*scale})).reduce(least)
    })
  }
  return {samples,lowest,fromTape}
}
