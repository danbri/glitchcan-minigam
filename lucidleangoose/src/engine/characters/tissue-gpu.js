// The tissue volume (tissue-solve.js) in compute shaders, for one or more people of the same volume at the same time, with each other and with the solid things round them.
// Check against the reference: scripts/tissue-gpu-check.mjs. Record: docs/people-body/body-sdf.md, "The tissue volume"; plan: docs/character-physics-gpu.md.
import { affineWGSL } from './layer-rig-gpu.js'
import { createTissueStart } from './tissue-start-gpu.js'
import { measure, RULES } from './tissue-solve.js'
import { createSurroundings, surroundingsWGSL } from './surroundings.js'

// Construct a spatially coherent search order once from the rest volume.
// The topology is shared. Each actor refits its own world boxes on the GPU
// after every prediction, including while the volume settles.
const BLOCK = 16
function contactOrder(on, node) {
  const ids = on.slice()
  function split(first, end) {
    if (end - first <= BLOCK) return
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]
    for (let i = first; i < end; i++) for (let k = 0; k < 3; k++) {
      const v = node[3 * ids[i] + k]
      lo[k] = Math.min(lo[k], v)
      hi[k] = Math.max(hi[k], v)
    }
    let axis = 0
    for (let k = 1; k < 3; k++) if (hi[k] - lo[k] > hi[axis] - lo[axis]) axis = k
    ids.subarray(first, end).sort((a, b) => node[3*a+axis] - node[3*b+axis])
    const mid = first + BLOCK * Math.ceil((end - first) / (2 * BLOCK))
    split(first, mid)
    split(mid, end)
  }
  split(0, ids.length)
  return ids
}

const LANES = ['X', 'LAST', 'V', 'BASE', 'NOW', 'DOWN', 'D', 'OUT', 'PLANE', 'WALL', 'OFF', 'RUN', 'WENT', 'SHOW', 'TELL'], NODE = 24, CELL = 24, STRIDE = 256
// The coupled predictor can spend up to 112 passes on deep folds.
// Indirect dispatches do no further work once all actors converge.
const extra = 88, G = RULES.guess + extra, W = RULES.swing, SLOTS = G + W + 2, f = (v) => (Number.isInteger(v) ? v + '.' : String(v))
export const tissueWGSL = affineWGSL + /* wgsl */ `
struct Step{ h:f32, slack:f32, press:f32, w:f32, damp:f32, most:f32, n:u32, cells:u32, people:u32, matrices:u32, muscles:u32, on:u32, waves:u32, order:u32, skin:u32, tris:u32 }
struct Pass{ first:u32, count:u32, pass_:u32, who:u32, turn:array<vec4f,3> }
struct Node{ rest:vec3f, mass:f32, share:vec4f, way:vec4f, stood:vec3f, hold:f32, bone:u32, limb:u32, far:f32, r0:u32, r1:u32, f0:u32, f1:u32, depth:f32 }
struct Cell{ i:vec4u, a:vec4f, b:vec4f, c:vec4f, dir:vec4f, muscle:u32, over:f32, goal:f32, family:u32 } // w of a: shear, b: bulk, c: viscous time, dir: fibres; all but the time with the volume
@group(0) @binding(0) var<uniform> S:Step;
@group(0) @binding(1) var<uniform> P:Pass;
@group(0) @binding(2) var<storage,read> node:array<Node>;
@group(0) @binding(3) var<storage,read> cell:array<Cell>;
@group(0) @binding(4) var<storage,read> refs:array<u32>; // cells round each node, faces round each node, nodes by colour, nodes of the skin, faces
@group(0) @binding(5) var<storage,read_write> state:array<vec4f>; // lanes of all nodes of all people, then one vec4 for each cell: mean way, size (negative: too small)
@group(0) @binding(6) var<storage,read_write> bones:array<vec4f>; // for each person: matrices now, before, change (three rows each); work of the muscles; size, bounds
@group(0) @binding(7) var<storage,read_write> told:array<atomic<u32>>; // for each person: passes still open, skin in skin, deepest in um, refused
@group(0) @binding(8) var<storage,read_write> next:array<atomic<u32>>; // number of groups for the next pass: no work when nothing is open
${surroundingsWGSL(9)}
${LANES.map((l, i) => `const ${l}=${i}u;`).join(' ')} const LEAST=${f(RULES.least)}; const REACH=${f(RULES.reach)};
fn at(lane:u32,i:u32)->u32{ return lane*S.n*S.people+i; }
fn cellAt(t:u32)->u32{ return ${LANES.length}u*S.n*S.people+t; }
fn boneAt(p:u32)->u32{ return p*(9u*S.matrices+(S.muscles+3u)/4u+3u); }
fn tail(p:u32)->u32{ return boneAt(p)+9u*S.matrices+(S.muscles+3u)/4u; } // size; low, high of the skin
fn toldAt(p:u32,k:u32)->u32{ return p*${SLOTS + 3}u+k; }
// Shared nodes also carry a wave correction. Reserve bulk volume
// before applying it. Previously compressed cells (e.g. after startup)
// may recover without requiring an instantaneous jump to the floor.
// Estimated shear at which the collagen and linear shear stresses match.
// Shared by bulk, predictor mobility and wave compliance.
const SHEAR_STRAIN=.28;
fn bulkFloor()->f32{ return select(LEAST,.32,S.waves!=0u); }
fn open(p:u32)->bool{ return P.pass_==0u||P.pass_==${G + 1}u||atomicLoad(&told[toldAt(p,P.pass_)])!=0u; }
fn go(m:u32,q:vec3f)->vec3f{ let p=vec4f(q,1.); return vec3f(dot(bones[m],p),dot(bones[m+1u],p),dot(bones[m+2u],p)); }
fn volume(lane:u32,t:u32)->f32{ let p=t/S.cells; let c=cell[t%S.cells]; let o=at(lane,p*S.n); let a=state[o+c.i.x].xyz; return dot(state[o+c.i.y].xyz-a,cross(state[o+c.i.z].xyz-a,state[o+c.i.w].xyz-a))*c.over; }
@compute @workgroup_size(64) fn change(@builtin(global_invocation_id) g:vec3u){ let i=g.x; if(i>=S.matrices*S.people){ return; } let o=boneAt(i/S.matrices)+3u*(i%S.matrices); let was=o+3u*S.matrices; let to=was+3u*S.matrices;
 let a=mat3x3f(bones[was].xyz,bones[was+1u].xyz,bones[was+2u].xyz); let t=vec3f(bones[was].w,bones[was+1u].w,bones[was+2u].w); let s=1./max(dot(vec3f(a[0].x,a[1].x,a[2].x),vec3f(a[0].x,a[1].x,a[2].x)),1e-12);
 // S.waves is the number of coupled substeps left, including this
 // one. Move each attachment on a rigid arc around its own centroid.
 // The final step always uses the exact pose, with no interpolation lag.
 var pose=Rows(bones[o],bones[o+1u],bones[o+2u]);
 if(S.waves>1u){
   let prev=Rows(bones[was],bones[was+1u],bones[was+2u]);
   let index=arrayLength(&refs)-3u*S.matrices+3u*(i%S.matrices);
   let pivot=bitcast<vec3f>(vec3u(refs[index],refs[index+1u],refs[index+2u]));
   let u=1./f32(S.waves);
   pose=put(slerp(rotation(prev),rotation(pose),u),pivot,mix(carry(prev,pivot),carry(pose,pivot),u));
 }
 for(var r=0u;r<3u;r++){
   let b=pose[r];
   let v=s*vec3f(dot(b.xyz,a[0]),dot(b.xyz,a[1]),dot(b.xyz,a[2]));
   bones[to+r]=vec4f(v,b.w-dot(v,t));
   bones[was+r]=b;
 }
}
// Rotate the standing preload with the material. Each bone has three
// rows, so R * local +Y is the second column in world coordinates.
@compute @workgroup_size(64) fn begin(@builtin(global_invocation_id) g:vec3u){ let i=g.x; if(i>=S.n*S.people){ return; } let q=node[i%S.n]; let o=boneAt(i/S.n); let b=unpack4xU8(q.bone); let x=state[at(X,i)].xyz; var to=vec3f(0.); var up=vec3f(0.); var way=vec3f(0.);
 for(var k=0u;k<4u;k++){ let s=q.share[k]; if(s==0.){ continue; } let m=o+3u*b[k]; to+=s*go(m+3u*S.matrices,q.rest); up+=s*vec3f(bones[m].y,bones[m+1u].y,bones[m+2u].y); way+=s*go(m+6u*S.matrices,x); }
 // In the coupled solve the elastic history is already in the wave
 // pass. Transport the residual bulk strain relative to the *previous
 // binding*, never an absolute point shared between rotating limbs.
 // Backward Euler relaxation at the material time scale prevents
 // accumulation of the error in a sequence of blended rotations.
 var origin=x;
 if(S.waves!=0u){
   // Backtracking acts on the change of shape in the moving pelvic
   // frame. A rigid transform preserves every previous signed volume.
   // A compressed cell cannot hold the entire actor at its old world
   // position. Waves still use world acceleration in swing-gpu.
   origin=go(o+6u*S.matrices,x);
   // WENT belongs to the standalone oscillator. With external waves
   // it holds the sliding support, while BASE remains the exact original
   // binding used by the skin, internal fields and world motion.
   let slot=at(WENT,i);
   let base=select(state[at(BASE,i)].xyz,state[slot].xyz,state[slot].w>0.);
   let offset=arrayLength(&refs)-3u*S.matrices-5u*(S.n-i%S.n);
   var guide=to;
   if(refs[offset]!=0u){
     guide=vec3f(0.);
     let ids=unpack4xU8(refs[offset]);
     for(var k=0u;k<4u;k++){
       guide+=bitcast<f32>(refs[offset+1u+k])*go(o+3u*(S.matrices+ids[k]),q.rest);
     }
   }
   state[slot]=vec4f(guide,1.);
   var strain=vec3f(0.);
   for(var k=0u;k<4u;k++){
     let m=o+3u*b[k]+6u*S.matrices;
     strain+=q.share[k]*(go(m,x)-go(m,base));
   }
   // A bent elbow can fold the uncorrected skeletal binding inside
   // out. Keep the prior correction at sliding attachments too. Only
   // the subsequent elastic descent should pull them to their bones.
   let tau=.12;
   way=guide+strain*tau/(tau+S.h);
 }
 state[at(NOW,i)]=vec4f((to-state[at(BASE,i)].xyz)/S.h,0.); state[at(BASE,i)]=vec4f(to,0.); state[at(DOWN,i)]=vec4f(9.81*(up-vec3f(0.,1.,0.)),0.); state[at(LAST,i)]=vec4f(origin,0.); state[at(D,i)]=vec4f(way-origin,0.); state[at(PLANE,i)]=vec4f(0.); state[at(WALL,i)]=vec4f(0.); }
// A blend of individually rigid bones can turn the passive attachment
// field inside out. Project its compressed cells before computing the
// connective-tissue strain. This pass never writes a physical position.
// OUT is scratch until contact normals are computed. In wave mode
// the standalone oscillator's NOW slot is free for the final support.
// The half-volume onset is an estimate, not a geometric safety floor.
const SUPPORT=NOW;
const SUPPORT_ONSET=.5;
fn compliance(k:u32)->f32{
 let n=node[k];
 return select(0.,n.depth*n.depth/max(n.mass,1.e-12),n.hold==0.);
}
@compute @workgroup_size(64) fn supports(@builtin(global_invocation_id) g:vec3u){
 let i=g.x;
 if(i>=S.n*S.people){return;}
 let q=node[i%S.n];
 let prior=select(WENT,OUT,P.pass_>0u);
 let dest=select(OUT,SUPPORT,P.pass_>0u);
 let base=state[at(WENT,i)].xyz;
 var correction=vec3f(0.);
 var weight=0.;
 if(q.depth>0. && q.hold==0.){
   let offset=at(prior,(i/S.n)*S.n);
   for(var r=q.r0;r<q.r1;r++){
     let link=refs[r];
     let t=cell[link>>2u];
     let a=state[offset+t.i.x].xyz;
     let b=state[offset+t.i.y].xyz-a;
     let c=state[offset+t.i.z].xyz-a;
     let d=state[offset+t.i.w].xyz-a;
     let v=cross(c,d)*t.over;
     let loss=SUPPORT_ONSET-dot(b,v);
     if(loss<=0.){continue;}
     let u=cross(d,b)*t.over;
     let z=cross(b,c)*t.over;
     let grad=array<vec3f,4>(-v-u-z,v,u,z);
     // Smallest mass-weighted change in relative shear dx/depth
     // satisfying the linearized volume constraint, with pins fixed.
     var den=0.;
     for(var k=0u;k<4u;k++){den+=compliance(t.i[k])*dot(grad[k],grad[k]);}
     if(den>1.e-12){
       correction+=grad[link&3u]*(loss*loss*compliance(i%S.n)/den);
       weight+=loss;
     }
   }
 }
 // Blend continuously across the threshold. Limit the adjustment to
 // a quarter of the shear crossover length, reserving the rest for strain.
 let delta=(state[at(prior,i)].xyz-base)+correction/max(weight,SUPPORT_ONSET);
 let radius=.25*SHEAR_STRAIN*q.depth;
 state[at(dest,i)]=vec4f(base+delta*min(1.,radius/max(length(delta),1.e-9)),0.);
}
@compute @workgroup_size(64) fn sizes(@builtin(global_invocation_id) g:vec3u){ let t=g.x; if(t>=S.cells*S.people){ return; } state[cellAt(t)]=vec4f(0.,0.,0.,max(volume(X,t),1e-9)); }
fn more(p:u32){ let k=P.pass_+1u; atomicStore(&told[toldAt(p,k)],1u); atomicMax(&next[6u*k],(S.n*S.people+63u)/64u); atomicMax(&next[6u*k+3u],(S.cells*S.people+63u)/64u); }
// First guess: every node goes with its bones, all at the same time. Where a tetrahedron would get too small its four nodes go together.
fn shrinkAt()->u32{ return select(${RULES.shrink}u,${RULES.shrink+extra}u,S.waves!=0u); }
@compute @workgroup_size(64) fn guess(@builtin(global_invocation_id) g:vec3u){ let i=g.x; if(i>=S.n*S.people||!open(i/S.n)){ return; } let k=pow(.7,f32(max(P.pass_+1u,shrinkAt())-shrinkAt())); state[at(X,i)]=vec4f(state[at(LAST,i)].xyz+k*state[at(D,i)].xyz,0.); }
@compute @workgroup_size(64) fn look(@builtin(global_invocation_id) g:vec3u){ let t=g.x; if(t>=S.cells*S.people){ return; } let p=t/S.cells; if(!open(p)){ return; } let j=volume(X,t); let w=abs(state[cellAt(t)].w);
 // Match the reference when a frame change rounds the prior volume below the floor.
 // Keep the coupled predictor in the same feasible region used by
 // the descent. A cell already below it can translate or decompress.
 // Relax only the predictor reserve on difficult steps before resorting
 // to global backtracking. Keep the full target during elastic descent.
 let reserve=mix(bulkFloor(),LEAST,smoothstep(${9+extra}.,${16+extra}.,f32(P.pass_)));
 let floor_=select(.3*LEAST,reserve,S.waves!=0u);
 // A stretched cell can relax all the way back to its rest volume.
 let prev=select(w,min(1.,w),S.waves!=0u);
 let retained=select(.3*prev,min(.3*prev,reserve),S.waves!=0u);
 let limit=max(min(floor_,${RULES.retain}*w),retained);
 if(j<limit||(j<LEAST&&j<.7*w)){
   let c=cell[t%S.cells].i;
   let o=at(D,p*S.n);
   state[cellAt(t)]=vec4f(.25*(state[o+c.x].xyz+state[o+c.y].xyz+state[o+c.z].xyz+state[o+c.w].xyz),-w);
   more(p);
 }else{ state[cellAt(t)]=vec4f(0.,0.,0.,w); }
}
// Linearized signed-volume constraint. Minimize the mass-weighted
// correction plus the attachment energy at this step. Only the normal
// component of the motion changes. A free corner can slide tangentially.
fn mobility(p:u32,i:u32)->f32{
 let q=node[i];
 // Reduce predictor mobility on already strained free tissue.
 // Use the same strain scale as the collagen energy below.
 var weight=1.;
 if(q.depth>0.){
   let j=p*S.n+i;
   let strain=(state[at(X,j)].xyz-state[at(WENT,j)].xyz)/(SHEAR_STRAIN*q.depth);
   weight+=min(4.,dot(strain,strain));
 }
 return 1./max(1e-9,q.mass*weight+S.h*S.h*10.*q.hold);
}
fn projectVolume(p:u32,link:u32,w:f32,fallback:vec3f)->vec3f{
 let t=cell[link>>2u];
 let o=at(X,p*S.n);
 let a=state[o+t.i.x].xyz;
 let b=state[o+t.i.y].xyz-a;
 let c=state[o+t.i.z].xyz-a;
 let d=state[o+t.i.w].xyz-a;
 let v=cross(c,d)*t.over;
 let u=cross(d,b)*t.over;
 let z=cross(b,c)*t.over;
 let grad=array<vec3f,4>(-v-u-z,v,u,z);
 var den=0.;
 for(var k=0u;k<4u;k++){ den+=mobility(p,t.i[k])*dot(grad[k],grad[k]); }
 if(!(den>1e-12)){return fallback;}
 let k=link&3u;
 // Leave four percentage points of margin for shared corners and
 // cap a single correction at 8 mm before recomputing the gradient.
 let desired=bulkFloor();
 let delta=(desired+.04-dot(b,v))*mobility(p,t.i[k])/den*grad[k];
 return delta*min(1.,.008/max(length(delta),1e-8));
}
@compute @workgroup_size(64) fn gather(@builtin(global_invocation_id) g:vec3u){
 let i=g.x; if(i>=S.n*S.people){return;}
 let p=i/S.n; if(!open(p)){return;}
 let q=node[i%S.n]; var m=vec4f(0.);
 let d=state[at(D,i)].xyz;
 let project=S.waves!=0u && P.pass_<shrinkAt();
 for(var r=q.r0;r<q.r1;r++){
   let link=refs[r];
   let c=state[cellAt(p*S.cells+(link>>2u))];
   if(c.w>=0.){continue;}
   // During global backtracking return to the original rigid mean.
   if(project){
     m+=vec4f(projectVolume(p,link,-c.w,.7*(c.xyz-d)),1.);
   }else{ m+=vec4f(c.xyz,1.); }
 }
 if(m.w>0.){
   let average=m.xyz/m.w;
   state[at(D,i)]=vec4f(d+select(.7*(average-d),average,project),0.);
 }
}
@compute @workgroup_size(64) fn refuse(@builtin(global_invocation_id) g:vec3u){ let i=g.x; if(i>=S.n*S.people||!open(i/S.n)){ return; } state[at(X,i)]=state[at(LAST,i)]; if(i%S.n==0u){ atomicAdd(&told[toldAt(i/S.n,${SLOTS + 2}u)],1u); } }
// Skin: its normals, the bounds of each person, and what each node meets.
fn face(p:u32,f:u32)->array<vec3f,3>{ let o=at(X,p*S.n); let k=S.skin+3u*f; return array<vec3f,3>(state[o+refs[k]].xyz,state[o+refs[k+1u]].xyz,state[o+refs[k+2u]].xyz); }
@compute @workgroup_size(64) fn outs(@builtin(global_invocation_id) g:vec3u){ if(g.x>=S.tris*S.people){ return; } let p=g.x/S.tris; let i=refs[S.on+g.x%S.tris]; let q=node[i]; var n=vec3f(0.); for(var r=q.f0;r<q.f1;r++){ let c=face(p,refs[r]); n+=cross(c[1]-c[0],c[2]-c[0]); } state[at(OUT,p*S.n+i)]=vec4f(n/max(length(n),1e-20),0.); }
const BLOCK = ${BLOCK}u;
fn blocks()->u32{ return (S.tris+BLOCK-1u)/BLOCK; }
// Two scratch rows per block after the final volume cell.
fn boxAt(i:u32)->u32{ return cellAt(S.cells*S.people)+2u*i; }
@compute @workgroup_size(64) fn refit(@builtin(global_invocation_id) g:vec3u){
 let count=blocks();
 if(g.x>=S.people*count){return;}
 let p=g.x/count;
 let start=(g.x%count)*BLOCK;
 let scale=bones[tail(p)].x;
 var lo=vec3f(1e30);
 var hi=vec3f(-1e30);
 for(var k=start;k<min(start+BLOCK,S.tris);k++){
   let x=scale*state[at(X,p*S.n+refs[S.on+k])].xyz;
   lo=min(lo,x);
   hi=max(hi,x);
 }
 let o=boxAt(g.x);
 state[o]=vec4f(lo,0.);
 state[o+1u]=vec4f(hi,0.);
}
@compute @workgroup_size(1) fn bounds(@builtin(global_invocation_id) g:vec3u){ let p=g.x; if(p>=S.people){ return; } var lo=vec3f(1e9); var hi=vec3f(-1e9); for(var k=0u;k<blocks();k++){ let o=boxAt(p*blocks()+k); lo=min(lo,state[o].xyz); hi=max(hi,state[o+1u].xyz); } bones[tail(p)+1u]=vec4f(lo,0.); bones[tail(p)+2u]=vec4f(hi,0.); }
fn closest(p:vec3f,c:array<vec3f,3>)->vec3f{ let u=c[1]-c[0]; let v=c[2]-c[0]; let w=p-c[0]; let a=dot(u,u); let b=dot(u,v); let d=dot(v,v); let e=dot(w,u); let f=dot(w,v); let o=a*d-b*b;
 if(o>1e-14){ let s=(d*e-b*f)/o; let t=(a*f-b*e)/o; if(s>=0.&&t>=0.&&s+t<=1.){ return c[0]+s*u+t*v; } }
 var best=1e30; var q=c[0]; for(var k=0u;k<3u;k++){ let i=c[k]; let g=c[(k+1u)%3u]-i; let r=i+clamp(dot(p-i,g)/max(dot(g,g),1e-12),0.,1.)*g; let h=p-r; let l=dot(h,h); if(l<best){ best=l; q=r; } } return q; }
@compute @workgroup_size(64) fn touch(@builtin(global_invocation_id) g:vec3u){ if(g.x>=S.tris*S.people){ return; } let p=g.x/S.tris; let i=refs[S.on+g.x%S.tris]; let me=p*S.n+i; let q=node[i]; let size=bones[tail(p)].x; let x=state[at(X,me)].xyz; let at_=size*x; let n=state[at(OUT,me)].xyz;
 if(q.hold==0.){ var deep=.003; for(var k=0u;k<arrayLength(&shapes);k++){ let s=shapes[k]; if(s.on==0.){ continue; } let o=outOf(s,at_); if(o.w<deep){ deep=o.w; state[at(WALL,me)]=vec4f(o.xyz,(dot(at_,o.xyz)-o.w)/size); } } }
 var best=REACH*REACH; var who=0xffffffffu; var whose=p;
 for(var b=0u;b<S.people;b++){ if(b!=p&&(any(at_<bones[tail(b)+1u].xyz-REACH)||any(at_>bones[tail(b)+2u].xyz+REACH))){ continue; } let other=bones[tail(b)].x;
  for(var r=0u;r<blocks();r++){
   let box=boxAt(b*blocks()+r);
   let gap=max(vec3f(0.),max(state[box].xyz-at_,at_-state[box+1u].xyz));
   if(dot(gap,gap)>best+1.e-9){continue;}
   // Restore the old ascending node order for equal-distance ties.
   for(var k=r*BLOCK;k<min((r+1u)*BLOCK,S.tris);k++){ let j=refs[S.on+k]; let d=at_-other*state[at(X,b*S.n+j)].xyz; let l=dot(d,d); if(l>best||(l==best&&(who==0xffffffffu||b!=whose||j>=who))||dot(n,state[at(OUT,b*S.n+j)].xyz)>=-.2){ continue; }
   if(b==p){ let o=node[j]; let e=q.rest-o.rest; let far=dot(e,e); let over=dot(q.stood,o.stood); let through=select(over<0.&&dot(e,q.stood)>.4*sqrt(far),q.limb==o.limb||over<.3,q.limb!=0u&&(q.limb&7u)==(o.limb&7u)); if(through||!(far>.0036||(far>.0006&&over>-.2))){ continue; } }
   best=l; who=j; whose=b; } } }
 if(who==0xffffffffu){ return; } let other=bones[tail(whose)].x; var near=1e30; var to=vec3f(0.); var m=vec3f(0.); let o=node[who];
 for(var r=o.f0;r<o.f1;r++){ let k=S.skin+3u*refs[r]; if(whose==p&&(refs[k]==i||refs[k+1u]==i||refs[k+2u]==i)){ continue; } var c=face(whose,refs[r]); for(var v=0u;v<3u;v++){ c[v]*=other; } let w=cross(c[1]-c[0],c[2]-c[0]); if(dot(w,n)>=0.){ continue; } let s=closest(at_,c); let h=at_-s; let l=dot(h,h); if(l<near){ near=l; to=s; m=w; } }
 let l=length(m); if(near==1e30||l==0.){ return; } m/=l; let gap=dot(at_-to,m); if(gap>.003||gap*gap<.5*near){ return; } if(gap<-.001){ atomicAdd(&told[toldAt(p,${SLOTS}u)],1u); atomicMax(&told[toldAt(p,${SLOTS + 1}u)],u32(-gap*1e6)); }
 if(q.hold==0.){ state[at(PLANE,me)]=vec4f(m,(.5*dot(at_+to,m)+.0005)/size); } }
struct Sum{ f:vec3f, a:vec3f, b:vec3f } // force; second derivatives: xx xy xz, yy yz zz
fn pull(s:ptr<function,Sum>,e:f32,k:f32,w:vec3f){ (*s).f+=k*e*w; (*s).a+=k*w.x*w; (*s).b+=k*vec3f(w.y*w.y,w.y*w.z,w.z*w.z); }
@compute @workgroup_size(64) fn solve(@builtin(global_invocation_id) g:vec3u){ if(g.x>=P.count*S.people){ return; } let p=g.x/P.count; let id=refs[S.order+P.first+g.x%P.count]; let i=p*S.n+id; let q=node[id]; let h=S.h;
 // With an external elastic wave solve, its nodal masses already take
 // gravity and acceleration. Solve the underlying material quasistatically
 // with viscosity, fibre forces, volume resistance and attachments.
 let m=select(q.mass/(h*h),0.,S.waves!=0u); let x=state[at(X,i)].xyz; let last=state[at(LAST,i)].xyz; let goal=state[at(select(BASE,WENT,S.waves!=0u),i)].xyz-x; let step=x-last;
 // Firm nodes are embedded in bone, not free tissue.
 let pin=q.hold*select(1.,10.,S.waves!=0u);
 var s:Sum; s.f=m*(last+h*state[at(V,i)].xyz+h*h*state[at(DOWN,i)].xyz-x)+pin*goal; s.a=vec3f(m+pin,0.,0.); s.b=vec3f(m+pin,0.,m+pin); var kept:array<vec4f,${64}>; let ox=at(X,p*S.n); let ol=at(LAST,p*S.n); var shearVolume=0.; let work=boneAt(p)+9u*S.matrices;
 for(var r=q.r0;r<q.r1;r++){ let own=refs[r]&3u; let c=cell[refs[r]>>2u]; shearVolume+=.25*c.a.w; var gs=array<vec3f,4>(-c.a.xyz-c.b.xyz-c.c.xyz,c.a.xyz,c.b.xyz,c.c.xyz); let gi=gs[own]; var F=mat3x3f(); var lag=vec3f(0.);
  for(var k=1u;k<4u;k++){ let o=(own+k)&3u; let y=state[ox+c.i[o]].xyz; let e=y-x; let u=gs[o]; F[0]+=e*u.x; F[1]+=e*u.y; F[2]+=e*u.z; lag+=dot(u,gi)*(y-state[ol+c.i[o]].xyz-step);
    // A tet can shear into a long spike at constant volume. Recruit
    // collagen in tension only, with zero force and tangent at onset.
    // E = 50 G V max(0, length/rest - 1.4)^3 per edge per element.
    // Include both the radial and transverse terms of its Hessian.
    if(S.waves!=0u){
      let base=node[c.i[o]].rest-q.rest;
      let rr=dot(base,base);
      if(dot(e,e)>1.96*rr){
        let stretch=sqrt(dot(e,e)/rr);
        let extra=stretch-1.4;
        let k=150.*c.a.w*extra/rr;
        let tangent=k*extra/stretch;
        s.f+=tangent*e;
        s.a.x+=tangent; s.b.x+=tangent; s.b.z+=tangent;
        pull(&s,0.,2.*k-tangent,normalize(e));
        // A second, much stiffer tensile band resists doubling
        // any material edge even when volume is conserved.
        if(stretch>2.){
          let radial=3000.*c.a.w/rr;
          let transverse=radial*(1.-2./stretch);
          s.f+=transverse*e;
          s.a.x+=transverse; s.b.x+=transverse; s.b.z+=transverse;
          pull(&s,0.,radial-transverse,normalize(e));
        }
      }
    }
  }
  let a=cross(F[1],F[2]); let j=dot(F[0],a); let e=a*gi.x+cross(F[2],F[0])*gi.y+cross(F[0],F[1])*gi.z; kept[r-q.r0]=vec4f(e,j); let oil=c.a.w*c.c.w/h; let z=(c.a.w+oil)*dot(gi,gi);
  s.f-=c.a.w*(F*gi)+oil*lag; pull(&s,-(j-c.goal),c.b.w,e); s.a.x+=z; s.b.x+=z; s.b.z+=z;
  // Compressed tissue resists volume change per current volume.
  // Replace K (1-J)^2/2 with K (1-J)^2/(2J) for J<1. The extra
  // pressure and its tangent vanish at rest. J is affine in one
  // vertex so the local Hessian contribution is rank one.
  if(S.waves!=0u && j<1.){
    let u=max(j,1.e-5);
    let lost=1.-u;
    let pressure=c.b.w*.5*lost*lost*(1.+2.*u)/(u*u);
    s.f+=pressure*e;
    pull(&s,0.,c.b.w*(1./(u*u*u)-1.),e);
  }
  if(c.dir.w>0.){
    // Preserve the passive response along the baked material axis.
    // Ordinary cells also recruit along that axis. In a mixed cell
    // each family instead contributes its own active energy once.
    var u=F*c.dir.xyz; let l=max(length(u),1e-6); u/=l;
    let y=dot(gi,c.dir.xyz);
    let on=select(0.,c.dir.w*bones[work+c.muscle/4u][c.muscle%4u],l>.7 && c.family==0u);
    let long=select(0.,c.dir.w*S.slack,l>1.);
    s.f-=(on*(l-.7)+long*(l-1.))*y*u;
    pull(&s,0.,(on+long)*y*y,u);
    if(c.family!=0u){
      let count=u32(bitcast<f32>(refs[c.family]));
      for(var r0=0u;r0<count;r0++){
        let first=c.family+1u+5u*r0;
        let lane=u32(bitcast<f32>(refs[first]));
        let weight=bitcast<f32>(refs[first+1]);
        let axis=bitcast<vec3f>(vec3u(refs[first+2],refs[first+3],refs[first+4]));
        let fibre=F*axis;
        let stretch=length(fibre);
        if(stretch>.7){
          let k=c.dir.w*weight*bones[work+lane/4u][lane%4u];
          let g=dot(gi,axis);
          let dir=fibre/stretch;
          s.f-=k*(stretch-.7)*g*dir;
          pull(&s,0.,k*g*g,dir);
        }
      }
    }
  }
 }
 // Distributed collagen tether from a free node to its local skeletal
 // support. Resist large shear while leaving small movements compliant.
 // E = G V |dx/depth|^6 / (6 s^4). The nonlinear shear stress
 // equals linear shear at strain s. Retain the full Hessian in VBD.
 // Use the rest SDF support length where available. Bone nodes have a hold.
 if(S.waves!=0u && q.depth>0.){
   let traction=state[at(SUPPORT,i)].xyz-x;
   let s0=SHEAR_STRAIN;
   shearVolume/=s0*s0*s0*s0;
   let inv=1./(q.depth*q.depth);
   let strain2=dot(traction,traction)*inv;
   let k=shearVolume*inv*strain2*strain2;
   s.f+=k*traction;
   s.a.x+=k; s.b.x+=k; s.b.z+=k;
   pull(&s,0.,4.*shearVolume*inv*inv*strain2,traction);
 }
 if(q.way.w!=0.){ let b=boneAt(p)+3u*(q.bone&255u); let w=vec3f(dot(bones[b].xyz,q.way.xyz),dot(bones[b+1u].xyz,q.way.xyz),dot(bones[b+2u].xyz,q.way.xyz)); pull(&s,dot(goal,w),q.way.w,w); }
 for(var k=PLANE;k<=WALL;k++){ let w=state[at(k,i)]; let e=w.w-dot(x,w.xyz); if(e>0.&&any(w.xyz!=vec3f(0.))){ pull(&s,e,S.press,w.xyz); } }
 let k0=s.b.x*s.b.z-s.b.y*s.b.y; let k1=s.a.z*s.b.y-s.a.y*s.b.z; let k2=s.a.y*s.b.y-s.a.z*s.b.x; let det=s.a.x*k0+s.a.y*k1+s.a.z*k2; if(!(det>0.)){ return; } let k4=s.a.y*s.a.z-s.a.x*s.b.y;
 let row0=vec3f(k0,k1,k2);
 let row1=vec3f(k1,s.a.x*s.b.z-s.a.z*s.a.z,k4);
 let row2=vec3f(k2,k4,s.a.x*s.b.x-s.a.y*s.a.y);
 var d=vec3f(dot(row0,s.f),dot(row1,s.f),dot(row2,s.f))/det;
 // Embedded tissue recruits a tensile band beyond 1 mm of give.
 // Solve the radial spring implicitly, including changes in direction
 // during the step. For residual r=goal-d, (H+uI)r=H goal-f where
 // u=K max(0,1-slack/|r|). |r| decreases monotonically with u for
 // positive H. Bracket the scalar root before the volume line search.
 let gap=goal-d;
 if(S.waves!=0u && pin>0. && dot(gap,gap)>1.e-6){
   let H=mat3x3f(s.a,vec3f(s.a.y,s.b.xy),vec3f(s.a.z,s.b.yz));
   let rhs=H*goal-s.f;
   let stiffness=48.*pin;
   var lo=0.;
   var hi=stiffness;
   for(var iter=0u;iter<12u;iter++){
     let u=.5*(lo+hi);
     let a=H[0]+vec3f(u,0.,0.);
     let b=H[1]+vec3f(0.,u,0.);
     let c=H[2]+vec3f(0.,0.,u);
     let cof=cross(b,c);
     let r=vec3f(dot(cof,rhs),dot(cross(c,a),rhs),dot(cross(a,b),rhs))/dot(a,cof);
     if((stiffness-u)*length(r)>.001*stiffness){lo=u;}else{hi=u;}
     d=goal-r;
   }
 }
 var need=1.; for(var r=0u;r<q.r1-q.r0;r++){ let c=kept[r]; let e=-dot(c.xyz,d); if(e>0.){ need=max(need,e/(.95*max(0.,c.w-bulkFloor())+1e-9)); } } let to=x+d/need; if(dot(to,to)<1e12){ state[at(X,i)]=vec4f(to,0.); } }
// The rounds find the shape, but not the swing after a stop: each node away from the bones has a spring and a damper to that place, driven by a change in the speed of the bones.
@compute @workgroup_size(64) fn finish(@builtin(global_invocation_id) g:vec3u){ let i=g.x; if(i>=S.n*S.people){ return; } let x=state[at(X,i)].xyz; state[at(V,i)]=vec4f((x-state[at(LAST,i)].xyz)/S.h,0.); // An actor with elastic waves supplied OFF for all of its nodes.
 // The wave predictor already accounts for linear elasticity. Apply
 // the *incremental* resistance of the collagen tether at this bulk
 // strain before checking volume. Relative to local shear G V / depth²
 // its tangent has eigenvalues k across and 5k along the strain axis.
 // No extra oscillator, pose offsets or force on attached nodes.
 if(S.waves!=0u){
   let depth=node[i%S.n].depth;
   if(depth>0.){
     let u=(x-state[at(SUPPORT,i)].xyz)/(SHEAR_STRAIN*depth);
     let r2=dot(u,u);
     let k=r2*r2;
     let o=state[at(OFF,i)];
     let d=(o.xyz-u*(4.*r2*dot(u,o.xyz)/(1.+5.*k)))/(1.+k);
     state[at(OFF,i)]=vec4f(d,o.w);
   }
   return;
 }
 let now=state[at(NOW,i)].xyz; var u=state[at(RUN,i)].xyz+state[at(WENT,i)].xyz-now; var o=state[at(OFF,i)].xyz; let h=.25*S.h;
 for(var k=0u;k<4u;k++){ u=(u-h*S.w*S.w*o)/(1.+2.*S.damp*h+h*h*S.w*S.w); o+=h*u; } let l=length(o); let s=select(1.,S.most/l,l>S.most); let far=select(0.,node[i%S.n].far,S.w>0.); state[at(OFF,i)]=vec4f(o*s,far); state[at(RUN,i)]=vec4f(u*s,0.); state[at(WENT,i)]=vec4f(now,0.); }
@compute @workgroup_size(64) fn swing(@builtin(global_invocation_id) g:vec3u){ let i=g.x; if(i>=S.n*S.people||!open(i/S.n)){ return; } let o=state[at(OFF,i)]; state[at(SHOW,i)]=vec4f(state[at(X,i)].xyz+o.w*o.xyz,0.); }
// An already compressed cell has no remaining volume to spend on waves.
@compute @workgroup_size(64) fn small(@builtin(global_invocation_id) g:vec3u){ let t=g.x; if(t>=S.cells*S.people||!open(t/S.cells)){ return; } let w=abs(state[cellAt(t)].w); let floor_=select(.6*w,max(.6*w,min(.30,w)),S.waves!=0u); var bad=volume(SHOW,t)<floor_;
 // Waves can add shear after the bulk solve. Reduce the local wave
 // contribution if it would extend an already taut edge further.
 if(S.waves!=0u && !bad){
   let ids=cell[t%S.cells].i;
   let o=S.n*(t/S.cells);
   for(var a=0u;a<3u;a++){
     for(var b=a+1u;b<4u;b++){
       let i=o+ids[a]; let j=o+ids[b];
       let rest=node[ids[a]].rest-node[ids[b]].rest;
       let e=state[at(SHOW,i)].xyz-state[at(SHOW,j)].xyz;
       let bulk=state[at(X,i)].xyz-state[at(X,j)].xyz;
       if(dot(e,e)>max(3.24*dot(rest,rest),1.1025*dot(bulk,bulk))){ bad=true; }
     }
   }
 }
  state[cellAt(t)].w=select(w,-w,bad); if(bad){ more(t/S.cells); } }
@compute @workgroup_size(64) fn weaken(@builtin(global_invocation_id) g:vec3u){ let i=g.x; if(i>=S.n*S.people||!open(i/S.n)){ return; } let q=node[i%S.n]; for(var r=q.r0;r<q.r1;r++){ if(state[cellAt((i/S.n)*S.cells+(refs[r]>>2u))].w<0.){ state[at(OFF,i)].w*=select(0.,.4,P.pass_<=select(${G + 4}u,${G + 5}u,S.waves!=0u)); return; } } }
@compute @workgroup_size(64) fn plain(@builtin(global_invocation_id) g:vec3u){ let i=g.x; if(i>=S.n*S.people||!open(i/S.n)){ return; } state[at(SHOW,i)]=state[at(X,i)]; }
@compute @workgroup_size(64) fn tell(@builtin(global_invocation_id) g:vec3u){ let i=g.x; if(i>=S.n*S.people){ return; } state[at(TELL,i)]=vec4f(state[at(SHOW,i)].xyz-state[at(BASE,i)].xyz,0.); }
// One person back to the rest shape, or turned and moved as one piece; it stands still after that.
fn calm(i:u32,x:vec3f,b:vec3f){ state[at(X,i)]=vec4f(x,0.); state[at(SHOW,i)]=vec4f(x,0.); state[at(BASE,i)]=vec4f(b,0.); for(var k=0u;k<4u;k++){ let lane=array<u32,4>(V,OFF,RUN,WENT)[k]; state[at(lane,i)]=vec4f(0.); } }
// The prior palette is owned by the GPU even when another pass wrote
// the current pose. Keep the history consistent across consecutive turns.
@compute @workgroup_size(64) fn reset(@builtin(global_invocation_id) g:vec3u){
  if(g.x<S.matrices){
    let row=boneAt(P.who)+3u*(S.matrices+g.x);
    bones[row]=vec4f(1.,0.,0.,0.);
    bones[row+1u]=vec4f(0.,1.,0.,0.);
    bones[row+2u]=vec4f(0.,0.,1.,0.);
  }
  if(g.x<S.n){ let p=node[g.x].rest; calm(P.who*S.n+g.x,p,p); }
}
@compute @workgroup_size(64) fn turn(@builtin(global_invocation_id) g:vec3u){
  if(g.x<S.matrices){
    let row=boneAt(P.who)+3u*(S.matrices+g.x);
    let a=bones[row]; let b=bones[row+1u]; let c=bones[row+2u];
    for(var k=0u;k<3u;k++){
      let r=P.turn[k];
      bones[row+k]=r.x*a+r.y*b+r.z*c+vec4f(0.,0.,0.,r.w);
    }
  }
  if(g.x>=S.n){ return; }
  let i=P.who*S.n+g.x; let x=vec4f(state[at(X,i)].xyz,1.); let b=vec4f(state[at(BASE,i)].xyz,1.); calm(i,vec3f(dot(P.turn[0],x),dot(P.turn[1],x),dot(P.turn[2],x)),vec3f(dot(P.turn[0],b),dot(P.turn[1],b),dot(P.turn[2],b))); }
`
/** tables: tissueTables. values: { slack, press, beat }. people: how many with this volume. surroundings: createSurroundings(), shared with other solvers; none: an empty list. */
export async function createTissueGpu(device, tables, { slack, press, beat }, { people = 1, surroundings = null } = {}) {
  if (tables.most > 64) throw Error('Too many cells round one node: ' + tables.most)
  const U = GPUBufferUsage, { N, T, matrices, muscles, round, fan, order, on, skin } = tables, own = surroundings ? null : createSurroundings(device, 1), round4 = (n) => Math.ceil(n / 4), rows = 9 * matrices + round4(muscles) + 3
  const buffer = (label, size, usage = U.STORAGE) => device.createBuffer({ label: 'Tissue · ' + label, size, usage: usage | U.COPY_DST | U.COPY_SRC }), put = (b, d, o = 0) => { device.queue.writeBuffer(b, o, d); return b }
  const nodes = new Float32Array(NODE * N), nu = new Uint32Array(nodes.buffer), cells = new Float32Array(CELL * T), cu = new Uint32Array(cells.buffer), base = { fan: round.all.length, order: 0, on: 0, skin: 0 }; base.order = base.fan + fan.all.length; base.on = base.order + N; base.skin = base.on + on.length
  for (let i = 0; i < N; i++) { const o = NODE * i; nodes.set([...tables.node.subarray(3 * i, 3 * i + 3), tables.mass[i], ...tables.share.subarray(4 * i, 4 * i + 4), ...tables.way.subarray(4 * i, 4 * i + 4), ...tables.stood.subarray(3 * i, 3 * i + 3), tables.hold[i]], o); const b = tables.bone.subarray(4 * i, 4 * i + 4); nu[o + 16] = b[0] | (b[1] << 8) | (b[2] << 16) | (b[3] << 24); nu[o + 17] = tables.limb[i]; nodes[o + 18] = tables.far[i]; nu[o + 19] = round.start[i]; nu[o + 20] = round.start[i + 1]; nu[o + 21] = base.fan + fan.start[i]; nu[o + 22] = base.fan + fan.start[i + 1]; nodes[o + 23] = tables.support?.[i] || tables.depth[i] }
  for (let t = 0; t < T; t++) { const o = CELL * t, v = tables.vol[t], s = tables.stuff.subarray(9 * t, 9 * t + 9), g = tables.grad.subarray(12 * t, 12 * t + 12); cu.set(tables.tet.subarray(4 * t, 4 * t + 4), o); cells.set([g[3], g[4], g[5], v * s[0], g[6], g[7], g[8], v * s[1], g[9], g[10], g[11], s[2], s[6], s[7], s[8], v * s[3] / 0.3], o + 4); cu[o + 20] = s[5]; cells[o + 21] = 1 / (6 * v); cells[o + 22] = 1 + s[0] / s[1] }
  // Append immutable material rows to the existing topology buffer.
  // This stays within the eight-storage-buffer limit on mobile WebGPU.
  const firstFamily=base.skin+skin.length
  const refs = new Uint32Array(firstFamily+(tables.families?.data.length??0)+5*N+3*matrices)
  if(tables.glide)refs.set(tables.glide,refs.length-3*matrices-5*N); refs.set(round.all); refs.set(fan.all, base.fan); refs.set(order.all, base.order); refs.set(contactOrder(on, tables.node), base.on); refs.set(skin, base.skin)
  if(tables.families){
    const {data,start}=tables.families
    new Float32Array(refs.buffer,4*firstFamily).set(data)
    for(let t=0;t<T;t++)if(start[t])cu[CELL*t+23]=firstFamily+start[t]
  }
  // One rotation centre per attachment, in reference metres. Append
  // after all family data to keep existing cell indices stable.
  const centres=new Float32Array(refs.buffer,refs.byteLength-12*matrices)
  const weights=new Float64Array(matrices)
  for(let i=0;i<4*N;i++){
    const bone=tables.bone[i], weight=tables.share[i]
    if(!weight)continue
    weights[bone]+=weight
    for(let d=0;d<3;d++)centres[3*bone+d]+=weight*tables.node[3*(i>>2)+d]
  }
  for(let b=0;b<matrices;b++)if(weights[b]){
    for(let d=0;d<3;d++)centres[3*b+d]/=weights[b]
  }
  const colours = order.start.length - 1, passes = 1 + SLOTS + colours, first = Uint32Array.from({ length: 6 * SLOTS }, (_, i) => (i % 3 ? 1 : 0)), clean = new Uint32Array(SLOTS + 2) // the number of refused guesses stays
  const steps = buffer('step', 64, U.UNIFORM), pass = buffer('passes', STRIDE * (passes + people), U.UNIFORM), state = buffer('state', 16 * people * (LANES.length * N + T + 2 * Math.ceil(on.length / BLOCK))), bones = buffer('bones', 16 * rows * people), told = buffer('told', 4 * (SLOTS + 3) * people), next = [0, 1].map((i) => buffer('next ' + i, 4 * first.length, U.STORAGE | U.INDIRECT)), fixed = [put(buffer('nodes', nodes.byteLength), nodes), put(buffer('cells', cells.byteLength), cells), put(buffer('lists', refs.byteLength), refs)]
  { const w = new Uint32Array((STRIDE / 4) * passes); for (let k = 0; k < SLOTS; k++) w[(STRIDE / 4) * k + 2] = k; for (let c = 0; c < colours; c++) w.set([order.start[c], order.start[c + 1] - order.start[c]], (STRIDE / 4) * (1 + SLOTS + c)); put(pass, w) }
  const V = GPUShaderStage.COMPUTE, kinds = ['uniform', 'uniform', 'read-only-storage', 'read-only-storage', 'read-only-storage', 'storage', 'storage', 'storage', 'storage', 'read-only-storage'], layout = device.createBindGroupLayout({ entries: kinds.map((type, binding) => ({ binding, visibility: V, buffer: { type, hasDynamicOffset: binding === 1 } })) }), pipelineLayout = device.createPipelineLayout({ bindGroupLayouts: [layout] }), module = device.createShaderModule({ label: 'Tissue', code: tissueWGSL }), pipe = {}
  await Promise.all([...tissueWGSL.matchAll(/@compute @workgroup_size\(\d+\) fn (\w+)/g)].map(async ([, entryPoint]) => { pipe[entryPoint] = await device.createComputePipelineAsync({ label: 'Tissue · ' + entryPoint, layout: pipelineLayout, compute: { module, entryPoint } }) }))
  const group = next.map((n) => device.createBindGroup({ layout, entries: [steps, { buffer: pass, size: 64 }, ...fixed, state, bones, told, n, (surroundings ?? own).buffer].map((b, binding) => ({ binding, resource: b.buffer ? b : { buffer: b } })) }))
  const work = new Float32Array(4 * round4(muscles)), offset = (p) => 16 * rows * p, lane = (name) => 16 * LANES.indexOf(name === 'SUPPORT' ? 'NOW' : name) * N * people
  const run = (label, use, recruitment = null, waves = null) => {
    const cmd = device.createCommandEncoder({ label })
    if (waves) cmd.copyBufferToBuffer(waves, 0, state, lane('OFF'), waves.size)
    if (recruitment) for (let p = 0; p < people; p++) {
      cmd.copyBufferToBuffer(recruitment, 4*p*muscles, bones, offset(p) + 144*matrices, 4*muscles)
    }
    const c = cmd.beginComputePass({ label }); use(c); c.end(); device.queue.submit([cmd.finish()])
  }
  function setStep(time, waves = null, remaining = 1) { const s = new Float32Array(16); s.set([time, slack, press, beat[0], beat[1], beat[2]]); new Uint32Array(s.buffer).set([N, T, people, matrices, muscles, base.on, waves ? remaining : 0, base.order, base.skin, on.length], 6); put(steps, s) }
  setStep(1 / 60)
  function individual(c, name, who) {
    c.setPipeline(pipe[name])
    c.setBindGroup(0, group[0], [STRIDE * (passes + who)])
    c.dispatchWorkgroups(Math.ceil(Math.max(N, matrices) / 64))
  }
  function one(name, who, R = null) {
    const w = new Float32Array(16)
    new Uint32Array(w.buffer)[3] = who
    if (R) w.set(R.subarray(0, 12), 4)
    put(pass, w, STRIDE * (passes + who))
    run('Tissue · ' + name, c => individual(c, name, who))
  }
  function solve(c, rounds, coupled=false) {
    const go = (name, count, k = 0, write = 0) => { c.setPipeline(pipe[name]); c.setBindGroup(0, group[write], [STRIDE * k]); c.dispatchWorkgroups(Math.ceil(count / 64)) }, nn = N * people, nt = T * people, all = on.length * people
    // k: the pass; slot: whose number of groups; the other buffer takes the number for the pass after it.
    const maybe = (name, cellsToo, k, slot) => { c.setPipeline(pipe[name]); c.setBindGroup(0, group[1 - (slot & 1)], [STRIDE * k]); c.dispatchWorkgroupsIndirect(next[slot & 1], 24 * slot + (cellsToo ? 12 : 0)) }
    const loop = (from, count, move, look, mend, end) => { for (let k = from; k < from + count; k++) { if (k === from) { go(move, nn, k, 1 - (k & 1)); go(look, nt, k, 1 - (k & 1)) } else { maybe(move, false, k, k); maybe(look, true, k, k) } maybe(mend, false, k + 1, k + 1) } maybe(end, false, from + count, from + count) }
    go('change', matrices * people); go('begin', nn)
    if (coupled) {
      go('supports', nn)
      go('supports', nn, 1)
    }
    go('sizes', nt); loop(0, coupled ? G : RULES.guess, 'guess', 'look', 'gather', 'refuse')
    if (on.length && press) { go('outs', all); go('refit', Math.ceil(on.length / BLOCK) * people); if (people > 1) { c.setPipeline(pipe.bounds); c.setBindGroup(0, group[0], [0]); c.dispatchWorkgroups(people) } go('touch', all) }
    for (let k = 0; k < rounds; k++) for (let q = 0; q < colours; q++) { const i = k & 1 ? colours - 1 - q : q; go('solve', (order.start[i + 1] - order.start[i]) * people, 1 + SLOTS + i) }
    go('finish', nn); go('sizes', nt); loop(G + 1, W, 'swing', 'small', 'weaken', 'plain'); go('tell', nn)
  }
  let initialCounts
  // Record a whole settling interval in one submission. Queue writes
  // cannot occur between these dispatches, so restore indirect counts
  // and clear only the transient counters on the encoder itself.
  function settle(cmd, poses, count, begin, pelvis) {
    setStep(1 / 60)
    if (begin) {
      cmd.clearBuffer(bones, 144 * matrices, work.byteLength)
      const reset = cmd.beginComputePass({ label: 'Tissue · reset' })
      individual(reset, 'reset', 0)
      reset.end()
    }
    for (let i = 0; i < count; i++) {
      cmd.clearBuffer(told, 0, clean.byteLength)
      for (const n of next) cmd.copyBufferToBuffer(initialCounts, 0, n, 0, first.byteLength)
      cmd.copyBufferToBuffer(poses, 48 * matrices * i, bones, 0, 48 * matrices)
      const c = cmd.beginComputePass({ label: 'Tissue' })
      solve(c, 4)
      c.end()
    }
    if (pelvis) {
      // Use the exact same pelvis snapshot for the nodes and the
      // previous-pose rows used by the first live step.
      cmd.copyBufferToBuffer(pelvis, 0, pass, STRIDE * passes + 16, 48)
      const turn = cmd.beginComputePass({ label: 'Tissue · turn' })
      individual(turn, 'turn', 0)
      turn.end()
    }
  }
  const self = {
    work, met: [0, 0], people, state, bones,
    // Settle each actor in isolation. Contact between people belongs
    // to the live solve, never to superposed pelvis-local rest frames.
    starting(unit, links) {
      if (people !== 1) throw Error('Settle in an individual tissue volume')
      initialCounts ??= put(buffer('initial counts', first.byteLength, U.COPY_SRC), first)
      return createTissueStart(device, unit, links, matrices, settle)
    },
    /** Lane of the state buffer with how far each node is from where the bones alone put it: vec4f for each node of each person. */
    shift: { offset: lane('TELL'), size: 16 * N * people },
    /** The size of a person against the rest pose; contact with other people and with the surroundings is in the world. */
    size(p, s) { put(bones, new Float32Array([s, 0, 0, 0]), offset(p) + 16 * (rows - 3)) },
    /** Storage rows (vec4f) writable by the world-to-solver compute pass. */
    poseRows(p) { return { first: rows*p, scale: rows*(p+1)-3 } },
    /** M: matrices at the size of the rest pose, one list for each person after the other; or null: another solver wrote them in the buffer `bones`. */
    step(time, M, rounds = 2, recruitment = null, waves = null, remaining = 1) {
      if (waves && waves.size !== 16*N*people) throw Error('Mismatched tissue waves')
      if (recruitment && recruitment.size !== 4*people*muscles) throw Error('Mismatched tissue recruitment')
      setStep(time, waves, remaining); for (let p = 0; p < people; p++) { if (M) { const own = M.subarray(12 * matrices * p, 12 * matrices * (p + 1)); put(bones, own, offset(p)) } if (!recruitment) put(bones, work, offset(p) + 144 * matrices); put(told, clean, 4 * (SLOTS + 3) * p) } for (const n of next) put(n, first)
      run('Tissue', c => solve(c, rounds, !!waves), recruitment, waves)
    },
    reset(p = 0) { one('reset', p) },
    turn(R, p = 0) { one('turn', p, R) },
    /** Copy lanes to the processor: 4 numbers for each node of all people. */
    async read(...names) {
      const total = 16 * N * people, b = device.createBuffer({ size: total * names.length + told.size, usage: U.COPY_DST | U.MAP_READ }), cmd = device.createCommandEncoder(); names.forEach((n, k) => cmd.copyBufferToBuffer(state, lane(n), b, total * k, total)); cmd.copyBufferToBuffer(told, 0, b, total * names.length, told.size); device.queue.submit([cmd.finish()])
      await b.mapAsync(GPUMapMode.READ); const d = b.getMappedRange().slice(0); b.destroy(); const t = new Uint32Array(d, total * names.length), o = Object.fromEntries(names.map((n, k) => [n, new Float32Array(d, total * k, 4 * N * people)])); o.met = Array.from({ length: people }, (_, p) => { const k = (SLOTS + 3) * p + SLOTS; return { nodes: t[k], deepest: t[k + 1] / 1e6, refused: t[k + 2] } }); return o
    },
    async check(p = 0) { const r = await self.read('SHOW', 'BASE'), three = (l) => Float32Array.from({ length: 3 * N }, (_, i) => l[4 * (N * p + Math.floor(i / 3)) + (i % 3)]); return { ...measure(tables, three(r.SHOW), three(r.BASE)), refused: r.met[p].refused, met: r.met[p] } },
    destroy() { for (const b of [steps, pass, state, bones, told, ...next, ...fixed]) b.destroy(); initialCounts?.destroy(); own?.destroy() },
  }
  for (let p = 0; p < people; p++) { self.size(p, 1); self.reset(p) }
  return self
}
