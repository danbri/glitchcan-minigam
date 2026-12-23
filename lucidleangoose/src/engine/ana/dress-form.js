// The dressmaker's form: a plain stand under clothes that are away, from neck base to toes and wrists. It is not her body, and it has no detail.
// One trunk (ellipses along the spine, a smooth curve through them) and chains of round cones on her bones, found by scripts/sdf-body/form.py as large as fits inside the clothes. Record: docs/people-body/sdf-body.md.
// A ray looks for the surface in a box. There is no mesh. Distances and smooth minimum: Inigo Quilez, https://iquilezles.org/articles/distfunctions/ (MIT). Shapes: our own.
import data from './dress-form.json' with { type: 'json' }
import { LAYER_COUNT } from '../person-layers.js'
import { there } from './light.js'
import { N, layered } from './look.js'

/** Bones of figure.js, right and left. */
const BONE_INDEX = { pelvis: [0, 0], chest: [1, 1], upper: [2, 8], fore: [3, 9], thigh: [10, 13], shin: [11, 14], foot: [12, 15] }

// Groups of parts with a box each: 0 is the trunk with neck and shoulder line, then right and left limbs.
const limbs = data.chains.filter((c) => c.limb).flatMap((c) => [0, 1].map((s) => ({ c, s }))), core = data.chains.filter((c) => !c.limb).flatMap((c) => (c.pair ? [0, 1] : [0]).map((s) => ({ c, s })))
const HEAD = 6 + 2 * (1 + limbs.length), BALLS = 6 + data.trunk.length, chains = [...core, ...limbs]
{ let o = HEAD + BALLS; for (const l of chains) { l.o = o; o += l.c.points.length } }
/** Height of the waist line in the rest pose, mm: shirt above, trousers below. */
const WAIST = 1000
/** Number of vec4f in the uniform. */
export const COUNT = HEAD + BALLS + chains.reduce((n, l) => n + l.c.points.length, 0), MM = 0.001

/** Rows from a place in the world to mm in the rest pose of a bone. */
const back = (b, w, out, M, size) => { const o = 12 * b; for (let k = 0; k < 3; k++) { const a = [M[o + k], M[o + 4 + k], M[o + 8 + k]].map((x) => (1000 * x) / size ** 2); out.set([...a, -(a[0] * M[o + 3] + a[1] * M[o + 7] + a[2] * M[o + 11])], w + 4 * k) } }
/** Numbers for the shader from the matrices of the bones (12 for each, figure.js). m. */
export function poseForm(M, out = new Float32Array(4 * COUNT)) {
  const at = (bone, s, [x, y, z]) => { const o = 12 * BONE_INDEX[bone][s]; return [0, 4, 8].map((r) => (M[o + r] * x + M[o + r + 1] * y + M[o + r + 2] * z) * MM + M[o + r + 3]) }
  const boxes = Array.from({ length: 1 + limbs.length }, () => [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]]), size = Math.hypot(M[0], M[4], M[8]), grow = (b, p, r) => { for (let k = 0; k < 3; k++) { boxes[b][0][k] = Math.min(boxes[b][0][k], p[k] - r); boxes[b][1][k] = Math.max(boxes[b][1][k], p[k] + r) } }
  // trunk: the way back to the rest pose of pelvis and chest, then the ellipses
  for (let b = 0; b < 2; b++) back(b, 4 * (HEAD + 3 * b), out, M, size)
  data.trunk.forEach(([x, deep, wide], i) => {
    out.set([x, deep, wide, 0], 4 * (HEAD + 6 + i)); const y = data.low + ((data.top - data.low) * i) / (data.trunk.length - 1); for (const b of ['pelvis', 'chest']) grow(0, at(b, 0, [x, y, 0]), Math.max(deep, wide) * MM * size)
  })
  chains.forEach(({ c, s, o }, i) => c.points.forEach(({ bone, v }, j) => { const p = at(bone, s, [v[0], v[1], s ? -v[2] : v[2]]), r = v[3] * MM * size; out.set([...p, r], 4 * (o + j)); grow(Math.max(0, i - core.length + 1), p, r) }))
  const lo = [0, 1, 2].map((k) => Math.min(...boxes.map((b) => b[0][k])) - 0.03), hi = [0, 1, 2].map((k) => Math.max(...boxes.map((b) => b[1][k])) + 0.03); out.set([...lo, 0], 0); out.set([...hi, 0], 4)
  boxes.forEach((b, i) => { out.set([...b[0], 0], 24 + 8 * i); out.set([...b[1], 0], 28 + 8 * i) })
  return out
}

const f = (x) => (Number.isInteger(x) ? x + '.' : String(x)), chain = (l) => l.c.points.slice(1).map((_, i) => `d=min(d,cone(p,S[${l.o + i}],S[${l.o + i + 1}]));`).join(' ')
const legs = limbs.flatMap((l, i) => (l.c.n === 'leg' ? [i] : []))
const field = `
@group(1) @binding(0) var<uniform> S:array<vec4f,${COUNT}>;
const HIP=.06; // one soft union of trunk and both legs, m
const POWER=${f(data.power)}; // 2: ellipses, more: squarer
fn soft(a:f32,b:f32,k:f32)->f32{ let h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
/** The place in the rest pose of the trunk, mm: pelvis below, chest above, a smooth bend between them. */
fn restOf(w:vec3f)->vec3f{ let p=vec4f(w,1.); let a=vec3f(dot(S[${HEAD}],p),dot(S[${HEAD + 1}],p),dot(S[${HEAD + 2}],p)); let b=vec3f(dot(S[${HEAD + 3}],p),dot(S[${HEAD + 4}],p),dot(S[${HEAD + 5}],p)); return mix(a,b,smoothstep(${f(data.bend[0])},${f(data.bend[1])},(a.y+b.y)*.5)); }
fn trunk(w:vec3f)->f32{ let q=restOf(w); let u=(clamp(q.y,${f(data.low)},${f(data.top)})-${f(data.low)})*${((data.trunk.length - 1) / (data.top - data.low)).toFixed(7)}; let i=min(i32(u),${data.trunk.length - 2}); let t=u-f32(i); let B=S[${HEAD + 6}+i].xyz; let C=S[${HEAD + 7}+i].xyz;
 var A=2.*B-C; if(i>0){ A=S[${HEAD + 5}+i].xyz; } var E=2.*C-B; if(i<${data.trunk.length - 2}){ E=S[${HEAD + 8}+i].xyz; } let c=B+.5*t*(C-A+t*(2.*A-5.*B+4.*C-E+t*(3.*(B-C)+E-A)));
 let r=max(c.yz,vec2f(5.)); let e=vec2f(q.x-c.x,q.z)/r; let a=abs(e)+1e-6; let k=pow(pow(a.x,POWER)+pow(a.y,POWER),1./POWER); let d=vec2f((k-1.)/length(pow(a/k,vec2f(POWER-1.))/r),abs(q.y-${f((data.low + data.top) / 2)})-${f((data.top - data.low) / 2)})+${f(data.round)}; return (length(max(d,vec2f(0.)))+min(max(d.x,d.y),0.)-${f(data.round)})*.001; }
fn cone(p:vec3f,a:vec4f,b:vec4f)->f32{ let ba=b.xyz-a.xyz; let l2=dot(ba,ba); let rr=a.w-b.w; let a2=l2-rr*rr; let il=1./l2; let pa=p-a.xyz; let y=dot(pa,ba); let z=y-l2; let w=pa*l2-ba*y; let x2=dot(w,w); let y2=y*y*l2; let z2=z*z*l2;
 let k=sign(rr)*rr*rr*x2; if(sign(z)*a2*z2>k){ return sqrt(x2+z2)*il-b.w; } if(sign(y)*a2*y2<k){ return sqrt(x2+y2)*il-a.w; } return (sqrt(x2*a2*il)+y*rr)*il-a.w; }
fn boxOf(p:vec3f,i:u32)->f32{ return length(max(max(S[i].xyz-p,p-S[i+1u].xyz),vec3f(0.))); }
fn form(p:vec3f)->f32{
 var t=boxOf(p,6u); if(t<.08){ t=trunk(p);
  ${core.map((l) => `{ var d=1e3; ${chain(l)} t=soft(t,d,${f(l.c.k * MM)}); }`).join('\n  ')} }
 { let b=min(${legs.map((i) => `boxOf(p,${8 + 2 * i}u)`).join(',')}); if(b<t+HIP){ var g=vec2f(1e3); ${legs.map((i, s) => `{ var d=1e3; ${chain(limbs[i])} g[${s}]=d; }`).join(' ')} t=soft(t,soft(g.x,g.y,.03),HIP); } }
 var r=t; ${limbs.map((l, i) => legs.includes(i) ? '' : `{ let b=boxOf(p,${8 + 2 * i}u); if(b<t+${f(l.c.k * MM)}){ var d=1e3; ${chain(l)} r=min(r,soft(t,d,${f(l.c.k * MM)})); } }`).join('\n ')}
 return r; }
/** True for the part under the trousers: the legs, and the trunk below the waist line. */
fn garment(p:vec3f)->u32{ let t=trunk(p); var leg=1e3; var arm=1e3; var foot=1e3; ${limbs.map((l) => `{ var d=1e3; ${chain(l)} ${l.c.n}=min(${l.c.n},d); }`).join(' ')} if(foot<min(leg,min(t,arm))){return ${N.shoes};} return select(${N.shirt},${N.trousers},leg<min(t,arm)||(t<=arm&&restOf(p).y<${f(WAIST)})); }
struct Box { @builtin(position) pos:vec4f, @location(0) p:vec3f }
fn corner(i:u32)->vec3f{ let C=array<u32,36>(0u,2u,1u,1u,2u,3u, 4u,5u,6u,5u,7u,6u, 0u,1u,4u,1u,5u,4u, 2u,6u,3u,3u,6u,7u, 0u,4u,2u,2u,4u,6u, 1u,3u,5u,3u,7u,5u); let c=C[i]; return mix(S[0].xyz,S[1].xyz,vec3f(f32(c&1u),f32((c>>1u)&1u),f32(c>>2u))); }
fn within(o:vec3f,d:vec3f)->vec2f{ let s=select(d,vec3f(1e-6),abs(d)<vec3f(1e-6)); let a=(S[0].xyz-o)/s; let b=(S[1].xyz-o)/s; let n=min(a,b); let m=max(a,b); return vec2f(max(n.x,max(n.y,n.z)),min(m.x,min(m.y,m.z))); }
`
export const formWGSL = (light, group = 2) => light + layered(group) + field + `
@vertex fn boxVertex(@builtin(vertex_index) i:u32)->Box{ let w=corner(i)-F.eye.xyz; return Box(project(w),w); }
struct Seen { @location(0) colour:vec4f, @location(1) layer:u32, @builtin(frag_depth) depth:f32, @builtin(sample_mask) part:u32 }
@fragment fn formFragment(i:Box)->Seen{
 let d=normalize(i.p); let o=F.eye.xyz; let e=within(o,d); let px=2.*dot(d,F.fw.xyz)*F.fw.w/F.params.y; let lift=K[${N.form}][1].w; var t=max(e.x,0.)+.0001; var hit=false; var least=1e6; var close=t;
 for(var n=0;n<110;n++){ if(t>e.y){break;} let v=form(o+d*t)-lift; let w=v/(px*t); if(w<least){ least=w; close=t; } if(v<max(.0002,.15*px*t)){ hit=true; break; } t+=v*.8; if(n==109&&v<.004){ hit=true; } }
 let cover=select(clamp(.5-least*.7,0.,1.),1.,hit); if(cover<=0.){discard;} if(!hit){ t=close; } let q=o+d*t; let s=.006; let k=vec2f(1.,-1.);
 let n=normalize(k.xyy*form(q+k.xyy*s)+k.yyx*form(q+k.yyx*s)+k.yxy*form(q+k.yxy*s)+k.xxx*form(q+k.xxx*s)+vec3f(1e-9)); let p=d*t; let rest=restOf(q)*.001;
 // Under a garment that is there the form does not show, also when she falls. A band of 60 mm at the waist line stays, so that no gap opens at the edge of the garment. The form is 30 mm deeper wherever a garment shows, also a partly clear one, so that it does not come through.
 let over=garment(q); let worn=!away(over); if(worn&&(over==${N.shoes}||abs(rest.y*1000.-${f(WAIST)})>60.)){discard;}
 let made=give(standard(vec3f(.13,.17,.21),n,-d,.9,q,i.pos.xy),${N.form},p,n,rest,i.pos.xy); let bits=array<u32,5>(0u,1u,9u,11u,15u); let part=bits[u32(cover*4.+.5)]&made.mask; if(part==0u){discard;} let z=project(p+d*select(0.,.03,K[over][0].x>0.)); return Seen(made.c,made.layer,clamp(z.z/z.w,0.,1.),part); }
`
export const formShadowWGSL = (shadow) => shadow + there + field + `
@group(2) @binding(0) var<uniform> K:array<mat4x4f,${LAYER_COUNT}>;
@vertex fn boxVertex(@builtin(vertex_index) i:u32)->Box{ let w=corner(i); return Box(shadowPoint(w),w); }
@fragment fn dark(i:Box)->@builtin(frag_depth) f32{ if(!there(K[${N.form}][0].x,i.pos.xy)){discard;} let d=normalize(L.sz.xyz); let e=within(i.p,d); var t=e.x; for(var n=0;n<60;n++){ if(t>e.y){break;} let v=form(i.p+d*t); if(v<.002||(n==59&&v<.01)){ return shadowPoint(i.p+d*t).z; } t+=v*.8; } discard; return 1.; }
`

/** host: { device, light, make, samples }. table: { layout, targets } of look.js. */
export async function createDressForm({ device, light, make, samples = 4 }, table) {
  const U = GPUBufferUsage, S = GPUShaderStage, values = new Float32Array(4 * COUNT), buffer = make('Ana · dressmaker\'s form', values.byteLength, U.UNIFORM)
  const code = async (label, text) => { const m = device.createShaderModule({ label, code: text }), e = (await m.getCompilationInfo()).messages.find((x) => x.type === 'error'); if (e) throw Error(label + ' ' + e.lineNum + ':' + e.linePos + ' ' + e.message); return m }
  const own = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: S.VERTEX | S.FRAGMENT, buffer: {} }] }), group = device.createBindGroup({ layout: own, entries: [{ binding: 0, resource: { buffer } }] })
  const pipe = async (label, text, entryPoint, layouts, targets, more) => { const module = await code(label, text); return device.createRenderPipelineAsync({ label, layout: device.createPipelineLayout({ bindGroupLayouts: layouts }), vertex: { module, entryPoint: 'boxVertex' }, fragment: { module, entryPoint, targets }, ...more }) }
  const depth = (depthCompare) => ({ depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare } })
  const [seen, dark] = await Promise.all([
    pipe('Ana · form', formWGSL(light.wgsl), 'formFragment', [light.layout, own, table.layout], table.targets, { primitive: { cullMode: 'front' }, multisample: { count: samples }, ...depth('greater') }),
    pipe('Ana · shadow of the form', formShadowWGSL(light.shadowWgsl), 'dark', [light.shadowLayout, own, table.layout], [], { primitive: { cullMode: 'back' }, ...depth('less') }),
  ])
  return {
    bytes: values.byteLength,
    /** matrices: the bones for this picture. */
    update(matrices) { device.queue.writeBuffer(buffer, 0, poseForm(matrices, values)) },
    render(pass, group2) { pass.setPipeline(seen); pass.setBindGroup(0, light.bindGroup); pass.setBindGroup(1, group); pass.setBindGroup(2, group2); pass.draw(36) },
    shadow(pass, group2) { pass.setPipeline(dark); pass.setBindGroup(2, group2); pass.setBindGroup(0, light.shadowBindGroup); pass.setBindGroup(1, group); pass.draw(36) },
  }
}
