// The face of Ana in plain clay, without hair and without a graphics chip. Reason and use: skill faces, "Clay view".
// node scripts/clay-head.mjs <out.ppm> <size> <face.js>:<wide>:<age> ...   One row for each face.js: front, three-quarter, side. Env: YAW, DIST, SPAN.
import { readFileSync as r, writeFileSync } from 'node:fs'
const D=new URL('../docs/studies/faces/',import.meta.url).pathname,[,,out,size,...rows]=process.argv,S=+size,AA=2,N=S*AA
const {Reflexes}=await import(D+'drive.js'),{RESTING}=await import(D+'expressions.js')
const ab=f=>{const x=r(D+f);return x.buffer.slice(x.byteOffset,x.byteOffset+x.length)},yaws=(process.env.YAW??'0,-38,-90').split(',').map(Number),dist=+(process.env.DIST??1.1),span=+(process.env.SPAN??.30)
const nrm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((v,i)=>v-b[i])
const img=new Uint8Array(3*S*yaws.length*S*rows.length)
for(const [ri,row] of rows.entries()){
 const [file,wide,age]=row.split(':'),{Face,unpack}=await import(new URL(file,'file://'+process.cwd()+'/'));const f=new Face(unpack(ab('face.bin')),unpack(ab('ana.bin')),{uneven:1,age:+age,wide:+wide,soft:1});f.openLook=true;f.gaze=null
 {const M=f.eyes.map(e=>e.at),c=[0,1,2].map(k=>(M[0][k]+M[1][k])/2),x=new Reflexes(f,31);x.resting=RESTING.Ana;Object.assign(x.signal,{gaze:[c[0]+20,c[1],c[2]],free:false,busy:1});for(let i=0;i<180;i++){x.step(1/120);f.wander=[0,0];if(x.shut<=0)x.film=1;f.step(1/120)}f.pose()}
 const a=f.common.a,n=f.n,fold=i=>i<n?i:a.dup[i-n],e=f.eyes,mid=[e[0].at[0]-.055,(e[0].at[1]+e[1].at[1])/2-.02,(e[0].at[2]+e[1].at[2])/2]
 // geometry: skin (part 0..), eyeballs
 const V=[],Nn=[],K=[];for(let i=0;i<f.all;i++){const j=fold(i);V.push([f.pos[3*i],f.pos[3*i+1],f.pos[3*i+2]]);Nn.push([f.nor[3*i],f.nor[3*i+1],f.nor[3*i+2]]);K.push(a.part[j]?.25:a.shade[j]/255)}
 const T=[];for(let t=0;t<a.tri.length;t+=3)T.push([a.tri[t],a.tri[t+1],a.tri[t+2],0])
 for(const y of e){const b=V.length,m=28,l=[Math.cos(y.yaw)*Math.cos(y.pitch),Math.sin(y.pitch),Math.sin(y.yaw)*Math.cos(y.pitch)];for(let i=0;i<=m;i++)for(let j=0;j<=m;j++){const th=Math.PI*i/m,ph=2*Math.PI*j/m,d=[Math.sin(th)*Math.cos(ph),Math.cos(th),Math.sin(th)*Math.sin(ph)];V.push(y.at.map((c,k)=>c+y.r*.992*d[k]));Nn.push(d);K.push(1)}
  for(let i=0;i<m;i++)for(let j=0;j<m;j++){const p=b+i*(m+1)+j;T.push([p,p+1,p+m+1,l],[p+1,p+m+2,p+m+1,l])}}
 const draw=(cam,dir,up,persp,W,fov)=>{const right=nrm(cross(dir,up)),u=cross(right,dir),X=new Float32Array(3*V.length);for(let i=0;i<V.length;i++){const d=sub(V[i],cam),z=dot(d,dir),k=persp?1/(z*fov):1/fov;X[3*i]=(dot(d,right)*k+.5)*W;X[3*i+1]=(.5-dot(d,u)*k)*W;X[3*i+2]=z}
  const Z=new Float32Array(W*W).fill(9),id=new Int32Array(W*W).fill(-1),B=new Float32Array(2*W*W);for(let t=0;t<T.length;t++){const [i,j,k]=T[t],ax=X[3*i],ay=X[3*i+1],bx=X[3*j],by=X[3*j+1],cx=X[3*k],cy=X[3*k+1],ar=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(!ar)continue
   for(let y=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5));y<=Math.min(W-1,Math.max(ay,by,cy)-.5);y++)for(let x=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5));x<=Math.min(W-1,Math.max(ax,bx,cx)-.5);x++){const px=x+.5,py=y+.5,v=((px-ax)*(cy-ay)-(cx-ax)*(py-ay))/ar,w=((bx-ax)*(py-ay)-(px-ax)*(by-ay))/ar;if(v<0||w<0||v+w>1)continue;const z=X[3*i+2]*(1-v-w)+X[3*j+2]*v+X[3*k+2]*w,q=y*W+x;if(z<Z[q]){Z[q]=z;id[q]=t;B[2*q]=v;B[2*q+1]=w}}}
  return{Z,id,B,right,u}}
 for(const [ci,yaw] of yaws.entries()){const w=yaw*Math.PI/180,to=[Math.cos(w),.03,-Math.sin(w)],cam=mid.map((c,k)=>c+to[k]*dist),dir=nrm(to.map(v=>-v)),fov=span/dist,m=draw(cam,dir,[0,1,0],1,N,fov)
  const L=nrm([to[0]-.55*m.right[0]+.0,.75,to[2]-.55*m.right[2]]),F=nrm([to[0]+.9*m.right[0],.1,to[2]+.9*m.right[2]]),SW=900,ls=draw(mid.map((c,k)=>c+L[k]*.6),L.map(v=>-v),[0,1,.01],0,SW,.42)
  const acc=new Float32Array(3*S*S);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const q=y*N+x,t=m.id[q];let c=[.040,.055,.060];if(t>=0){const [i,j,k,eye]=T[t],v=m.B[2*q],W1=m.B[2*q+1],b=[1-v-W1,v,W1],mix=A=>[0,1,2].map(d=>A[i][d]*b[0]+A[j][d]*b[1]+A[k][d]*b[2]);let nn=nrm(mix(Nn));const p=mix(V),shade=K[i]*b[0]+K[j]*b[1]+K[k]*b[2];const vv=nrm(sub(cam,p));if(dot(nn,vv)<0&&!eye)nn=nn.map(v=>-v)
    let s=0;const d=sub(p,mid.map((c,k)=>c+L[k]*.6)),sx=(dot(d,ls.right)/.42+.5)*SW,sy=(.5-dot(d,ls.u)/.42)*SW,sz=-dot(d,L);for(let dx=-3;dx<=3;dx+=1.5)for(let dy=-3;dy<=3;dy+=1.5){const zz=ls.Z[Math.min(SW-1,Math.max(0,Math.floor(sy+dy)))*SW+Math.min(SW-1,Math.max(0,Math.floor(sx+dx)))];s+=sz<zz+.004?1/25:0}
    const nl=dot(nn,L),key=Math.max(0,(nl+.15)/1.15)*s,fill=Math.max(0,dot(nn,F)),sky=.5+.5*nn[1];let al=[.62,.57,.53];if(eye){const cc=nrm(sub(p,e[T[t][0]<f.all+29*29?0:1].at)),an=Math.acos(Math.min(1,dot(cc,eye)));al=an<.15?[.03,.03,.03]:an<.40?[.20,.20,.19]:[.70,.68,.66]}
    const li=1.15*key+.22*fill+(.16+.24*sky)*(eye?.75:shade);c=al.map(a=>a*li)}const o=3*((y/AA|0)*S+(x/AA|0));for(let k=0;k<3;k++)acc[o+k]+=c[k]/AA/AA}
  for(let y=0;y<S;y++)for(let x=0;x<S;x++)for(let k=0;k<3;k++)img[3*((ri*S+y)*S*yaws.length+ci*S+x)+k]=255*Math.pow(Math.min(1,acc[3*(y*S+x)+k]),1/2.2)}
}
writeFileSync(out,Buffer.concat([Buffer.from(`P6 ${S*yaws.length} ${S*rows.length} 255\n`),img]))
