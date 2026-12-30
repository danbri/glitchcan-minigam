// Ratios from actual posed world coordinates (metres), rest positions in mm.
export function determinants({node,tet},world){
  function det(p,t){
    const d=(i,k)=>p[3*tet[t+i]+k]-p[3*tet[t]+k]
    const a=d(1,0),b=d(1,1),c=d(1,2),x=d(2,0),y=d(2,1),z=d(2,2)
    return (b*z-c*y)*d(3,0)+(c*x-a*z)*d(3,1)+(a*y-b*x)*d(3,2)
  }
  let min=Infinity,max=0,flips=0,worst,V=0,V0=0
  for(let t=0;t<tet.length;t+=4){
    const r=det(node,t),v=det(world,t)*1e9,J=v/r
    if(J<min)worst=t/4
    min=Math.min(min,J);max=Math.max(max,J);if(J<=0)flips++
    V+=v;V0+=r
  }
  return {min,max,flips,worst,volume:V/V0}
}
