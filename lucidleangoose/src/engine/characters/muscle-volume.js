// A small axisymmetric solid for testing a line muscle. SI throughout.
// One centre and a regular ring at each section. The symmetry constraint
// leaves two freedoms per ring, axial position and radius. No imposed bulge.
const {abs,max,min,sin,cos,PI,sqrt} = Math
const sides=8
const area=sides*sin(2*PI/sides)/2 // area of unit circumradius polygon
const taper=t=>.50+.50*sin(PI*t)

// Nine area-equivalent radii, relative to the peak of a sine spindle
// with the same length and volume. Cache once for the walking shader.
export function lineTaper(){
  const r=Array.from({length:9},(_,i)=>taper(i/8))
  let integral=0
  for(let i=1;i<r.length;i++){
    const a=r[i-1],b=r[i]
    integral+=(a*a+a*b+b*b)/24
  }
  return r.map(v=>v*sqrt(.5/integral))
}

// Split a prism between adjacent sections along the low centre to
// high rim diagonals. All neighbours use the same diagonal. Orient each
// tetrahedron so the determinant is positive in the rest configuration.
export function volumeMesh(q){
  const points=[],cells=[],skin=[]
  for(let i=0;i<q.length/2;i++){
    const x=q[2*i],r=q[2*i+1],a=points.length
    points.push([x,0,0])
    for(let j=0;j<sides;j++){
      const phi=2*PI*j/sides
      points.push([x,r*cos(phi),r*sin(phi)])
    }
    if(i===q.length/2-1)break
    const A=a+sides+1
    for(let j=0;j<sides;j++){
      const b=a+1+j,c=a+1+(j+1)%sides,B=A+1+j,C=A+1+(j+1)%sides
      cells.push([a,b,c,C],[a,b,C,B],[a,A,B,C])
      skin.push([b,c,C],[b,C,B])
      if(i===0)skin.push([a,c,b])
      if(i===q.length/2-2)skin.push([A,B,C])
    }
  }
  return {points,cells,skin}
}

// Give the line and solid the same nonzero attachment areas. Spindle
// focus redistributes a profile's radius along its length. Renormalise by
// the exact volume of the tapered intervals after this redistribution.
export function lineSections(rest,belly,focus=0){
  const n=rest.length-2
  if(n<2||n%2||!(belly>0&&focus>=0&&focus<=1&&Number.isFinite(belly)))throw RangeError('Invalid fibre profile')
  const out=new Float64Array(n+2)
  let initial=0,after=0
  for(let i=0;i<=n;i+=2){
    const t=rest[i]/rest[n]
    out[i]=belly*t
    out[i+1]=rest[i+1]*(1+focus*(sin(PI*t)**2-.75))
    if(!i)continue
    const a=rest[i-1],b=rest[i+1],u=out[i-1],v=out[i+1]
    initial+=(rest[i]-rest[i-2])*(a*a+a*b+b*b)
    after+=(out[i]-out[i-2])*(u*u+u*v+v*v)
  }
  if(!(initial>0&&after>0&&Number.isFinite(initial+after)))throw RangeError('Invalid rest sections')
  const scale=sqrt(initial/after)
  for(let i=1;i<=n+1;i+=2)out[i]*=scale
  return out
}

export function muscleVolume(m,{slices=8,damping=1,sheath=1,fixedProfile=false,
  pressure='cell',bulkRatio=100}={}){
  if(![m.restLength,m.volume,m.peakForce,m.tendonRestLength,m.tendonStiffness,m.dashpot]
    .every(v=>v>0&&Number.isFinite(v))||![8,16,32,64].includes(slices)||
    !['cell','section'].includes(pressure)||!(bulkRatio>0&&Number.isFinite(bulkRatio))||
    !(damping>=0&&sheath>=0&&Number.isFinite(damping+sheath)))throw RangeError('Invalid solid or material')
  const n=2*(slices+1),last=n-2,L=m.restLength,dx=L/slices
  const vec=()=>new Float64Array(n)
  const rest=vec(),q=vec(),v=vec(),mass=vec()
  const r=i=>rest[2*i+1]
  // Reuse one eight-section surface when investigating convergence.
  // The earlier study resamples the analytic taper on each mesh.
  const bands=fixedProfile?8:slices
  const profile=new Float64Array(bands+1)
  let volume=0
  for(let i=0;i<=bands;i++){
    const hi=profile[i]=taper(i/bands)
    if(i){
      const lo=profile[i-1]
      volume+=L/bands*area/3*(lo*lo+lo*hi+hi*hi)
    }
  }
  const scale=sqrt(m.volume/volume)
  for(let i=0;i<=slices;i++){
    rest[2*i]=dx*i
    const t=i*bands/slices,k=min(bands-1,Math.floor(t)),f=t-k
    rest[2*i+1]=scale*(profile[k]*(1-f)+profile[k+1]*f)
  }
  q.set(rest)

  const station=[]
  // Total mass of each prism's three families of tetrahedra. Distribute
  // one quarter to each corner before reducing to section coordinates.
  const density=1060,stress=m.peakForce*L/m.volume
  const bulk=bulkRatio*stress, matrix=.45*stress
  for(let i=0;i<slices;i++){
    const a=r(i),b=r(i+1),j=2*i
    const u=area*dx/3,weights=[u*a*a,u*a*b,u*b*b]
    const [p,t,s]=weights.map(w=>w*density/4)
    mass[j]+=3*p+2*t+s
    mass[j+2]+=p+2*t+3*s
    mass[j+1]+=2*p+t
    mass[j+3]+=p+2*t+2*s
    // Keep the eight fibre bands fixed in material space on refinement.
    const phi=(Math.floor(8*i/slices)%2===0?1:-1)*.30
    station.push({a,b,weights,vol:weights[0]+weights[1]+weights[2],ca:cos(phi),sa:sin(phi),
      // Less contractile, stiffer transition at the two attachments.
      end:i+.5<=slices/8||slices-i-.5<=slices/8})
  }

  // Backward Euler as an incremental potential. All strains touch at
  // most two adjacent rings. Store four bands of the positive tangent.
  const g=vec(),H=new Float64Array(n*4),rhs=vec(),old=vec(),candidate=vec()
  let energy,build,minJ,maxJ,integral
  function term(i,k,e,a,b,c,d){
    energy+=.5*k*e*e
    if(!build)return
    const f=k*e
    g[i]+=f*a;g[i+1]+=f*b;g[i+2]+=f*c;g[i+3]+=f*d
    const j=i*4
    H[j]+=k*a*a;H[j+1]+=k*a*b;H[j+2]+=k*a*c;H[j+3]+=k*a*d
    H[j+4]+=k*b*b;H[j+5]+=k*b*c;H[j+6]+=k*b*d
    H[j+8]+=k*c*c;H[j+9]+=k*c*d;H[j+12]+=k*d*d
  }
  function evaluate(z,h,drive,path,derivatives){
    build=derivatives
    energy=integral=0
    minJ=Infinity
    maxJ=-Infinity
    if(build){g.fill(0);H.fill(0)}
    for(let i=1;i<n;i++){
      const k=mass[i]/(h*h),e=z[i]-old[i]-h*v[i]
      energy+=.5*k*e*e
      if(build){g[i]+=k*e;H[i*4]+=k}
    }
    for(let j=0;j<slices;j++){
      const {a,b,weights,vol,ca,sa,end}=station[j]
      const i=2*j,axial=(z[i+2]-z[i])/dx,y=z[i+1]/a,w=z[i+3]/b
      if(min(axial,y,w)<=0)return Infinity
      // These are the exact signed volume ratios of the three tets
      // around each wedge, including the change in section taper.
      const J0=axial*y*y,J1=axial*y*w,J2=axial*w*w
      minJ=min(minJ,J0,J1,J2)
      maxJ=max(maxJ,J0,J1,J2)
      const current=weights[0]*J0+weights[1]*J1+weights[2]*J2
      integral+=current
      if(pressure==='cell'){
        term(i,bulk*weights[0],J0-1,-y*y/dx,2*axial*y/a,y*y/dx,0)
        term(i,bulk*weights[1],J1-1,-y*w/dx,axial*w/a,y*w/dx,axial*y/b)
        term(i,bulk*weights[2],J2-1,-w*w/dx,0,w*w/dx,2*axial*w/b)
      }else{
        // Diagnostic only. Drop the variance of cell volume ratios
        // within this section while preserving its mean penalty.
        const mean=current/vol,d=mean/(axial*dx)
        term(i,bulk*vol,mean-1,-d,axial*(2*weights[0]*y+weights[1]*w)/(a*vol),
          d,axial*(weights[1]*y+2*weights[2]*w)/(b*vol))
      }
      const k=matrix*vol*(end?4:1)
      term(i,k,axial-1,-1/dx,0,1/dx,0)
      term(i,.5*k,y-1,0,1/a,0,0)
      term(i,.5*k,w-1,0,0,0,1/b)
      const u=(a+b)/2/dx,shear=u*(w-y)
      term(i,k,shear,0,-u/a,0,u/b)
      // Thin, bonded hoop restraint around each section.
      const hoop=.18*sheath*stress*PI*(a+b)*dx*sqrt(m.volume/(PI*L))
      term(i,hoop,(y+w)/2-1,0,.5/a,0,.5/b)
      // Tension-only fibres at alternating inclinations. Axial drive
      // shortens the target metric. The tilted direction also samples
      // the shear between the two section scales.
      const fy=sa*(y+w)/2+ca*shear,fx=ca*axial
      const strain=sqrt(fx*fx+fy*fy)
      const pull=strain-1+(end ? .04 : .22)*drive
      if(pull>0){
        const d=ca*fx/strain/dx,du=(sa/2-ca*u)/a,dv=(sa/2+ca*u)/b
        const stiffness=vol*stress/.22
        term(i,stiffness,pull,-d,fy/strain*du,d,fy/strain*dv)
        // The norm of a taut fibre also resists turning. The second
        // derivative in this transverse direction is positive. Include
        // it in the tangent without adding a force or a second energy.
        if(build){
          const e=ca*fy/strain/dx
          term(i,stiffness*pull/strain,0,e,fx/strain*du,-e,fx/strain*dv)
        }
      }
      const change=z[i+2]-z[i]-(old[i+2]-old[i])
      term(i,damping*m.dashpot*slices/h,change,-1,0,1,0)
    }
    const extension=path-m.tendonRestLength-z[last]
    if(extension>0)term(last-2,m.tendonStiffness,extension,0,0,-1,0)
    return energy
  }
  function direction(){
    // Symmetric elimination followed by back substitution. Row zero
    // is the fixed origin. The positive mass diagonal removes null modes.
    for(let i=1;i<n;i++)rhs[i]=-g[i]
    for(let i=1;i<n;i++){
      if(!(H[4*i]>0))throw Error('Invalid tangent')
      const end=min(i+3,n-1)
      for(let j=i+1;j<=end;j++){
        const f=H[4*i+j-i]/H[4*i]
        rhs[j]-=f*rhs[i]
        for(let k=j;k<=end;k++)H[4*j+k-j]-=f*H[4*i+k-i]
      }
    }
    let slope=0
    for(let i=n-1;i>0;i--){
      for(let j=i+1;j<=min(i+3,n-1);j++)rhs[i]-=H[4*i+j-i]*rhs[j]
      rhs[i]/=H[4*i]
      slope+=rhs[i]*g[i]
    }
    return slope
  }
  let path=L+m.tendonRestLength,drive=0,iterations=0,residual=0,peakSpeed=0
  function step(h,length,activation){
    if(!(h>=0&&h<=.02&&length>0&&activation>=0&&activation<=1&&Number.isFinite(length)))throw RangeError('Invalid step')
    if(!h)return
    old.set(q)
    path=length
    drive=activation
    for(iterations=0;iterations<=32;iterations++){
      const start=evaluate(q,h,drive,path,true)
      residual=0
      for(let i=1;i<n;i++)residual=max(residual,abs(g[i]))
      if(!Number.isFinite(start+residual))throw Error('Invalid state')
      if(residual<1e-4)break
      const slope=direction()
      if(!(slope<0))throw Error('No descent')
      let scale=1
      for(;;scale*=.5){
        for(let i=0;i<n;i++)candidate[i]=q[i]+scale*rhs[i]
        const trial=evaluate(candidate,h,drive,path,false)
        if(trial<=start+.0001*scale*slope+max(1e-13,64*Number.EPSILON*start))break
        if(scale<1e-9)throw Error('Step stalled')
      }
      q.set(candidate)
    }
    if(iterations>32)throw Error('Unconverged solid '+residual)
    peakSpeed=0
    for(let i=1;i<n;i++){
      v[i]=(q[i]-old[i])/h
      if(i%2)peakSpeed=max(peakSpeed,Math.hypot(v[i-1],v[i]))
    }
  }
  function sample(){
    return {positions:q.slice(),activation:drive,path,belly:q[last],radius:q[slices+1],
      tension:m.tendonStiffness*max(0,path-m.tendonRestLength-q[last]),
      volume:integral,minJ,maxJ,iterations,residual,peakSpeed}
  }
  old.set(q)
  evaluate(q,1/648,0,path,false)
  return {rest:rest.slice(),mass:mass.slice(),step,sample}
}
