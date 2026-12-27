// Each animal owns four slots. A pad is a world transform (xyz and yaw).
// Only the swing diagonal may change these transforms. Time completes a
// step if the body stops. Travel and turning decide when another is needed.
export const tractionWGSL=/* wgsl */ `
struct Pad{now:vec4f,start:vec4f,goal:vec4f,step:vec4f}
@group(0) @binding(8) var<storage,read_write> feet:array<Pad>;
fn diagonal(j:u32)->u32{return select(0u,1u,j==4u||j==5u);}
fn plant(x:vec2f,angle:f32,c:vec3f)->vec4f{
  let p=x+(yaw(angle)*c).xz;
  return vec4f(p.x,0.,p.y,angle);
}
fn walk(i:u32,a:Actor,x:vec2f,angle:f32)->f32{
  let gull=a.body.x==4.;let dog=a.body.x==2.;let dt=frame.x;
  let k=(u32(a.body.x)-1u)*LINKS;
  let first=select(3u,5u,gull);
  let reach=select(select(.086,.103,dog),.028,gull);
  let travelled=x-a.loc.xz;let turn=angle-a.loc.w;
  let travel=(length(travelled)+abs(turn)*select(select(.235,.36,dog),.054,gull))/dt;
  let duration=clamp(.96*reach/max(.01,travel),.064,.19);
  var strain=vec2f(0);var busy=false;var up=0.;
  for(var j=first;j<=6u;j++){
    let n=i*4u+j-3u;var pad=feet[n];let rest=origins[k+j+10u].xyz;
    if(pad.step.w==0.){
      pad.now=plant(a.loc.xz,a.loc.w,rest);pad.step.w=1.;
    }
    if(pad.step.x>0.){
      pad.step.x=max(0.,pad.step.x-dt);
      let s=1.-pad.step.x/pad.step.y;
      pad.now=mix(pad.start,pad.goal,s*s*(3.-2.*s));
      pad.now.y=4.*s*(1.-s)*pad.step.z;
      if(pad.step.x==0.){pad.now=pad.goal;}
      busy=busy||pad.step.x>0.;
      up=max(up,4.*s*(1.-s));
    }
    feet[n]=pad;
    let strainAt=length(plant(x,angle,rest).xz-pad.now.xz);
    let groupId=diagonal(j);
    strain[groupId]=max(strain[groupId],strainAt);
  }
  if(!busy && max(strain.x,strain.y)>reach*select(.35,.72,travel>.05)){
    let next=select(0u,1u,strain.y>strain.x);
    for(var j=first;j<=6u;j++){
      if(diagonal(j)!=next){continue;}
      let n=i*4u+j-3u;let c=origins[k+j+10u].xyz;
      let ahead=min(duration*1.38,1.35*reach/max(travel,.01))/dt;
      let end=plant(x+travelled*ahead,angle+turn*ahead,c);
      let stride=length(end.xz-feet[n].now.xz);
      feet[n].start=feet[n].now;feet[n].goal=end;
      feet[n].step=vec4f(duration,duration,min(reach*.57,stride*.25),1.);
    }
  }
  // Compression at load acceptance. Keep the line from shoulder to wrist
  // inside the two-link reach during ordinary weight transfer.
  return -reach*(.068+.087*(1.-up))*smoothstep(.0,.23,travel);
}
// Shortest rotation plus axial strain only when the chain reaches its
// extension limit. Both ends coincide exactly, even after a hard shove.
fn mapSegment(u:vec3f,v:vec3f)->mat3x3f{
  let a=normalize(u);let b=normalize(v);let axis=cross(a,b);
  let k=mat3x3f(vec3f(0,axis.z,-axis.y),vec3f(-axis.z,0,axis.x),vec3f(axis.y,-axis.x,0));
  let delta=b*(length(v)/length(u)-1.);
  return yaw(0.)+k+(k*k)*(1./max(.0001,1.+dot(a,b)))+mat3x3f(delta*a.x,delta*a.y,delta*a.z);
}
fn limb(i:u32,j:u32,a:Actor,root:mat3x3f){
  let base=select(select(j,j-6u,j>=9u),j-10u,j>=13u);
  let k=(u32(a.body.x)-1u)*LINKS+base;
  let A=origins[k].xyz;let B=origins[k+6u].xyz;let C=origins[k+10u].xyz;
  if(C.y==0.){return;}
  let pad=feet[i*4u+base-3u].now;
  if(j>=13u){
    let r=yaw(pad.w);
    put(i,j,r,pad.xyz-r*vec3f(C.x,0.,C.z));return;
  }
  let ankle=transpose(root)*(pad.xyz+vec3f(0,C.y,0)-a.loc.xyz);
  let l1=length(B-A);let l2=length(C-B);
  let dist=length(ankle-A);let dir=(ankle-A)/max(.0001,dist);
  let along=select(clamp((l1*l1-l2*l2+dist*dist)/max(.0001,2.*dist),-l1,l1),dist*l1/(l1+l2),dist>l1+l2);
  let bend=vec3f(0,0,select(-1.,1.,base>=5u && a.body.x!=4.));
  let joint=A+dir*along+normalize(bend-dir*dot(bend,dir))*sqrt(max(0.,l1*l1-along*along));
  if(j<=6u){
    let r=root*mapSegment(B-A,joint-A);
    put(i,j,r,a.loc.xyz+root*A-r*A);
  }else{
    let r=root*mapSegment(C-B,ankle-joint);
    put(i,j,r,a.loc.xyz+root*joint-r*B);
  }
}
`
