// Ana's body in a plain opaque suit, under clothes that are away: distance functions made from body numbers (../characters/skin-shapes.js), carried by her bones. No mesh.
// The suit has no thickness: it is the colour of the body from the neck to the wrists and the feet. There is no picture of the body without it.
// A ray looks for the surface in a box round the parts that no garment covers. Distances and smooth minimum: Inigo Quilez, https://iquilezles.org/articles/distfunctions/ (MIT). Shapes: our own. Record: docs/people-body/sdf-body.md.
import { BONE_INDEX, FRAMES, STEPS, carry, skinShapes } from '../characters/skin-shapes.js'
import { N, layered } from './look.js'

const shapes = skinShapes(), HAND = /^(palm|index|middle|ring|little|thumb)/, own = (p) => !p.bones.some((b) => HAND.test(b)) // the hands are a part of the layer skin
const J = shapes.joints
/** Places in the rest pose, mm: shirt above the waist line, trousers below; ends of the suit at neck and wrist; top of the shoes. */
const WAIST = 1000, NECK = 1462, WRIST = J.wrist[1] + 8, SHOE = J.ankle[1] + 38
/** The parts of a group in the order of the shader: outline, outlines and solids that go with a bone, hills in the rest pose, hills that go with a bone, hills over all. */
function sorted(parts, right, left) {
  const sides = (p) => (left && right ? (p.w ? [p.v, p.w] : [p.v]) : [left ? p.w : p.v]), hill = (p, i) => ({ v: sides(p)[i], high: i || (left && !right) ? p.highw ?? p.high : p.high })
  const solid = (p) => (left && right ? sides(p).map((v, i, a) => ({ p, v, k: a.length > 1 && !i ? -p.k : p.k })) : [{ p, v: sides(p)[0], k: p.k }]), hills = (l) => l.flatMap((p) => sides(p).map((_, i) => hill(p, i)))
  const list = parts.filter(own), of = (f) => list.filter(f), b = of((p) => p.t === 'b')
  return { sweeps: of((p) => p.t === 's').map((p) => ({ p, v: sides(p)[0], tab: (left && !right && p.tabw) || p.tab })), solids: of((p) => p.t === 'e' || p.t === 'c').flatMap(solid), rest: hills(b.filter((p) => !p.over && (p.rest || (left && right)))), moved: hills(b.filter((p) => !p.over && !p.rest && !(left && right))), over: hills(b.filter((p) => p.over)) }
}
const groups = (body) => [{ ...sorted(body.trunk, true, true), arc: body.arc, k: 0 }, ...body.limbs.flatMap((l) => [0, 1].map((s) => ({ ...sorted(l.parts, !s, !!s), arc: l.arcs[s], k: l.k, reach: l.reach, n: l.n, box: l.box[s] })))]
const still = () => { const M = new Float64Array(12 * 110); for (let b = 0; b < 110; b++) M.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], 12 * b); return M }

// Places in the list of vec4f. 0, 1: box of the picture (m) and size of the person; from 2: a box for each group (mm).
const plan = groups(carry(shapes, still())), SWEEP = 4 + 2 * STEPS; let end = 2 + 2 * plan.length
const AT = plan.map((g) => { const o = { arc: end }; end += 4 * FRAMES; for (const k of ['sweeps', 'solids', 'rest', 'moved', 'over']) { o[k] = end; o['n' + k] = g[k].length; end += g[k].length * (k === 'sweeps' ? SWEEP : 3) } return o })
/** Number of vec4f in the list. */
export const COUNT = end, NEED = Object.freeze({ top: true, legs: true, feet: true })

const quat = ([x, y, z]) => { const a = Math.hypot(x, y, z), s = a < 1e-9 ? 0.5 : Math.sin(a / 2) / a; return [x * s, y * s, z * s, Math.cos(a / 2)] }
/** Numbers for the shader from the matrices of the bones (12 for each, figure.js, m). need: the parts that no garment covers. */
export function poseSuit(M, out = new Float32Array(4 * COUNT), need = NEED) {
  const size = Math.hypot(M[0], M[4], M[8]), unit = Float64Array.from(M, (v) => v / size), list = groups(carry(shapes, unit)), put = (o, ...v) => out.set(v, 4 * o), all = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]]
  list.forEach((g, i) => {
    const o = AT[i], seen = !i || (g.n === 'leg' ? need.legs || need.feet : need.top), box = i ? g.box : trunkBox(g, need)
    put(2 + 2 * i, ...(seen ? box[0] : [1e7, 1e7, 1e7]), 0); put(3 + 2 * i, ...(seen ? box[1] : [1.1e7, 1.1e7, 1.1e7]), 0)
    if (seen) for (let k = 0; k < 3; k++) { all[0][k] = Math.min(all[0][k], box[0][k]); all[1][k] = Math.max(all[1][k], box[1][k]) }
    g.arc.forEach((f, j) => { const q = o.arc + 4 * j; put(q, f[0], f[1], f[2], 1 / f[15]); for (let c = 0; c < 3; c++) put(q + 1 + c, f[3 + c], f[6 + c], f[9 + c], f[12 + c]) })
    g.sweeps.forEach(({ p, v, tab }, j) => { const q = o.sweeps + SWEEP * j; put(q, v[0], v[1], v[2], tab.lo); put(q + 1, v[3], v[4], v[5], tab.hi); put(q + 2, v[6], v[7], v[8], p.caps[0]); put(q + 3, v[9], v[10], v[11], p.caps[1]); tab.rows.forEach((r, n) => { put(q + 4 + 2 * n, r[0], r[1], r[2], r[3]); put(q + 5 + 2 * n, r[4], r[5], r[6], j ? p.k : 1) }) })
    g.solids.forEach(({ p, v, k }, j) => { const q = o.solids + 3 * j; put(q, v[0], v[1], v[2], k); put(q + 1, v[3], v[4], v[5], p.t === 'c' ? v[6] : 0); put(q + 2, ...(p.t === 'c' ? [v[7], 0, 0, 2] : quat(v.slice(6, 9)))) }) // 2 in the last place: a round cone
    for (const k of ['rest', 'moved', 'over']) g[k].forEach(({ v, high }, j) => { const q = o[k] + 3 * j; put(q, v[0], v[1], v[2], high); put(q + 1, 1 / v[3], 1 / v[4], 1 / v[5], 0); put(q + 2, ...quat(v.slice(6, 9))) })
  })
  put(0, ...all[0].map((v) => (v - 12) * 0.001 * size), size); put(1, ...all[1].map((v) => (v + 12) * 0.001 * size), 0)
  return out
}
/** Box of the trunk in the world: its outline on the frames of the arc, only the part that is seen. */
function trunkBox(g, need) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], rows = g.sweeps[0].tab, from = need.legs || need.feet ? rows.lo - 40 : WAIST - 70, to = need.top ? rows.hi + 30 : WAIST + 70
  const at = (f, y, wide) => { for (const x of [-150, 135]) for (const z of [-wide, wide]) { const d = [(x - f[0]) * f[15], y - f[1], (z - f[2]) * f[15]]; for (let r = 0; r < 3; r++) { const v = f[12 + r] + f[3 + 3 * r] * d[0] + f[4 + 3 * r] * d[1] + f[5 + 3 * r] * d[2]; lo[r] = Math.min(lo[r], v); hi[r] = Math.max(hi[r], v) } } }
  const F = g.arc; if (from < F[0][1]) at(F[0], from, 190); for (const f of F) if (f[1] > from - 20 && f[1] < to + 20) at(f, f[1], 190); if (to > F.at(-1)[1]) at(F.at(-1), to, 215)
  return [lo, hi]
}

export const field = `
@group(1) @binding(0) var<storage,read> S:array<vec4f>;
fn soft(a:f32,b:f32,k:f32)->f32{ let h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
fn turned(q:vec4f,v:vec3f)->vec3f{ let t=2.*cross(q.xyz,v); return v+q.w*t+cross(q.xyz,t); }
fn boxOf(p:vec3f,i:u32)->f32{ return length(max(max(S[i].xyz-p,p-S[i+1u].xyz),vec3f(0.))); }
fn frameOf(o:u32,p:vec3f)->vec3f{ let d=p-vec3f(S[o+1u].w,S[o+2u].w,S[o+3u].w); let w=S[o].w; return vec3f(dot(S[o+1u].xyz,d)*w,dot(S[o+2u].xyz,d),dot(S[o+3u].xyz,d)*w); }
/** Undo the bend of the spine, a knee or an elbow: the place of p in the rest pose. Between two frames their planes give the height; where p lies between planes more than once, the place nearest to the middle line wins. */
fn unbend(o:u32,p:vec3f)->vec3f{
 let e=o+${4 * (FRAMES - 1)}u; let A=S[o].xyz; let E=S[e].xyz; let a=frameOf(o,p); let b=frameOf(e,p); var best=1e18; var q=p;
 if(a.y<0.){ best=dot(a,a); q=A+a; } if(b.y>=0.){ let r=dot(b,b); if(r<best){ best=r; q=E+b; } } if(a.y<-40.||b.y>40.){return q;}
 var c=a; for(var i=1u;i<${FRAMES}u;i++){ let f=o+4u*i; let d=select(frameOf(f,p),b,i==${FRAMES - 1}u); if(c.y>=0.&&d.y<0.){ let w=c.y/(c.y-d.y); let m=mix(c.xz,d.xz,w); let r=dot(m,m); if(r<best){ best=r; q=vec3f(A.x+m.x,mix(S[f-4u].y,S[f].y,w),A.z+m.y); } } c=d; }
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
var<private> at:vec3f; var<private> who:u32; // place in the rest pose of the part that is nearest; 0 trunk, 1 and 2 legs, 3 and 4 arms
/** Distance to the body at p, mm. Hills are lower than 12 mm, so they count only near the skin. */
fn body(p:vec3f,fine:bool)->f32{
 var g=boxOf(p,2u); var u=p; who=0u; if(g<60.){ u=unbend(${AT[0].arc}u,p); g=solids(sweepOf(${AT[0].sweeps}u,u),${AT[0].solids}u,${AT[0].nsolids}u,u); if(fine&&g<25.){ g-=hills(${AT[0].rest}u,${AT[0].nrest}u,u); } else { g-=12.; } } var f=g; at=u;
 ${plan.slice(1).map((l, j) => { const o = AT[j + 1], i = j + 1; return `{ let b=boxOf(p,${2 + 2 * i}u); if(b<f+24.){ var d=b; var join=1.; if(b<60.){ let v=unbend(${o.arc}u,p); d=sweepOf(${o.sweeps}u,v); ${Array.from({ length: o.nsweeps - 1 }, (_, n) => `d=soft(d,sweepOf(${o.sweeps + SWEEP * (n + 1)}u,p),${l.sweeps[n + 1].p.k}.);`).join(' ')} d=solids(d,${o.solids}u,${o.nsolids}u,p); if(fine&&d<25.){ d-=hills(${o.rest}u,${o.nrest}u,v)${o.nmoved ? `+hills(${o.moved}u,${o.nmoved}u,p)` : ''}; } else { d-=12.; } join=smoothstep(${l.reach[0]}.,${l.reach[1]}.,v.y); if(d<g){ who=${i}u; at=v; } }
   f=soft(f,soft(g,d,2.+${l.k - 2}.*join),2.); } }` }).join('\n ')}
 if(fine&&f<25.&&g<60.){ f-=hills(${AT[0].over}u,${AT[0].nover}u,u); } return f; }
struct Box { @builtin(position) pos:vec4f, @location(0) p:vec3f }
fn corner(i:u32)->vec3f{ let C=array<u32,36>(0u,2u,1u,1u,2u,3u, 4u,5u,6u,5u,7u,6u, 0u,1u,4u,1u,5u,4u, 2u,6u,3u,3u,6u,7u, 0u,4u,2u,2u,4u,6u, 1u,3u,5u,3u,7u,5u); let c=C[i]; return mix(S[0].xyz,S[1].xyz,vec3f(f32(c&1u),f32((c>>1u)&1u),f32(c>>2u))); }
/** Where a ray (mm) is in the boxes of the groups: first and last length. */
fn within(o:vec3f,d:vec3f)->vec2f{ let s=1./select(d,vec3f(1e-6),abs(d)<vec3f(1e-6)); var r=vec2f(1e9,-1e9); for(var i=0u;i<${plan.length}u;i++){ let a=(S[2u+2u*i].xyz-6.-o)*s; let b=(S[3u+2u*i].xyz+6.-o)*s; let n=min(a,b); let m=max(a,b); let e=vec2f(max(n.x,max(n.y,n.z)),min(m.x,min(m.y,m.z))); if(e.y>max(e.x,0.)){ r=vec2f(min(r.x,e.x),max(r.y,e.y)); } } return r; }
`
export const suitWGSL = (light, group = 2) => light + layered(group) + field + `
@vertex fn boxVertex(@builtin(vertex_index) i:u32)->Box{ let w=corner(i)-F.eye.xyz; return Box(project(w),w); }
struct Seen { @location(0) colour:vec4f, @location(1) layer:u32, @builtin(frag_depth) depth:f32, @builtin(sample_mask) part:u32 }
@fragment fn suitFragment(i:Box)->Seen{
 let d=normalize(i.p); let mm=1000./S[0].w; let o=F.eye.xyz*mm; let e=within(o,d); let px=2.*dot(d,F.fw.xyz)*F.fw.w/F.params.y; let lift=K[${N.form}][1].w*mm; var t=max(e.x,0.)+.1; var hit=false; var least=1e6; var close=t;
 for(var n=0;n<110;n++){ if(t>e.y){break;} let v=body(o+d*t,true)-lift; let w=v/(px*t); if(w<least){ least=w; close=t; } if(v<max(.15,.15*px*t)){ hit=true; break; } t+=v*.75; }
 let cover=select(clamp(.5-least*.7,0.,1.),1.,hit); if(cover<=0.){discard;} if(!hit){ t=close; } let q=o+d*t; let s=1.; let k=vec2f(1.,-1.); var n=k.xyy*body(q+k.xyy*s,true)+k.yyx*body(q+k.yyx*s,true)+k.yxy*body(q+k.yxy*s,true)+k.xxx*body(q+k.xxx*s,true); n=normalize(n+vec3f(1e-9));
 _=body(q,false); let rest=at*.001; let leg=who==1u||who==2u; let arm=who>2u;
 // The suit ends at the neck and the wrists. Under a garment that is there the body does not show, also when she falls. A band of 60 mm at the waist line stays, 30 mm deeper, so that no gap opens at the edge of the garment.
 if((arm&&at.y<${WRIST}.)||(!arm&&at.y>${NECK}.-.32*at.x)){discard;} if(leg&&at.y<${SHOE}.&&!away(${N.shoes})){discard;}
 let below=leg||(!arm&&at.y<${WAIST}.); let foot=leg&&at.y<${SHOE}.; let worn=!foot&&!away(select(${N.shirt},${N.trousers},below)); if(worn&&(arm||abs(at.y-${WAIST}.)>60.)){discard;}
 let p=d*t/mm; let made=give(standard(vec3f(.13,.17,.21),n,-d,.9,q/mm,i.pos.xy),${N.form},p,n,rest,i.pos.xy); let bits=array<u32,5>(0u,1u,9u,11u,15u); let part=bits[u32(cover*4.+.5)]&made.mask; if(part==0u){discard;} let z=project(p+d*select(0.,.03,worn)); return Seen(made.c,made.layer,clamp(z.z/z.w,0.,1.),part); }
`
export const suitShadowWGSL = (shadow) => shadow + field + `
@vertex fn boxVertex(@builtin(vertex_index) i:u32)->Box{ let w=corner(i); return Box(shadowPoint(w),w); }
@fragment fn dark(i:Box)->@builtin(frag_depth) f32{ let d=normalize(L.sz.xyz); let mm=1000./S[0].w; let o=i.p*mm; let e=within(o,d); var t=e.x; for(var n=0;n<48;n++){ if(t>e.y){break;} let v=body(o+d*t,false)+12.; if(v<2.){ return shadowPoint(i.p+d*t/mm).z; } t+=v*.8; } discard; return 1.; }
`

/** host: { device, light, make, samples }. table: { layout, targets } of look.js. */
export async function createSuitBody({ device, light, make, samples = 4 }, table) {
  const U = GPUBufferUsage, V = GPUShaderStage, values = new Float32Array(4 * COUNT), buffer = make('Ana · body in a plain suit', values.byteLength, U.STORAGE)
  const code = async (label, text) => { const m = device.createShaderModule({ label, code: text }), e = (await m.getCompilationInfo()).messages.find((x) => x.type === 'error'); if (e) throw Error(label + ' ' + e.lineNum + ':' + e.linePos + ' ' + e.message); return m }
  const layout = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: V.VERTEX | V.FRAGMENT, buffer: { type: 'read-only-storage' } }] }), group = device.createBindGroup({ layout, entries: [{ binding: 0, resource: { buffer } }] })
  const pipe = async (label, text, entryPoint, layouts, targets, more) => { const module = await code(label, text); return device.createRenderPipelineAsync({ label, layout: device.createPipelineLayout({ bindGroupLayouts: layouts }), vertex: { module, entryPoint: 'boxVertex' }, fragment: { module, entryPoint, targets }, ...more }) }
  const depth = (depthCompare) => ({ depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare } })
  const [seen, dark] = await Promise.all([
    pipe('Ana · suit', suitWGSL(light.wgsl), 'suitFragment', [light.layout, layout, table.layout], table.targets, { primitive: { cullMode: 'front' }, multisample: { count: samples }, ...depth('greater') }),
    pipe('Ana · shadow of the suit', suitShadowWGSL(light.shadowWgsl), 'dark', [light.shadowLayout, layout], [], { primitive: { cullMode: 'back' }, ...depth('less') }),
  ])
  return {
    bytes: values.byteLength,
    /** matrices: the bones for this picture. need: the parts that no garment covers, null when the suit is not drawn. */
    update(matrices, need = NEED) { if (need) device.queue.writeBuffer(buffer, 0, poseSuit(matrices, values, need)) },
    render(pass, group2) { pass.setPipeline(seen); pass.setBindGroup(0, light.bindGroup); pass.setBindGroup(1, group); pass.setBindGroup(2, group2); pass.draw(36) },
    shadow(pass) { pass.setPipeline(dark); pass.setBindGroup(0, light.shadowBindGroup); pass.setBindGroup(1, group); pass.draw(36) },
  }
}
