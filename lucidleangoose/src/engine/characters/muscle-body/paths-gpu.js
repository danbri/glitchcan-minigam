// The same sparse sections and recruitment as paths.js. Append to the
// existing read-only model table. One solver invocation owns one person.
import { PATH_COUNT, SWEEPS } from './paths.js'
import { hipWrapWGSL } from '../../ana/hip-wrap.js'

const STRIDE = 7 // vec4: one header and two sections of three
export const PATH_WORDS = STRIDE * 4 * PATH_COUNT
export const pathFields = ['pathDrive', 'pathAct', 'pathForce', 'pathLength', 'pathRate']
  .map(key => [key, 'f32', PATH_COUNT]).concat([['pathView', 'f32', 62]])

export function packPaths(s) {
  if (s.network.paths.length !== PATH_COUNT) throw RangeError('Wrong path count')
  return packTable(s)
}

export function packTable(s) {
  const data = new Float32Array(4 * STRIDE * s.network.paths.length)
  s.network.paths.forEach((path, i) => {
    const at = 4 * STRIDE * i
    const scale = path.fibre + 0.16 * Math.max(0, path.slack - path.fibre)
    data.set([path.peak, path.slack, scale, s.model.slow], at)
    if (path.segments.length > 2) throw RangeError('Too many sections')
    path.segments.forEach(({ a, b, parent, child, first, count, ulna, wrap, guide, hip, radial }, j) => {
      // Body, hinge and count have independent fields of five, five and two bits.
      const tag = child + 32 * first + 1024 * count + 4096 * +ulna
      const o = at + 4 + 12*j
      data.set([...a, parent, ...b, tag], o)
      // Additional non-consecutive rotation after the elbow chord.
      if (hip) data.set([0, hip.r, hip.start, -4], o+8)
      if (radial) data.set([0, radial.axis, radial.radius, -2], o+8)
      if (guide) data.set([0, ...guide, -1], o+8)
      if (wrap) data.set([wrap.r, wrap.onset, wrap.tangent, wrap.dz], o+8)
    })
  })
  return data
}

export const pathsWGSL = pathBase => /* wgsl */ `
${hipWrapWGSL}
struct Span { arm:vec3f, first:u32, n:u32, metres:f32 }
struct Fibre { a:Span, b:Span, peak:f32, norm:f32, recruit:f32 }
var<private> fibres:array<Fibre,${PATH_COUNT}>;
var<private> residual:array<f32,31>;
var<private> routedTorque:array<f32,31>;

fn spanOf(i:u32)->Span{
  let a=T[i]; let b=T[i+1u]; let guide=T[i+2u];
  let tag=u32(b.w); let link=tag%32u; let first=(tag/32u)%32u; let n=(tag/1024u)%4u;
  if(n==0u){ return Span(vec3f(0.),0u,0u,length(a.xyz-b.xyz)); }
  if(guide.w == -1.){
    let q=vec2f(P[me].q[first],P[me].q[first+1u]);
    return Span(vec3f(guide.yz,0.),first,2u,length(a.xyz-b.xyz)-dot(q,guide.yz));
  }
  let angleQ=P[me].q[first];
  if(guide.x!=0. && angleQ>=guide.y){
    let arc=guide.z+(angleQ-guide.y)*guide.x;
    let metres=length(vec2f(arc,guide.w));
    return Span(vec3f(-guide.x*arc/metres,0.,0.),first,1u,metres);
  }
  var rot=K[me].r[link];
  if(tag>=4096u){ rot=turnBy(rot,1u,-P[me].q[7]); }
  let dst=rot*b.xyz;
  let parent=K[me].r[u32(a.w)];
  var line=parent*a.xyz-dst;
  if(guide.w == -4.){ line=hipPull(parent,a.xyz,dst,guide.y,guide.z); }
  let metres=length(line);
  let moment=cross(dst,line/max(1e-9,metres));
  var lever=vec3f(0.);
  for(var k=0u;k<n;k++){ lever[k]=dot(moment,K[me].s[first+6u+k].w); }
  return Span(lever,first,n,metres);
}

fn rateOf(a:Span)->f32{
  var x=0.;
  for(var k=0u;k<a.n;k++){ x-=a.arm[k]*P[me].qd[6u+a.first+k]; }
  return x;
}
fn demandOf(a:Span)->f32{
  var x=0.;
  for(var k=0u;k<a.n;k++){ x+=a.arm[k]*residual[a.first+k]; }
  return x;
}
fn subtractDemand(a:Span,change:f32){
  for(var k=0u;k<a.n;k++){ residual[a.first+k]-=a.arm[k]*change; }
}
fn pull(a:Span,force:f32,act:f32){
  for(var k=0u;k<a.n;k++){
    let j=a.first+k;
    routedTorque[j]+=a.arm[k]*force;
    if(abs(a.arm[k])>.001){
      let slot=2u*j+select(0u,1u,a.arm[k]<0.);
      P[me].pathView[slot]=max(P[me].pathView[slot],act);
    }
  }
}

fn recruitPaths(){
  let start=${pathBase}u+(me%NP)*${PATH_WORDS / 4}u;
  for(var j=0u;j<NJ;j++){
    residual[j]=K[me].u[j];
    routedTorque[j]=0.;
    P[me].pathView[2u*j]=0.; P[me].pathView[2u*j+1u]=0.;
  }
  for(var i=0u;i<${PATH_COUNT}u;i++){
    let pos=start+${STRIDE}u*i;
    let info=T[pos]; let a=spanOf(pos+1u); let b=spanOf(pos+4u);
    let distanceM=a.metres+b.metres; let speed=rateOf(a)+rateOf(b);
    P[me].pathLength[i]=distanceM; P[me].pathRate[i]=speed;
    let stretch=(distanceM-info.y)/info.z;
    let v=clamp(-speed/(10.*info.z),-1.,1.);
    let e=select(1.-7.56*v,1.+4.*v,v>=0.);
    let peak=info.x*exp(-2.*stretch*stretch)*select(1.4-.4*(1.+v)/e,(1.-v)/e,v>=0.);
    fibres[i]=Fibre(a,b,peak,4.+peak*peak*(dot(a.arm,a.arm)+dot(b.arm,b.arm)),0.);
  }
  for(var sweep=0u;sweep<${SWEEPS}u;sweep++){
    for(var i=0u;i<${PATH_COUNT}u;i++){
      let row=fibres[i];
      let err=row.peak*(demandOf(row.a)+demandOf(row.b))-4.*row.recruit;
      let want=sat(row.recruit+err/row.norm);
      let change=row.peak*(want-row.recruit);
      subtractDemand(row.a,change); subtractDemand(row.b,change);
      fibres[i].recruit=want;
    }
  }
  for(var i=0u;i<${PATH_COUNT}u;i++){
    let row=fibres[i]; let excitation=sat(row.recruit+P[me].pathDrive[i]);
    let oldAct=P[me].pathAct[i];
    let delay=select(.05,.025,excitation>oldAct)*T[start+${STRIDE}u*i].w;
    let nextAct=oldAct+(excitation-oldAct)*DT/(delay+DT);
    P[me].pathAct[i]=nextAct;
    let force=P[me].strength*row.peak*nextAct;
    P[me].pathForce[i]=force;
    pull(row.a,force,nextAct); pull(row.b,force,nextAct);
  }
}
`
