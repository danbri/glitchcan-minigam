import {hingeLayout} from '../src/engine/characters/vbd-hinge.js'

// A fixed bracket behind the specimen, a light rotating link and a
// brass end load. Every strand uses its actual simulated endpoints.
const header=/* wgsl */`
${hingeLayout}
@group(0) @binding(4) var<storage,read> joint:Hinge;
struct Bar {a:vec3f,b:vec3f,ra:f32,rb:f32,tint:vec3f}
`
const lever=/* wgsl */`
fn segment(i:u32)->Bar{
  let u=radial(joint.motion.x);
  let z=vec3f(0,0,1);
  // The pin projects 27 mm along the axis, putting the strand fan in
  // front of the shaft. Translation along z leaves the z moment intact.
  let pivot=joint.pivot.xyz-.027*z;
  let fixed=pivot-.035*z;
  let tip=pivot+joint.rod.x*u;
  let insert=joint.pivot.xyz+joint.pivot.w*u;
  let cap=p[0].xyz;
  let steel=vec3f(.39,.54,.56);
  let enamel=vec3f(.1,.23,.26);
  let amber=vec3f(.98,.51,.12);
  let ivory=vec3f(.9,.81,.64);
  let loadRadius=select(0.,.009+.012*lens.touch/.12,lens.touch>0.);
  switch i {
    case 0u:{return Bar(fixed,fixed+vec3f(0,.36,0),.008,.008,steel);}
    case 1u:{return Bar(fixed+vec3f(0,.36,0),cap-.004*z,.012,.012,enamel);}
    case 2u:{return Bar(cap-vec3f(0,.005,0),cap+vec3f(0,.01,0),.020,.018,steel);}
    case 3u:{return Bar(fixed-.009*z,pivot-.008*z,.016,.016,enamel);}
    case 4u:{return Bar(pivot,tip,.011,.006,ivory);}
    case 5u:{return Bar(pivot-.012*z,pivot+.013*z,.019,.019,steel);}
    case 6u:{return Bar(pivot+.013*z,pivot+.015*z,.011,.011,enamel);}
    case 7u:{return Bar(pivot+.015*z,pivot+.016*z,.004,.004,steel);}
    case 8u:{return Bar(insert-.034*z,insert+.004*z,.006,.006,amber);}
    case 9u:{return Bar(tip-.008*z,tip+.008*z,.009,.009,steel);}
    case 10u:{return Bar(tip-.015*z,tip+.015*z,loadRadius,loadRadius,amber);}
    case 11u:{return Bar(tip+.015*z,tip+.016*z,.4*loadRadius,.4*loadRadius,enamel);}
    default:{
      // Fifteen degree graduations on the fixed back plane.
      if(i>=12u+joint.count){
        let index=i-12u-joint.count;
        let dir=radial((f32(index)-6.)*PI/12.);
        let r=select(.0011,.00155,index%2u==0u);
        let a=fixed+.264*dir;
        return Bar(a,a+dir*select(.007,.014,index%2u==0u),r,r,select(steel,amber,index==4u));
      }
      let start=p[joint.first+i-12u].xyz;
      return Bar(start,insert,.00175,.00082,ivory);
    }
  }
}
`

// The outer edge of the cam is the solved cable radius. Straight spans
// use the tissue endpoints, and the arc follows the actual joint angle.
const elbow=/* wgsl */`
fn segment(i:u32)->Bar{
  let q=joint.motion.x;
  let u=radial(q);let z=vec3f(0,0,1);
  let pivot=joint.pivot.xyz;let tip=pivot+joint.rod.x*u;
  let insert=pivot+joint.pivot.w*u;
  let steel=vec3f(.45,.61,.63);let enamel=vec3f(.14,.29,.31);
  let gold=vec3f(1.,.62,.19);let ivory=vec3f(.95,.84,.68);
  let R=joint.radius;let a=p[0].xyz;let b=p[(layers+1)*row].xyz;
  let rear=pivot-.047*z;
  switch i {
    case 0u:{return Bar(rear,vec3f(rear.x,a.y,rear.z),.012,.009,steel);}
    case 1u:{return Bar(b-.047*z,a-.047*z,.009,.009,steel);}
    case 2u:{return Bar(a-.05*z,a+.013*z,.013,.013,enamel);}
    case 3u:{return Bar(b-.05*z,b+.013*z,.013,.013,enamel);}
    case 4u:{return Bar(pivot,tip,joint.shaft,joint.shaft,ivory);}
    case 5u:{return Bar(rear,pivot+.014*z,R-.001,R-.001,steel);}
    case 6u:{return Bar(pivot+.014*z,pivot+.016*z,.017,.017,enamel);}
    case 7u:{return Bar(pivot+.016*z,pivot+.019*z,.006,.006,gold);}
    case 8u:{return Bar(insert-.015*z,insert+.015*z,.006,.006,gold);}
    case 9u:{return Bar(tip-.015*z,tip+.015*z,.013,.013,gold);}
    case 10u:{return Bar(tip+.015*z,tip+.016*z,.006,.006,enamel);}
    case 11u:{return Bar(pivot+R*u,pivot+R*u+.017*z,.003,.003,gold);}
    default:{
      var j=i-12u;
      if(j<joint.count){return Bar(p[joint.first+j].xyz,insert,.00165,.00105,ivory);}
      j-=joint.count;
      if(j<joint.count){return Bar(p[joint.rear+j].xyz,pivot-vec3f(R,0,0),.00165,.00105,ivory);}
      j-=joint.count;
      if(j<24u){
        let t=PI+f32(j)*(PI+q)/24.;
        return Bar(pivot+R*radial(t),pivot+R*radial(t+(PI+q)/24.),.002,.002,ivory);
      }
      j-=24u;
      let dir=radial((f32(j)-6.)*PI/12.);
      let mark=rear+.27*dir;
      return Bar(mark,mark+dir*select(.008,.017,j%2u==0u),.00145,.00145,select(steel,gold,j==4u));
    }
  }
}
`
const finish=/* wgsl */`
struct HardwareVertex {
  @builtin(position) clip:vec4f,@location(0) n:vec3f,
  @location(1) tint:vec3f,@location(2) metal:f32
}
@vertex fn fixture(@builtin(vertex_index) j:u32,@builtin(instance_index) i:u32)->HardwareVertex{
  let b=segment(i);
  // Five strips: cap, bevel, wall, bevel, cap.
  let corner=array<u32,6>(0,1,2,1,3,2)[j%6u];
  let tier=j/144u+corner/2u;
  let angle=2.*PI*f32((j/6u)%24u+corner%2u)/24.;
  let axis=normalize(b.b-b.a);
  let baseAxis=select(vec3f(0,0,1),vec3f(1,0,0),abs(axis.z)>.9);
  let e=normalize(cross(axis,baseAxis));
  let radialDir=cos(angle)*e+sin(angle)*cross(axis,e);
  let sign=select(-1.,1.,tier>=3u);
  let k=min(tier,5u-tier);
  let radius=select(b.ra,b.rb,tier>=3u);
  let bevel=min(.12*radius,.3*distance(b.a,b.b));
  let centre=select(b.a,b.b,tier>=3u);
  let surfacePoint=centre+radialDir*array<f32,3>(0.,radius-bevel,radius)[k]-
    select(0.,bevel,k==2u)*sign*axis;
  let normal=select(sign*axis,radialDir,k==2u);
  return HardwareVertex(project(eye(surfacePoint)),eye(normal),b.tint,select(1.,.22,i>=12u||i==4u));
}
@fragment fn finishPart(v:HardwareVertex)->@location(0) vec4f{
  let n=normalize(v.n);
  let fill=.57+.4*dot(n,normalize(vec3f(-.47,.65,.7)));
  let gloss=pow(max(0.,dot(n,normalize(vec3f(-.48,.48,.94)))),25.);
  let rim=pow(1.-abs(n.z),3.);
  let colour=v.tint*fill+v.metal*(.5*gloss+.18*rim+.13*smoothstep(.62,.76,n.y));
  return vec4f(colour,1.);
}
`
export const hardware=header+lever+finish
export const pairedHardware=header+elbow+finish
