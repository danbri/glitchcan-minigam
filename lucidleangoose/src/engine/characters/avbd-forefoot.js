// Mass and inertia remain in the foot link. Each foot owns one passive
// extension coordinate, condensed into the same AVBD primal block. No
// additional colour, pass, angle target or dependence on the gait phase.
export const solveForefoot=/* wgsl */`
var<workgroup> bend:array<f32,2>;
var<workgroup> oldBend:array<f32,2>;
fn solveShoe(i:u32,input:Spatial){
  var b=input;
  let side=i-5u;
  let angle=bend[side];
  let spring=command[base+37u];
  let viscous=3.2*hz;
  let excess=angle-clamp(angle,-.18,1.12);
  let stop=select(0.,420.,excess!=0.);
  var h=spring*angle+viscous*(angle-oldBend[side])+stop*excess;
  var d=spring+viscous+stop;
  var w=vec3f(0.);
  var c=vec2f(0.);
  // Both ball and toe follow the distal pad. The derivative has
  // the opposite sign to the positive (clockwise) pitch column.
  let distal=rot(-angle,vec2f(SOLE.y,-FLOOR)-MTP);
  let pad=rot(-angle,vec2f(0.,-FLOOR-MTP.y));
  let toeJ=leverAt(i,vec3f(-cw(distal),0.)).p;
  let padJ=leverAt(i,vec3f(-cw(pad),0.)).p;
  for(var k=0u;k<6u;k++){
    let j=select(11u+side*4u+k,15u+side*2u+k,k>=4u);
    let a=corner(j);
    let f=contact(j,xyz(i)+a.p);
    // Keep the contact curvature close to release. Otherwise a single
    // free spring step can alternate between clearing the tip and
    // penetrating the floor, even at the maximum sweep budget.
    if(any(f!=vec3f(0.))||(k>=2u&&xyz(i).y+a.p.y<.003)){
      let penalty=lambda[j].w;
      addForce(&b,a,f,penalty);
      if(k>=2u){
        let J=select(toeJ,padJ,k>=4u);
        h+=dot(J,f);
        d+=penalty*dot(J,J);
        w+=penalty*J;
        c+=penalty*vec2f(dot(J,a.pitch),dot(J,a.roll));
      }
    }
  }
  // Eliminate translation, then pitch/roll. See VBD.toe_schur.
  d-=dot(w,w)/b.diag;
  c-=vec2f(dot(w,b.u),dot(w,b.v))/b.diag;
  h-=dot(w,b.g)/b.diag;
  let z=b.turns-vec3f(dot(b.u,b.u),dot(b.u,b.v),dot(b.v,b.v))/b.diag;
  let rhs=b.torque-vec2f(dot(b.u,b.g),dot(b.v,b.g))/b.diag;
  let det=z.x*z.z-z.y*z.y;
  let v=(z.zx*rhs-z.y*rhs.yx)/det;
  let dir=(z.zx*c-z.y*c.yx)/det;
  let t=(h-dot(c,v))/(d-dot(c,dir));
  let turn=v-dir*t;
  let change=(b.g-b.u*turn.x-b.v*turn.y-w*t)/b.diag;
  q[i]-=vec3f(change.xy,turn.x);
  lat[i]-=vec2f(change.z,turn.y);
  bend[side]-=t;
  orient(i);
}
`
