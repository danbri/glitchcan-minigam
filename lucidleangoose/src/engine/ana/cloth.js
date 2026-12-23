// Real moving cloth for Ana on the GPU: the grids of garment.js, vertex block descent (Chen and others 2024, https://doi.org/10.1145/3658179): each point in turn goes to the least energy of its own
// threads, bends, contacts and inertia, in five colours. At rest this is the true balance of the forces, with any number of rounds. (XPBD with one round for each small step was used first: where threads and contacts
// oppose each other it left one link 3 times too long, see the record.) Contact with distance functions: the dressmaker's form (dress-form.js) and one plane for each point on the trousers or the bare forearm.
// No triangle contact and no contact of cloth with cloth. Time: groups of about 1/480 s, so the cloth does not depend on the picture rate. Record: docs/people-body/cloth.md.
import { COUNT, field, limbs, poseForm } from './dress-form.js'
import { OWN } from './bones.js'

/** Cloth values, SI. Bend and shear: inside the range that Alam and Majumdar measured on 15 plain-woven fabrics (Indian Journal of Fibre & Textile Research 44, 2019, 9-15): 0.018 to 0.119 gf·cm²/cm and
 *  0.31 to 4.15 gf/(cm·degree). Weight, stretch and friction are choices: see the record. */
export const POPLIN = { mass: 0.12, bend: 0.08 * 9.81e-5, shear: 1.1 * 0.981 * 57.3, stretch: 600, friction: 0.35, drag: 5, inner: 0.6, press: 1, half: 0.0015, touch: 5000, dry: 0.02, pinch: 0, stick: 0.002 }
export const ROUNDS = 2, STEP = 1 / 480, MOST = 32, MARGIN = 0.0015
const ROOM = OWN + 2, FORM_ROOM = Math.ceil((16 * COUNT) / 256) * 256, STEP_ROOM = 256
const f = (x) => (Number.isInteger(x) ? x + '.' : String(x))
// Links of the grid, in their order. First over SPAN points, only against stretch (cloth cannot be longer than its threads): they carry the weight over a long way.
// Then the threads along the garment and round it, and the two diagonals (shear).
export const LINKS = ['along, far', 'round, far', 'along', 'round', 'diagonal', 'other diagonal'], SPAN = 3

// The arm for the cloth, as two limbs: upper arm and forearm, the cones of the form. In a bend of more than 90 degrees the two press on each other, and so do arm and trunk under the armpit. The form is stiff but flesh gives way, so there each
// side keeps the cloth only up to the middle between the two: the cloth is held between them, as in a real elbow. coneWay: xyz: way out, w: distance.
const limb = (s, fore) => { const l = limbs.filter((l) => l.s === s).at(-1), P = l.c.points, joint = P.findIndex((p) => p.bone === 'fore'); return P.slice(1).map((_, i) => ((i >= joint) === fore ? `d=nearer(d,coneWay(p,S[${l.o + i}],S[${l.o + i + 1}]));` : '')).join(' ') }
const armOf = (s) => limbs.filter((l) => l.s === s).at(-1), JOINT = (s) => armOf(s).o + armOf(s).c.points.findIndex((p) => p.bone === 'fore'), WRIST = (s) => armOf(s).o + armOf(s).c.points.length - 1
export const armWGSL = `fn coneWay(p:vec3f,a:vec4f,b:vec4f)->vec4f{ let ba=b.xyz-a.xyz; let l2=dot(ba,ba); let rr=a.w-b.w; let g=sqrt(max(l2-rr*rr,0.)/l2); let pa=p-a.xyz; let y=dot(pa,ba)/l2; let w=pa-ba*y; let x=max(length(w),1e-9);
 let u=y+x*rr/(l2*max(g,1e-3)); if(u<=0.){ let l=max(length(pa),1e-9); return vec4f(pa/l,l-a.w); } if(u>=1.){ let q=p-b.xyz; let l=max(length(q),1e-9); return vec4f(q/l,l-b.w); } return vec4f(w/x*g+ba*rr/l2,x*g+y*rr-a.w); }
fn nearer(a:vec4f,b:vec4f)->vec4f{ return select(b,a,a.w<=b.w); }
fn upperArm(p:vec3f,left:bool)->vec4f{ var d=vec4f(0.,1.,0.,1e3); if(left){ ${limb(1, false)} } else { ${limb(0, false)} } return d; }
fn foreArm(p:vec3f,left:bool)->vec4f{ var d=vec4f(0.,1.,0.,1e3); if(left){ ${limb(1, true)} } else { ${limb(0, true)} } return d; }
/** The fold of the elbow: xyz: the way from the joint out through the fold, w: how far p is out of the fold (the skin of the straight arm is there). Less than 20 degrees of bend: no fold. */
fn foldOf(p:vec3f,left:bool)->vec4f{ let j=select(S[${JOINT(0)}],S[${JOINT(1)}],left); let u=normalize(select(S[${JOINT(0) - 1}],S[${JOINT(1) - 1}],left).xyz-j.xyz)+normalize(select(S[${WRIST(0)}],S[${WRIST(1)}],left).xyz-j.xyz); let l=length(u); if(l<.35){return vec4f(0.,1.,0.,-1.);} return vec4f(u/l,dot(u/l,p-j.xyz)-j.w); }
/** Two parts of the body with the cloth of a sleeve between them: upper arm and forearm, or arm and trunk. The two ways out, and x: 1 where this counts, y: how far out of each the cloth must be (below 0: into the flesh, up to the middle), z: how much the two press.
 * In the elbow the cloth lies on the middle surface as far as the fold and comes out at its sides with no step; only the fold itself stops it. */
fn pressed(p:vec3f,left:bool)->mat3x4f{ let a=upperArm(p,left); let b=foreArm(p,left); let t=torso(p); if(max(a.w,b.w)<.03&&t>=max(a.w,b.w)&&foldOf(p,left).w>-.03){ let half=.5*(a.w+b.w); let y=min(${f(MARGIN)},half); return mat3x4f(a,b,vec4f(1.,y,smoothstep(.3,1.,distance(a.xyz,b.xyz))*select(0.,1.,half<${f(MARGIN)}),1.)); }
 var m=a; var o=b; let near=nearer(a,b); if(near.w<.03&&t<max(a.w,b.w)&&t<.03){ let s=.002; let k=vec2f(1.,-1.); m=near; o=vec4f(normalize(k.xyy*torso(p+k.xyy*s)+k.yyx*torso(p+k.yyx*s)+k.yxy*torso(p+k.yxy*s)+k.xxx*torso(p+k.xxx*s)+vec3f(0.,1e-9,0.)),t); }
 let facing=smoothstep(0.,.5,-dot(m.xyz,o.xyz)); let arms=t>=max(a.w,b.w); let on=max(m.w,o.w)<.03&&!arms; return mat3x4f(m,o,vec4f(select(0.,1.,on),mix(${f(MARGIN)},min(${f(MARGIN)},.5*(m.w+o.w)),facing),facing,0.)); }
`

export const clothWGSL = (grids, n, all, cloth = POPLIN) => field + armWGSL + `struct Step { pose:u32, share:f32, h:f32, link:u32, colour:u32, first:u32, whole:f32, spare:f32 }
@group(0) @binding(0) var<uniform> Z:Step;
@group(0) @binding(1) var<storage,read> bones:array<vec4f>; // poses of ${ROOM} bones, three rows each
@group(0) @binding(2) var<storage,read> R:array<vec4f>; // rest: for each point 12 numbers of four (see pack)
@group(0) @binding(3) var<storage,read_write> X:array<vec4f>; // sections of ${n}: place and 1/mass, speed, place before, target before, target now, plane of the form (upper arm), plane of the trousers or the bare forearm, plane of the forearm in the bend, place that inertia and weight ask for
@group(0) @binding(4) var<storage,read_write> out:array<vec4f>; // for the picture: place, way out
const N=${n}u; const V=N; const Q=2u*N; const T0=3u*N; const T1=4u*N; const PF=5u*N; const PT=6u*N; const PG=7u*N; const Y=8u*N; const G=vec3f(0.,-9.81,0.);
struct Grid { at:u32, cols:u32, rows:u32, tail:u32, out:u32 }
fn gridOf(id:u32)->Grid{ ${grids.map((g, i) => (i < grids.length - 1 ? `if(id<${g.sim + g.count}u){ ` : '') + `return Grid(${g.sim}u,${g.cols}u,${g.rows}u,${g.side ? 0 : 1}u,${g.start}u);` + (i < grids.length - 1 ? ' }' : '')).join(' ')} }
fn blend(o:u32,p:vec4f)->vec3f{ let b=bitcast<vec4u>(R[o+2u]); let w0=R[o+3u]; let w1=R[o+4u]; let base=Z.pose*${3 * ROOM}u; var a=vec4f(0.); var c=vec4f(0.); var d=vec4f(0.);
 for(var i=0u;i<6u;i++){ let w=select(w1[(i-4u)&1u],w0[i&3u],i<4u); if(w==0.){continue;} let k=base+3u*((b[i/2u]>>(16u*(i&1u)))&0xffffu); a+=w*bones[k]; c+=w*bones[k+1u]; d+=w*bones[k+2u]; } return vec3f(dot(a,p),dot(c,p),dot(d,p)); }
/** The clothes as the bones carry them (the present way), and the trousers under the tail. */
@compute @workgroup_size(64) fn aim(@builtin(global_invocation_id) g:vec3u){ let i=g.x; if(i>=N){return;} let o=12u*i; X[T0+i]=X[T1+i]; X[T1+i]=vec4f(blend(o,vec4f(R[o].xyz,1.)),0.);
 let q=blend(o+5u,vec4f(R[o+5u].xyz,1.)); let m=normalize(blend(o+5u,vec4f(R[o+6u].xyz,0.))); X[PT+i]=select(vec4f(0.,0.,0.,-1.),vec4f(m,dot(m,q)+select(${f(cloth.half)},.004,gridOf(i).tail==1u)),R[o+5u].w>0.);
 if(Z.first==1u){ X[T0+i]=X[T1+i]; X[i]=vec4f(X[T1+i].xyz,R[o].w); X[V+i]=vec4f(0.); X[Q+i]=X[i]; } }
/** One look at the form for each group: the plane that touches it next to the point. X[T1].w: how much the elbow pinches the point (0 to 1). There it goes with the bones, or a bundle forms in the fold and pulls the sleeve when the arm opens. */
@compute @workgroup_size(64) fn touch(@builtin(global_invocation_id) g:vec3u){ let i=g.x; if(i>=N){return;} let p=X[i].xyz+X[T1+i].xyz-X[T0+i].xyz; let q=gridOf(i); let d=form(p); X[PG+i]=vec4f(0.,0.,0.,-1.);
 if(q.tail==0u){ let left=q.at>0u; let w=pressed(p,left); if(w[2].x>0.){ // The two planes push across the gap only: with their own ways out they press the cloth sideways out of the wedge, and one link takes all of it.
   let c=normalize(w[0].xyz-w[1].xyz+vec3f(0.,1e-9,0.)); let u=normalize(mix(w[0].xyz,c,w[2].z)); let v=normalize(mix(w[1].xyz,-c,w[2].z));
   X[PF+i]=vec4f(u,dot(u,p)+(w[2].y-w[0].w)/max(dot(u,w[0].xyz),.3)); X[PG+i]=vec4f(v,dot(v,p)+(w[2].y-w[1].w)/max(dot(v,w[1].xyz),.3)); if(w[2].y<0.||distance(p,X[T1+i].xyz)>.015){ X[PT+i]=vec4f(0.,0.,0.,-1.); } if(w[2].w>0.&&w[2].z>0.){ let e=foldOf(p,left); X[PT+i]=vec4f(e.xyz,dot(e.xyz,p)-e.w); X[T1+i].w=w[2].z; } return; } }
 if(d>.03){ X[PF+i]=vec4f(0.,0.,0.,-1.); return; }
 let s=.002; let k=vec2f(1.,-1.); let m=normalize(k.xyy*form(p+k.xyy*s)+k.yyx*form(p+k.yyx*s)+k.yxy*form(p+k.yxy*s)+k.xxx*form(p+k.xxx*s)+vec3f(0.,1e-9,0.)); X[PF+i]=vec4f(m,dot(m,p)-d+${f(MARGIN)}); }
fn at(q:Grid,i:i32,j:i32)->u32{ let c=i32(q.cols); return q.at+u32((i+c)%c)*q.rows+u32(clamp(j,0,i32(q.rows)-1)); }
fn curveU(q:Grid,i:i32,j:i32)->vec3f{ let k=at(q,i,j); return R[12u*k+1u].z*(X[at(q,i-1,j)].xyz+X[at(q,i+1,j)].xyz-2.*X[k].xyz); }
fn curveV(q:Grid,i:i32,j:i32)->vec3f{ if(j<1||j+1>=i32(q.rows)){return vec3f(0.);} let k=at(q,i,j); return R[12u*k+1u].w*(X[k-1u].xyz+X[k+1u].xyz-2.*X[k].xyz); }
/** Speed, inertia and the first guess. Very slow movement on the body stops (dry: m/s): cloth has dry friction inside, seen as hysteresis in bend and shear. */
@compute @workgroup_size(64) fn guess(@builtin(global_invocation_id) g:vec3u){ let id=g.x; if(id>=N){return;} let x=X[id]; var goal=mix(X[T0+id].xyz,X[T1+id].xyz,Z.share);
 if(x.w==0.){ let m=X[PF+id]; if(m.w!=-1.){ goal+=m.xyz*max(0.,m.w-dot(m.xyz,goal+(1.-Z.share)*(X[T1+id].xyz-X[T0+id].xyz))); } X[id]=vec4f(goal,0.); return; } // a seam is on the form, not in it
 let q=gridOf(id); let l=id-q.at; let i=i32(l/q.rows); let j=i32(l%q.rows); 
 let even=(X[V+at(q,i-1,j)].xyz+X[V+at(q,i+1,j)].xyz+X[V+at(q,i,j-1)].xyz+X[V+at(q,i,j+1)].xyz)*.25;
 var v=mix(X[V+id].xyz,even,${f(cloth.inner)})+Z.h*G; let carried=(X[T1+id].xyz-X[T0+id].xyz)/Z.whole; v=mix(v,carried,1.-exp(-${f(cloth.drag)}*Z.h)); { let own=v-carried-Z.h*G; v-=own*(1.-smoothstep(0.,${f(cloth.dry)},length(own))); } let y=vec4f(x.xyz+Z.h*v,x.w); X[Y+id]=y; X[id]=vec4f(y.xyz-Z.h*Z.h*G*(1.-smoothstep(.3,.9,X[V+id].w)),x.w); } // the first guess has only the part of the weight that moved the point in the last step: cloth at rest starts at rest
/** Force and stiffness on one point, from a thread to another point. Pushed together, cloth makes folds smaller than the grid, so there it has the stiffness of a strip of one square that buckles (Euler: load pi² B/L²
 * for each width, half of it for each strain), not that of the thread (the idea is that of Choi and Ko 2002, https://doi.org/10.1145/566654.566624).
 * A thread that is nearly taut counts as stiff in the size of the step, but not in the force: else a point steps past the end of the slack and is kicked back, and the cloth never rests. */
var<private> force:vec3f; var<private> hard:mat3x3f;
fn thread(p:vec3f,e:u32,L:f32,k:f32,far:bool){ let d=X[e].xyz-p; let l=max(length(d),1e-7); if(far&&l<=.985*L){return;} let n=d/l; let s=select(k,min(k,${f(9.87 * cloth.bend * cloth.press / 2)}/(L*L)),l<L); if(!far||l>L){ force+=n*(s*(l-L)); } let side=max(0.,s*(1.-L/l)); let o=(select(s,k,l>.985*L)-side)*n; hard+=mat3x3f(o*n.x+vec3f(side,0.,0.),o*n.y+vec3f(0.,side,0.),o*n.z+vec3f(0.,0.,side)); }
/** One colour of points: a fifth of each grid. Colour (i + 3 j) mod 5: no two of them are on one thread or in one bend. */
@compute @workgroup_size(64) fn solve(@builtin(global_invocation_id) g:vec3u){ if(5u*g.x>=N){return;} let q=gridOf(5u*g.x); let m=g.x-q.at/5u; let uj=m%q.rows; let ui=5u*(m/q.rows)+(Z.colour+2u*uj)%5u; let id=q.at+ui*q.rows+uj; let x=X[id]; if(x.w==0.){return;} let p=x.xyz; let i=i32(ui); let j=i32(uj); let r=i32(q.rows);
 let own=12u*id; let inertia=1./(x.w*Z.h*Z.h); let hold=(R[own+1u].x+X[T1+id].w*${f(cloth.pinch)})/x.w; force=inertia*(X[Y+id].xyz-p)+hold*(X[T1+id].xyz-p); { let c=inertia+hold; hard=mat3x3f(c,0.,0.,0.,c,0.,0.,0.,c); }
 if(j+1<r){ thread(p,id+1u,R[own+10u].x,1./R[own+11u].z,false); } if(j>0){ thread(p,id-1u,R[own-2u].x,1./R[own-1u].z,false); }
 { let b=at(q,i+1,j); thread(p,b,R[own+10u].y,1./R[own+11u].w,false); let a=at(q,i-1,j); thread(p,a,R[12u*a+10u].y,1./R[12u*a+11u].w,false); }
 { const S=${f(cloth.shear)}; if(j+1<r){ thread(p,at(q,i+1,j+1),R[own+10u].z,S,false); let a=at(q,i-1,j+1); thread(p,a,R[12u*a+10u].w,S,false); } if(j>0){ thread(p,at(q,i+1,j-1),R[own+10u].w,S,false); let a=at(q,i-1,j-1); thread(p,a,R[12u*a+10u].z,S,false); } }
 if(j+${SPAN}<r){ thread(p,id+${SPAN}u,R[own+11u].x,1./R[own+11u].z,true); } if(j>=${SPAN}){ let a=id-${SPAN}u; thread(p,a,R[12u*a+11u].x,1./R[12u*a+11u].z,true); }
 { thread(p,at(q,i+${SPAN},j),R[own+11u].y,1./R[own+11u].w,true); let a=at(q,i-${SPAN},j); thread(p,a,R[12u*a+11u].y,1./R[12u*a+11u].w,true); }
 // bend: energy from the second difference along both ways; the rest shape of cloth is flat
 { let a=at(q,i-1,j); let b=at(q,i+1,j); force+=2.*curveU(q,i,j)-curveU(q,i-1,j)-curveU(q,i+1,j)+2.*curveV(q,i,j)-curveV(q,i,j-1)-curveV(q,i,j+1);
  var c=4.*R[own+1u].z+R[12u*a+1u].z+R[12u*b+1u].z; if(j>0&&j+1<r){ c+=4.*R[own+1u].w; } if(j>1){ c+=R[own-11u].w; } if(j+2<r){ c+=R[own+13u].w; } hard+=mat3x3f(c,0.,0.,0.,c,0.,0.,0.,c); }
 // Contact: a stiff push out of each plane, and friction. Between two parts of the body that press: no friction, flesh gives way.
 let step=X[T1+id].xyz-X[T0+id].xyz; let left=(1.-Z.share)*step; let slip=p-X[Q+id].xyz-step*Z.h/Z.whole; var most=0.; var out2=vec3f(0.);
 for(var k=0u;k<3u;k++){ let m=X[array<u32,3>(PT,PF,PG)[k]+id]; if(m.w==-1.){continue;} let deep=m.w-dot(m.xyz,p+left); if(deep<=-3e-5){continue;} const C=${f(cloth.touch)}; force+=C*max(deep,0.)*m.xyz; hard+=mat3x3f(C*m.x*m.xyz,C*m.y*m.xyz,C*m.z*m.xyz); if(C*deep>most){ most=C*deep; out2=m.xyz; } }
 let a=cross(hard[1],hard[2]); let det=dot(hard[0],a); var go=vec3f(dot(a,force),dot(cross(hard[2],hard[0]),force),dot(cross(hard[0],hard[1]),force))/det;
 // Friction, exact for this point: it goes where it would without friction, then back along the body by what the friction force can hold, at most to where it stuck.
 if(most>0.&&X[PG+id].w==-1.){ var t=slip+go; t-=out2*dot(t,out2); let l=length(t); if(l>1e-9){ t/=l; go-=t*min(l,${f(cloth.friction)}*most/dot(t,hard*t)); } }
 X[id]=vec4f(p+go,x.w); }
@compute @workgroup_size(64) fn rest(@builtin(global_invocation_id) g:vec3u){ let i=g.x; if(i>=N){return;} var p=X[i]; if(p.w!=0.){ { let base=X[Q+i].xyz+(X[T1+i].xyz-X[T0+i].xyz)*Z.h/Z.whole; let own=p.xyz-base; p=vec4f(base+own*max(0.,1.-${f(cloth.stick)}*Z.h/max(length(own),1e-9)),p.w); X[i]=p; } // slower than stick (m/s) on the body: it stays
 let v=(p.xyz-X[Q+i].xyz)/Z.h; X[V+i]=vec4f(v,mix(X[V+i].w,clamp(dot(v-X[V+i].xyz,G)/(dot(G,G)*Z.h),0.,1.),.15)); } X[Q+i]=p; }
/** Points that go with the grid: the rolled cuffs. B: place on the grid, way from there and way out in the axes of the grid. */
@group(0) @binding(5) var<storage,read> B:array<vec4f>;
fn frame(q:Grid,i:i32,j:i32)->mat3x3f{ let e=out[2u*(at(q,i+1,j)-q.at+q.out)].xyz-out[2u*(at(q,i-1,j)-q.at+q.out)].xyz; let n=out[2u*(at(q,i,j)-q.at+q.out)+1u].xyz; let u=normalize(e-n*dot(e,n)+vec3f(1e-9,0.,0.)); return mat3x3f(u,cross(n,u),n); }
@compute @workgroup_size(64) fn bound(@builtin(global_invocation_id) g:vec3u){ let k=g.x; if(3u*k>=arrayLength(&B)){return;} let a=B[3u*k]; let c=bitcast<vec4u>(a); let q=gridOf(c.x); let i=i32(c.y); let j=i32(c.z&0xffffu); let u=B[3u*k+1u].w; let v=B[3u*k+2u].w;
 var p=vec3f(0.); var m=mat3x3f(); for(var s=0;s<2;s++){ for(var t=0;t<2;t++){ let w=select(1.-u,u,s==1)*select(1.-v,v,t==1); p+=w*out[2u*(at(q,i+s,j+t)-q.at+q.out)].xyz; m+=frame(q,i+s,j+t)*w; } }
 let z=normalize(m[2]); let x=normalize(m[0]-z*dot(z,m[0])); let f=mat3x3f(x,cross(z,x),z); let o=2u*(${all}u+k); out[o]=vec4f(p+f*B[3u*k+1u].xyz,1.); out[o+1u]=vec4f(normalize(f*B[3u*k+2u].xyz),0.); }
/** Places and ways out for the picture. */
@compute @workgroup_size(64) fn dress(@builtin(global_invocation_id) g:vec3u){ let id=g.x; if(id>=N){return;} let q=gridOf(id); let l=id-q.at; let i=i32(l/q.rows); let j=i32(l%q.rows); let e=X[at(q,i+1,j)].xyz-X[at(q,i-1,j)].xyz; let d=X[at(q,i,j+1)].xyz-X[at(q,i,j-1)].xyz; let m=normalize(cross(e,d)+vec3f(0.,0.,1e-12)); let o=q.out+l; let p=X[id].xyz;
 out[2u*o]=vec4f(p,1.); out[2u*o+1u]=vec4f(m,0.);
 let turn=2u*(q.out+q.cols*q.rows+u32(i)); if(q.tail==1u&&j+1==i32(q.rows)){ out[turn]=vec4f(p-.0012*m+.006*normalize(X[id-1u].xyz-p),1.); out[turn+1u]=vec4f(-m,0.); }
 if(q.tail==0u&&j==0){ out[turn]=vec4f(p-.002*m+.008*normalize(p-X[id+1u].xyz),1.); out[turn+1u]=vec4f(m,0.); } }
`

/** host: { device, make }. cut: garment(). body: the userData that garment() had. size: length of the person. */
export async function createCloth({ device, make }, cut, body, size, { cloth = POPLIN, rounds = ROUNDS, group: GROUP = STEP } = {}) {
  const U = GPUBufferUsage; let n = 0; const grids = cut.grids.map((g) => { const o = { ...g, sim: n }; n += g.count; return o })
  const rest = new Float32Array(48 * n), ints = new Uint32Array(rest.buffer)
  const pack = (cut) => { for (const g of grids) for (let i = 0; i < g.cols; i++) for (let j = 0; j < g.rows; j++) {
    const id = g.sim + i * g.rows + j, from = (u, v) => g.start + ((u + g.cols) % g.cols) * g.rows + v, s = from(i, j), o = 48 * id, p = (k) => cut.pos.subarray(3 * k, 3 * k + 3), far = (a, b, u = 0, v = 1) => size * Math.hypot(...[0, 1, 2].map((k) => p(a)[k] - p(b)[k])) * (1 + (u * (cut.loose[2 * a] + cut.loose[2 * b]) + v * (cut.loose[2 * a + 1] + cut.loose[2 * b + 1])) / 2)
    const put = (m, o) => { rest.set(m.pos.subarray(3 * s, 3 * s + 3), o); rest.set(m.nor.subarray(3 * s, 3 * s + 3), o + 4); for (let k = 0; k < 3; k++) ints[o + 8 + k] = m.bone[6 * s + 2 * k] | (m.bone[6 * s + 2 * k + 1] << 16); rest.set(m.wt.subarray(6 * s, 6 * s + 6), o + 12) }
    const up = j ? far(s, from(i, j - 1)) : 0, down = j + 1 < g.rows ? far(s, from(i, j + 1)) : 0, l = far(s, from(i - 1, j), 1, 0), r = far(s, from(i + 1, j), 1, 0), hu = (up + down) / (up && down ? 2 : 1), hv = (l + r) / 2, area = ((up + down) / 2) * hv, many = cut.layers[s], mass = cloth.mass * area * many
    put(cut, o); put(cut.floored[s] ? cut.floor : cut, o + 20); rest[o + 4] = cut.hold[s]; rest[o + 23] = cut.floored[s]; rest[o + 3] = cut.pin[s] ? 0 : 1 / mass
    // layers: as heavy as they are; in bend between loose layers (their number) and layers that are one piece (its cube): the square, our choice
    // bend as force for each metre of second difference
    const bend = (h, w) => (cloth.bend * many ** 2 * w) / h ** 3; rest[o + 6] = bend(hv, (up + down) / 2); rest[o + 7] = bend(hu, hv)
    const d1 = j + 1 < g.rows ? far(s, from(i + 1, j + 1), 0.5, 0.5) : 1, d2 = j ? far(s, from(i + 1, j - 1), 0.5, 0.5) : 1
    rest.set([down || 1, r, d1, d2], o + 40); let along = 0, round = 0; for (let k = 0; k < SPAN; k++) { if (j + k + 1 < g.rows) along += far(from(i, j + k), from(i, j + k + 1)); round += far(from(i + k, j), from(i + k + 1, j), 1, 0) }
    rest.set([along, round, down / hv / cloth.stretch / many, r / hu / cloth.stretch / many], o + 44)
  } }
  const state = make('Ana · cloth', 9 * 16 * n, U.STORAGE | U.COPY_SRC), tied = make('Ana · cuffs on the grid', Math.max(48, 48 * cut.bound.length), U.STORAGE), drawn = make('Ana · cloth for the picture', 32 * (cut.n + cut.bound.length), U.STORAGE | U.VERTEX | U.COPY_SRC), still = make('Ana · rest of the cloth', rest.byteLength, U.STORAGE)
  const poses = make('Ana · bones of the cloth', MOST * ROOM * 48, U.STORAGE), forms = make('Ana · forms of the cloth', MOST * FORM_ROOM, U.UNIFORM), room = 1 + MOST * 6, steps = make('Ana · steps of the cloth', room * STEP_ROOM, U.UNIFORM)
  // The same axes as frame() in the shader, in the rest shape.
  const tie = (cut, a) => {
    const data = new Float32Array(12 * cut.bound.length), whole = new Uint32Array(data.buffer), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l) }, less = (a, b, k = 1) => a.map((v, i) => v - k * b[i])
    cut.bound.forEach((b, k) => {
      const g = grids.find((g) => g.start === b.start), at = (i, j) => { const o = 3 * (g.start + ((i + g.cols) % g.cols) * g.rows + Math.min(g.rows - 1, Math.max(0, j))); return [cut.pos[o], cut.pos[o + 1], cut.pos[o + 2]] }
      const p = [0, 0, 0], X = [0, 0, 0], N = [0, 0, 0]; for (const s of [0, 1]) for (const t of [0, 1]) { const w = (s ? b.u : 1 - b.u) * (t ? b.v : 1 - b.v), i = b.i + s, j = b.j + t, e = less(at(i + 1, j), at(i - 1, j)), n = unit(cross(e, less(at(i, j + 1), at(i, j - 1)))), u = unit(less(e, n, dot(e, n))); for (let c = 0; c < 3; c++) { p[c] += w * at(i, j)[c]; X[c] += w * u[c]; N[c] += w * n[c] } }
      const z = unit(N), x = unit(less(X, z, dot(X, z))), y = cross(z, x), q = less(Array.from(a.pos.subarray(3 * b.o, 3 * b.o + 3)), p), m = a.nor.subarray(3 * b.o, 3 * b.o + 3)
      whole.set([g.sim, b.i, b.j, 0], 12 * k); data.set([dot(q, x) * size, dot(q, y) * size, dot(q, z) * size, b.u, dot(m, x), dot(m, y), dot(m, z), b.v], 12 * k + 4)
    }); return data
  }
  pack(cut); device.queue.writeBuffer(still, 0, rest); if (cut.bound.length) device.queue.writeBuffer(tied, 0, tie(cut, body))
  const module = device.createShaderModule({ label: 'Ana · cloth', code: clothWGSL(grids, n, cut.n, cloth) }), wrong = (await module.getCompilationInfo()).messages.find((m) => m.type === 'error'); if (wrong) throw Error('Ana · cloth ' + wrong.lineNum + ':' + wrong.linePos + ' ' + wrong.message)
  const C = GPUShaderStage.COMPUTE, layout = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: C, buffer: { hasDynamicOffset: true, minBindingSize: 32 } }, ...[1, 2].map((binding) => ({ binding, visibility: C, buffer: { type: 'read-only-storage' } })), ...[3, 4].map((binding) => ({ binding, visibility: C, buffer: { type: 'storage' } })), { binding: 5, visibility: C, buffer: { type: 'read-only-storage' } }] })
  const formLayout = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: C, buffer: { hasDynamicOffset: true, minBindingSize: 16 * COUNT } }] }), both = device.createPipelineLayout({ bindGroupLayouts: [layout, formLayout] })
  const P = Object.fromEntries(await Promise.all(['aim', 'touch', 'guess', 'solve', 'rest', 'dress', 'bound'].map(async (entryPoint) => [entryPoint, await device.createComputePipelineAsync({ label: 'Ana · cloth ' + entryPoint, layout: both, compute: { module, entryPoint } })])))
  const group = device.createBindGroup({ layout, entries: [{ binding: 0, resource: { buffer: steps, size: 32 } }, ...[poses, still, state, drawn, tied].map((buffer, i) => ({ binding: i + 1, resource: { buffer } }))] }), formGroup = device.createBindGroup({ layout: formLayout, entries: [{ binding: 0, resource: { buffer: forms, size: 16 * COUNT } }] })
  const words = new Float32Array((room * STEP_ROOM) / 4), whole = new Uint32Array(words.buffer), before = new Float32Array(12 * ROOM), now = new Float32Array(12 * ROOM), between = new Float32Array(MOST * 12 * ROOM), shapes = new Float32Array((MOST * FORM_ROOM) / 4)
  let first = true, owed = 0
  const cloth2 = {
    n, points: cut.n + cut.bound.length, grids, drawn, state, rest, dispatches: 0,
    /** Start again on the bones, with no speed. */
    reset() { first = true },
    /** Another body with the same grids. */
    wear(cut, body) { pack(cut); device.queue.writeBuffer(still, 0, rest); if (cut.bound.length) device.queue.writeBuffer(tied, 0, tie(cut, body)); first = true },
    /** Time passed for the body, s. */
    pass(dt) { owed += dt },
    /** Up to the posture of this picture. bones: 12 numbers for each of OWN bones, in the world; elbows: the two elbow bones. */
    step(cmd, bones, elbows) {
      now.set(bones.subarray(0, 12 * OWN)); now.set(elbows, 12 * OWN)
      if (Math.hypot(now[3] - before[3], now[7] - before[7], now[11] - before[11]) > 0.15 + 4 * owed) first = true // she was put in another place
      const time = Math.min(owed, MOST * GROUP), groups = first ? 1 : time > 1e-6 ? Math.min(MOST, Math.max(1, Math.round(time / GROUP))) : 0; owed = 0; if (!groups) return
      let k = 0; const word = (pose, share, h, link, colour, all) => { const o = (k * STEP_ROOM) / 4; whole[o] = pose; words[o + 1] = share; words[o + 2] = h; whole[o + 3] = link; whole[o + 4] = colour; whole[o + 5] = +first; words[o + 6] = all; return STEP_ROOM * k++ }
      const pass = cmd.beginComputePass({ label: 'Ana · cloth' }), all = Math.max(time, 1e-4) / groups, h = all; let count = 0
      const run = (name, step, pose, size = Math.ceil(n / 64)) => { pass.setPipeline(P[name]); pass.setBindGroup(0, group, [step]); pass.setBindGroup(1, formGroup, [pose * FORM_ROOM]); pass.dispatchWorkgroups(size); count++ }
      for (let g = 0; g < groups; g++) {
        const t = (g + 1) / groups, M = between.subarray(12 * ROOM * g, 12 * ROOM * (g + 1)); for (let i = 0; i < M.length; i++) M[i] = first ? now[i] : before[i] + (now[i] - before[i]) * t
        poseForm(M, shapes.subarray((g * FORM_ROOM) / 4, (g * FORM_ROOM) / 4 + 4 * COUNT)); const s0 = word(g, 1, h, 0, 0, all); run('aim', s0, g); if (first) continue; run('touch', s0, g); run('guess', s0, g); const five = [0, 1, 2, 3, 4].map((c) => word(g, 1, h, 0, c, all))
        for (let k = 0; k < rounds; k++) for (const c of k % 2 ? [4, 3, 2, 1, 0] : [0, 1, 2, 3, 4]) run('solve', five[c], g, Math.ceil(n / 320))
        run('rest', s0, g)
      }
      run('dress', 0, 0); if (cut.bound.length) run('bound', 0, 0, Math.ceil(cut.bound.length / 64)); pass.end(); device.queue.writeBuffer(steps, 0, words, 0, (k * STEP_ROOM) / 4); device.queue.writeBuffer(poses, 0, between, 0, 12 * ROOM * groups); device.queue.writeBuffer(forms, 0, shapes, 0, (FORM_ROOM / 4) * groups); before.set(now); first = false; cloth2.dispatches = count
    },
  }
  return cloth2
}
