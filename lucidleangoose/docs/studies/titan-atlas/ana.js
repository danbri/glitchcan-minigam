// Heath's real fitted scan and costume, in the same metres as the Titan fields.
import { ana } from '../../../scripts/heath-presets.mjs'
import { dressSource } from '../../../scripts/heath-wardrobe.mjs'
import { humanTextures, proportionsCode, grainCode } from '../../../scripts/heath-human.mjs'
import { portraitCode } from '../../../scripts/heath-faces.mjs'
import { shellId } from '../../../scripts/heath-cut.mjs'
import { soleDrop } from '../../../src/engine/characters/reflex-balance.js'
import { frameWGSL } from '../../../src/engine/planet-field.js'
import { projectionWGSL } from '../../../src/engine/planet-light.js'

export const mark = [-0.89, soleDrop, 2.82]
export function costume(data) {
  return dressSource(data, ana.form, ana.look, ana.id)
}
const shape = [0, 4, 8].map((i) => 'vec4f(' + ana.shape.slice(i, i + 4).join(',') + ')').join(',')
// Both scenes consume the same fitted scan, portrait, suit shadow and pose
// buffers. Only the encounter supplies a moth. The orchard supplies joint
// state and gaze from the reach controller, in the same right-handed frame.
const code = (picking, handStart) =>
  frameWGSL +
  projectionWGSL +
  `
struct Fit {female:f32,face:f32,lengths:vec4f,build:vec4f,features:vec4f}
const lens=Fit(1.,${ana.face},${shape});
const anchor=vec3f(${picking ? [0,soleDrop,0] : mark});
const heading=${picking ? '0.' : '-.32'};
struct Thread {xy:u32,zl:u32,n:u32,uv:u32,weights:u32,extra:u32}
struct Posed {pos:vec4f,n:vec4f}
struct Record {values:array<vec4f,4>,gap:atomic<u32>,ray:atomic<u32>,blocked:atomic<u32>}
struct Sweep {old:atomic<i32>,along:atomic<i32>}
@group(0) @binding(1) var<storage,read> cut:array<Thread>;
@group(0) @binding(2) var<storage,read_write> pose:array<Posed>;
@group(0) @binding(3) var<storage,read> model:array<Posed>;
@group(0) @binding(4) var<storage,read> indices:array<u32>;
@group(0) @binding(5) var<storage,read_write> result:Record;
@group(0) @binding(6) var fabrics:texture_2d_array<f32>;
@group(0) @binding(7) var finish:sampler;
@group(0) @binding(8) var<uniform> moth:vec4f;
@group(0) @binding(9) var<storage,read_write> sweep:Sweep;
@group(0) @binding(10) var occlusion:texture_depth_2d;
@group(0) @binding(11) var compare:sampler_comparison;
${picking?'@group(0) @binding(12) var<storage,read> hands:array<Posed>;':''}
fn rest(v:Thread)->vec3f{
 return .0001*vec3f(vec3i(bitcast<i32>(v.xy<<16u)>>16u,bitcast<i32>(v.xy)>>16u,bitcast<i32>(v.zl<<16u)>>16u));
}
fn layerOf(v:Thread)->i32{return abs(bitcast<i32>(v.zl)>>16u)-2;}
fn turn(a:f32,v:vec2f)->vec2f{return cos(a)*v+sin(a)*vec2f(-v.y,v.x);}
fn yaw(v:vec3f,a:f32)->vec3f{return vec3f(turn(a,v.xz),v.y).xzy;}
fn pitch(v:vec3f,a:f32)->vec3f{return vec3f(turn(a,v.xy),v.z);}
fn watch()->vec2f{
 let d=yaw(moth.xyz-anchor-vec3f(.08,1.55,0),-heading);
 return vec2f(atan2(d.z,d.x),atan2(d.y,length(d.xz)));
}
fn looking()->vec3f{return vec3f(watch()*vec2f(.31,.36),0.);}
${proportionsCode}
${grainCode}
${portraitCode('F.eye.w', '0.', 'true')}

// One small performance for this encounter. The glove rises when the
// lamp moth dips beside Squibb. Both views and the query read this pose.
@compute @workgroup_size(64) fn dress(@builtin(global_invocation_id) id:vec3u){
 if(id.x>=arrayLength(&cut)){return;}
 let v=cut[id.x];let p=rest(v);
 let weights=unpack4x8unorm(v.weights);
 let extra=unpack4x8unorm(v.extra);
 let norm=unpack4x8snorm(v.n);
 let arms=weights.w+extra.x;
 let legs=dot(weights.xyz,vec3f(1.));
 let side=sign(p.z);
 let piece=i32(round(127.*norm.w));
 let hard=piece==${shellId};
 let t=F.eye.w;
 let look=watch();
 var q=proportions(p,arms,legs,hard,extra.y>.5);
 var n=norm.xyz;
${picking?'':' if(p.y>1.46 && layerOf(v)<16){q+=sculpt(p,min(1.,abs(look.x)));}'}

${picking ? `
 let shoulder=vec3f(-.021,1.297,side*.23);
 let elbow=shoulder-vec3f(0.,.2785,0.);
 let upper=select(-.12+.045*sin(t*1.9),F.previous.x,side>0.);
 let lower=select(.29+.045*cos(t*1.9),F.previous.y,side>0.);
 let bearing=select(-.15,F.previous.z,side>0.);
 // Both articulated hands are in the fitted rest frame. The weights at
 // the cuff blend to the original arm before applying either elbow turn.
 if(id.x>=${handStart}u){
   let h=hands[id.x-${handStart}u];
   q=mix(q,h.pos.xyz,h.pos.w);
   n=mix(n,h.n.xyz,h.pos.w);
 }
 let arm=mix(q,elbow+pitch(q-elbow,lower),extra.x);
 q=mix(q,shoulder+yaw(pitch(arm-shoulder,upper),bearing),arms);
 n=mix(n,yaw(pitch(n,upper+lower*extra.x),bearing),arms);
` : `
 let shoulder=vec3f(-.009,1.346+lens.lengths.x*.001,side*.221);
 let elbow=shoulder+vec3f(-.012,-.291*lens.lengths.y,0.);
 let lift=1.-smoothstep(1.86,2.43,moth.y);
 let upper=select(-.17+.024*sin(t*1.51),.13+.44*lift,side>0.);
 let lower=select(.235,.92+.32*lift,side>0.);
 let arm=mix(q,elbow+pitch(q-elbow,lower),extra.x);
 q=mix(q,shoulder+pitch(arm-shoulder,upper),arms);
 n=mix(n,pitch(n,upper+lower*extra.x),arms);
`}

${picking?`
 // F.pole carries the same head transform used for the new face. Keep
 // the curls fixed to the skull, with the collar on the breathing trunk.
 let hair=(piece==2 || (layerOf(v)==0 && p.y>1.35));
 if(hair){
   let neck=vec3f(0.,F.pole.w-anchor.y,0.);
   q=neck+yaw(pitch(q-neck,F.pole.x),F.pole.y);
   n=yaw(pitch(n,F.pole.x),F.pole.y);
 }
 let chest=smoothstep(.84,1.31,p.y)*(1.-legs)*(1.-arms);
 q.y+=F.pole.z*chest;
`:`
 // Ease the wool cowl over her flight harness. The folds stay with
 // the chest while her jaw and goggles follow her head.
 let scarf=piece==1 && (layerOf(v)-16)/256==9;
 if(scarf){
   let hem=1.-smoothstep(1.35,1.47,p.y);
   q+=vec3f(.022*hem,.006,.09*p.z*hem);
 }
 let neck=vec3f(0.,1.442+lens.lengths.x*.001,0.);
 let nod=select(smoothstep(1.406,1.505,p.y)*(1.-arms),0.,scarf);
 let breath=sin(t*1.59+.3);
 let tilt=nod*(.69*look.y-.033+.018*breath);
 let swivel=nod*(.73*look.x+.038);
 q=neck+yaw(pitch(q-neck,tilt),swivel);
 n=yaw(pitch(n,tilt),swivel);
 let chest=smoothstep(.84,1.31,p.y)*(1.-legs)+arms*(1.-smoothstep(.84,1.31,p.y));
 let twist=chest*(-.038+.025*sin(t*.86));
 q=yaw(q,twist)+chest*vec3f(.012+.002*breath,.0035*breath,.012);
 n=yaw(n,twist);
`}
 // Staggered feet. Keep both tread planes intact.
 q+=legs*(1.-smoothstep(.08,.88,p.y))*side*vec3f(.078,0.,.044);
 pose[id.x]=Posed(vec4f(anchor+yaw(q,heading),1.),vec4f(yaw(n,heading),0.));
}
// Project the posed costume along the key light into a 2.2 m square.
fn lightSpace(p:vec3f)->vec4f{
 let key=normalize(vec3f(.79,.54,-.62));
 let right=normalize(cross(vec3f(0.,1.,0.),key));
 let d=p-anchor-vec3f(0.,.83,0.);
 return vec4f(dot(right,d)/1.1,dot(cross(key,right),d)/1.1,.5-dot(key,d)*.4,1.);
}
@vertex fn suitDepth(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
 return lightSpace(model[i].pos.xyz);
}
fn visibility(p:vec3f,n:vec3f)->f32{
 let q=lightSpace(p+n*.0012);
 let uv=.5+q.xy*vec2f(.5,-.5);
 var value=0.;
 for(var i=-1;i<=1;i++){
   for(var j=-1;j<=1;j++){
     value+=textureSampleCompareLevel(occlusion,compare,uv+vec2f(f32(i),f32(j))*.0015,q.z-.0005);
   }
 }
 return value/9.;
}
struct Fabric {
 @builtin(position) pos:vec4f,@location(0) world:vec3f,@location(1) normal:vec3f,
 @location(2) uv:vec2f,@location(3) @interpolate(flat) layer:i32,@location(4) point:vec3f
}
@vertex fn dressed(@builtin(vertex_index) i:u32)->Fabric {
 let v=cut[i];let q=model[i];let p=q.pos.xyz;
 return Fabric(project(p-F.eye.xyz),p,q.n.xyz,unpack2x16float(v.uv),layerOf(v),rest(v));
}
@fragment fn lantern(f:Fabric)->@location(0) vec4f {
 let eye=normalize(F.eye.xyz-f.world);
 let face=cross(dpdy(f.world),dpdx(f.world));
 let surface=face*inverseSqrt(max(dot(face,face),1e-18));
 var n=normalize(f.normal);
 let mat=(f.layer-16)/256;
 let p=f.point;
 let detail=1.-smoothstep(.001,.006,length(fwidth(p)));
 let texel=textureSample(fabrics,finish,f.uv,0).rgb;
 var color=select(vec3f(.024,.036,.075),texel,f.layer>=0);
 if(f.layer>=16){
   n=normalize(n+select(-.32,.32,dot(n,surface)>=0.)*surface);
   if(dot(n,eye)<0.){n=-n;}
   let encoded=vec3f((f.uv-1.)*256.,f32((f.layer-16)%256))/255.;
   color=pow(max(encoded,vec3f(0)),vec3f(2.2));
   color*=1.+(flecks(floor(p*620.))-.5)*.19*detail;
 }
 color=complexion(color,p,f.layer,f.uv,mat==6);
 let key=normalize(${picking?'vec3f(.79,.54,-.62)':'moth.xyz-f.world'});
 let rim=normalize(vec3f(-.54,.56,.72));
 let fill=normalize(vec3f(.43,.37,.76));
 let edge=pow(1.-sat(dot(n,eye)),3.);
 let sun=visibility(f.world,n);
 let light=vec3f(1.29,.71,.31)*sat(.08+dot(n,key))*(.09+.91*sun);
 let sky=vec3f(.12,.15,.25)*(.78+.51*n.y)+vec3f(.22,.30,.46)*sat(dot(n,fill));
 let orange=vec3f(1.84,.49,.16)*sat(dot(n,rim));
 let glass=mat==7||(mat==5 && p.y>1.65 && p.x>.12);
 let polished=mat==2||glass;
 let gloss=select(select(.02,.068,mat==5),.89,polished);
 let glint=pow(sat(dot(n,normalize(key+eye))),select(29.,70.,polished))*gloss;
 let gold=vec3f(1.,.63,.28);
 let reflection=reflect(-eye,n);
 if(glass){
   // Brass frame around dark convex sky glass. A broad cool strip
   // and amber windows travel across each lens as the head turns.
   let skyLine=smoothstep(-.3,.75,reflection.y);
   color+=skyLine*vec3f(.018,.12,.21);
   let band=exp(-190.*pow(abs(reflection.y-.45),2.));
   let row=smoothstep(.36,.64,cos(47.*reflection.z+f.world.z*33.));
   color+=band*row*vec3f(.94,.39,.085);
 }
 if(mat==9 && p.y<1.5){
    let fold=sin(185.*p.y+41.*p.x+23.*p.z+sin(29.*p.z));
    color*=vec3f(.48,.72,.88)*(.9+.12*fold);
 }
 let lamp=select(0.,pow(sat(dot(reflection,fill)),43.),polished);
 let ambient=mix(.24,1.,smoothstep(0.,.165,f.world.y));
 let shade=ambient*(color*(light+sky+orange)+gold*glint*sun+vec3f(1.,.43,.18)*lamp+
   edge*(orange*.24+sky*.13));
${picking?`
 let leaf=.91+.09*sin(6.*f.world.y+4.*sin(10.*f.world.x+6.*f.world.z));
 // Subtle sheen and strands across the larger scanned locks. Travel
 // along the head in rest space so they never slide when Ana turns.
 let hair=(f.layer==0 && p.y>1.35) || (mat==9 && p.y>1.44);
 if(hair){
   let part=smoothstep(.045,.10,p.x);
   let comb=mix(p.x+.007*sin(p.y*53.+p.z*26.),p.z+.006*sin(43.*p.y+19.*p.x),part);
   let striation=.52*sin(1110.*comb)+.31*sin(2651.*comb)+.17*sin(4782.*comb);
   color*=vec3f(1.25,1.10,1.04)*(1.+.26*striation*detail);
   let spec=pow(sat(dot(n,normalize(eye+vec3f(.14,.97,.53)))),11.);
   color+=vec3f(.028,.021,.017)*spec*(.8+.31*striation);
 }
 let daylight=leaf*(color*(vec3f(.49,.54,.59)+.24*n.y+sun*sat(dot(n,key))*vec3f(1.31,.96,.46)+
  .35*sat(dot(n,fill))+vec3f(.49,.31,.15)*sat(dot(n,rim)))+gold*glint*sun);
 return vec4f(pow(max(vec3f(0.),daylight*ambient),vec3f(.4545)),1.);
`:'return vec4f(pow(max(vec3f(0.),shade),vec3f(.4545)),1.);'}
}
`

// Exact-arithmetic identity and hit inequalities in lean/Planet.lean.
// This open garment mesh has no inside sign. Query both sides, with a
// small f32 parallel tolerance. Collinear triangles still have edges.
const probe = `
fn edge2(v:vec3f,e:vec3f)->f32{
 let d=v-e*sat(dot(v,e)/max(dot(e,e),1.e-24));
 return dot(d,d);
}
fn gap(p:vec3f,a:vec3f,b:vec3f,c:vec3f)->f32{
 let ab=b-a;let bc=c-b;let ca=a-c;let normal=cross(ab,-ca);
 let x=p-a;let y=p-b;let z=p-c;
 let nn=dot(normal,normal);
 if(nn>1.e-22 && dot(cross(ab,x),normal)>=0. && dot(cross(bc,y),normal)>=0. && dot(cross(ca,z),normal)>=0.){
   return abs(dot(normal,x))*inverseSqrt(nn);
 }
 return sqrt(min(edge2(x,ab),min(edge2(y,bc),edge2(z,ca))));
}
@compute @workgroup_size(64) fn query(@builtin(global_invocation_id) id:vec3u){
 let i=3u*id.x;
 if(i>=arrayLength(&indices)){return;}
 let eye=F.eye.xyz;let dir=F.fw.xyz;let old=F.previous.xyz;
 let travel=length(old-eye);
 let centre=anchor+vec3f(0.,.84,0.)-eye;
 // Skip even the triangle loads for distant, off-axis views.
 let closest=centre-dir*max(0.,dot(centre,dir));
 if(dot(closest,closest)>1.44 && length(centre)>max(4.2,travel+1.3)){return;}
 let a=model[indices[i]].pos.xyz;
 let b=model[indices[i+1u]].pos.xyz;
 let c=model[indices[i+2u]].pos.xyz;
 let box=length(max(max(min(a,min(b,c))-eye,eye-max(a,max(b,c))),vec3f(0)));
 if(box<3.){
   let d=gap(eye,a,b,c);
   atomicMin(&result.gap,(u32((20.+d)*10000.)<<4u)|7u);
 }
 if(travel>0. && box<travel+.06){
   atomicMin(&sweep.old,i32(gap(old,a,b,c)*1e6));
   var best=.055;
   for(var j=1;j<=8;j++){
     best=min(best,gap(mix(old,eye,f32(j)*.125),a,b,c));
   }
   atomicMin(&sweep.along,i32(best*1e6));
 }
 let ab=b-a;let ac=c-a;let h=cross(dir,ac);
 let den=dot(ab,h);
 if(abs(den)<=1.e-11){return;}
 let q=cross(eye-a,ab);
 let u=dot(eye-a,h)*sign(den);
 let v=dot(dir,q)*sign(den);
 let t=dot(ac,q)*sign(den);
 if(u>=0. && v>=0. && u+v<=abs(den) && t>0.){
    atomicMin(&result.ray,(u32(min(t/abs(den),20000.)*1000.)<<4u)|7u);
 }
}
`

export async function flightSuit({ device, hdr, asset, make, bind, frames, flame, measurement, sweep, url, picking=null }) {
  const response = await fetch(url ?? '../picture-house/heath-human-F.bin')
  if (!response.ok) throw Error('Could not load Ana’s Heath scan (' + response.status + ').')
  const data = await response.arrayBuffer()
  const { atlas } = await humanTextures(device, data)
  const suit = picking ? picking(dressSource(data, ana.form, 'denim', ana.id)) : costume(data)
  const { bytes, indices } = suit
  const U = GPUBufferUsage
  const hands = picking && asset('Ana · weighted palms and fingers', suit.pose(0), U.STORAGE)
  let grip = 0
  const source = asset('Ana · tailored rest mesh', bytes, U.STORAGE)
  const index = asset('Ana · triangles', indices, U.INDEX | U.STORAGE)
  const count = bytes.length / 24
  const dressed = make('Ana · posed vertices', count * 32, U.STORAGE)
  const module = device.createShaderModule({ code: code(picking, suit.start) + probe, label: 'Orchid Walk · Ana' })
  const errors = (await module.getCompilationInfo()).messages.filter((x) => x.type === 'error')
  if (errors.length) throw Error('Ana ' + errors[0].lineNum + ' ' + errors[0].message)
  const compute = (entryPoint) =>
    device.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint } })
  const [pose, check, shadow, draw] = await Promise.all([
    compute('dress'),
    compute('query'),
    device.createRenderPipelineAsync({
      layout: 'auto',
      vertex: { module, entryPoint: 'suitDepth' },
      depthStencil: {
        format: 'depth32float',
        depthWriteEnabled: true,
        depthCompare: 'less',
        depthBias: 1,
        depthBiasSlopeScale: 1.25,
      },
    }),
    device.createRenderPipelineAsync({
      layout: 'auto',
      vertex: { module, entryPoint: 'dressed' },
      fragment: { module, entryPoint: 'lantern', targets: [{ format: hdr }] },
      depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'greater' },
    }),
  ])
  const sampler = device.createSampler({
    minFilter: 'linear',
    magFilter: 'linear',
    mipmapFilter: 'linear',
    addressModeU: 'repeat',
    addressModeV: 'repeat',
  })
  const fabric = atlas.createView({ dimension: '2d-array' })
  const fit = bind(pose, [frames[0], source, dressed, null, null, null, null, null, flame, null, null, null, hands])
  const range = bind(check, [frames[0], null, null, dressed, index, measurement, null, null, null, sweep])
  const shade = bind(shadow, [null, null, null, dressed])
  const depth = device
    .createTexture({
      size: [1024, 1024],
      format: 'depth32float',
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT,
    })
    .createView()
  const compare = device.createSampler({ minFilter: 'linear', magFilter: 'linear', compare: 'less-equal' })
  const views = frames.map((view) =>
    bind(draw, [view, source, null, dressed, null, null, fabric, sampler, flame, null, depth, compare]),
  )
  return {
    triangles: indices.length / 3,
    shadow: depth,
    grasp(value) {
      if (hands && value !== grip) {
        grip = value
        device.queue.writeBuffer(hands, 0, suit.pose(grip))
      }
    },
    pose(pass) {
      pass.setPipeline(pose)
      pass.setBindGroup(0, fit)
      pass.dispatchWorkgroups(Math.ceil(count / 64))
    },
    sense(pass) {
      this.pose(pass)
      pass.setPipeline(check)
      pass.setBindGroup(0, range)
      pass.dispatchWorkgroups(Math.ceil(indices.length / 192))
    },
    light(cmd, extra) {
      const pass = cmd.beginRenderPass({
        colorAttachments: [],
        depthStencilAttachment: {
          view: depth,
          depthLoadOp: 'clear',
          depthStoreOp: 'store',
          depthClearValue: 1,
        },
      })
      pass.setPipeline(shadow)
      pass.setBindGroup(0, shade)
      pass.setIndexBuffer(index, 'uint32')
      pass.drawIndexed(indices.length)
      extra?.(pass)
      pass.end()
    },
    render(pass, i) {
      pass.setPipeline(draw)
      pass.setBindGroup(0, views[i])
      pass.setIndexBuffer(index, 'uint32')
      pass.drawIndexed(indices.length)
    },
  }
}
