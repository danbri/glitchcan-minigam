// Ana's body in a plain opaque suit, under clothes that are away: distance functions made from body numbers (../characters/skin-shapes.js), carried by her bones.
// Three stored forms on the same shapes (KINDS). The suit is a garment: the body smoothed as cloth that spans hollows, from a hem at the neck to the forearms and the feet. The skin is the body
// itself from the neck to the toes and the lower forearms, complete below every garment. The underwear is a plain garment over it, a layer as any other.
// The fat is no form of its own: it lies between 2 mm under the skin and the first muscle or bone (array `fat` of the skin, scripts/sdf-body/fat.mjs), in the same cage, and a plane through it shows its thickness.
// Distance functions in each step of a ray cost too much (record). So the rest pose is baked to bricks (scripts/sdf-body/cage.mjs), and a cage of prisms carries it. The corners of the
// cage come from the distance functions in each picture: bends, folds and the lift of the shoulder stay. Distances: Inigo Quilez, https://iquilezles.org/articles/distfunctions/ (MIT). Shapes: our own. Record: docs/people-body/sdf-body.md.
import { tissueNormalWGSL } from './tissue-normal.js'
import { BEHIND, NECK, WRISTWARD, joinsWGSL, overNeck } from './body-joins.js'
import { skinMaterialWGSL } from './skin-material.js'
import { SEAM } from '../characters/foot-form.js'
import { handBone, BONE_INDEX, FRAMES, STEPS, carry, skinShapes } from '../characters/skin-shapes.js'
import { brickAtlas, brickWGSL, readBricks } from '../brick-sdf.js'
import { readHeadSdf } from '../characters/skin-shell.js'
import { LAYER_COUNT } from '../person-layers.js'
import { breathField } from '../characters/breathing.js'
import chest from '../characters/ana-chest.json' with { type: 'json' }
import { createFeet, ownedWGSL } from './feet.js'
import { there } from './light.js'
import { N, layered } from './look.js'

const FIRST = skinShapes(); let shapes = FIRST, version = 0
/** Another body with the same parts (body-doc.js): the next picture has it. The corners of the cage go to the new functions; the bricks between them stay. */
export const reshape = (next) => { if (next && next !== shapes) { shapes = next; version++ } }
export const firstShapes = () => FIRST
/** The body that is drawn now: another object after each reshape(). */
export const presentShapes = () => shapes
const own = (p) => !p.bones.some(handBone) // the hands are a part of the layer skin
const J = shapes.joints
/** Places in the rest pose, mm: shirt above the waist line, trousers below; ends of the suit at the neck and at the forearm, where the skin of the arm begins (its edge is uneven up to 1134 mm: the suit lies on it); top of the shoes. */
const WAIST = 1000, LOW = 110, CUFF = 1010, SHOE = J.ankle[1] + 38
/** Thickness of the skin over the fat, mm; the same number in scripts/sdf-body/fat.mjs. */
export const SKIN = 2
/** Underwear, mm in the rest pose: a top from `top` up, with a round neck (centre, half width, depth in front and at the back) and an arm hole; shorts between `waist` and `leg`; how far it stands off. */
export const UNDERWEAR = Object.freeze({ top: 1188, neck: 1452, wide: 80, front: 104, back: 66, side: [176, 124, 1235, 1318], waist: 1046, leg: 812, thick: 1.8, shoulder: [J.shoulder[0], J.shoulder[1], J.shoulder[2]], elbow: J.elbow, arm: 64 })
/** The parts of a group in the order of the shader (without the toes, which are in the stored forms alone): outline, outlines and solids that go with a bone, hills in the rest pose, hills that go with a bone, hills over all. */
function sorted(parts, right, left) {
  const sides = (p) => (left && right ? (p.w ? [p.v, p.w] : [p.v]) : [left ? p.w : p.v]), hill = (p, i) => ({ p, side: i || +(left && !right), v: sides(p)[i], high: i || (left && !right) ? p.highw ?? p.high : p.high })
  const solid = (p) => (left && right ? sides(p).map((v, i, a) => ({ p, side: i, v, k: a.length > 1 && !i ? -p.k : p.k })) : [{ p, side: +left, v: sides(p)[0], k: p.k }]), hills = (l) => l.flatMap((p) => sides(p).map((_, i) => hill(p, i)))
  const list = parts.filter((p) => own(p) && !p.bake), of = (f) => list.filter(f), b = of((p) => p.t === 'b')
  return { sweeps: of((p) => p.t === 's').map((p) => ({ p, v: sides(p)[0], tab: (left && !right && p.tabw) || p.tab })), solids: of((p) => p.t === 'e' || p.t === 'c').flatMap(solid), rest: hills(b.filter((p) => !p.over && (p.rest || (left && right)))), moved: hills(b.filter((p) => !p.over && !p.rest && !(left && right))), over: hills(b.filter((p) => p.over)) }
}
const groups = (body) => [{ ...sorted(body.trunk, true, true), arc: body.arc, k: 0, low: body.box[0][1] }, ...body.limbs.flatMap((l) => [0, 1].map((s) => ({ ...sorted(l.parts, !s, !!s), arc: l.arcs[s], k: l.k, reach: l.reach, n: l.n, box: l.box[s] })))]
const still = () => { const M = new Float64Array(12 * 110); for (let b = 0; b < 110; b++) M.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], 12 * b); return M }

// Places in the list of vec4f. 0, 1: box of the picture (m) and size of the person; from 2: a box for each group (mm).
const plan = groups(carry(shapes, still())), SWEEP = 4 + 2 * STEPS; let end = 2 + 2 * plan.length
const AT = plan.map((g) => { const o = { arc: end }; end += 4 * FRAMES; for (const k of ['sweeps', 'solids', 'rest', 'moved', 'over']) { o[k] = end; o['n' + k] = g[k].length; end += g[k].length * (k === 'sweeps' ? SWEEP : 3) } return o })
/** Number of vec4f in the list. */
export const COUNT = end, NEED = Object.freeze({ top: true, legs: true, feet: true })

const quat = ([x, y, z]) => { const a = Math.hypot(x, y, z), s = a < 1e-9 ? 0.5 : Math.sin(a / 2) / a; return [x * s, y * s, z * s, Math.cos(a / 2)] }
/** The movement of ribs and belly in a breath, the same as for bones, muscles and organs. */
export const breath = breathField(chest)
/** Below the neck, where the skin of the head goes on, the breath gets less, mm: from full to none. */
const STILL = [-110, -30]
/** The way of a place of the rest pose (mm) at the amount 1. share: of a limb, which stays still. The same rule as in the compute shader. */
export const breathWay = ([x, y, z], share = 0) => { const t = Math.max(0, Math.min(1, (y + 0.32 * x - NECK - STILL[0]) / (STILL[1] - STILL[0]))), s = (1 - share) * (1 - t * t * (3 - 2 * t)); return breath.wall([x / 1000, y / 1000, z / 1000]).map((v) => 1000 * s * v) }
/** Numbers for the shader from the matrices of the bones (12 for each, figure.js, m). need: the parts that no garment covers; need.under: the parts where a garment still shows. air: breaths above the end of a quiet breath out; 0 changes nothing. */
export function poseSuit(M, out = new Float32Array(4 * COUNT), need = NEED, air = 0) {
  const size = Math.hypot(M[0], M[4], M[8]), unit = Float64Array.from(M, (v) => v / size), list = groups(carry(shapes, unit, 1000, M.girdles)), put = (o, ...v) => out.set(v, 4 * o), all = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]]
  list.forEach((g, i) => {
    const o = AT[i], box = i ? g.box : trunkBox(g)
    put(2 + 2 * i, ...box[0], i ? 0 : air); put(3 + 2 * i, ...box[1], 0)
    for (let k = 0; k < 3; k++) { all[0][k] = Math.min(all[0][k], box[0][k]); all[1][k] = Math.max(all[1][k], box[1][k]) }
    g.arc.forEach((f, j) => { const q = o.arc + 4 * j; put(q, f[0], f[1], f[2], 1 / f[15]); for (let c = 0; c < 3; c++) put(q + 1 + c, f[3 + c], f[6 + c], f[9 + c], f[12 + c]) })
    g.sweeps.forEach(({ p, v, tab }, j) => { const q = o.sweeps + SWEEP * j; put(q, v[0], v[1], v[2], tab.lo); put(q + 1, v[3], v[4], v[5], tab.hi); put(q + 2, v[6], v[7], v[8], p.caps[0]); put(q + 3, v[9], v[10], v[11], p.caps[1]); tab.rows.forEach((r, n) => { put(q + 4 + 2 * n, r[0], r[1], r[2], r[3]); put(q + 5 + 2 * n, r[4], r[5], r[6], j ? p.k : 1) }) })
    g.solids.forEach(({ p, v, k }, j) => { const q = o.solids + 3 * j; put(q, v[0], v[1], v[2], k); put(q + 1, v[3], v[4], v[5], p.t === 'c' ? v[6] : 0); put(q + 2, ...(p.t === 'c' ? [v[7], 0, 0, 2] : quat(v.slice(6, 9)))) }) // 2 in the last place: a round cone
    for (const k of ['rest', 'moved', 'over']) g[k].forEach(({ v, high }, j) => { const q = o[k] + 3 * j; put(q, v[0], v[1], v[2], high); put(q + 1, 1 / v[3], 1 / v[4], 1 / v[5], 0); put(q + 2, ...quat(v.slice(6, 9))) })
  })
  put(0, ...all[0].map((v) => (v - 12) * 0.001 * size), size); put(1, ...all[1].map((v) => (v + 12) * 0.001 * size), partsOf(need))
  return out
}
/** The parts of `need` as one number for the shader; 32: a reshaped body needs extra projection outside the shared neck. */
const partsOf = (need) => (need.top ? 1 : 0) + (need.legs ? 2 : 0) + (need.feet ? 4 : 0) + (need.under?.top ? 8 : 0) + (need.under?.legs ? 16 : 0) + (shapes === FIRST ? 0 : 32)
/** poseSuit() for skin and underwear in one picture: the same pose is worked out once. */
export const posing = () => {
  let k = null, made = -1
  return (M, out, need, air) => {
    if (made !== version) { made = version; k = null }
    k ??= { M: new Float32Array(M.length).fill(NaN), out: new Float32Array(4 * COUNT) }
    if (M.some((v, i) => v !== k.M[i])) { poseSuit(M, k.out, need, air); k.M.set(M) }
    out.set(k.out); out[7] = partsOf(need); out[11] = air
    return out
  }
}
export const posed = posing()
/** Box of the trunk in the world: its outline and its lowest shape on the frames of the arc. */
/** How far a trunk reaches in the rest pose, mm: back, front, side. The first body has fixed numbers; a larger one gets more room, because nothing outside the box is drawn. */
const ROOM = [-150, 135, 190], rooms = new WeakMap()
function roomOf(body) {
  if (body === FIRST) return ROOM
  if (!rooms.has(body)) {
    const out = [...ROOM], put = (x0, x1, z) => { out[0] = Math.min(out[0], x0 - 12); out[1] = Math.max(out[1], x1 + 12); out[2] = Math.max(out[2], z + 12) }
    for (const p of body.trunk) {
      if (p.t === 's') for (const r of p.tab.rows) put(p.v[0] + r[0] - r[3], p.v[0] + r[0] + r[2], Math.max(r[4], r[5]) + Math.abs(r[1]))
      else if (p.t === 'c') for (const [o, r] of [[0, p.v[6]], [3, p.v[7]]]) put(p.v[o] - r, p.v[o] + r, Math.abs(p.v[o + 2]) + r)
      else if (p.t === 'e') { const r = Math.max(...p.v.slice(3, 6)); put(p.v[0] - r, p.v[0] + r, Math.abs(p.v[2]) + r) }
    }
    rooms.set(body, out)
  }
  return rooms.get(body)
}
function trunkBox(g) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], rows = g.sweeps[0].tab, from = Math.min(rows.lo - 40, g.low), to = rows.hi + 30
  const [behind, before, side] = roomOf(shapes), at = (f, y, wide) => { for (const x of [behind, before]) for (const z of [-wide, wide]) { const d = [(x - f[0]) * f[15], y - f[1], (z - f[2]) * f[15]]; for (let r = 0; r < 3; r++) { const v = f[12 + r] + f[3 + 3 * r] * d[0] + f[4 + 3 * r] * d[1] + f[5 + 3 * r] * d[2]; lo[r] = Math.min(lo[r], v); hi[r] = Math.max(hi[r], v) } } }
  const F = g.arc; if (from < F[0][1]) at(F[0], from, side); for (const f of F) if (f[1] > from - 20 && f[1] < to + 20) at(f, f[1], side); if (to > F.at(-1)[1]) at(F.at(-1), to, side + 25)
  return [lo, hi]
}

// Compile the same SDF list as poseSuit into attachment and bounding
// instructions. Only changes to the body definition need a new binding.
export function surfaceBinding() {
  const rest=poseSuit(still()), body=carry(shapes,still()), list=groups(body)
  const ops=[], samples=[], arcs=[], quats=[]
  const [behind,before,wide]=roomOf(shapes)
  const mirror=(v,s)=>v.map((x,i)=>s && (i===2||i===5)?-x:x)
  for(const [i,g] of list.entries()){
    const side=i?(i-1)%2:0, trunk=i===0, o=AT[i]
    const first=samples.length/8
    const bones=p=>p.bones.map(b=>BONE_INDEX[b][side])
    const sample=(type,b,q,t,p,r)=>samples.push(type,b,q,t,...p,r)
    for(const k of ['solids','rest','moved','over'])for(const [j,{p,side:s}] of g[k].entries()){
      const q=o[k]+3*j, cone=p.t==='c', hill=p.t==='b'
      if(!cone)quats.push(q+2)
      if(p.bend)rest[4*q+3]=shapes.trunk[body.trunk.indexOf(p)].high
      const [a,b=a]=p.bones.map(name=>BONE_INDEX[name][s])
      if(!trunk && !hill){
        sample(1,0,q,0,[0,0,0],cone?-1:Math.max(...p.v.slice(3,6))*(s&&p.odd?1+.015*p.odd[3]:1))
        if(cone)sample(1,0,q+1,1,[0,0,0],-1)
      }
      if(p.rest || (trunk && !(p.lift||p.blade||p.share||p.bend)))continue
      const [l,m=l]=[p.lift??0].flat()
      const flags=+trunk+2*s+4*!!p.blade+8*!!p.bend+16*!!p.raised+32*!!hill
      ops.push(q,cone?1:0,a,b,flags,l,m,p.share??p.follow??0,...(p.raised?mirror(p.raised,s):[0,0,0,0,0,0,0,0]),+(!!p.follow),0,0,0)
    }
    if(trunk){
      const tab=g.sweeps[0].tab, from=Math.min(tab.lo-40,g.low), to=tab.hi+30
      const at=(j,y,z)=>{for(const x of [behind,before])for(const t of [-z,z])sample(3,0,o.arc+4*j,0,[x,y,t],0)}
      if(from<g.arc[0][1])at(0,from,wide)
      g.arc.forEach((f,j)=>{if(f[1]>from-20&&f[1]<to+20)at(j,f[1],wide)})
      if(to>g.arc.at(-1)[1])at(FRAMES-1,to,wide+25)
    }else{
      for(const [j,{p,tab,v}] of g.sweeps.entries()){
        const q=o.sweeps+j*SWEEP, [a,b=a]=bones(p)
        if(!p.rest)ops.push(q,2,a,b,...Array(16).fill(0))
        for(let n=0;n<STEPS;n++){
          const row=q+4+n*2, t=tab.lo+(tab.hi-tab.lo)*n/(STEPS-1)
          if(p.swing)ops.push(q,3,a,b,side,row,p.swing[n],t,...p.v.slice(3,6),...Array(9).fill(0))
          const joint=shapes.joints[g.n==='leg'?'knee':'elbow'][1]
          const y=v[1]+v[4]*t+v[7]*tab.rows[n][0]+v[10]*tab.rows[n][1]
          const on=p.rest?(y>joint?a:b):-1
          sample(2,on,q,t,[row,0,0],-1)
          if(n===0||n===STEPS-1)sample(2,on,q,t,[row,0,0],p.caps[+(n>0)])
        }
      }
      // The stored field also contains the fingers and toes. Their
      // extremities still count towards the box used for pruning.
      for(const p of body.limbs[(i-1)>>1].parts){
        if((own(p)&&!p.bake)||p.t==='b')continue
        const v=side?p.w:p.v, [a,b=a]=bones(p)
        if(p.t==='c'){
          sample(0,a,0,0,v.slice(0,3),v[6]);sample(0,b,0,0,v.slice(3,6),v[7])
        }else if(p.t==='s'){
          const tab=(side&&p.tabw)||p.tab
          tab.rows.forEach((r,n)=>{
            const t=tab.lo+(tab.hi-tab.lo)*n/(STEPS-1)
            const x=v.slice(0,3).map((c,k)=>c+t*v[k+3]+r[0]*v[k+6]+r[1]*v[k+9])
            sample(0,a,0,0,x,Math.max(...r.slice(2,6),n===0?p.caps[0]:n===STEPS-1?p.caps[1]:0))
          })
        }else sample(0,a,0,0,v.slice(0,3),Math.max(...v.slice(3,6)))
      }
    }
    const [lower,upper]=trunk?[0,1]:bones(g.sweeps[0].p).reverse()
    arcs.push(o.arc,lower,upper,+trunk,first,samples.length/8,0,0)
  }
  return {rest,ops:new Float32Array(ops),samples:new Float32Array(samples),arcs:new Float32Array(arcs),quats,frames:FRAMES}
}

export const field = `
@group(1) @binding(0) var<storage,read> S:array<vec4f>;
fn soft(a:f32,b:f32,k:f32)->f32{ let h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
fn turned(q:vec4f,v:vec3f)->vec3f{ let t=2.*cross(q.xyz,v); return v+q.w*t+cross(q.xyz,t); }
fn boxOf(p:vec3f,i:u32)->f32{ return length(max(max(S[i].xyz-p,p-S[i+1u].xyz),vec3f(0.))); }
fn frameOf(o:u32,p:vec3f)->vec3f{ let d=p-vec3f(S[o+1u].w,S[o+2u].w,S[o+3u].w); let w=S[o].w; return vec3f(dot(S[o+1u].xyz,d)*w,dot(S[o+2u].xyz,d),dot(S[o+3u].xyz,d)*w); }
/** Undo the bend of the spine, a knee or an elbow: the place of p in the rest pose. Between two frames their planes give the height; where p lies between planes more than once, the place nearest to the middle line wins. thick: how much deeper the flesh of the upper bone gets than that of the lower one, for each mm from the joint: a folded thigh and calf meet where both are equally deep. */
fn unbend(o:u32,p:vec3f,thick:f32)->vec3f{
 let e=o+${4 * (FRAMES - 1)}u; let A=S[o].xyz; let E=S[e].xyz; let a=frameOf(o,p); let b=frameOf(e,p); var best=1e18; var q=p;
 let far=select(1.,0.,thick>0.); if(a.y<0.){ best=dot(a.xz,a.xz)+far*a.y*a.y; q=A+a; } if(b.y>=0.){ let m=max(length(b.xz)-thick*b.y,0.); let r=m*m+far*b.y*b.y; if(r<best){ best=r; q=E+b; } } if(a.y<-40.||b.y>40.){return q;}
 var c=a; for(var i=1u;i<${FRAMES}u;i++){ let f=o+4u*i; let d=select(frameOf(f,p),b,i==${FRAMES - 1}u); if(c.y>=0.&&d.y<0.){ let w=c.y/(c.y-d.y); let t=(S[f+2u].xyz-S[f-2u].xyz)*(c.y-d.y)*w*(1.-w)*.5*S[f].w; let m=mix(c.xz,d.xz,w)-vec2f(dot(S[f+1u].xyz,t),dot(S[f+3u].xyz,t)); /* t: from the chord to the arc */ let r=dot(m,m); if(r<best){ best=r; q=vec3f(A.x+m.x,mix(S[f-4u].y,S[f].y,w),A.z+m.y); } } c=d; }
 return q; }
fn sweepOf(o:u32,p:vec3f)->f32{
 let v=p-S[o].xyz; let t=dot(v,S[o+1u].xyz); let lo=S[o].w; let hi=S[o+1u].w; let c=clamp(t,lo,hi); let e=t-c; var u=(c-lo)/(hi-lo)*${STEPS - 1}.; let i=min(u32(u),${STEPS - 2}u); u-=f32(i); let w=1.-u; let r=o+4u+2u*i;
 let a0=S[r]; let a1=S[r+1u]; let b0=S[r+2u]; let b1=S[r+3u]; var y0=2.*a0-b0; var y1=2.*a1-b1; if(i>0u){ y0=S[r-2u]; y1=S[r-1u]; } var z0=2.*b0-a0; var z1=2.*b1-a1; if(i<${STEPS - 2}u){ z0=S[r+4u]; z1=S[r+5u]; }
 let k=vec4f(w*w*w,3.*u*u*u-6.*u*u+4.,3.*w*w*w-6.*w*w+4.,u*u*u)/6.; let A=y0*k.x+a0*k.y+b0*k.z+z0*k.w; let B=y1*k.x+a1*k.y+b1*k.z+z1*k.w;
 let x=dot(v,S[o+2u].xyz)-A.x; let z=dot(v,S[o+3u].xyz)-A.y; let cap=select(S[o+2u].w,S[o+3u].w,e>0.); let n=vec2f(abs(x)/select(A.w,A.z,x>0.),abs(z)/select(B.x,B.y,z>0.))+1e-6;
 let q=pow(pow(n.x,B.z)+pow(n.y,B.z),2./B.z)+e*e/(cap*cap); return sqrt(x*x+z*z+e*e)*(1.-inverseSqrt(q)); }
fn solid(o:u32,p:vec3f)->f32{
 let a=S[o]; let b=S[o+1u]; let c=S[o+2u]; let v=p-a.xyz; if(c.w<1.5){ let m=turned(c,v)/b.xyz; let k=length(m); return k*(k-1.)/max(length(m/b.xyz),1e-6); }
 let ba=b.xyz-a.xyz; let l2=dot(ba,ba); let rr=b.w-c.x; let a2=l2-rr*rr; let il=1./l2; let y=dot(v,ba); let z=y-l2; let w=v*l2-ba*y; let x2=dot(w,w); let y2=y*y*l2; let z2=z*z*l2; let k=sign(rr)*rr*rr*x2;
 if(sign(z)*a2*z2>k){ return sqrt(x2+z2)*il-c.x; } if(sign(y)*a2*y2<k){ return sqrt(x2+y2)*il-b.w; } return (sqrt(x2*a2*il)+y*rr)*il-b.w; }
fn solids(d0:f32,from_:u32,n:u32,p:vec3f)->f32{ var d=d0; var held=0.; var pair=false; for(var i=0u;i<n;i++){ let o=from_+3u*i; var v=solid(o,p); let k=S[o].w; if(k<0.){ held=v; pair=true; continue; } if(pair){ v=soft(held,v,k); pair=false; } d=soft(d,v,k); } return d; }
fn hills(from_:u32,n:u32,p:vec3f)->f32{ var s=0.; for(var i=0u;i<n;i++){ let o=from_+3u*i; let m=turned(S[o+2u],p-S[o].xyz)*S[o+1u].xyz; let q=dot(m,m); if(q<9.){ s+=S[o].w*exp(-q); } } return s; }
/** Distance to the body at p, mm. */
fn body(p:vec3f)->f32{
 var g=boxOf(p,2u); var u=p; if(g<60.){ u=unbend(${AT[0].arc}u,p,0.); g=solids(sweepOf(${AT[0].sweeps}u,u),${AT[0].solids}u,${AT[0].nsolids}u,u); { g-=hills(${AT[0].rest}u,${AT[0].nrest}u,u); } } var f=g; var leg=1e9; var ease=0.; // the first leg, until the second one is known: they meet softly under the trunk
 ${plan.slice(1).map((l, j) => { const o = AT[j + 1], i = j + 1; return `{ let b=boxOf(p,${2 + 2 * i}u); if(b<f+${l.k}.){ var d=b; var join=1.; if(b<60.){ let v=unbend(${o.arc}u,p,${l.n === 'leg' ? '.1' : '0.'}); d=sweepOf(${o.sweeps}u,v); ${Array.from({ length: o.nsweeps - 1 }, (_, n) => `d=soft(d,sweepOf(${o.sweeps + SWEEP * (n + 1)}u,p),${l.sweeps[n + 1].p.k}.);`).join(' ')} d=solids(d,${o.solids}u,${o.nsolids}u,p); d-=hills(${o.rest}u,${o.nrest}u,v)${o.nmoved ? `+hills(${o.moved}u,${o.nmoved}u,p)` : ''}; join=smoothstep(${l.reach[0]}.,${l.reach[1]}.,v.y); }
   ${l.n !== 'leg' ? '' : plan[i - 1].n !== 'leg' ? 'leg=d; ease=join;' : '{ let w=clamp(.5+(d-leg)/40.,0.,1.); d=soft(leg,d,.5+13.5*select(0.,min(join,ease),b<60.)); join=mix(join,ease,w); }'} f=min(f,soft(g,d,2.+${l.k - 2}.*join)); } }` }).join('\n ')}
 if(f<60.&&g<60.){ f-=hills(${AT[0].over}u,${AT[0].nover}u,u); } return f; }
`
const footWGSL = (() => { const feet = plan.flatMap((g, i) => { const j = g.sweeps.findIndex((s) => s.p.n === 'foot'); return j < 0 ? [] : [{ at: AT[i].sweeps + SWEEP * j, v: g.sweeps[j].v }] }), vec = (v) => `vec3f(${v.map((x) => x.toFixed(6)).join(',')})`
  return `const FEET=array<u32,2>(${feet.map((f) => f.at + 'u').join(',')});\nconst FOOT=array<array<vec3f,4>,2>(${feet.map((f) => `array<vec3f,4>(${[0, 3, 6, 9].map((k) => vec(f.v.slice(k, k + 3))).join(',')})`).join(',')});` })()
/** The bend of a place of the rest pose with the trunk or a limb (the opposite of unbend), for shaders that have `field`. */
export const bendWGSL = `
const ARCS=array<u32,5>(${AT.map((o) => o.arc + 'u').join(',')});
fn onFrame(o:u32,x:vec3f)->vec3f{ let w=S[o].w; return vec3f(S[o+1u].w,S[o+2u].w,S[o+3u].w)+S[o+1u].xyz*x.x/w+S[o+2u].xyz*x.y+S[o+3u].xyz*x.z/w; }
/** The bend: the opposite of unbend. */
fn bent(o:u32,q:vec3f)->vec3f{ let A=S[o].xyz; let e=o+${4 * (FRAMES - 1)}u; let x=vec3f(q.x-A.x,0.,q.z-A.z); if(q.y<=A.y){ return onFrame(o,q-A); } if(q.y>=S[e].y){ return onFrame(e,q-S[e].xyz); }
 for(var i=1u;i<${FRAMES}u;i++){ let f=o+4u*i; if(q.y<=S[f].y){ return mix(onFrame(f-4u,x),onFrame(f,x),(q.y-S[f-4u].y)/(S[f].y-S[f-4u].y)); } } return q; }
`
/** The breath of a place r of the trunk (mm, rest pose), as a way in the pose, mm. Needs `field` and bendWGSL. */
export const airWGSL = breath.wgsl + breath.wallWgsl + `
fn airWay(r:vec3f,share:f32)->vec3f{ let air=S[2].w*share; if(air==0.){ return vec3f(0.); } return bent(ARCS[0],r+air*1000.*breathWall(r*.001))-bent(ARCS[0],r); }
`
// The corners of the cage, once for each picture: carried by the bones along the arcs, then moved on to the surface of the distance functions.
// The baked neck is shared by all designs. The moving analytic trunk
// omits that union with the head. Keep its projection out of the join
// and taper it over one cage edge before the protected band.
const neckBand = 50, cageEdge = 34
const placeWGSL = field + bendWGSL + airWGSL + tissueNormalWGSL + `
/** A place of the rest pose with the head (0) or the chest (1): the two bones that carry the neck of the head mesh. */
fn onBone(k:u32,q:vec3f,w:f32)->vec3f{ let o=${COUNT}u+3u*k; let v=vec4f(q,w); return vec3f(dot(S[o],v),dot(S[o+1u],v),dot(S[o+2u],v)); }
struct Point{ rest:vec3f, share:f32, way:vec3f, group:f32, level:f32, inside:f32, chest:f32, neck:f32 } // group: 0 and 1 legs, 2 and 3 arms (1, 3: left); 4 more: the bones alone place it well. level: how far the cloth stands off the body, mm. inside: the way in under a garment that shows, mm. neck: how much of the point goes with the head mesh, and chest: its share of the chest there (withHead)
@group(0) @binding(0) var<storage,read> points:array<Point>;
@group(0) @binding(1) var<storage,read_write> placed:array<vec4f>; // place (mm) and normal
@group(0) @binding(2) var<storage,read> sway:array<vec4f>; // the swing of the soft body, mm (soft-body.js)
${footWGSL}
/** The foot turns about the ankle: its own bone, read from the frame of its outline at rest and now. */
fn onFoot(side:u32,q:vec3f)->vec3f{ let o=FEET[side]; let a=FOOT[side]; let d=q-a[0]; let x=vec3f(dot(d,a[1]),dot(d,a[2]),dot(d,a[3])); return S[o].xyz+S[o+1u].xyz*x.x+S[o+2u].xyz*x.y+S[o+3u].xyz*x.z; }
fn carried(p:Point,q:vec3f)->vec3f{ let g=u32(p.group)&3u; var limb=bent(ARCS[1u+g],q); if(g<2u&&q.y<${J.ankle[1] + 20}.){ limb=mix(onFoot(g,q),limb,smoothstep(${J.ankle[1] - 25}.,${J.ankle[1] + 20}.,q.y)); } return mix(bent(ARCS[0],q),limb,p.share); }
/** Way out and distance, from four values round the place. */
fn slope(q:vec3f)->vec4f{ let k=vec2f(1.,-1.); let s=1.5; let a=body(q+k.xyy*s); let b=body(q+k.yyx*s); let c=body(q+k.yxy*s); let d=body(q+k.xxx*s); return vec4f(normalize(k.xyy*a+k.yyx*b+k.yxy*c+k.xxx*d+vec3f(1e-9)),(a+b+c+d)*.25); }
@compute @workgroup_size(32) fn place(@builtin(global_invocation_id) g:vec3u){
 if(g.x>=arrayLength(&points)){return;} let p=points[g.x]; if((u32(S[1].w)&select(select(1u,2u,p.rest.y<${WAIST}.),select(6u,4u,p.rest.y<${SHOE}.),p.rest.y<${SHOE + 30}.))==0u&&((u32(p.group)&2u)==0u||p.share<.5)&&abs(p.rest.y-${WAIST - 25}.)>125.){return;} // under a garment
 var q=carried(p,p.rest); let way=normalize(carried(p,p.rest+p.way*4.)-q); var n=way;
 // A point that the bend put deep under another part stays there: nobody sees it.
 let other=(u32(S[1].w)&32u)!=0u;
 let height=p.rest.y+.32*p.rest.x;
 // Preserve projection over the moving outer trapezius and deltoid.
 let medial=1.-smoothstep(65.,120.,abs(p.rest.z));
 let neckWeight=medial*smoothstep(${NECK-neckBand-cageEdge}.,${NECK-neckBand}.,height)*(1.-smoothstep(.01,.25,p.share));
 let anchor=q;
 if(neckWeight<1. && (p.group<4.||other)){
   for(var i=0;i<select(3,9,other);i++){
     var v=slope(q); v.w-=p.level;
     if(v.w<select(-30.,-120.,other)||dot(v.xyz,way)<-.2){ n=way; break; }
     n=v.xyz; q-=n*clamp(v.w,-15.,30.);
     if(abs(v.w)<1.5){ break; }
   }
   q=mix(q,anchor,neckWeight);
   n=normalize(mix(n,way,neckWeight));
 }
 if(p.neck>0.){ q=mix(q,mix(onBone(0u,p.rest,1.),onBone(1u,p.rest,1.),p.chest),p.neck); n=normalize(mix(n,mix(onBone(0u,p.way,0.),onBone(1u,p.way,0.),p.chest),p.neck)); }
 let low=p.rest.y<${WAIST}.; let arm=(u32(p.group)&2u)!=0u&&p.share>=.5; q-=n*p.inside*select(1.,clamp((${WAIST}.-p.rest.y)/60.,0.,1.),low&&!arm)*select(0.,1.,(u32(S[1].w)&select(8u,16u,low&&!arm))!=0u);
 // The breath, last, so that the way on to the shape at rest does not take it back; it turns with the trunk and leaves the limbs still.
 q+=airWay(p.rest,(1.-p.share)*(1.-smoothstep(${STILL[0]}.,${STILL[1]}.,p.rest.y+.32*p.rest.x-${NECK}.)));
 q+=sway[g.x].xyz*(1.-p.neck);
 n=tissueNormal(n,sway[arrayLength(&points)+g.x].xyz*(1.-p.neck));
 placed[2u*g.x]=vec4f(q,1.); placed[2u*g.x+1u]=vec4f(n,0.); }
`
export const cornersWGSL = placeWGSL
const cage = (group) => brickWGSL(group, 0, 1, 2) + `
@group(${group}) @binding(3) var<uniform> suit:Suit;
@group(${group}) @binding(4) var<storage,read> still:array<vec4f>;  // rest place (mm) and thickness outside, normal and thickness inside
@group(${group}) @binding(5) var<storage,read> placed:array<vec4f>;
@group(${group}) @binding(6) var<storage,read> corners:array<u32>;  // point, and in the high half the kind: 0 trunk, 1 arm, 2 leg
struct Suit{ bricks:Bricks, size:vec4f, plane:vec4f, fine:array<vec4f,4> } // fine: place of the right nipple (mm, rest pose) and radius of its areola, its way out; then the left one; radius 0: none. plane: way and place (m) of the plane of the slice; the side that it points to is away
struct Tet{ @builtin(position) pos:vec4f, @location(0) @interpolate(perspective,centroid) p:vec3f, @location(1) @interpolate(perspective,centroid) bary:vec4f, // centroid: the ray starts inside the tetrahedron also at its edge, so no pixel is lost
  @location(2) @interpolate(flat) tet:u32, @location(3) @interpolate(flat) cap:u32, @location(4) @interpolate(flat) wide:u32 } // wide: 1 for the prisms of the slice, 14 mm to each side, as far as the bricks keep the distance
fn cornerOf(tet:u32,k:u32)->vec2u{ let T=array<u32,12>(0u,1u,2u,5u, 0u,1u,4u,5u, 0u,3u,4u,5u); let v=T[4u*(tet%3u)+k]; return vec2u(corners[3u*(tet/3u)+v%3u]&65535u,v/3u); }
fn off(q:vec2u,wide:u32)->f32{ let v=select(-still[2u*q.x+1u].w,still[2u*q.x].w,q.y==1u); return select(v,sign(v)*max(abs(v),14.),wide==1u); }
fn restOf(q:vec2u,wide:u32)->vec3f{ return still[2u*q.x].xyz+still[2u*q.x+1u].xyz*off(q,wide); }
fn placedOf(q:vec2u,wide:u32)->vec3f{ return placed[2u*q.x].xyz+placed[2u*q.x+1u].xyz*off(q,wide); }
`
// Three tetrahedra for each prism. In one the map from the world to the rest pose is linear: the ray marches in the bricks there. cap: 1 the outer side of the prism, 2 its inner side.
const VERTEX = /* wgsl */ `@vertex fn suitVertex(@builtin(vertex_index) i:u32,@builtin(instance_index) wide:u32)->Tet{
 let tet=i/12u; let f=(i%12u)/3u; var w=array<vec3f,4>(); for(var k=0u;k<4u;k++){ w[k]=placedOf(cornerOf(tet,k),wide)*suit.size.x-F.eye.xyz; } let det=dot(w[1]-w[0],cross(w[2]-w[0],w[3]-w[0]));
 let FACES=array<u32,12>(1u,2u,3u, 0u,3u,2u, 0u,1u,3u, 0u,2u,1u); var n=i%3u; if(det<0.&&n>0u){n=3u-n;} let k=FACES[3u*f+n]; var bary=vec4f(0.); bary[k]=1.; return Tet(select(project(w[k]),vec4f(0.),abs(det)<1e-13),w[k],bary,tet,select(select(0u,2u,tet%3u==0u&&f==3u),1u,tet%3u==2u&&f==0u),wide); }
struct Seen { @location(0) colour:vec4f, @location(1) layer:u32, @builtin(frag_depth) depth:f32, @builtin(sample_mask) part:u32 }
`
const RAY = /* wgsl */ ` var q:array<vec2u,4>; var r=mat4x3f(); var w=array<vec3f,4>(); for(var k=0u;k<4u;k++){ q[k]=cornerOf(i.tet,k); r[k]=restOf(q[k],i.wide); w[k]=placedOf(q[k],i.wide)*suit.size.x-F.eye.xyz; }
 let a=w[1]-w[0]; let b=w[2]-w[0]; let c=w[3]-w[0]; let e=1./dot(a,cross(b,c)); let G=mat3x3f(cross(b,c)*e,cross(c,a)*e,cross(a,b)*e); let ray=normalize(i.p); let v3=ray*G; let db=vec4f(-v3.x-v3.y-v3.z,v3); let b0=i.bary;
`
const ROW = { skin: N.skin, underwear: N.underwear }, FINISH = {
  skin: () => 'let made=finished(rest,n,-ray,p,i.pos.xy,arm,leg);',
  underwear: () => `let into=covered(rest); let hem=smoothstep(.0,1.2,into)*(1.-.22*exp(-pow((into-9.)/.8,2.))); let made=give(standard(vec3f(.035,.185,.196)*mix(.6,1.,hem),n,-ray,.92,p+F.eye.xyz,i.pos.xy),${N.underwear},p,n,rest*.001,i.pos.xy);`,
}
/** The stored forms of the app, one file and one shader for each. The bake tools have a third, 'suit': the smooth form that the muscles are fitted under (scripts/sdf-body/). It is not drawn. */
export const KINDS = Object.freeze(Object.keys(FINISH))
// The parts of the program of a stored form. SEARCH: the first surface on the ray in one tetrahedron. OWNED: whose place it is, or nothing. SHADED: normal, material and layer.
const SEARCH = (kind) => ` let p0=r*b0; let dp=r*db; let fast=max(length(dp),1.); let px=2.*dot(i.p,F.fw.xyz)*F.fw.w/F.params.y; let lift=K[${ROW[kind]}][1].w*1000.; var end=1e9; var inner=false; for(var k=0u;k<4u;k++){ if(db[k]<-1e-6){ let x=-b0[k]/db[k]; if(x<end){ end=x; inner=i.tet%3u==0u; } } } if(inner){ end+=.004; } // the surface can lie a little below the inner side, also where the ray leaves through a side near it
 let deep=max(.1,select(3.,1.,covers==15u)*px*1000.); // a tetrahedron that covers a pixel in part starts the ray beside the middle of the pixel, up to 2 pixels deeper than its neighbour ends it
 // An empty brick gives the whole band, but the surface can be one cell away (packBricks): there the step is one cell.
 // The stored distance is up to 1.2 times too long (garments.md, "Faults"): a step that goes a little past the end is read again at the end.
 let B=suit.bricks; var t=0.; var d=formAt(p0)-lift; let from0=d; var hit=false;
 let slice=any(suit.plane.xyz!=vec3f(0.)); let inside=slice&&dot(placed[2u*q[0].x+1u].xyz,ray)>.25; // the far side, seen from the inside of the suit
 // The slice: what lies between the plane and the viewer is away, skin and garment; on the plane stands the stored distance of the skin.
 let way=dot(suit.plane.xyz,i.p+F.eye.xyz)-suit.plane.w; let cut=way>0.; if(cut!=(i.wide==1u)${kind === 'underwear' ? '||cut||inside' : ''}){ discard; return Seen(vec4f(0.),0u,0.,0u); } if(cut){ t=-way/dot(suit.plane.xyz,ray); if(!(t>0.&&t<=end)){ discard; return Seen(vec4f(0.),0u,0.,0u); } d=formAt(p0+dp*t); hit=d>-14.&&d<9.; }
 else if(d<=0.){ hit=i.cap==1u||inside||d>-deep; } else { for(var s=0u;s<28u;s++){ let was=t; t+=select(max(d,.03),B.lo.w*1000.,d+lift>=999.*B.more.x)/fast; if(t>end+px){ if(d<1.3*(end-was)*fast){ let e=formAt(p0+dp*end)-lift; if(e<.05){ t=was+(end-was)*d/(d-e); hit=true; } } break; } d=formAt(p0+dp*t)-lift; if(d<.05){ hit=true; break; } }
  if(!hit&&d>=.05&&t<end){ let e=formAt(p0+dp*end)-lift; if(e<.05){ t+=(end-t)*d/(d-e); hit=true; } } } // a ray at a low angle uses up its steps before it is there: the end of the prism says if the surface lies between
 if(!hit){ discard; return Seen(vec4f(0.),0u,0.,0u); }
`
const GOT = ` let bary=b0+db*t; let rest=r*bary; let p=i.p+ray*t;`
const OWNED = (kind) => ` let kind=corners[3u*(i.tet/3u)]>>16u; let arm=kind==1u; let leg=kind==2u;
 // The suit ends at the neck and the forearms. Under a garment that is there the body does not show, also when she falls. A band at the waist line stays, 60 mm up and 110 mm down (the back of the trousers is low), so that no gap opens at the edge of the garment. The suit is 30 mm deeper wherever a garment shows, also a partly clear one, and behind the belt, which is tight at the back; no foot under a shoe that is partly clear, because the toes would come through.
 let below=leg||(!arm&&rest.y<${WAIST}.); let foot=leg&&rest.y<${SHOE}.; let over=select(select(${N.shirt},${N.trousers},below),${N.shoes},foot); let worn=!away(over)||(foot&&K[over][0].x>0.);
 let behind=${kind === 'skin' ? `select(select(overNeck(rest),-1.,leg),${WRISTWARD}.-rest.y,arm)` : '-1.'}; // mm behind the edge of the mesh that owns the place (body-joins.js)
 if((arm&&rest.y<${WRISTWARD - BEHIND}.)||${{ skin: `behind>${BEHIND}.`, underwear: 'covered(rest)<=0.||(arm&&rest.y<1150.)||bared(rest)' }[kind]}||(worn&&(arm||foot||rest.y>${WAIST + 60}.||rest.y<${WAIST - LOW}.))${kind === 'skin' ? `||(!cut&&!inside&&((K[${N.underwear}][0].x>=1.&&covered(rest)>4.&&stays(${N.underwear},rest)&&!(arm&&rest.y<1150.))||(leg&&${ownedWGSL(N.skin)})))` : ''}){ discard; return Seen(vec4f(0.),0u,0.,0u); }
`
const off = (kind) => `select(${{ skin: '.004*smoothstep(0.,4.,behind)', underwear: 'select(-.003,0.,arm&&rest.y<1140.)' }[kind]},${kind === 'underwear' ? '.026' : '.03'},K[over][0].x>0.||(K[${N.belt}][0].x>0.&&!arm&&abs(rest.y-1124.)<62.))`
const SHADED = (kind) => ` // Normal: the normals of the corners, which are continuous, and on them the difference between the bricks and the corners at rest.
 var h=max(bary,vec4f(0.)); h/=h.x+h.y+h.z+h.w; var n0=vec3f(0.); var n1=vec3f(0.); for(var k=0u;k<4u;k++){ n0+=h[k]*still[2u*q[k].x+1u].xyz; n1+=h[k]*placed[2u*q[k].x+1u].xyz; } var more=normalize(${kind === 'skin' ? 'skinWay(rest)' : 'bricksWay(B,rest*.001,.003)'}+vec3f(1e-9))-normalize(n0); more*=min(1.,${kind === 'skin' ? 'select(.5,1.7,tipOf(rest).z>0.)' : '.5'}/max(length(more),1e-6)); let gw=more*r; var turn=G*(gw.yzw-gw.x)*suit.size.x; if(!(length(turn)<1.5*length(more))){ turn=vec3f(0.); } var n=normalize(normalize(n1)+turn); n=normalize(n-ray*max(0.,.04-dot(n,-ray))); if(dot(n1,ray)>.1*length(n1)){ n=-ray; } // the far side, seen through a gap of one pixel between two prisms: without this it is a light point
 if(cut||inside){ let c=select(vec3f(.012,.05,.085),lines(d,px*1000.),cut); let z=project(p); let o=give(vec3f(0.),${ROW[kind]},p,n,rest*.001,i.pos.xy); if(o.mask==0u){discard;} return Seen(vec4f(press(c),1.),${ROW[kind]},clamp(z.z/z.w,0.,1.),o.mask); }
 ${FINISH[kind]()} let z=project(p+ray*${off(kind)});
 if(made.mask==0u){discard;} return Seen(made.c,made.layer,clamp(z.z/z.w,0.,1.),made.mask); }
`
/** Largest share of the skin that shows through clear cloth where the skin gets the simple material: the normal of the corners, one colour, sun, sky and the soft edge of the shadow; no marks, no relief, no read of the stored slope. An error e of the material is at most VEIL * e in the picture. */
export const VEIL = 0.25
const VEILED = ` let veil=select(1.,(1.-clearOf(${N.underwear}))*(1.-clearOf(over)),covered(rest)>4.&&stays(${N.underwear},rest)&&!(arm&&rest.y<1150.)); if(veil<=${VEIL}){
  let h=max(bary,vec4f(0.)); var n=vec3f(0.); for(var k=0u;k<4u;k++){ n+=h[k]*placed[2u*q[k].x+1u].xyz; } n=normalize(n+vec3f(1e-9)); n=normalize(n-ray*max(0.,.04-dot(n,-ray))); let c=SKIN_TONE; let s=sunlitFrom(p+F.eye.xyz,n,pos.xy,CLOTH_EDGE);
  let reach=vec3f(.42,.17,.09); let nl=dot(n,L.sunTo.xyz); let turn=clamp((nl+reach)/(1.+reach),vec3f(0.),vec3f(1.)); let soft=max(vec3f(0.),turn*turn*(1.+.5*reach)-max(0.,nl))*L.sunColour.rgb/PI*c*mix(.35,1.,s);
  let made=give(plain(c,n,-ray,.5,.0248,s)+soft,${N.skin},p,n,rest*.001,pos.xy); if(made.mask==0u){ discard; } let z=project(p+ray*${off('skin')}); return Seen(made.c,made.layer,clamp(z.z/z.w,0.,1.),made.mask); }
`
/** The same picture in two steps, for the skin while it is whole (nearest_then_shade, lean/Nearest.lean): first the nearest surface of each picture point, one sample, no material;
 * then the material once for each point. In one step each tetrahedron on the ray had the whole material in its program. */
const NONE = 'return Seen(vec4f(0.),0u,0.,0u);'
const FORM = (kind, tone) => (kind === 'skin' ? skinFinish(tone) + tippedWGSL : 'fn formAt(q:vec3f)->f32{ return bricksAt(suit.bricks,q*.001)*1000.; }')
export const findWGSL = (light, group = 2, kind = 'skin', tone = null) => 'diagnostic(off,derivative_uniformity);\n' + light + layered(group) + cage(1) + COVERED + FORM(kind, tone) + VERTEX.replace('@vertex fn suitVertex(@builtin(vertex_index) i:u32,@builtin(instance_index) wide:u32)', 'fn suitVertex(i:u32,wide:u32)') + `
// A prism whose three corners all face away from the eye by more than 30 degrees past the edge has only the far side of the body in it, and a nearer side is always in front of that. It gets no triangles.
@vertex fn findVertex(@builtin(vertex_index) i:u32,@builtin(instance_index) wide:u32)->Tet{ let prism=i/36u; var away=true; for(var k=0u;k<3u;k++){ let c=corners[3u*prism+k]&65535u; let to=placed[2u*c].xyz*suit.size.x-F.eye.xyz; let n=placed[2u*c+1u].xyz; away=away&&dot(n,to)>.5*length(n)*length(to); }
 if(away){ return Tet(vec4f(0.),vec3f(0.),vec4f(0.),0u,0u,0u); } return suitVertex(i,wide); }
struct Found { @location(0) at:vec2u, @builtin(frag_depth) depth:f32 } // tetrahedron + 1, distance from the eye (bits of f32)
@fragment fn find(i:Tet)->Found{ let covers=15u;
${(RAY + SEARCH(kind) + GOT + OWNED(kind)).replaceAll(NONE, 'return Found(vec2u(0u),0.);')} let z=project(p+ray*${off(kind)}); return Found(vec2u(i.tet+1u,bitcast<u32>(length(p))),clamp(z.z/z.w,0.,1.)); }
`
/** A finer net on the stored skin, for views from far: each triangle of the cage in NET x NET, its points put on the skin one time at the start (fitWGSL). The cage carries it, and no ray has to search.
 * It is at most 0.7 mm from the stored skin at 99 % of its places (tests/skin-net.test.js), so it is used where a picture point is wider than NET_FROM mm; nearer the search stays. */
export const NET = 3, NET_FROM = 0.6, NET_POINTS = ((NET + 1) * (NET + 2)) / 2
const NET_AT = []; for (let i = 0; i <= NET; i++) for (let j = 0; j <= NET - i; j++) NET_AT.push([i, j])
/** The points of the net, three for each triangle, each triangle seen from outside. a: cage and points of the file; one side of her body has its triangles the other way round there. */
export function netTriangles({ cage, points }) {
  const count = cage.length / 3, at = (t, k, o) => { const i = 12 * cage[3 * t + k] + o; return [points[i], points[i + 1], points[i + 2]] }, inward = (t) => { const [p, q, r] = [0, 1, 2].map((k) => at(t, k, 0)), e = q.map((x, i) => x - p[i]), f = r.map((x, i) => x - p[i]), n = [0, 1, 2].map((i) => at(t, 0, 4)[i] + at(t, 1, 4)[i] + at(t, 2, 4)[i]); return (e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2] < 0 }
  const id = (i, j) => NET_AT.findIndex(([a, b]) => a === i && b === j), one = []; for (let i = 0; i < NET; i++) for (let j = 0; j < NET - i; j++) { one.push(id(i, j), id(i + 1, j), id(i, j + 1)); if (i + j < NET - 1) one.push(id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)) }
  const out = new Uint32Array(count * one.length); for (let t = 0; t < count; t++) { const back = inward(t); for (let k = 0; k < one.length; k++) out[t * one.length + k] = t * NET_POINTS + one[back && k % 3 ? k + (k % 3 === 1 ? 1 : -1) : k] } return out
}
const NET_POINT = `const NET_AT=array<vec2f,${NET_POINTS}>(${NET_AT.map(([i, j]) => `vec2f(${i}.,${j}.)`).join(',')});
fn shareOf(id:u32)->vec3f{ let a=NET_AT[id%${NET_POINTS}u]/${NET}.; return vec3f(a,1.-a.x-a.y); }
fn netCorners(id:u32)->vec3u{ let t=3u*(id/${NET_POINTS}u); return vec3u(corners[t],corners[t+1u],corners[t+2u])&vec3u(65535u); }
`
// lift: mm along the normal, over the stored form.
const NET_VERTEX = (lift) => `
@group(3) @binding(0) var<storage,read> net:array<f32>;
struct Net{ @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) rest:vec3f, @location(2) at:vec3f, @location(3) @interpolate(flat) prism:u32 } // at: share of the second and the third corner, and the height in the prism
@vertex fn netVertex(@builtin(vertex_index) id:u32)->Net{ let w=shareOf(id); let c=2u*netCorners(id); let n0=still[c.x+1u]*w.x+still[c.y+1u]*w.y+still[c.z+1u]*w.z; let r0=still[c.x]*w.x+still[c.y]*w.y+still[c.z]*w.z;
 let s=net[id]+${lift}/max(length(n0.xyz),.2); let q=placed[c.x].xyz*w.x+placed[c.y].xyz*w.y+placed[c.z].xyz*w.z+s*(placed[c.x+1u].xyz*w.x+placed[c.y+1u].xyz*w.y+placed[c.z+1u].xyz*w.z);
 let p=q*suit.size.x-F.eye.xyz; return Net(project(p),p,r0.xyz+s*n0.xyz,vec3f(w.yz,(s+n0.w)/max(n0.w+r0.w,.1)),id/${NET_POINTS}u); }
`, NET_TET = '3u*v.prism+select(select(2u,1u,v.at.z<=v.at.x+v.at.y),0u,v.at.z<=v.at.y)' // the tetrahedra of a prism lie in steps: cornerOf()
/** Way of each point of the net from its triangle to the stored skin, in units of the mixed normal, mm. */
export const fitWGSL = (tone, kind = 'skin') => cage(0) + (kind === 'skin' ? /fn sm_hash[^]*?(?=\n\/\/ Marks:)/.exec(skinMaterialWGSL({ tone }))[0] + '\nfn sm_value(p:vec3f)->f32{ return sm_noise(p).w; }' + tippedWGSL : FORM(kind)) + NET_POINT + `
@group(0) @binding(7) var<storage,read_write> net:array<f32>;
@compute @workgroup_size(64) fn fit(@builtin(global_invocation_id) g:vec3u){ if(g.x>=arrayLength(&net)){return;} let w=shareOf(g.x); let c=netCorners(g.x);
 let p=still[2u*c.x].xyz*w.x+still[2u*c.y].xyz*w.y+still[2u*c.z].xyz*w.z; let n=still[2u*c.x+1u].xyz*w.x+still[2u*c.y+1u].xyz*w.y+still[2u*c.z+1u].xyz*w.z; let long=max(length(n),.2);
 var s=0.; var best=0.; var least=1e9; for(var k=0;k<14;k++){ let d=formAt(p+n/long*s); if(abs(d)<least){ least=abs(d); best=s; } if(least<.02){ break; } s=clamp(s-.8*clamp(d,-4.,4.),-26.,26.); } net[g.x]=best/long; }
`
export const netWGSL = (light, group = 2, kind = 'skin', tone = null) => 'diagnostic(off,derivative_uniformity);\n' + light + layered(group) + cage(1) + COVERED + FORM(kind, tone) + VERTEX + NET_POINT + `
` + NET_VERTEX(`K[${ROW[kind]}][1].w*1000.`) + `@fragment fn netFind(v:Net)->@location(0) vec2u{ let rest=v.rest; let cut=false; let inside=false;
 let i=Tet(v.pos,v.p,vec4f(0.),${NET_TET},0u,0u);
${OWNED(kind).replaceAll(NONE, 'return vec2u(0u);')} return vec2u(i.tet+1u,bitcast<u32>(length(v.p))); }
`
export const onceWGSL = (light, group = 2, kind = 'skin', tone = null) => 'diagnostic(off,derivative_uniformity);\n' + light + layered(group) + cage(1) + COVERED + FORM(kind, tone) + VERTEX + `
@group(3) @binding(0) var found:texture_2d<u32>;
@vertex fn whole(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{ return vec4f(vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-1.,0.,1.); }
@fragment fn once(@builtin(position) pos:vec4f)->Seen{ let at=textureLoad(found,vec2i(pos.xy),0).xy; if(at.x==0u){ discard; ${NONE} }
 let e2=pos.xy/F.params.xy*vec2f(2.,-2.)+vec2f(-1.,1.); let far=bitcast<f32>(at.y); let to=normalize(F.fw.xyz+F.rt.xyz*(e2.x*F.rt.w*F.fw.w)+F.up.xyz*(e2.y*F.fw.w))*far; let i=Tet(pos,to,vec4f(0.),at.x-1u,0u,0u);
${RAY} let part=(i.p-w[0])*G; let bary=vec4f(1.-part.x-part.y-part.z,part); let rest=r*bary; let p=i.p; let px=2.*dot(i.p,F.fw.xyz)*F.fw.w/F.params.y; let B=suit.bricks; let cut=false; let inside=false;
${OWNED(kind)}${kind === 'skin' ? VEILED : ''}${SHADED(kind).replace(/ if\(cut\|\|inside\)\{.*\n/, '')}`
/** kind: of KINDS. tone: her skin colour (person.js shape.tone), for the skin. */
export const suitWGSL = (light, group = 2, kind = 'underwear', tone = null) => (kind === 'skin' ? 'diagnostic(off,derivative_uniformity);\n' : '') + light + layered(group) + cage(1) + COVERED + FORM(kind, tone) + `
${VERTEX}/** Colours of a distance, mm: blue in the body, violet outside it, a line each 5 mm, white on the surface. w: width of a pixel, mm. */
fn lines(d:f32,w:f32)->vec3f{ var c=select(vec3f(.05,.26,.42),vec3f(.24,.05,.42),d>0.)*(1.-.6*exp(-.12*abs(d))); let five=abs(fract(d/5.+.5)-.5)*5.; c=mix(c,vec3f(.75,.8,.85),.6*(1.-smoothstep(.5*w,1.3*w,five))*clamp(2.5/w-.4,0.,1.)); return mix(c,vec3f(3.),1.-smoothstep(1.*w,2.*w,abs(d))); }
@fragment fn suitFragment(i:Tet,@builtin(sample_mask) covers:u32)->Seen{
${RAY}${SEARCH(kind)}${GOT}${OWNED(kind)}${SHADED(kind)}`
const FAT_FORM = `fn cells(p:vec3f)->f32{ let q=p*.21+.35*sin(p.yzx*.33); let g=sin(q)*cos(q.yzx*1.13); return g.x+g.y+g.z; } // soft lobes of about 10 mm
/** The mammary gland in the fat, as in a section of an anatomy book: lobes in a cone behind the nipple, ducts that run together at it. x: gland, y: duct, 0 to 1. */
fn gland(q:vec3f)->vec2f{ let i=select(0u,2u,q.z<0.); let c=suit.fine[i]; let o=q-c.xyz; if(c.w<=0.||dot(o,o)>4900.){ return vec2f(0.); } let w=suit.fine[i+1u].xyz; let s=-dot(o,w); let e=o+s*w; let a=length(e); if(s<1.){ return vec2f(0.); }
 let lobes=cells(q*1.9); let cone=min(5.+.85*s,34.)*(1.-smoothstep(34.,56.,s)); let f=e/(s+4.); let u=vec2f(dot(f,normalize(cross(w,vec3f(0.,1.,0.)))),f.y)/.21; let duct=(1.-smoothstep(.10,.22,length(fract(u)-.5)))*(1.-smoothstep(20.,30.,s)); return vec2f(smoothstep(-2.,1.,cone-a+3.2*lobes)*smoothstep(9.,18.,s),duct*step(a,cone+4.)); }
`, FAT_ENDS = `select(vec4f(.57,1.,0.,${NECK + 11}.),vec4f(0.,-1.,0.,-${WRISTWARD}.),arm)`
const FAT_TAIL = ` let below=leg||(!arm&&rest.y<${WAIST}.); let foot=leg&&rest.y<${SHOE}.; let over=select(select(${N.shirt},${N.trousers},below),${N.shoes},foot); let worn=!away(over)||(foot&&K[over][0].x>0.);
 if(leg&&${ownedWGSL(N.fat)}){ discard; return Seen(vec4f(0.),0u,0.,0u); }
 if(side==0u&&((worn&&(arm||foot||rest.y>${WAIST + 60}.||rest.y<${WAIST - LOW}.))||(K[${N.underwear}][0].x>=1.&&covered(rest)>4.&&stays(${N.underwear},rest)&&!(arm&&rest.y<1150.)))){ discard; return Seen(vec4f(0.),0u,0.,0u); }
 var h=max(bary,vec4f(0.)); h/=h.x+h.y+h.z+h.w; var n0=vec3f(0.); var n1=vec3f(0.); for(var k=0u;k<4u;k++){ n0+=h[k]*still[2u*q[k].x+1u].xyz; n1+=h[k]*placed[2u*q[k].x+1u].xyz; }
 var n=-normalize(n1); if(side==1u){ let gw=face*r; n=normalize(G*(gw.yzw-gw.x)); }
 if(side==0u){ let more=normalize(bricksWay(B,rest*.001,.003)+vec3f(1e-9))-normalize(n0); let gw=more*min(1.,.5/max(length(more),1e-6))*r; var turn=G*(gw.yzw-gw.x)*suit.size.x; if(!(length(turn)<1.5*length(more))){ turn=vec3f(0.); } n=normalize(normalize(n1)+turn); }
 n=normalize(n-ray*max(0.,.04-dot(n,-ray)));
 // Matt teaching colours: pale yellow with soft lobes, a little lighter where it is cut, darker on the inner side.
 var tone=select(select(vec3f(.76,.57,.24),vec3f(.82,.65,.32),side==1u),vec3f(.60,.43,.18),side==2u)*(1.+.07*clamp(cells(rest),-1.,1.)*(1.-smoothstep(1.,4.,px*1000.)));
 if(side==1u){ let m=gland(rest); tone=mix(mix(tone,vec3f(.66,.36,.31)*(1.+.10*clamp(cells(rest*1.9),-1.,1.)),m.x),vec3f(.86,.70,.52),m.y); }
 let made=give(standard(tone,n,-ray,.95,p+F.eye.xyz,i.pos.xy),${N.fat},p,n,(rest-select(vec3f(0.),face,side==1u))*.001,i.pos.xy); if(made.mask==0u){discard;}
 let z=project(p+ray*select(0.,.03,side==0u&&(K[over][0].x>0.||(K[${N.belt}][0].x>0.&&!arm&&abs(rest.y-1124.)<62.)))); return Seen(made.c,made.layer,clamp(z.z/z.w,0.,1.),made.mask); `
/** The fat under the skin (record: body-sdf.md, "Fat"): the outer side is the stored skin, 2 mm deeper; the inner side is the inner side of its prisms (their thickness is that of the fat); where a plane goes through, its cut side. It ends with a flat side at the neck line and at the forearm. */
export const fatWGSL = (light, group = 2) => light + layered(group) + cage(1) + COVERED + VERTEX + `
${FAT_FORM}@fragment fn fatFragment(i:Tet,@builtin(sample_mask) covers:u32)->Seen{
${RAY} let p0=r*b0; let dp=r*db; let fast=max(length(dp),1.); let px=2.*dot(i.p,F.fw.xyz)*F.fw.w/F.params.y; let kind=corners[3u*(i.tet/3u)]>>16u; let arm=kind==1u; let leg=kind==2u;
 var end=1e9; for(var k=0u;k<4u;k++){ if(db[k]<-1e-6){ end=min(end,-b0[k]/db[k]); } }
 // What stays is behind each of these planes in the rest pose, mm.
 let own=K[${N.fat}][2]; let ends=${FAT_ENDS}; var from0=0.; var face=vec3f(0.);
 for(var k=0u;k<2u;k++){ var plane=ends; if(k==0u){ if(all(own.xyz==vec3f(0.))){continue;} plane=vec4f(own.xyz,own.w*1000.); } let a0=dot(plane.xyz,p0)-plane.w; let a1=dot(plane.xyz,dp); if(a0>0.){ if(a1>=0.){ discard; return Seen(vec4f(0.),0u,0.,0u); } let x=-a0/a1; if(x>from0){ from0=x; face=plane.xyz; } } else if(a1>0.){ end=min(end,-a0/a1); } }
 if(from0>end+.5*px){ discard; return Seen(vec4f(0.),0u,0.,0u); }
 let B=suit.bricks; let lift=K[${N.fat}][1].w*1000.-${SKIN}.; var t=from0; var d=bricksAt(B,(p0+dp*t)*.001)*1000.-lift; var side=0u; var hit=false; // side: 0 the outer side, 1 a cut, 2 the inner side
 if(d<=0.){ if(from0>0.){ side=1u; hit=true; } else if(i.cap==2u&&d<-.6){ side=2u; hit=true; } else { hit=i.cap==1u||d>-max(.1,select(3.,1.,covers==15u)*px*1000.); } } // as in suitFragment
 else { for(var s=0u;s<28u;s++){ let was=t; t+=select(max(d,.03),B.lo.w*1000.,d+lift>=999.*B.more.x)/fast; if(t>end+px){ if(d<1.3*(end-was)*fast){ let e=bricksAt(B,(p0+dp*end)*.001)*1000.-lift; if(e<.05){ t=was+(end-was)*d/(d-e); hit=true; } } break; } d=bricksAt(B,(p0+dp*t)*.001)*1000.-lift; if(d<.05){ hit=true; break; } }
  if(!hit&&d>=.05&&t<end){ let e=bricksAt(B,(p0+dp*end)*.001)*1000.-lift; if(e<.05){ t+=(end-t)*d/(d-e); hit=true; } } } // a ray at a low angle uses up its steps before it is there: the end of the prism says if the surface lies between
 if(!hit){ discard; return Seen(vec4f(0.),0u,0.,0u); }
 let bary=b0+db*t; let rest=r*bary; let p=i.p+ray*t;
${FAT_TAIL}}
`
/** The outer side of the fat from far, on the net of the skin: no search. The flat ends come from fatFragment, for the prisms of fatRim() alone. */
export const fatNetWGSL = (light, group = 2) => light + layered(group) + cage(1) + COVERED + VERTEX + NET_POINT + NET_VERTEX(`(K[${N.fat}][1].w*1000.-${SKIN}.)`) + FAT_FORM + `
@fragment fn fatNet(v:Net)->Seen{ let i=Tet(v.pos,v.p,vec4f(0.),${NET_TET},0u,0u);
${RAY} let kind=corners[3u*v.prism]>>16u; let arm=kind==1u; let leg=kind==2u; let rest=v.rest; let end=${FAT_ENDS}; if(dot(end.xyz,rest)>end.w){ discard; ${NONE} }
 let part=(i.p-w[0])*G; let bary=vec4f(1.-part.x-part.y-part.z,part); let p=i.p; let px=2.*dot(p,F.fw.xyz)*F.fw.w/F.params.y; let B=suit.bricks; let side=0u; let face=vec3f(0.);
${FAT_TAIL}}
`
/** The prisms through which an end of the fat goes, as vertex numbers for fatFragment. */
export function fatRim({ cage, points, kind }) {
  const out = []; for (let t = 0; t < cage.length / 3; t++) { const arm = kind[t] === 1, l = [0, 1, 2].map((k) => { const i = 12 * cage[3 * t + k]; return arm ? WRISTWARD - points[i + 1] : 0.57 * points[i] + points[i + 1] - NECK - 11 }); if (Math.max(...l) > -45 && Math.min(...l) < 45) for (let k = 0; k < 36; k++) out.push(36 * t + k) } return new Uint32Array(out)
}
/** m: no place of her skin is farther from the middle of a link of the solver (tests/figure-box.test.js). */
export const REACH = 0.42
/** The part of a picture that some balls can touch, [x, y, width, height] in points; null: one is beside or behind the viewer, so all of it. at: the middles, m, three numbers each. radius: m. frame: { eye, rt, up, fw, f }. */
export function boxOf(at, radius, { eye, rt, up, fw, f }, w, h) {
  let l = 1e9, t = 1e9, r = -1e9, b = -1e9; const dot = (a, i) => a[0] * (at[i] - eye[0]) + a[1] * (at[i + 1] - eye[1]) + a[2] * (at[i + 2] - eye[2]), per = h / (2 * f)
  for (let i = 0; i < at.length; i += 3) {
    const near = dot(fw, i) - radius, x = dot(rt, i), y = -dot(up, i); if (near < 0.05) return null
    const low = (c) => (per * (c - radius)) / (c < radius ? near : near + 2 * radius), high = (c) => -low(-c)
    l = Math.min(l, w / 2 + low(x)); r = Math.max(r, w / 2 + high(x)); t = Math.min(t, h / 2 + low(y)); b = Math.max(b, h / 2 + high(y))
  }
  const x = Math.max(0, Math.floor(l)), y = Math.max(0, Math.floor(t)); return [x, y, Math.max(0, Math.min(w, Math.ceil(r)) - x), Math.max(0, Math.min(h, Math.ceil(b)) - y)]
}
/** Ends of the places of a plane in the rest pose, m: x forward, y up, z to her right. */
const PLANES = { height: [0.02, 1.5], front: [-0.16, 0.15], side: [-0.32, 0.32] }
/** The plane of a slice in the world, for the bone of the pelvis M (12 numbers, m). eye: the side of the viewer goes away. */
export function planeOf({ axis, at }, M, eye) {
  const [a, b] = PLANES[axis], k = { front: 0, height: 1, side: 2 }[axis], c = [M[k], M[4 + k], M[8 + k]], size = Math.hypot(...c), way = c.map((v) => v / size)
  const place = (a + (b - a) * at) * size + way[0] * M[3] + way[1] * M[7] + way[2] * M[11], sign = way[0] * eye[0] + way[1] * eye[1] + way[2] * eye[2] >= place ? 1 : -1
  return [...way.map((v) => v * sign), place * sign]
}
const U = UNDERWEAR, v = (a) => `vec3f(${a.map((x) => x.toFixed(3)).join(',')})`, COVERED = joinsWGSL + `
/** Distance into the underwear from its hem, mm, in the rest pose. The same rule as cover() in scripts/sdf-body/cage.py. */
fn covered(p:vec3f)->f32{ let a=abs(p.z); let A=${v(U.shoulder)}; let d=${v(U.elbow)}-A; let q=vec3f(p.xy,a)-A; let arm=length(q-clamp(dot(q,d)/dot(d,d),0.,1.)*d)-${U.arm}.;
 let deep=mix(${U.back}.,${U.front}.,smoothstep(-20.,20.,p.x)); let neck=select(a-${U.wide}.,(length(vec2f(a/${U.wide}.,(p.y-${U.neck}.)/deep))-1.)*60.,p.y<${U.neck}.);
 let side=mix(${U.side[0]}.,${U.side[1]}.,smoothstep(${U.side[2]}.,${U.side[3]}.,p.y))-a; return max(min(min(p.y-${U.top}.,arm),min(neck,side)),min(min(${U.waist}.-p.y,p.y-${U.leg}.),arm)); }
fn stays(layer:u32,p:vec3f)->bool{ return K[layer][0].x>0.&&!(any(K[layer][2].xyz!=vec3f(0.))&&dot(K[layer][2].xyz,p*.001)>K[layer][2].w); }
/** True where skin and fat are both cut away and one of them is there elsewhere: the garment goes with them. */
fn bared(p:vec3f)->bool{ return (K[${N.skin}][0].x>0.||K[${N.fat}][0].x>0.)&&!stays(${N.skin},p)&&!stays(${N.fat},p); }
`
/** The colour of the skin. */
export const skinFinish = (tone) => skinMaterialWGSL({ tone }) + `
fn finished(rest:vec3f,n:vec3f,v:vec3f,p:vec3f,frag:vec2f,arm:bool,leg:bool)->Painted{
 var part=0.; if(arm){ part=select(1.,2.,rest.y<${J.elbow[1]}.); } if(leg){ part=select(select(4.,5.,rest.y<${J.knee[1]}.),6.,rest.y<${J.ankle[1] + 10}.); }
 let f=skinLight(rest,n,v,p+F.eye.xyz,frag,vec4f(part,1.,skinForm(rest)),tipTint(rest),skinNear(rest,p)); var o=litBy(give(f.c,${N.skin},p,n,rest*.001,frag),f.fall);
 return o; }
`
/** Nipple and areola as exact forms on the stored skin. Sizes: means of 300 adult women, areola 40 mm wide, nipple 13 mm wide and 9 mm high (Sanuki and others 2009, https://doi.org/10.1007/s00266-008-9194-y); here at rest, so a little lower. Record: sdf-body.md, "Small forms of the skin". */
export const TIP = Object.freeze({ areola: 19.5, radius: 6.2, high: 6.4, round: 2.7 })
const tippedWGSL = `
/** x: mm from the middle line of the nipple, y: height over the skin, z: radius of the areola, 0 when the place is not near. */
fn tipOf(q:vec3f)->vec3f{ let i=select(0u,2u,q.z<0.); let c=suit.fine[i]; let o=q-c.xyz; if(c.w<=0.||dot(o,o)>900.){ return vec3f(1e3,0.,0.); } let h=dot(o,suit.fine[i+1u].xyz); return vec3f(length(o-h*suit.fine[i+1u].xyz),h,c.w); }
fn areolaOf(q:vec3f,a:f32,r:f32)->f32{ return 1.-smoothstep(r-4.,r+2.5,a+5.*(sm_value(q/7.+31.)-.5)+2.*(sm_value(q/2.3)-.5)); }
/** The stored skin with these forms, mm: a flat raised disc with fine folds and small glands, and a short round nipple with an uneven top, joined softly. */
fn formAt(q:vec3f)->f32{ var d=bricksAt(suit.bricks,q*.001)*1000.; let t=tipOf(q); if(t.z==0.){ return d; }
 let disc=1.-smoothstep(t.z-7.,t.z+2.,t.x); d-=.9*disc+disc*(.34*(sm_value(q/1.9+3.)-.5)+.5*smoothstep(.72,.86,sm_value(q/3.1+11.))*smoothstep(8.,11.,t.x));
 let e=vec2f(t.x-${(TIP.radius - TIP.round).toFixed(2)}+.05*t.y,abs(t.y-.5)-${(TIP.high - 0.5 - TIP.round).toFixed(2)}); let n=min(max(e.x,e.y),0.)+length(max(e,vec2f(0.)))-${TIP.round.toFixed(2)}+.55*exp(-t.x*t.x/3.)+.5*(sm_value(q/1.7+7.)-.5);
 let k=max(3.2-abs(d-n),0.)/3.2; return min(d,n)-k*k*.8; }
fn formWay(q:vec3f)->vec3f{ let k=vec2f(1.,-1.); let e=.55; return k.xyy*formAt(q+k.xyy*e)+k.yyx*formAt(q+k.yyx*e)+k.yxy*formAt(q+k.yxy*e)+k.xxx*formAt(q+k.xxx*e); }
/** The way out of the stored skin, four reads. The small forms only where they are: select() would work out both everywhere. */
fn skinWay(q:vec3f)->vec3f{ if(tipOf(q).z>0.){ return formWay(q); } let k=vec2f(1.,-1.); let e=2.; let B=suit.bricks; return k.xyy*bricksAt(B,(q+k.xyy*e)*.001)+k.yyx*bricksAt(B,(q+k.yyx*e)*.001)+k.yxy*bricksAt(B,(q+k.yxy*e)*.001)+k.xxx*bricksAt(B,(q+k.xxx*e)*.001); }
/** Factor on the colour: a little darker and redder than the skin, with an uneven soft edge. */
fn tipTint(q:vec3f)->vec3f{ let t=tipOf(q); if(t.z==0.){ return vec3f(1.); } return mix(vec3f(1.),vec3f(.86,.66,.61),.85*areolaOf(q,t.x,t.z))*mix(vec3f(1.),vec3f(.93,.79,.80),1.-smoothstep(5.5,8.,t.x)); }
`
/** Shadow: the triangles of the cage themselves, 6 mm deeper, are near enough. A suit that is partly clear gives a part of the shadow. kind skin: whole, it holds together the shadows of all that she wears. */
export const suitShadowWGSL = (shadow, kind = 'underwear') => shadow + there + cage(1) + `
@group(2) @binding(0) var<uniform> K:array<mat4x4f,${LAYER_COUNT}>;
@fragment fn dark(@builtin(position) at:vec4f){ ${kind === 'skin' ? '' : `if(!there(K[${ROW[kind]}][0].x,at.xy)){discard;}`} }
@vertex fn darkVertex(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{ let c=corners[i]&65535u; return shadowPoint((placed[2u*c].xyz-6.*placed[2u*c+1u].xyz)*suit.size.x); }
`
/** Runs of the triangles: 0 arms and chest, 1 the band at the waist line, 2 hips and legs, 3 feet; less than 0: under the head or the hands, not kept. After them (4, scripts/sdf-body/cage.mjs) the front of the feet, which has its own form (feet.js): drawn only for a slice and in the shadow. */
export const PARTS = Object.freeze({ of: (limb, low, high, kind = 'suit') => kind === 'underwear' && (high < UNDERWEAR.leg - 8 || (low > UNDERWEAR.waist + 8 && high < UNDERWEAR.top - 8) || (limb === 'arm' && high < 1180)) ? -1 : limb === 'arm' ? (high < (kind === 'suit' ? CUFF : 900) ? -1 : 0) : limb === 'leg' ? (low < SHOE ? 3 : high > WAIST - LOW ? 1 : 2) : low > NECK + 60 ? -1 : low > WAIST + 60 ? 0 : high < WAIST - LOW ? 2 : 1,
  drawn: (need, ends) => { const runs = [need.top, need.top || need.legs, need.legs, need.feet], out = []; runs.forEach((on, i) => { const a = i ? ends[i - 1] : 0; if (on) { if (out.at(-1)?.[1] === a) out.at(-1)[1] = ends[i]; else out.push([a, ends[i]]) } }); return out } })
/** A mark of the shapes that a baked file was made from. */
export const markOf = (kind = 'suit') => { const now = shapes; shapes = FIRST; const list = poseSuit(still()); shapes = now; let h = 2166136261; for (const v of list) h = Math.imul(h ^ Math.round(v * 100), 16777619); if (kind === 'underwear') for (const v of Object.values(UNDERWEAR).flat()) h = Math.imul(h ^ Math.round(v * 100), 16777619); return h >>> 0 }

/** At the neck line the stored form follows the neck of the head (the hollows over the collar bones), and the distance functions do not know it: they turned the normals there by up to 98 degrees and 236 tetrahedra
 * over. These corners go with the trunk alone. points: 12 numbers each, as in the file; the group is the eighth, 4 more: no way on to the functions (place). */
export function calmNeck(points) { let n = 0; for (let o = 0; o < points.length; o += 12) if (points[o + 3] < 0.01 && points[o + 7] < 4 && points[o + 1] + 0.32 * points[o] > NECK - neckBand) { points[o + 7] += 4; n++ } return n }

/** The two bones of the neck after the shapes: three rows each, places in mm. */
const headAndChest = (M, out) => [16, 1].forEach((bone, k) => { const size = Math.hypot(M[0], M[4], M[8]); for (let i = 0; i < 12; i++) out[4 * COUNT + 12 * k + i] = (M[12 * bone + i] / size) * (i % 4 === 3 ? 1000 : 1) })
export function withHead(points, chestShare) { for (let o = 0; o < points.length; o += 12) { const p = [points[o], points[o + 1], points[o + 2]], t = Math.min(1, Math.max(0, (p[1] + 0.32 * p[0] - NECK + 32) / 26)); if (points[o + 3] > 0.01 || !t) continue; points[o + 10] = chestShare(p); points[o + 11] = t * t * (3 - 2 * t) } }

/** Unit of the array `fat`, mm. */
const FAT_STEP = 0.2
/** host: { device, light, make, samples }. table: { layout, targets } of look.js. file: address of ana-<kind>.bin. tone: the colour of her skin. toes: address of ana-feet.bin, for the skin (feet.js). */
export async function createSuitBody({ device, light, make, samples = 4 }, table, file, kind, tone = null, toes = null) {
  const got = await fetch(file); if (!got.ok) throw Error('The stored form of her body did not load: ' + kind + '.')
  const data = await readHeadSdf(await got.arrayBuffer()), { a, ends } = data, b = data.bodies[0], U = GPUBufferUsage, V = GPUShaderStage, values = new Float32Array(4 * COUNT + 24), count = a.points.length / 12
  if (data.mark !== markOf(kind)) console.warn(b.name + ': the stored form is older than the body numbers: run scripts/sdf-body/cage.mjs')
  const filled = (label, d, usage) => { const q = make(label, d.byteLength, usage); device.queue.writeBuffer(q, 0, d); return q }, code = async (label, text) => { const m = device.createShaderModule({ label, code: text }), e = (await m.getCompilationInfo()).messages.find((x) => x.type === 'error'); if (e) throw Error(label + ' ' + e.lineNum + ':' + e.linePos + ' ' + e.message); return m }
  const atlas = brickAtlas([b]), texture = device.createTexture({ label: 'Ana · suit, distance', size: atlas.size, dimension: '3d', format: 'r8snorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST })
  device.queue.writeTexture({ texture }, atlas.data, { bytesPerRow: atlas.size[0], rowsPerImage: atlas.size[1] }, atlas.size)
  const map = new Uint16Array(b.map.length + (b.map.length & 1)), head = new ArrayBuffer(144), at = new Float32Array(8 * count); map.set(b.map); new Float32Array(head, 0, 4).set([...b.lo, b.h]); new Uint32Array(head, 16, 4).set([...b.size, 0]); new Float32Array(head, 32, 4).set([b.band, 0, atlas.row, 0]); (data.fine ?? []).forEach(([p, n], i) => new Float32Array(head, 80 + 32 * i, 8).set([...p, TIP.areola * (i ? 1.03 : 1), ...n, 0]))
  for (let i = 0; i < count; i++) { at.set(a.points.subarray(12 * i, 12 * i + 3), 8 * i); at.set(a.points.subarray(12 * i + 4, 12 * i + 7), 8 * i + 4); at[8 * i + 3] = a.thick[2 * i]; at[8 * i + 7] = a.thick[2 * i + 1] }
  const shapesNow = make('Ana · suit, shapes', values.byteLength, U.STORAGE), numbers = filled('Ana · suit, numbers', new Float32Array(head), U.UNIFORM), placed = make('Ana · suit, corners', 32 * count, U.STORAGE)
  const own = [texture.createView(), device.createSampler({ magFilter: 'linear', minFilter: 'linear' }), filled('Ana · suit, map', map, U.STORAGE), numbers, filled('Ana · suit, rest', at, U.STORAGE), placed, filled('Ana · suit, cage', Uint32Array.from(a.cage, (p, i) => p | (a.kind[Math.floor(i / 3)] << 16)), U.STORAGE)]
  calmNeck(a.points)
  const layout = device.createBindGroupLayout({ entries: own.map((r, binding) => ({ binding, visibility: V.VERTEX | V.FRAGMENT | V.COMPUTE, ...(binding === 0 ? { texture: { viewDimension: '3d' } } : binding === 1 ? { sampler: {} } : { buffer: { type: binding === 3 ? 'uniform' : 'read-only-storage' } }) })) })
  const group = device.createBindGroup({ layout, entries: own.map((r, binding) => ({ binding, resource: r instanceof GPUBuffer ? { buffer: r } : r })) }), depth = (depthCompare) => ({ depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare } })
  const [feet, seen, dark, corners] = await Promise.all([
    toes && createFeet({ device, light, make, samples, code }, table, toes, skinFinish(tone)),
    code('Ana · suit', suitWGSL(light.wgsl, 2, kind, tone)).then((module) => device.createRenderPipelineAsync({ label: 'Ana · suit', layout: device.createPipelineLayout({ bindGroupLayouts: [light.layout, layout, table.layout] }), vertex: { module, entryPoint: 'suitVertex' }, fragment: { module, entryPoint: 'suitFragment', targets: table.targets }, primitive: { cullMode: 'back' }, multisample: { count: samples }, ...depth('greater') })),
    code('Ana · shadow of the suit', suitShadowWGSL(light.shadowWgsl, kind)).then((module) => device.createRenderPipelineAsync({ label: 'Ana · shadow of the suit', layout: device.createPipelineLayout({ bindGroupLayouts: [light.shadowLayout, layout, table.layout] }), vertex: { module, entryPoint: 'darkVertex' }, fragment: { module, entryPoint: 'dark', targets: [] }, ...depth('less') })),
    code('Ana · suit, corners', cornersWGSL).then((module) => device.createComputePipelineAsync({ label: 'Ana · suit, corners', layout: 'auto', compute: { module, entryPoint: 'place' } })),
  ])
  // Two steps: find, then once (findWGSL, onceWGSL).
  const foundLayout = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: V.FRAGMENT, texture: { sampleType: 'uint' } }] })
  const [finding, shading] = await Promise.all([
    code(`Ana · ${kind}, find`, findWGSL(light.wgsl, 2, kind, tone)).then((module) => device.createRenderPipelineAsync({ label: `Ana · ${kind}, find`, layout: device.createPipelineLayout({ bindGroupLayouts: [light.layout, layout, table.layout] }), vertex: { module, entryPoint: 'findVertex' }, fragment: { module, entryPoint: 'find', targets: [{ format: 'rg32uint' }] }, primitive: { cullMode: 'back' }, ...depth('greater') })),
    code(`Ana · ${kind}, once`, onceWGSL(light.wgsl, 2, kind, tone)).then((module) => device.createRenderPipelineAsync({ label: `Ana · ${kind}, once`, layout: device.createPipelineLayout({ bindGroupLayouts: [light.layout, layout, table.layout, foundLayout] }), vertex: { module, entryPoint: 'whole' }, fragment: { module, entryPoint: 'once', targets: table.targets }, multisample: { count: samples }, ...depth('greater') })),
  ]); let found = null, foundFor = null, far = 0, size = null
  const net = await (async () => {
    const count = a.cage.length / 3, ways = make(`Ana · ${kind}, net`, 4 * count * NET_POINTS, U.STORAGE), index = netTriangles(a), wide = filled(`Ana · ${kind}, triangles of the net`, index, U.INDEX), bound = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: V.VERTEX, buffer: { type: 'read-only-storage' } }] })
    const [fit, pipeline] = await Promise.all([
      code(`Ana · ${kind}, fit`, fitWGSL(tone, kind)).then((module) => device.createComputePipelineAsync({ label: `Ana · ${kind}, fit`, layout: 'auto', compute: { module, entryPoint: 'fit' } })),
      code(`Ana · ${kind}, find from far`, netWGSL(light.wgsl, 2, kind, tone)).then((module) => device.createRenderPipelineAsync({ label: `Ana · ${kind}, find from far`, layout: device.createPipelineLayout({ bindGroupLayouts: [light.layout, layout, table.layout, bound] }), vertex: { module, entryPoint: 'netVertex' }, fragment: { module, entryPoint: 'netFind', targets: [{ format: 'rg32uint' }] }, primitive: { cullMode: 'back' }, ...depth('greater') })),
    ])
    const cmd = device.createCommandEncoder({ label: `Ana · ${kind}, fit` }), pass = cmd.beginComputePass(), used = [0, 1, 2, 3, 4, 6]; pass.setPipeline(fit); pass.setBindGroup(0, device.createBindGroup({ layout: fit.getBindGroupLayout(0), entries: [...used.map((binding) => ({ binding, resource: own[binding] instanceof GPUBuffer ? { buffer: own[binding] } : own[binding] })), { binding: 7, resource: { buffer: ways } }] })); pass.dispatchWorkgroups(Math.ceil((count * NET_POINTS) / 64)); pass.end(); device.queue.submit([cmd.finish()])
    return { bound, pipeline, wide, each: index.length / count, group: device.createBindGroup({ layout: bound, entries: [{ binding: 0, resource: { buffer: ways } }] }) }
  })()
  const points = filled('Ana · suit, points', a.points, U.STORAGE), soft = make('Ana · suit, swing', 32 * count, U.STORAGE), groups = [[points, placed, soft], [shapesNow]].map((l, i) => device.createBindGroup({ layout: corners.getBindGroupLayout(i), entries: l.map((buffer, binding) => ({ binding, resource: { buffer } })) })); let runs = [], bare = false, all = false, cutting = false, fat = null, fatty = null
  return {
    /** The stored form at a place of the rest pose, m: { d, n } distance and way out, null where nothing is stored. */
    near(p) { const d = readBricks(b, p), e = 0.001; if (Math.abs(d) > 0.0135) return null; const n = [0, 1, 2].map((k) => { const q = [...p]; q[k] += e; const more = readBricks(b, q); q[k] -= 2 * e; return more - readBricks(b, q) }), l = Math.hypot(...n); return l > 0 ? { d, n: n.map((v) => v / l) } : null },
    /** Near the join line the corners go with the head mesh, so that body and mesh move as one. chestShare: of a place in mm, how much of the mesh goes with the chest there. */
    withHead(chestShare) { withHead(a.points, chestShare); device.queue.writeBuffer(points, 0, a.points) },
    /** The corners go with the swing of the soft body (soft-body.js). */
    async bound(body) { if (this.tied) return; this.tied = true; body.gpu.tie(await body.bind(count, (i) => [a.points[12 * i] / 1000, a.points[12 * i + 1] / 1000, a.points[12 * i + 2] / 1000], (i) => (a.points[12 * i + 7] & 2 ? a.points[12 * i + 3] : 0)), soft); body.gpu.again() },
    /** The live toes (feet.js), for the skin alone. */
    editFeet: (changed) => feet.edit(SKIN, changed), feetRays: (a, b) => feet?.rays(a, b) ?? null,
    name: b.name, bytes: values.byteLength + atlas.data.length + map.byteLength, triangles: a.cage.length / 3, points: count,
    /** The stored form for another shader: its distance blocks and their numbers (the head joins it at the neck, analytic-head.js). */
    field: { texture: own[0], sampler: own[1], map: own[2], numbers },
    /** matrices: the bones for this picture. need: the parts that no garment covers, null when it is not drawn. need.slice: { axis, at }: a plane with lines of equal distance. eye: place of the viewer, m. shade: the whole body gives a shadow, also when it is not drawn. air: breaths above the end of a breath out. */
    update(matrices, need = NEED, eye = null, shade = false, air = 0, lens = 0, surfacePose = null) {
      far = eye && lens ? 2000 * lens * Math.max(0, Math.min(...[1300, 700].map((y) => Math.hypot(...[0, 1, 2].map((i) => matrices[4 * i + 1] * y / 1000 + matrices[4 * i + 3] - eye[i])))) - 0.7) : 0
      runs = need ? PARTS.drawn(need, ends) : []
      bare = !!need?.feet
      all = shade
      if (!need && !shade) return
      if (shade) need = { ...NEED, under: need?.under, slice: need?.slice }
      if (surfacePose) surfacePose.request(shapesNow, partsOf(need))
      else {
        posed(matrices, values, need, air)
        headAndChest(matrices, values)
        device.queue.writeBuffer(shapesNow, 0, values)
      }
      const cut = need.slice && eye ? planeOf(need.slice, matrices, eye) : null; cutting = !!cut; if (bare) { feet?.update(matrices, cut); if (cut && ends[4]) runs.push([ends[3], ends[4]]) } device.queue.writeBuffer(numbers, 48, new Float32Array([Math.hypot(matrices[0], matrices[4], matrices[8]) / 1000, 0, 0, 0, ...(cut ?? [0, 0, 0, 1])])) },
    /** The part of the picture where she is, [x, y, width, height] (boxOf): the second step looks at no other point. null: all of it. */
    box: null,
    /** Before the passes of a picture: the corners of the cage. */
    place(cmd) { const pass = cmd.beginComputePass({ label: 'Ana · suit, corners' }); pass.setPipeline(corners); groups.forEach((g, i) => pass.setBindGroup(i, g)); pass.dispatchWorkgroups(Math.ceil(count / 32)); pass.end() },
    /** The first of the two steps, after place(): without a cut or a slice. A share of clear is allowed: its pattern depends on the layer and the picture point, so all prisms on a ray have the same (kept() in look.js). table: the group of the picture that is drawn with it. */
    find(cmd, table, [w, h]) {
      foundFor = null; size = [w, h]; if (!table || !finding || cutting || !runs.length) return
      if (found?.size[0] !== w || found.size[1] !== h) { found?.all.forEach((t) => t.destroy()); const t = (format) => device.createTexture({ label: `Ana · ${kind}, found`, size: [w, h], format, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING }), at = t('rg32uint'), z = t('depth32float'); found = { size: [w, h], all: [at, z], at: at.createView(), z: z.createView(), group: device.createBindGroup({ layout: foundLayout, entries: [{ binding: 0, resource: at.createView() }] }) } }
      const pass = cmd.beginRenderPass({ label: `Ana · ${kind}, find`, colorAttachments: [{ view: found.at, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0] }], depthStencilAttachment: { view: found.z, depthLoadOp: 'clear', depthStoreOp: 'discard', depthClearValue: 0 } })
      const plain = net && far / h > NET_FROM
      pass.setPipeline(plain ? net.pipeline : finding); pass.setBindGroup(0, light.bindGroup); pass.setBindGroup(1, group); pass.setBindGroup(2, table)
      if (plain) { pass.setBindGroup(3, net.group); pass.setIndexBuffer(net.wide, 'uint32'); for (const [from, to] of runs) pass.drawIndexed(net.each * (to - from), 1, net.each * from) } else for (const [from, to] of runs) pass.draw(36 * (to - from), 1, 36 * from)
      pass.end(); foundFor = table
    },
    /** The fat under this skin: its shader and its numbers are made at the first call, before the first renderFat(). */
    fat: () => (fat ??= (async () => { await feet?.fat()
      if (!a.fat) throw Error(b.name + ': no fat in the file: run scripts/sdf-body/fat.mjs')
      const deep = at.slice(); for (let i = 0; i < count; i++) deep[8 * i + 7] = Math.max(a.fat[i] * FAT_STEP, a.thick[2 * i + 1] + 0.5) // the outer side must be in the prism
      const list = [...own]; list[4] = filled('Ana · fat, rest', deep, U.STORAGE); const module = await code('Ana · fat', fatWGSL(light.wgsl)), bound = device.createBindGroup({ layout, entries: list.map((r, binding) => ({ binding, resource: r instanceof GPUBuffer ? { buffer: r } : r })) })
      const far = await code('Ana · fat, from far', fatNetWGSL(light.wgsl)).then((module) => device.createRenderPipelineAsync({ label: 'Ana · fat, from far', layout: device.createPipelineLayout({ bindGroupLayouts: [light.layout, layout, table.layout, net.bound] }), vertex: { module, entryPoint: 'netVertex' }, fragment: { module, entryPoint: 'fatNet', targets: table.targets }, primitive: { cullMode: 'back' }, multisample: { count: samples }, ...depth('greater') })), ends = fatRim(a)
      fatty = { far, rim: filled('Ana · fat, ends', ends, U.INDEX), many: ends.length, bound, pipeline: await device.createRenderPipelineAsync({ label: 'Ana · fat', layout: device.createPipelineLayout({ bindGroupLayouts: [light.layout, layout, table.layout] }), vertex: { module, entryPoint: 'suitVertex' }, fragment: { module, entryPoint: 'fatFragment', targets: table.targets }, primitive: { cullMode: 'back' }, multisample: { count: samples }, ...depth('greater') }) }
    })()),
    renderFat(pass, group2, uncut = false) { if (!fatty) return; const plain = uncut && !cutting && size && far / size[1] > NET_FROM; pass.setPipeline(plain ? fatty.far : fatty.pipeline); pass.setBindGroup(0, light.bindGroup); pass.setBindGroup(1, fatty.bound); pass.setBindGroup(2, group2); if (plain) { pass.setBindGroup(3, net.group); pass.setIndexBuffer(net.wide, 'uint32'); for (const [from, to] of runs) pass.drawIndexed(net.each * (to - from), 1, net.each * from); pass.setPipeline(fatty.pipeline); pass.setIndexBuffer(fatty.rim, 'uint32'); pass.drawIndexed(fatty.many) } else for (const [from, to] of runs) pass.draw(36 * (to - from), 1, 36 * from); if (bare) feet?.render(pass, group2, 'fat') },
    render(pass, group2) { pass.setBindGroup(0, light.bindGroup); pass.setBindGroup(1, group); pass.setBindGroup(2, group2); const twice = foundFor === group2; pass.setPipeline(twice ? shading : seen); if (twice) { const [w, h] = found.size, b = this.box ?? [0, 0, w, h]; pass.setBindGroup(3, found.group); if (b[2] && b[3]) { pass.setScissorRect(...b); pass.draw(3); pass.setScissorRect(0, 0, w, h) } } else for (const [from, to] of runs) pass.draw(36 * (to - from), cutting ? 2 : 1, 36 * from); if (bare) feet?.render(pass, group2, 'skin') },
    shadow(pass, group2) { pass.setPipeline(dark); pass.setBindGroup(2, group2); pass.setBindGroup(0, light.shadowBindGroup); pass.setBindGroup(1, group); for (const [from, to] of all ? [[0, ends.at(-1)]] : runs) pass.draw(3 * (to - from), 1, 3 * from) },
  }
}
