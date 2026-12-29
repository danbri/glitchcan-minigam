// The muscles of her voice in the picture (WebGPU): tongue, soft palate, tongue bone, larynx, windpipe. The processor makes the rings of voice-forms.js for the pose of voice-pose.js, 13 kB for
// each picture; the shader makes the skin over them. Drawn only while one of their layers can be seen. Record: docs/voice-muscles-20261229.md.
import { projectionWGSL } from '../planet-light.js'
import { grainWGSL } from '../characters/skin-shell.js'
import { layer } from '../person-layers.js'
import { FACE_MUSCLES, faceMusclePart } from './face-muscle-list.js'
import { N } from './look.js'
import { personWGSL } from './skin.js'
import { KIND, POINTS, RING, RINGS, VOICE_BODIES, alongOf, frameOf, ringsOf, voiceTriangles } from './voice-forms.js'
import { followPose, voicePose } from './voice-pose.js'

const COUNT = VOICE_BODIES.length, FACES = new Set(FACE_MUSCLES.map(([, id]) => faceMusclePart(id)))
const move = /* wgsl */ `
struct Ring{ c:vec4f, a:vec4f, b:vec4f, t:vec4f }                // voice-forms.js, ringsOf
struct Body{ grid:vec4u, form:vec4f, look:vec4f, act:vec4f }     // first ring, rings, layer, kind. square, taper, closed, round. pale ends, strands, length. activation
@group(1) @binding(1) var<storage,read> rings:array<Ring>;
@group(1) @binding(2) var<storage,read> bodies:array<Body>;
@group(1) @binding(3) var<storage,read> grid:array<vec2f>;       // along + 2 x number of the body, round it
fn ringAt(b:Body,i:i32)->Ring{ let n=i32(b.grid.y); let k=select(clamp(i,0,n-1),(i+n)%n,b.form.z>.5); return rings[i32(b.grid.x)+k]; }
struct Form{ p:vec3f, way:vec3f, chest:f32, top:f32 }
/** The same rule as placeOn() of voice-forms.js. */
fn formAt(b:Body,u:f32,v:f32)->Form{
 let n=f32(b.grid.y); let f=select(u*(n-1.),u*n,b.form.z>.5); let i=min(floor(f),select(n-2.,n-1.,b.form.z>.5)); let t=f-i; let w=vec4f(-.5*t*t*t+t*t-.5*t,1.5*t*t*t-2.5*t*t+1.,-1.5*t*t*t+2.*t*t+.5*t,.5*t*t*t-.5*t*t);
 var q=Ring(vec4f(0.),vec4f(0.),vec4f(0.),vec4f(0.)); for(var k=0;k<4;k++){ let r=ringAt(b,i32(i)+k-1); q.c+=w[k]*r.c; q.a+=w[k]*r.a; q.b+=w[k]*r.b; q.t+=w[k]*r.t; }
 let c=cos(6.2831853*v); let s=sin(6.2831853*v); let Y=sign(s)*pow(abs(s)+1e-9,b.form.x); let X=sign(c)*pow(abs(c)+1e-9,b.form.x)*(1.-b.form.y*(1.-Y)*.5); let end=select(clamp(min(u,1.-u)/b.form.w,0.,1.),1.,b.form.z>.5); let R=sqrt(max(0.,1.-(1.-end)*(1.-end)));
 let up=select(Y*q.b.w,Y,Y>0.)+q.t.w*X*X-q.a.w*exp(-X*X/.0784)*max(Y,0.); let P=q.c.xyz+R*(q.a.xyz*X+q.b.xyz*up)+q.t.xyz*(1.-X*X);
 return Form(P,q.a.xyz*X/max(dot(q.a.xyz,q.a.xyz),1e-12)+q.b.xyz*Y/max(dot(q.b.xyz,q.b.xyz),1e-12),clamp(q.c.w,0.,1.),Y); }
fn standing(f:Form)->vec3f{ return headPoint(mix(f.p,chestPoint(f.p),f.chest)); }
`
const pictureWGSL_ = /* wgsl */ `
struct Part{ @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) n:vec3f, @location(2) across:vec3f, @location(3) uv:vec3f, @location(4) rest:vec3f, @location(5) @interpolate(flat) id:u32 }
@vertex fn partVertex(@builtin(vertex_index) k:u32)->Part{
 let g=grid[k]; let id=u32(g.x*.5); let u=g.x-2.*f32(id); let b=bodies[id]; if(clearOf(b.grid.z)<=0.){ return Part(vec4f(0.,0.,-1.,1.),vec3f(0.),vec3f(0.),vec3f(0.),vec3f(0.),vec3f(0.),id); }
 let f=formAt(b,u,g.y); let w=standing(f)-F.eye.xyz; let e=.3*b.form.w; let m=select(clamp(u,e,1.-e),u,b.form.z>.5); let h=.012; let lo=select(max(m-h,0.),m-h+select(0.,1.,m<h),b.form.z>.5); let hi=select(min(m+h,1.),m+h-select(0.,1.,m+h>=1.),b.form.z>.5);
 let du=formAt(b,hi,g.y).p-formAt(b,lo,g.y).p; let dv=formAt(b,m,g.y+.012).p-formAt(b,m,g.y-.012).p; var n=normalize(cross(du,dv)+vec3f(1e-14)); if(dot(n,f.way)<0.){ n=-n; }
 let end=select(clamp(min(u,1.-u)/b.form.w,0.,1.),1.,b.form.z>.5); n=normalize(mix(normalize(du+vec3f(1e-14))*select(-1.,1.,u>.5),n,smoothstep(0.,.75,end)));
 return Part(project(w),w,headWay(n),headWay(normalize(dv+vec3f(1e-14))),vec3f(u,g.y,f.top),f.p,id); }
fn hash1(x:f32)->f32{ return fract(sin(x*127.1)*43758.5453); }
@fragment fn partFragment(i:Part)->Painted{
 let fat=K[${N.fat}]; if(fat[0].x>=1.&&!(any(fat[2].xyz!=vec3f(0.))&&dot(fat[2].xyz,i.rest)>fat[2].w)){ discard; } // under whole fat, as the muscles of the body
 let b=bodies[i.id]; let kind=b.grid.w; let act=b.act.x; let v=normalize(-i.p); var n=normalize(i.n); let inner=dot(n,v)<0.; let u=i.uv.x; let speck=.95+.05*grain(i.rest*420.);
 // Strands from origin to insertion, as in the muscles of the face; they fade where a strand is less than two pixels wide.
 let x=2.*abs(fract(i.uv.y+.25)-.5)*b.look.z+.12*sin(u*9.+f32(i.id)); let wide=fwidth(x); let show=1.-smoothstep(.22,.6,wide); let a=hash1(floor(x)+f32(i.id)*7.); let wave=abs(fract(x)-.5)*2.; let fine=abs(fract(3.*x)-.5)*2.; let showFine=1.-smoothstep(.22,.6,3.*wide);
 let groove=mix(1.,.62+.38*smoothstep(0.,.55,1.-wave),show)*mix(1.,.86+.14*smoothstep(0.,.6,1.-fine),showFine);
 let pale=max(1.-smoothstep(b.look.x*.35,b.look.x+1e-4,u+(a-.5)*b.look.x*.5),smoothstep(1.-b.look.y-1e-4,1.-b.look.y*.35,u+(a-.5)*b.look.y*.5))*step(1e-3,b.look.x+b.look.y);
 let red=mix(vec3f(.54,.235,.19),vec3f(.74,.225,.165),act)*(1.+.42*act)*(1.+.10*(a-.5)*show); var tone=mix(red,vec3f(.70,.67,.58),pale*.85)*groove; let ribbed=normalize(n+normalize(i.across+vec3f(1e-9))*(fract(x)-.5)*.6*show);
 let wet=mix(vec3f(.66,.33,.30),vec3f(.74,.36,.32),act)*(.93+.12*grain(i.rest*1500.));
 if(kind==${KIND.muscle}u){ n=ribbed; }
 else if(kind==${KIND.tongue}u){ let skin=smoothstep(-.35,.1,i.uv.z); tone=mix(tone*vec3f(1.04,1.05,1.05),wet,skin); n=normalize(mix(ribbed,n,skin)); }
 else if(kind==${KIND.palate}u){ tone=mix(wet*vec3f(1.05,1.,1.),tone,.25); }
 else if(kind==${KIND.fold}u){ tone=mix(tone,vec3f(.86,.80,.70),smoothstep(-.75,.1,-cos(6.2831853*i.uv.y)*-1.)*.8); }
 else if(kind==${KIND.cartilage}u){ tone=vec3f(.56,.66,.69); }
 else if(kind==${KIND.bone}u){ tone=vec3f(.74,.70,.60); }
 else { let s=u*b.look.z; let ring=smoothstep(.16,.30,abs(fract(s)-.5)); tone=mix(vec3f(.60,.67,.68),vec3f(.55,.33,.29),ring); }
 if(inner){ n=-n; if(kind==${KIND.cartilage}u||kind==${KIND.windpipe}u){ tone=mix(tone,vec3f(.60,.36,.32),.6)*.8; } }
 tone*=speck; return give(standard(tone,n,v,select(.95,.6,kind==${KIND.tongue}u||kind==${KIND.palate}u),i.p+F.eye.xyz,i.pos.xy)+tone*.2*max(dot(n,v),0.),b.grid.z,i.p,n,i.rest,i.pos.xy); }
`
const shadowWGSL_ = /* wgsl */ `
@vertex fn castPart(@builtin(vertex_index) k:u32)->@builtin(position) vec4f{ let g=grid[k]; let id=u32(g.x*.5); let b=bodies[id]; if(b.act.y<=0.){ return vec4f(0.,0.,-1.,1.); } return shadowPoint(standing(formAt(b,g.x-2.*f32(id),g.y))); }
`
/** Text of the shaders, also for the check of shader texts. */
export const voiceWGSL = (light, out) => light + (/fn project\(/.test(light) ? '' : projectionWGSL) + out + grainWGSL + personWGSL + move + pictureWGSL_
export const voiceShadowWGSL = (light) => light + personWGSL + move + shadowWGSL_

/** host: { device, light, asset, make, samples }. person: person.js, its surface and face. */
export async function createVoiceMuscles({ device, light, asset, make, samples = 4 }, person) {
  const U = GPUBufferUsage, s = person.surface, face = person.face, frame = frameOf(face.person.hard), triangles = voiceTriangles()
  const grid = new Float32Array(2 * POINTS), info = new Float32Array(16 * COUNT), whole = new Uint32Array(info.buffer), rows = VOICE_BODIES.map((b) => layer(b.part).n)
  VOICE_BODIES.forEach((b, k) => { const o = 16 * k; whole.set([b.first, b.rings, rows[k], b.kind], o); info.set([b.square, b.taper, b.closed, b.round, b.ends[0], b.ends[1], b.kind === KIND.windpipe ? Math.round(b.nu / 4) : b.strands, 0, 0, 1], o + 4); for (let i = 0; i < b.nu; i++) for (let j = 0; j < b.nv; j++) grid.set([Math.min(alongOf(b, i), 0.999999) + 2 * k, j / b.nv], 2 * (b.grid + i * b.nv + j)) })
  const rings = new Float32Array(RING * RINGS()), ringBuffer = make('Ana · voice rings', rings.byteLength, U.STORAGE), bodyBuffer = make('Ana · voice bodies', info.byteLength, U.STORAGE), index = asset('Ana · voice triangles', triangles, U.INDEX)
  const buffers = [s.uniform, ringBuffer, bodyBuffer, asset('Ana · voice grid', grid, U.STORAGE)], layout = device.createBindGroupLayout({ entries: buffers.map((_, binding) => ({ binding, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: binding ? 'read-only-storage' : 'uniform' } })) }), group = device.createBindGroup({ layout, entries: buffers.map((buffer, binding) => ({ binding, resource: { buffer } })) })
  const module = async (label, code) => { const m = device.createShaderModule({ label, code }), e = (await m.getCompilationInfo()).messages.find((x) => x.type === 'error'); if (e) throw Error(label + ' ' + e.lineNum + ':' + e.linePos + ' ' + e.message); return m }
  let painted = null, dark = null, pose = null, time = 0, digastric = [0, 0], held = null
  const draw = (pass, pipe, first) => { pass.setPipeline(pipe); pass.setBindGroup(0, first); pass.setBindGroup(1, group); pass.setIndexBuffer(index, 'uint32'); pass.drawIndexed(triangles.length) }
  return {
    bodies: VOICE_BODIES, triangles: triangles.length / 3,
    get painted() { return !!painted }, get pose() { return pose },
    async paintWith({ wgsl, layout: table, targets }) {
      const [code, shade] = await Promise.all([module('Ana · voice', voiceWGSL(light.wgsl, wgsl)), module('Ana · shadow of the voice', voiceShadowWGSL(light.shadowWgsl))]);
      [painted, dark] = await Promise.all([
        device.createRenderPipelineAsync({ label: 'Ana · voice', layout: device.createPipelineLayout({ bindGroupLayouts: [light.layout, layout, table] }), vertex: { module: code, entryPoint: 'partVertex' }, fragment: { module: code, entryPoint: 'partFragment', targets }, multisample: { count: samples }, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'greater' } }),
        device.createRenderPipelineAsync({ label: 'Ana · shadow of the voice', layout: device.createPipelineLayout({ bindGroupLayouts: [light.shadowLayout, layout] }), vertex: { module: shade, entryPoint: 'castPart' }, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'less' } }),
      ])
    },
    /** For checks and pictures: stay in this pose; null: go with the voice. */
    hold(p) { held = p },
    /** voice: { at(s), hz } of a task that speaks (speak.js), or nothing. jaws: activation of the muscle that opens the jaw, left and right. on: how solid the layers are. */
    update(voice, jaws, on) {
      const now = performance.now() / 1000, dt = Math.min(0.1, now - time); time = now; pose = held ?? followPose(pose, voicePose(voice?.at ?? null, voice?.hz ?? 0), dt); digastric = jaws ?? digastric
      ringsOf({ ...pose, act: { ...pose.act, openers: (digastric[0] + digastric[1]) / 2 } }, frame, face.jaw, rings); device.queue.writeBuffer(ringBuffer, 0, rings)
      VOICE_BODIES.forEach((b, k) => { info[16 * k + 12] = FACES.has(b.part) ? digastric[+(b.side < 0)] : pose.act[b.part] ?? 0; info[16 * k + 13] = on?.[b.part] >= 0.5 ? 1 : 0 }); device.queue.writeBuffer(bodyBuffer, 0, info)
    },
    renderLayered(pass, table) { if (!painted) return; pass.setBindGroup(2, table); draw(pass, painted, light.bindGroup) },
    shadow(pass) { if (dark) draw(pass, dark, light.shadowBindGroup) },
  }
}
