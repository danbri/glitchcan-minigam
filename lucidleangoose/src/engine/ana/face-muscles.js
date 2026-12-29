// The muscles of her face and jaw in the layer Muscles: 25 pairs as thin bodies between skin and skull (WebGPU). Loaded only when the layer can be seen. The shader moves
// every point with the skin that the face physics moves (docs/studies/faces/face.js) and with the jaw bone, so the processor has only to write the activations.
// Forms and file: scripts/face-muscles/. Record: docs/face-muscles-20261229.md.
import { projectionWGSL } from '../planet-light.js'
import { grainWGSL } from '../characters/skin-shell.js'
import { layer } from '../person-layers.js'
import { FACE_MUSCLES, faceMusclePart } from './face-muscle-list.js'
import { JAW } from '../../../docs/studies/faces/face.js'
import { activationOf, pointsOf, readFaceMuscles, trianglesOf } from './face-muscles-data.js'
import { N } from './look.js'
import { personWGSL } from './skin.js'

export const FACE_MUSCLE_FILE = 'ana-face-muscles.bin'
const move = (count) => /* wgsl */ `
struct Point{ p:vec4f, grow:vec4f, skin:vec4f, id:vec4u }       // face-muscles-data.js
struct Muscle{ grid:vec4u, look:vec4f, more:vec4f }             // points along, across, first point, closed. look: pale ends (share of the length), layer, side of the outer face. more: strands, ragged ends, tone
@group(1) @binding(1) var<storage,read> points:array<Point>;
@group(1) @binding(2) var<storage,read> muscles:array<Muscle>;
@group(1) @binding(3) var<storage,read> face:array<f32>;       // points of the skin now
@group(1) @binding(4) var<storage,read> still:array<f32>;      // 12 numbers for each point of the skin; the fourth: how much it goes with the chest
@group(1) @binding(5) var<uniform> acts:array<vec4f,${Math.ceil(count / 4)}>;
fn skinAt(i:u32)->vec3f{ return vec3f(face[3u*i],face[3u*i+1u],face[3u*i+2u]); }
fn jawed(p:vec3f)->vec3f{ let q=vec4f(p,1.); return vec3f(dot(P.jaw[0],q),dot(P.jaw[1],q),dot(P.jaw[2],q)); }
fn acting(m:u32)->f32{ return acts[m>>2u][m&3u]; }
struct Corner{ ids:vec3u, s:vec3f }
fn corner(q:Point)->Corner{ let s=vec2f(f32(q.id.z&65535u),f32(q.id.z>>16u))/65535.; return Corner(vec3u(q.id.x&65535u,q.id.x>>16u,q.id.y&65535u),vec3f(s,1.-s.x-s.y)); }
fn placed(k:u32)->vec3f{ let q=points[k]; let c=corner(q); let skin=c.s.x*skinAt(c.ids.x)+c.s.y*skinAt(c.ids.y)+c.s.z*skinAt(c.ids.z);
 return mix(q.p.xyz,jawed(q.p.xyz),q.grow.w)+q.p.w*(skin-mix(q.skin.xyz,jawed(q.skin.xyz),q.skin.w))+q.grow.xyz*acting(q.id.y>>16u); }
fn withChest(k:u32,p:vec3f)->vec3f{ let c=corner(points[k]); let y=c.s.x*still[12u*c.ids.x+3u]+c.s.y*still[12u*c.ids.y+3u]+c.s.z*still[12u*c.ids.z+3u]; return headPoint(mix(p,chestPoint(p),y)); }
`
const pictureWGSL = /* wgsl */ `
struct Fibre{ @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) n:vec3f, @location(2) across:vec3f, @location(3) uv:vec2f, @location(4) rest:vec3f, @location(5) @interpolate(flat) id:u32 }
@vertex fn fibreVertex(@builtin(vertex_index) k:u32)->Fibre{
 let m=points[k].id.y>>16u; let g=muscles[m].grid; let l=muscles[m].look; let here=k-g.z; let inner=here>=g.x*g.y; let o=select(here,here-g.x*g.y,inner); let i=o%g.x; let j=o/g.x; let last=i==g.x-1u;
 if(clearOf(u32(l.z))<=0.){ return Fibre(vec4f(0.,0.,-1.,1.),vec3f(0.),vec3f(0.),vec3f(0.),vec2f(0.),vec3f(0.),m); }
 let next=select(select(k+1u,k-1u,last),k+1u-g.x,last&&g.w==1u); let up=select(k+g.x,k-g.x,j==g.y-1u);
 let p=placed(k); let du=(placed(next)-p)*select(1.,-1.,last&&g.w==0u); let dv=(placed(up)-p)*select(1.,-1.,j==g.y-1u);
 let n=normalize(cross(du,dv)+vec3f(1e-12))*l.w*select(1.,-1.,inner); let w=withChest(k,p)-F.eye.xyz;
 return Fibre(project(w),w,headWay(n),headWay(normalize(dv+vec3f(1e-9))),vec2f(f32(i)/f32(select(g.x-1u,g.x,g.w==1u)),f32(j)/f32(g.y-1u)),points[k].p.xyz,m); }
fn hash1(x:f32)->f32{ return fract(sin(x*127.1)*43758.5453); }
@fragment fn fibreFragment(i:Fibre)->Painted{
 let fat=K[${N.fat}]; if(fat[0].x>=1.&&!(any(fat[2].xyz!=vec3f(0.))&&dot(fat[2].xyz,i.rest)>fat[2].w)){ discard; } // under whole fat, as the muscles of the body (muscle-bodies.js, covered)
 let m=muscles[i.id]; let act=acting(i.id); let v=normalize(-i.p); var n=normalize(i.n); let u=i.uv.x;
 // Strands that run from origin to insertion. Far away, where a strand is less than two pixels wide, they fade to their mean.
 let x=i.uv.y*m.more.x+.12*sin(u*9.+f32(i.id)); let fine=x*3.; let wide=fwidth(i.uv.y)*m.more.x; let show=1.-smoothstep(.22,.6,wide); let showFine=1.-smoothstep(.22,.6,wide*3.);
 let a=hash1(floor(x)+f32(i.id)*7.); let cut=m.more.z>.5; let ragged=m.more.yz*select(.25+.75*a,.78+.22*a,cut); let wave=abs(fract(x)-.5)*2.; if(u<ragged.x||1.-u<ragged.y||(cut&&wave>(1.-u-ragged.y)*12.)){ discard; } // a muscle that is cut short ends in points
 let thin=abs(fract(fine)-.5)*2.; let groove=mix(1.,.62+.38*smoothstep(0.,.55,1.-wave),show)*mix(1.,.84+.16*smoothstep(0.,.6,1.-thin),showFine);
 n=normalize(n+normalize(i.across+vec3f(1e-9))*((fract(x)-.5)*.75*show+(fract(fine)-.5)*.35*showFine));
 let pale=max(1.-smoothstep(m.look.x*.35,m.look.x+1e-4,u+(a-.5)*m.look.x*.5),smoothstep(1.-m.look.y-1e-4,1.-m.look.y*.35,u+(a-.5)*m.look.y*.5))*step(1e-3,m.look.x+m.look.y);
 let red=mix(vec3f(.54,.235,.19),vec3f(.74,.225,.165),act)*(1.+.42*act)*m.more.w*(1.+.10*(a-.5)*show); let edge=1.-.30*pow(abs(2.*i.uv.y-1.),6.);
 var tone=mix(red,vec3f(.70,.67,.58),pale*.85)*groove*edge*(.95+.05*grain(i.rest*420.)); if(m.more.w<=0.){ tone=select(vec3f(.60,.67,.68),vec3f(.74,.70,.60),m.more.w<0.); n=normalize(i.n); } // cartilage of the nose, tongue bone
 return give(standard(tone,n,v,.95,i.p+F.eye.xyz,i.pos.xy)+tone*.2*max(dot(n,v),0.),u32(m.look.z),i.p,n,i.rest,i.pos.xy); }
`
const shadowWGSL = /* wgsl */ `
@vertex fn castFibre(@builtin(vertex_index) k:u32)->@builtin(position) vec4f{ return shadowPoint(withChest(k,placed(k))); }
`
/** Text of the picture shader, for the check of shader texts. */
export const faceMuscleWGSL = (light, out, count = 54) => light + (/fn project\(/.test(light) ? '' : projectionWGSL) + out + grainWGSL + personWGSL + move(count) + pictureWGSL
export const faceMuscleShadowWGSL = (light, count = 54) => light + personWGSL + move(count) + shadowWGSL

/** host: { device, light, asset, make }. person: person.js, its surface and face. Null when the app has no file. */
export async function createFaceMuscles({ device, light, asset, make, samples = 4 }, person) {
  const { ANA_FILES } = await import('./files.js'); if (!ANA_FILES[FACE_MUSCLE_FILE]) return null
  const r = await fetch(ANA_FILES[FACE_MUSCLE_FILE]); if (!r.ok) throw Error('The muscles of the face did not load.')
  const data = await readFaceMuscles(await r.arrayBuffer()), { muscles } = data, face = person.face, list = pointsOf(data, face), triangles = trianglesOf(muscles), U = GPUBufferUsage
  const number = Object.fromEntries(FACE_MUSCLES.map(([, id]) => [id, layer(faceMusclePart(id)).n])), info = new Float32Array(12 * muscles.length), whole = new Uint32Array(info.buffer)
  muscles.forEach((m, k) => { const o = 12 * k, at = (i, j) => { const q = 16 * (m.first + i + m.nu * j); return [list[q], list[q + 1], list[q + 2]] }, far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
    let long = 0; const j = m.nv >> 1; for (let i = 1; i < m.nu; i++) long += far(at(i, j), at(i - 1, j)); let wide = 0; const i = m.nu >> 1; for (let q = 1; q < m.nv; q++) wide += far(at(i, q), at(i, q - 1))
    const c = at(i, j), a = at(i + 1, j).map((v, r) => v - c[r]), b = at(i, j + 1).map((v, r) => v - c[r]), under = 16 * (m.first + m.nu * m.nv + i + m.nu * j), out = c.map((v, r) => v - list[under + r]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
    whole.set([m.nu, m.nv, m.first, m.closed], o); info.set([m.ends[0] / 1000 / long, m.ends[1] / 1000 / long, number[m.id] ?? layer('joints').n, n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? -1 : 1], o + 4); info.set([Math.max(4, Math.round(wide / (m.ragged?.[1] > 0.5 ? 0.0026 : 0.0014))), ...(m.ragged ?? [0, 0]), m.tone ?? 1], o + 8) })
  const s = person.surface, active = new Float32Array(4 * Math.ceil(muscles.length / 4)), sent = new Float32Array(active.length).fill(-1), acts = make('Ana · activation of the face', active.byteLength, U.UNIFORM)
  const buffers = [s.uniform, asset('Ana · face muscles', list, U.STORAGE), asset('Ana · face muscle list', info, U.STORAGE), s.moving[0], s.still, acts], index = asset('Ana · face muscle triangles', triangles, U.INDEX)
  const layout = device.createBindGroupLayout({ entries: buffers.map((_, binding) => ({ binding, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: binding === 0 || binding === 5 ? 'uniform' : 'read-only-storage' } })) }), group = device.createBindGroup({ layout, entries: buffers.map((buffer, binding) => ({ binding, resource: { buffer } })) })
  const module = async (label, code) => { const m = device.createShaderModule({ label, code }), e = (await m.getCompilationInfo()).messages.find((x) => x.type === 'error'); if (e) throw Error(label + ' ' + e.lineNum + ':' + e.linePos + ' ' + e.message); return m }
  let painted = null, dark = null
  const draw = (pass, pipe, first) => { pass.setPipeline(pipe); pass.setBindGroup(0, first); pass.setBindGroup(1, group); pass.setIndexBuffer(index, 'uint32'); pass.drawIndexed(triangles.length) }
  return {
    muscles, triangles: triangles.length / 3,
    get painted() { return !!painted },
    /** How much the muscle that opens the jaw works, [left, right]: voice-muscles.js draws it with the tongue bone. */
    get opens() { return [0, 1].map((side) => activationOf(face, 'openers', side, JAW)) },
    async paintWith({ wgsl, layout: table, targets }) {
      const [code, shade] = await Promise.all([module('Ana · face muscles', faceMuscleWGSL(light.wgsl, wgsl, muscles.length)), module('Ana · shadow of face muscles', faceMuscleShadowWGSL(light.shadowWgsl, muscles.length))]);
      [painted, dark] = await Promise.all([
        device.createRenderPipelineAsync({ label: 'Ana · face muscles', layout: device.createPipelineLayout({ bindGroupLayouts: [light.layout, layout, table] }), vertex: { module: code, entryPoint: 'fibreVertex' }, fragment: { module: code, entryPoint: 'fibreFragment', targets }, multisample: { count: samples }, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'greater' } }),
        device.createRenderPipelineAsync({ label: 'Ana · shadow of face muscles', layout: device.createPipelineLayout({ bindGroupLayouts: [light.shadowLayout, layout] }), vertex: { module: shade, entryPoint: 'castFibre' }, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'less' } }),
      ])
    },
    /** The activations of this picture; only when the layer is in it. */
    update() { let same = true; for (let k = 0; k < muscles.length; k++) { const v = activationOf(face, muscles[k].id, muscles[k].side, JAW); active[k] = v; if (Math.abs(v - sent[k]) > 0.002) same = false } if (!same) { sent.set(active); device.queue.writeBuffer(acts, 0, active) } },
    renderLayered(pass, table) { if (!painted) return; pass.setBindGroup(2, table); draw(pass, painted, light.bindGroup) },
    shadow(pass) { if (dark) draw(pass, dark, light.shadowBindGroup) },
  }
}
