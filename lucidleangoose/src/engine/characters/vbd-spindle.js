// A suspended test specimen, not a measured anatomical reconstruction.
// Conforming prisms give the muscle and outer layer shared interface
// vertices. The lower end carries the added mass, with no prescribed path.
export function spindle({layers=12,sides=12,load=.18}={}){
  if(!Number.isInteger(sides)||sides<6||sides%2||!Number.isInteger(layers)||layers<6||!Number.isFinite(load)||load<0)
    throw Error('Invalid VBD specimen')
  const points=[],fixed=[],addedMass=[],tets=[],materials=[],kinds=[]
  const row=1+2*sides,height=.286
  const muscle={rho:1060,mu:6500,lambda:45000,kd:.00012,strength:54000}
  const tendon={rho:1110,mu:48000,lambda:135000,kd:.00012}
  const fat={rho:920,mu:1800,lambda:21000,kd:.0002}
  const index=(i,j,r)=>i*row+(r-1)*sides+(j+sides)%sides+1
  for(let i=0;i<=layers;i++){
    const t=i/layers,y=.143-height*t
    const belly=Math.pow(Math.sin(t*Math.PI),1.48)*(1.13-.34*t)
    points.push([0,y,0])
    for(const ring of [1,2]){
      const radius=.012+.025*belly+(ring===2?.005+.005*belly:0)
      for(let j=0;j<sides;j++){
        const angle=2*Math.PI*j/sides
        points.push([radius*Math.cos(angle),y,.9*radius*Math.sin(angle)])
      }
    }
    for(let j=0;j<row;j++){
      if(!i)fixed.push(j)
      addedMass.push(i===layers?load/row:0)
    }
  }
  // Split each triangular prism on the diagonal from the lower index
  // in this slice to the higher index in the next, including at the seam.
  function prism(triangle,kind){
    const [a,b,c]=triangle.sort((u,v)=>u-v)
    tets.push([a,b,c,c+row],[a,b,b+row,c+row],[a,a+row,b+row,c+row])
    for(let k=0;k<3;k++){
      materials.push([muscle,fat,tendon][kind])
      kinds.push(kind)
    }
  }
  for(let i=0;i<layers;i++)for(let j=0;j<sides;j++){
    const a=index(i,j,1),b=index(i,j+1,1),c=index(i,j,2),d=index(i,j+1,2)
    prism([i*row,a,b],i===0||i===layers-1?2:0)
    prism([a,b,d],1);prism([a,c,d],1)
  }
  return {points,tets,fixed,addedMass,materials,kinds,tip:layers*row,row,layers,sides,index}
}

// Use the actual rest inverse to measure volume preservation, including
// inversion. Individual tet ratios matter even if the total looks fine.
export function volumes(mesh,xyz=mesh.points.flat()){
  return mesh.tets.map(([a,b,c,d])=>{
    const edge=i=>[0,1,2].map(k=>xyz[3*i+k]-xyz[3*a+k])
    const [p,q,r]=edge(b),[s,t,u]=edge(c),[x,y,z]=edge(d)
    return (p*(t*z-u*y)+q*(u*x-s*z)+r*(s*y-t*x))/6
  })
}

// Identical external inputs for numerical checks and interactive replay.
// One second at 120 Hz. No joint angles or position targets.
export function loadCycle(tick,travel=0){
  const t=tick%120
  const pressed=t>=30&&t<90
  // Start clear of the bulging muscle, advance 36 mm, hold the same
  // final depth as the discontinuous test, then withdraw after step 90.
  if(travel>0&&t>=30&&t<90+travel){
    const s=Math.min(1,(t-(pressed?29:89))/travel)
    const u=s*s*(3-2*s)
    return {shortening:t<60?.36:0,penalty:900,probe:[pressed?.100-.036*u:.064+.036*u,-.008,0,.035]}
  }
  return {shortening:t<60?.36:0,penalty:900,probe:pressed?[.064,-.008,0,.035]:[0,0,0,0]}
}
