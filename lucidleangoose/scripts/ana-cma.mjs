// Plain CMA-ES (Hansen, "The CMA Evolution Strategy: A Tutorial", arXiv 1604.00772).
// Minimises. State is plain JSON, and each generation draws from its own seed, so
// a stopped run resumes exactly.
import {random} from './ana-stability.mjs'

// `diag` keeps only a scale for each parameter (sep-CMA-ES, Ros and Hansen 2008). It learns those scales
// about n/3 times faster, so it is the choice for hundreds of parameters.
export function create(n,{sigma=.3,lambda=4+Math.floor(3*Math.log(n)),seed=1,diag=false}={}){
  if(diag)return {n,lambda,seed,diag,generation:0,sigma,mean:Array(n).fill(0),C:Array(n).fill(1),pc:Array(n).fill(0),ps:Array(n).fill(0)}
  const I=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>Number(i===j)))
  return {n,lambda,seed,generation:0,sigma,mean:Array(n).fill(0),C:I,pc:Array(n).fill(0),ps:Array(n).fill(0)}
}
function constants({n,lambda,diag}){
  const mu=Math.floor(lambda/2)
  const raw=Array.from({length:mu},(_,i)=>Math.log((lambda+1)/2)-Math.log(i+1))
  const sum=raw.reduce((a,b)=>a+b),w=raw.map(x=>x/sum)
  const mueff=1/w.reduce((a,x)=>a+x*x,0)
  const cs=(mueff+2)/(n+mueff+5),cc=(4+mueff/n)/(n+4+2*mueff/n)
  const faster=diag?(n+2)/3:1,c1=Math.min(.5,faster*2/((n+1.3)**2+mueff))
  const cmu=Math.min(1-c1,faster*2*(mueff-2+1/mueff)/((n+2)**2+mueff))
  const ds=1+2*Math.max(0,Math.sqrt((mueff-1)/(n+1))-1)+cs
  return {mu,w,mueff,cs,cc,c1,cmu,ds,chi:Math.sqrt(n)*(1-1/(4*n)+1/(21*n*n))}
}
// Cyclic Jacobi for the symmetric covariance.
export function eigen(M){
  const n=M.length,A=M.map(r=>r.slice()),V=M.map((_,i)=>M.map((_,j)=>Number(i===j)))
  for(let sweep=0;sweep<60;sweep++){
    let off=0
    for(let i=0;i<n;i++)for(let j=0;j<i;j++)off+=A[i][j]**2
    if(off<1e-22)break
    for(let p=0;p<n;p++)for(let q=p+1;q<n;q++){
      if(Math.abs(A[p][q])<1e-300)continue
      const th=(A[q][q]-A[p][p])/(2*A[p][q])
      const t=(th<0?-1:1)/(Math.abs(th)+Math.sqrt(th*th+1)),c=1/Math.sqrt(t*t+1),s=t*c
      for(let k=0;k<n;k++){const a=A[k][p],b=A[k][q];A[k][p]=c*a-s*b;A[k][q]=s*a+c*b}
      for(let k=0;k<n;k++){const a=A[p][k],b=A[q][k];A[p][k]=c*a-s*b;A[q][k]=s*a+c*b}
      for(let k=0;k<n;k++){const a=V[k][p],b=V[k][q];V[k][p]=c*a-s*b;V[k][q]=s*a+c*b}
    }
  }
  return {D:A.map((r,i)=>Math.sqrt(Math.max(1e-16,r[i]))),B:V}
}
export function ask(s){
  const rng=random(s.seed*100003+s.generation*7919+17)
  const normal=()=>Math.sqrt(-2*Math.log(1-rng()))*Math.cos(2*Math.PI*rng())
  if(s.diag)return Array.from({length:s.lambda},()=>s.C.map((c,i)=>s.mean[i]+s.sigma*Math.sqrt(c)*normal()))
  const {D,B}=eigen(s.C)
  return Array.from({length:s.lambda},()=>{
    const z=D.map(d=>d*normal())
    return B.map((row,i)=>s.mean[i]+s.sigma*row.reduce((a,b,k)=>a+b*z[k],0))
  })
}
export function tell(s,xs,costs){
  if(xs.length!==s.lambda||costs.length!==s.lambda||!costs.every(Number.isFinite))throw Error('Invalid generation')
  const {n,sigma}=s,k=constants(s),{D,B}=s.diag?{}:eigen(s.C)
  const order=costs.map((c,i)=>[c,i]).sort((a,b)=>a[0]-b[0]).slice(0,k.mu).map(([,i])=>i)
  const ys=order.map(i=>xs[i].map((v,j)=>(v-s.mean[j])/sigma))
  const y=s.mean.map((_,j)=>ys.reduce((a,r,i)=>a+k.w[i]*r[j],0))
  const Bty=s.diag?null:D.map((d,c)=>B.reduce((a,row,j)=>a+row[c]*y[j],0)/d)
  const white=s.diag?y.map((v,j)=>v/Math.sqrt(s.C[j])):B.map(row=>row.reduce((a,b,c)=>a+b*Bty[c],0))
  const ps=s.ps.map((p,j)=>(1-k.cs)*p+Math.sqrt(k.cs*(2-k.cs)*k.mueff)*white[j])
  const norm=Math.hypot(...ps),g=s.generation+1
  const h=Number(norm/Math.sqrt(1-(1-k.cs)**(2*g))<(1.4+2/(n+1))*k.chi)
  const pc=s.pc.map((p,j)=>(1-k.cc)*p+h*Math.sqrt(k.cc*(2-k.cc)*k.mueff)*y[j])
  const C=s.diag?s.C.map((c,a)=>Math.max(1e-8,(1-k.c1-k.cmu+(1-h)*k.c1*k.cc*(2-k.cc))*c+k.c1*pc[a]**2+k.cmu*ys.reduce((t,r,i)=>t+k.w[i]*r[a]**2,0))):s.C.map((row,a)=>row.map((c,b)=>(1-k.c1-k.cmu+(1-h)*k.c1*k.cc*(2-k.cc))*c+k.c1*pc[a]*pc[b]+
    k.cmu*ys.reduce((t,r,i)=>t+k.w[i]*r[a]*r[b],0)))
  return {...s,generation:g,mean:s.mean.map((m,j)=>m+sigma*y[j]),ps,pc,C,
    sigma:sigma*Math.exp(Math.min(1,(k.cs/k.ds)*(norm/k.chi-1)))}
}
