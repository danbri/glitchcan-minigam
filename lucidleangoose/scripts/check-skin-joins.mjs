// Do hand, body skin and neck have the same skin where they meet? Runs the material (skin-material.js) on the CPU, in a WGSL interpreter: light, colour, roughness and relief at 60 places of each join.
// node scripts/check-skin-joins.mjs   No browser and no GPU. Needs wgsl_reflect: see wgsl-reflect.mjs. Lessons: skill faces, "Skin of the whole body".
import { skinMaterialWGSL } from '../src/engine/ana/skin-material.js'
import { WRISTWARD, overNeck } from '../src/engine/ana/body-joins.js'
import { wgslReflect } from './wgsl-reflect.mjs'

const { WgslExec, WgslParser } = await wgslReflect()
// light.js in small: enough to see a difference
const stub = `const PI=3.14159265; const CLOTH_EDGE=.02; struct Lights{ sunTo:vec4f, sunColour:vec4f, fillTo:vec4f, fillColour:vec4f, sky:vec4f, ground:vec4f }
const L=Lights(vec4f(.4,.7,.59,0.),vec4f(3.,2.8,2.5,0.),vec4f(-.5,.3,.8,0.),vec4f(.5,.55,.6,0.),vec4f(.5,.6,.7,0.),vec4f(.2,.18,.15,0.));
fn sat(x:f32)->f32{return clamp(x,0.,1.);} fn through()->f32{return 1.;} fn sunlitFrom(p:vec3f,n:vec3f,frag:vec2f,least:f32)->f32{return .8;}
fn skyAt(n:vec3f)->vec3f{ return mix(L.ground.rgb,L.sky.rgb,.5+.5*n.y); }
fn plain(a:vec3f,n:vec3f,v:vec3f,rough:f32,f0:f32,s:f32)->vec3f{ return a/PI*(L.sunColour.rgb*s*sat(dot(n,L.sunTo.xyz))+L.fillColour.rgb*sat(dot(n,L.fillTo.xyz))+skyAt(n)); }
`
const tail = (more, fn) => `
struct In{ rest:vec4f, n:vec4f }
@group(0) @binding(0) var<storage,read> I:array<In>;
@group(0) @binding(1) var<storage,read_write> O:array<vec4f>;
@compute @workgroup_size(1) fn main(@builtin(global_invocation_id) g:vec3u){ let i=I[g.x]; let r=i.rest.xyz; let n=i.n.xyz; let s=i.rest.w; let v=normalize(vec3f(1.,.1,.3)); let a=normalize(cross(n,vec3f(0.,1.,.01))); let b=cross(n,a);
 let by=Near(a*s,b*s,a*s*.001,b*s*.001,s); ${fn ? `let f=skinLight(r,n,v,vec3f(0.),vec2f(0.),${more},vec3f(1.),by); O[3u*g.x]=vec4f(f.c,f.fall);` : ''}
 let k=skinGround(r,min(s,8.)); O[3u*g.x+1u]=vec4f(k.tint,k.rough); O[3u*g.x+2u]=vec4f(skinRelief(r,s)*k.relief,k.relief); }`
function run(code, points) {
  const I = new Float32Array(points.flatMap(([r, n, s]) => [...r, s, ...n, 0])), O = new Float32Array(12 * points.length)
  const e = new WgslExec(new WgslParser().parse(code)); e.dispatchWorkgroups('main', points.length, { 0: { 0: I, 1: O } }); return O
}
const variant = (of, more) => stub + (skinMaterialWGSL({ tone: [0.55, 0.345, 0.255], of })) + tail(more, true)
let seed = 5, bad = 0; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296
const compare = (name, A, B, points) => {
  const a = run(A, points), b = run(B, points), worst = [0, 0, 0]; a.forEach((x, i) => { const k = Math.floor((i % 12) / 4), d = Math.abs(x - b[i]); worst[k] = Number.isFinite(d) ? Math.max(worst[k], d) : Infinity })
  const ok = Math.max(...worst) < 0.002; bad += !ok; console.log(name.padEnd(22), 'greatest difference: light', worst[0].toFixed(4), ' colour and roughness', worst[1].toFixed(4), ' relief', worst[2].toFixed(4), ok ? '' : 'BAD') }
const around = (a, b, y, x, z) => { const t = 6.2832 * rnd(); return [[x + a * Math.cos(t), y, z + b * Math.sin(t)], [Math.cos(t), 0, Math.sin(t)], 0.15 + rnd()] }
compare('forearm, at the line', variant('hand', 'vec4f(2.,1.,12.,.05)'), variant('body', 'vec4f(2.,1.,skinForm(r))'), Array.from({ length: 60 }, () => around(26, 26, WRISTWARD - 6 + 12 * rnd(), -18, 232)))
const form = '+neckStep(rest,rx,ry,px)*step(abs(rest.z),90.)', whole = variant('body', 'vec4f(2.,1.,skinForm(r))'); if (!whole.includes(form)) throw Error('The form of the neck has another name in skinLight') // skin.js adds it to the neck by the same function
compare('neck, at the line', variant('neck', 'vec4f(2.,1.,14.,.036)'), whole.replace(form, ''), Array.from({ length: 60 }, () => { const q = around(58, 55, 0, -8, 0); q[0][1] = 3 - 6 * rnd() - overNeck([q[0][0], 0, q[0][2]]); return q }))
console.log(bad ? 'FAIL' : 'all checks pass'); process.exitCode = bad ? 1 : 0
