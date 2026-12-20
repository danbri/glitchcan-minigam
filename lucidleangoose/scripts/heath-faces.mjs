import {cast} from './heath-presets.mjs'

// One atlas, twelve original portrait materials. Seed zero is the named
// person's head. Other seeds change surface, bone landmarks and hair only.
export function faceFor(subject,seed=0){
  const pool=cast.filter(s=>s.form===subject.form)
  const next=pool[(pool.indexOf(subject)+seed)%pool.length]
  return {id:next.id,code:cast.indexOf(next)+12*seed}
}

export async function portraitAtlas(device){
  const response=await fetch('./heath-faces.webp')
  if(!response.ok)throw Error('Could not load the portrait materials.')
  const bitmap=await createImageBitmap(await response.blob())
  const texture=device.createTexture({size:[bitmap.width,bitmap.height],format:'rgba8unorm-srgb',
    usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_DST})
  device.queue.copyExternalImageToTexture({source:bitmap},{texture},[bitmap.width,bitmap.height])
  bitmap.close()
  return texture.createView()
}

export const faceCode=/* wgsl */`
@group(1) @binding(4) var portraits:texture_2d<f32>;
fn variate(seed:f32)->vec4f{
  return fract(sin((seed+1.)*vec4f(17.23,12.51,6.93,4.87))*1003.)-.5;
}
// Rest-space deformations in metres. Keep ears, temples and neck seam
// continuous. Feature UVs are reconstructed from the unmorphed surface.
fn sculpt(p:vec3f)->vec3f{
  let z=abs(p.z);
  let a=variate(lens.face);
  let b=variate(lens.face+44.);
  let front=smoothstep(.011,.073,p.x)*smoothstep(1.468,1.518,p.y)*(1.-smoothstep(1.638,1.697,p.y));
  let eye=1.-smoothstep(.0,.041,abs(p.y-1.615));
  let nose=(1.-smoothstep(.0,.036,z))*(1.-smoothstep(.006,.05,abs(p.y-1.58)));
  let mouth=(1.-smoothstep(.026,.058,z))*(1.-smoothstep(.003,.037,abs(p.y-1.548)));
  let chin=1.-smoothstep(1.513,1.555,p.y);
  let cheek=smoothstep(.021,.067,z)*(1.-smoothstep(.006,.058,abs(p.y-1.574)));
  let orbit=eye*smoothstep(.0,.02,z)*(1.-smoothstep(.045,.073,z));
  return front*vec3f(.016*a.x*nose+.018*a.y*cheek+.012*a.z*chin+.009*b.z*orbit,
    .012*b.x*orbit+.009*b.y*mouth-.016*b.w*chin+.007*a.x*nose,
    p.z*(.29*a.w*mouth+.18*b.z*orbit+.23*b.y*chin+.24*b.x*nose));
}
// Calibrated centres, eye line and lip line in a 362 px cell. Lateral
// expansion wraps the cheek towards the ear before the source takes over.
const landmarks=array<vec4f,12>(
  vec4f(183,153,271,59),vec4f(186,139,267,57),vec4f(184,138,257,59),vec4f(186,142,258,59),
  vec4f(184,135,262,57),vec4f(185,141,266,57),vec4f(185,138,270,60),vec4f(185,131,261,63),
  vec4f(184,146,273,60),vec4f(183,139,268,58),vec4f(184,139,270,61),vec4f(186,139,269,60));
fn portrait(id:u32,p:vec3f)->vec3f{
  let f=lens.female;
  let mark=landmarks[id];
  let eye=mix(1.62,1.613,f);let lip=mix(1.55,1.542,f);
  let ty=(eye-p.y)/(eye-lip);
  let y=mix(mark.y,mark.z,ty);
  let x=mark.x-p.z*mark.w/.032*(1.+22.*p.z*p.z);
  let uv=vec2f(f32(id%4u),f32(id/4u))+clamp(vec2f(x,y)/362.,vec2f(.05),vec2f(.95));
  return textureSampleLevel(portraits,finish,uv/vec2f(4,3),0.).rgb;
}
fn complexion(base:vec3f,p:vec3f,layer:i32,uv:vec2f,skin:bool)->vec3f{
  let female=lens.female>.5;
  let id=u32(lens.face)%12u;
  let hair=select(layer==4,layer==0&&uv.x<.43&&uv.y>.71875&&p.y>1.39,female);
  if(hair){
    if(id<2u){return base;}
    let dye=array<vec3f,12>(
      vec3f(1),vec3f(1),vec3f(.86,.61,.48),vec3f(.89,.85,.88),
      vec3f(.48,.38,.35),vec3f(1.85,.9,.57),vec3f(.28,.30,.36),vec3f(.38,.30,.24),
      vec3f(.62,.46,.42),vec3f(2.2,1.43,.72),vec3f(1.23,1.13,1.05),vec3f(1.68,1.59,1.55))[id];
    let lift=array<f32,12>(1,1,.82,.59,1.2,.85,1.16,1.21,1.,.77,.59,.57)[id];
    let light=dot(base,vec3f(.23,.68,.09));
    return dye*pow(max(light,.0002),lift);
  }
  let native=select(layer==1||layer==2,layer==0,female);
  let extremity=p.y<.81&&abs(p.z)>.18;
  if(!skin&&(!native||(p.y<1.446&&!extremity))){return base;}
  let tint=array<vec3f,12>(
    vec3f(1.14,.96,.85),vec3f(1.07,.88,.79),vec3f(1.16,1.01,.93),vec3f(.66,.4,.31),
    vec3f(.81,.6,.47),vec3f(1.21,1.1,.99),vec3f(.39,.22,.16),vec3f(.53,.37,.28),
    vec3f(1.02,.84,.73),vec3f(1.28,1.16,1.12),vec3f(.52,.31,.22),vec3f(1.16,.95,.88))[id];
  let col=base*tint;
  if(!native||p.y<1.478||p.x<.015){return col;}
  let amount=smoothstep(.02,.079,p.x)*smoothstep(1.478,1.51,p.y)*
    (1.-smoothstep(.058,.078,abs(p.z)))*(1.-smoothstep(1.637,1.673,p.y));
  var tex=portrait(id,p);
  if(lens.face>=12.){
    let paired=array<u32,12>(5,9,11,10,7,8,3,4,0,1,6,2)[id];
    tex=mix(tex,portrait(paired,p),.19+.32*variate(lens.face+76.).x);
  }
  return mix(col,tex,amount);
}
`
