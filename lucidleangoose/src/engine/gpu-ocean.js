import { isHdrFormat, sceneOutputWGSL } from './scene-output.js'
import { Color, Matrix4, Vector3 } from 'three'
import { age, clock } from '../worlds/breach.js'
import { DEPTH_FORMAT, FAR_Z, depthCompare } from './depth.js'

// Shared periodic value noise. Match nature.js down to the seed, texture
// centres and interpolation so that landmarks in the sky stay in place.
const noise = /* wgsl */ `
@group(0) @binding(1) var noiseMap: texture_2d<f32>;
@group(0) @binding(2) var repeatSampler: sampler;
fn noise(p: vec2f) -> f32 {
  let z = fract(p);
  let uv = (floor(p) + z*z*(vec2f(3.)-2.*z) + vec2f(.5)) / 256.;
  return textureSampleLevel(noiseMap, repeatSampler, uv, 0.).r;
}
`

// Expensive cloud scattering and the planet are static. Bake once in
// linear light for reuse by both cameras and the water.
const atmosphere = /* wgsl */ `
${noise}
struct Weather {
  sunCloud: vec4f, planet: vec4f, zenithStars: vec4f,
  middle: vec4f, horizon: vec4f, halo: vec4f,
  // the planet's ring normal (xyz) and the sun on it (as seen from here; preset.planetAxis, planetLight), and up to
  // two glowing moons (direction, angular radius; w 0 none) with their colours (preset.moons)
  ringAxis: vec4f, planetLight: vec4f,
  moonA: vec4f, moonB: vec4f, moonColA: vec4f, moonColB: vec4f,
}
@group(0) @binding(0) var<uniform> sky: Weather;
@group(0) @binding(3) var result: texture_storage_2d_array<rgba16float,write>;

fn fbm(p: vec2f) -> f32 {
  var uv = p;
  var n = 0.;
  var w = .52;
  for (var i = 0; i < 7; i++) {
    n += w * noise(uv);
    uv = mat2x2f(1.6,1.2,-1.2,1.6) * uv + vec2f(14.7);
    w *= .49;
  }
  return n;
}

fn saturn(rd: vec3f, bg: vec3f) -> vec3f {
  let center = normalize(sky.planet.xyz);
  let radius = sky.planet.w;
  let axis = normalize(sky.ringAxis.xyz);
  let light = normalize(sky.planetLight.xyz);
  let b = dot(rd,center);
  let d = length(b*rd-center);
  var hit = 5.;
  var c = bg;
  let h = smoothstep(-.04,.45,rd.y);
  if (b > 0. && d < radius) {
    hit = b - sqrt(max(0., radius*radius - d*d));
    let n = (rd*hit-center)/radius;
    let u = dot(n,axis) + .008*fbm(n.xy*10.);
    let bands = .47+.26*noise(vec2f(u*23.,1.))+.15*noise(vec2f(u*130.,4.))
                    +.11*cos(28.*u)+.06*noise(vec2f(900.*u,3.));
    let l = smoothstep(-.27,1.,dot(n,light));
    let rim = pow(1.-saturate(dot(n,-rd)),3.);
    let tint = mix(vec3f(.825,.44,.265),vec3f(1.4,1.18,.85),bands);
    let surface = vec3f(.072,.112,.199)*bands+tint*(pow(l,.6)*.84+.32*rim*(.25+l));
    c = mix(bg,surface,(.47+.44*h)*smoothstep(0.,.003,radius-d));
  }
  if (abs(dot(center,axis)) < .03) {
    // Seen from inside the ring plane (Titan orbits in it): the rings are a line through the disc, a texel or two
    // wide, and their shadow a dark band across the globe on the side away from the sun (Drift City's skyExtras)
    let tc = dot(center,rd);
    let pc = rd*tc-center;
    let yoff = dot(pc,axis);
    let rr = length(pc-axis*yoff)/radius;
    let wy = abs(yoff)/(tc*2./f32(textureDimensions(result).x));
    var tau = 0.;
    if (rr>1.239 && rr<2.27) { tau = select(select(.55,1.8,rr<1.951),.08,rr<1.527); if (rr>1.951 && rr<2.025) { tau = .08; } }
    if (hit<5.) {
      let n = (rd*hit-center)/radius;
      c *= 1.-.6*(1.-smoothstep(.03,.09,abs(dot(n,axis)+sign(dot(light,axis))*.28)));
    }
    // over the disc only the near half of the line (its points nearer than the planet's centre)
    if (hit>=5. || dot(pc,center)<0.) {
      c = mix(c,vec3f(.9,.82,.66)*(.35+.65*smoothstep(-.2,.3,sky.sunCloud.y+.3)),(1.-exp(-tau*3.))*(1.-smoothstep(0.,1.5,wy))*.8);
    }
    return c;
  }
  let denom = dot(rd,axis);
  if (abs(denom) < 1e-6) { return c; }
  let t = dot(center,axis)/denom;
  if (t>0. && t<hit) {
    let q = (rd*t-center)/radius;
    let f = length(q);
    if (f>1.21 && f<2.35) {
      let shade = select(1.,smoothstep(.985,1.01,length(cross(q,light))),dot(q,light)<0.);
      var a = smoothstep(1.21,1.59,f)*(.48+.34*noise(vec2f(28.*f,5.))+.15*sin(167.*f));
      a *= 1.-.93*smoothstep(1.88,1.93,f)*(1.-smoothstep(1.97,2.01,f));
      a *= 1.-.5*smoothstep(2.,2.05,f);
      a += .4*(1.-smoothstep(.002,.008,abs(f-2.29)));
      c = mix(c,mix(vec3f(.19,.16,.26),vec3f(1.,.815,.64),shade),
              a*(.52+.48*h)*smoothstep(0.,.045,2.35-f));
    }
  }
  return c;
}

fn skyColor(r: vec3f) -> vec3f {
  let y = max(0.,r.y);
  let d = length(r-sky.sunCloud.xyz);
  let halo = sky.halo.xyz;
  var base = mix(sky.horizon.xyz,sky.middle.xyz,1.-exp(-y*5.));
  base = mix(base,sky.zenithStars.xyz,1.-exp(-y*y*5.8));
  if (sky.middle.w > .5) {
    // A break in the storm over Bank Street. Bake this once into the
    // same cube the glass and river sample. No sky work per bird.
    if(sky.horizon.w>.5) {
      let p=r.xz/(.21+max(-.09,r.y));
      let a=fbm(p*1.94+vec2f(2.8,1.1));
      let veil=fbm(p*vec2f(3.2,5.5)+a*1.42);
      let smoke=smoothstep(.34,.7,.54*a+.46*veil);
      let dist=length(r-normalize(sky.planet.xyz));
      let haloLight=exp(-3.8*dist);
      let west=pow(saturate(dot(r,normalize(vec3f(-.92,.01,-.43)))),4.);
      let sunset=vec3f(.69,.33,.19)*exp(-y*5.)*west;
      let clouds=mix(vec3f(.048,.082,.163),base,.39+.25*veil);
      var skyLight=mix(base,clouds,smoke*.73)+sunset*(1.-.77*smoke);
      skyLight+=vec3f(.67,.84,1.)*(.82*haloLight+.34*exp(-20.*dist))*(1.-.88*smoke);
      let craters=fbm((r.xy+r.zz*.31)*82.+vec2f(5.95));
      let moon=(1.-smoothstep(.045,.049,dist));
      skyLight=mix(skyLight,vec3f(1.,.98,.88)*(.9+.36*craters),moon*(1.-.55*smoke));
      skyLight+=.09*(veil-.46);
      skyLight=mix(vec3f(.19,.22,.29),skyLight,smoothstep(-.085,.035,r.y));
      return pow(max(vec3f(.015),skyLight),vec3f(2.2));
    }
    // Low cloud catches the glow of the district above the Thames.
    // Use a broad, quiet overcast, with the same exposure on glass and sky.
    if(sky.sunCloud.y<0.){
      let p=r.xz/(.23+y);
      let gauze=fbm(p*1.3+vec2f(4.1,1.6));
      let veil=fbm(p*vec2f(3.,5.4)+gauze*1.65);
      let glow=pow(max(.0,dot(r,normalize(vec3f(.48,.13,-.84)))),8.);
      let haze=base+vec3f(.037,.033,.029)*glow+.046*(gauze-.48)+.025*(veil-.5);
      return pow(max(vec3f(.024),haze),vec3f(2.2));
    }
    // London. A low bank of water vapour, scattered cumulus over it
    // and a stretched high cirrus layer. All three share the sky cube
    // with river reflections and every glazed facade.
    let uv=r.xz/(y+.12);
    let overhead=sky.sunCloud.xyz;
    let thin=fbm(uv*vec2f(1.24,5.7)+vec2f(7.2,-2.1));
    let a=fbm(uv*1.7+vec2f(thin*.7));
    let b=fbm(uv*vec2f(4.,6.)+a*2.3);
    let cloud=.82*a+.18*b;
    let cover=smoothstep(.514,.606,cloud)*smoothstep(.005,.155,y)*sky.sunCloud.w;
    let towardSun=fbm((uv+.11*overhead.xz)*1.7+vec2f(thin*.7));
    let light=smoothstep(-.07,.14,a-towardSun+.06);
    let rim=1.-smoothstep(.525,.632,cloud);
    let glow=exp(-d*3.7);
    var c=mix(base,vec3f(.925,.935,.983),smoothstep(.47,.78,thin)*.39*smoothstep(.005,.15,y));
    let grey=mix(vec3f(.658,.732,.788),vec3f(1.02,1.00,.992),.83*light+.17*rim);
    c=mix(c,grey+vec3f(.15,.12,.08)*glow,cover);
    c+=vec3f(.35,.247,.134)*glow;
    c+=vec3f(1.,.885,.66)*(1.-.85*cover)*(.4*exp(-16.*d)+1.7*exp(-115.*d));
    c+=vec3f(1.7)*(1.-smoothstep(.0046,.0067,d));
    return pow(c,vec3f(2.2));
  }
  var c = base;
  if (y>.17 && sky.zenithStars.w>0.) {
    let s = r.xz/(1.0001+r.y)*1200.;
    let spark = textureSampleLevel(noiseMap,repeatSampler,(floor(s)+vec2f(.5))/256.,0.).r;
    c += vec3f(sky.zenithStars.w*smoothstep(.17,.61,y)*step(.997,spark)
            *max(0.,1.-length(fract(s)-vec2f(.5))*2.)*(.5+.5*noise(s*.03)));
  }
  if (sky.planet.w>0.) { c = saturn(r,c); }
  if (y>0. && sky.sunCloud.w>0.) {
    let uv = r.xz/(.09+y);
    let a = fbm(uv*1.8+vec2f(fbm(uv*1.2)*1.4));
    let b = fbm(uv*vec2f(2.3,8.)+vec2f(a*3.));
    let clouds = smoothstep(.41,.73,.7*a+.3*b)*sky.sunCloud.w;
    let grey = mix(vec3f(.36,.299,.395),vec3f(.07,.13,.23),smoothstep(0.,.45,y));
    let edge = mix(halo,base*1.3,smoothstep(.09,.43,y));
    c = mix(c,mix(edge,grey,smoothstep(.46,.77,a)),clouds*.84*smoothstep(.0,.11,y));
  }
  c += halo*exp(-d*4.9)*vec3f(.68,.38,.195);
  c += halo*exp(-d*12.)*vec3f(.74,.47,.23);
  c += vec3f(.78,.71,.62)*exp(-34.*d);
  c += vec3f(1.8,1.9,1.75)*(1.-smoothstep(.016,.019,d));
  return pow(max(c,vec3f(0.)),vec3f(2.2));
}

// A moon lit from within (Drift City's two terraformed moons, skyExtras): a glow through the haze and a mottled
// disc, linear light, added over the sky. m: direction and angular radius (w 0: none).
fn moonGlow(rd: vec3f, m: vec4f, col: vec3f) -> vec3f {
  if (m.w <= 0.) { return vec3f(0.); }
  let dm = dot(rd,normalize(m.xyz));
  if (dm < .85) { return vec3f(0.); }
  let ang = acos(min(dm,1.));
  var c = col*(.06*exp(-ang*10.)+.3*exp(-ang*55.))*(.55+.45*sky.zenithStars.w);
  let px = 2./f32(textureDimensions(result).x);
  let r = max(m.w,px);
  if (ang < r) {
    let e1 = normalize(cross(m.xyz,vec3f(0.,1.,0.)));
    let q = vec2f(dot(rd,e1),dot(rd,cross(e1,normalize(m.xyz))))/r;
    let pat = .6*noise(q*3.+vec2f(7.))+.4*noise(q*9.);
    c += col*(1.2+1.3*pat)*(.7+.3*sqrt(1.-min(dot(q,q),1.)))*(m.w/r)*(m.w/r);
  }
  return c;
}

@compute @workgroup_size(8,8)
fn bake(@builtin(global_invocation_id) id: vec3u) {
  let dims = textureDimensions(result);
  if (any(id.xy >= dims)) { return; }
  let uv = (vec2f(id.xy)+vec2f(.5))*2./vec2f(dims)-vec2f(1.);
  let u = uv.x;
  let v = uv.y;
  let dirs = array<vec3f,6>(
    vec3f(1.,-v,-u),vec3f(-1.,-v,u),vec3f(u,1.,v),
    vec3f(u,-1.,-v),vec3f(u,-v,1.),vec3f(-u,-v,-1.));
  let r = normalize(dirs[id.z]);
  textureStore(result,vec2i(id.xy),i32(id.z),vec4f(skyColor(r)+moonGlow(r,sky.moonA,sky.moonColA.xyz)+moonGlow(r,sky.moonB,sky.moonColB.xyz),1.));
}
`

const ocean = /* wgsl */ `
${noise}
struct View {
  vp: mat4x4f,
  invVP: mat4x4f,
  reflectionVP: mat4x4f,
  eyeTime: vec4f,
  sunWave: vec4f,
  deepRiver: vec4f,
  animal: vec4f,
  ages: vec4f, // launch, impact, unused, mirrored texture available
  size: vec4f,
  swim: vec4f, // forward XZ, waterline activity, swimming pass
  fluke: vec4f, // final kick XZ, seconds since submerging, body pitch sine
  globe: vec4f, // sea radius (world units, 0: flat water), limb scale height (share of R), limb colour (0 blue, 1 orange), space (0 in the air, 1 in orbit)
  skyX: vec4f, skyY: vec4f, skyZ: vec4f, // world direction -> the sky cube's frame at the eye (rows)
  sunSky: vec4f, // the sun (world direction), analytic sky (1) or the baked cube (0); sun-sky.js
  eyeUp: vec4f, // the up under the eye, the eye's altitude (world units)
  dayTop: vec4f, dayMiddle: vec4f, dayHorizon: vec4f,
  nightTop: vec4f, nightMiddle: vec4f, nightHorizon: vec4f,
  starX: vec4f, starY: vec4f, starZ: vec4f, // world direction -> celestial axes (rows; sun-sky.js starBasis), w of starX: 1 with stars
  cloud: vec4f, // cloud layer of the analytic sky: coverage threshold, world units per metre, on (1), layer height (m)
  whaleAt: vec4f, // the whale's water frame (any placed whale, worlds/placed.js): origin XZ (world units), its +x (world XZ)
  whaleAxes: vec4f, // its +z (world XZ), metres per world unit, 1 when a whale is in the water
}
@group(0) @binding(0) var<uniform> frame: View;
@group(0) @binding(3) var panorama: texture_cube<f32>;
@group(0) @binding(4) var linearSampler: sampler;
@group(0) @binding(5) var mirrorTex: texture_2d<f32>;

fn encode(x: vec3f) -> vec4f {
  return vec4f(select(x*12.92,1.055*pow(max(x,vec3f(0.)),vec3f(1./2.4))-vec3f(.055),
                      x>vec3f(.0031308)),1.);
}
fn decode(x: vec3f) -> vec3f {
  return select(x/12.92,pow((x+vec3f(.055))/1.055,vec3f(2.4)),x>vec3f(.04045));
}
struct SkyVertex { @builtin(position) clip: vec4f, @location(0) dir: vec3f }
@vertex fn skyVert(@builtin(vertex_index) i: u32) -> SkyVertex {
  let xy = vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-vec2f(1.);
  let p = frame.invVP*vec4f(xy,.5,1.);
  return SkyVertex(vec4f(xy,${FAR_Z},1.),p.xyz);
}
// The sky of a globe world at an instant (docs/sun-sky-20261214.md): the
// baked gradient's form (skyColor), its colours blended from day to night by
// the sun's elevation under the eye, a twilight band toward the sun, the sun's
// glow and disc. No clouds, no texture reads. Linear light out.
fn analyticSky(d: vec3f) -> vec3f {
  let u = frame.eyeUp.xyz;
  let s = frame.sunSky.xyz;
  let mu = dot(d,u);
  let ms = dot(s,u);
  let y = max(0.,mu);
  let day = smoothstep(-.1,.1,ms);
  let top = mix(frame.nightTop.xyz,frame.dayTop.xyz,day);
  let mid = mix(frame.nightMiddle.xyz,frame.dayMiddle.xyz,day);
  let hor = mix(frame.nightHorizon.xyz,frame.dayHorizon.xyz,day);
  var c = mix(hor,mid,1.-exp(-y*5.));
  c = mix(c,top,1.-exp(-y*y*5.8));
  // Past nautical twilight the night goes darker still (to -18 degrees).
  c *= 1.-.7*smoothstep(-.1,-.31,ms);
  // Twilight: warm light low in the sky toward the sun, from 6 degrees above the horizon to 12 below.
  let toward = .5+.5*dot(normalize(d-u*mu+vec3f(1e-6)),normalize(s-u*ms+vec3f(1e-6)));
  let band = exp(-y*6.)*smoothstep(-.21,-.02,ms)*(1.-smoothstep(.02,.21,ms));
  c += vec3f(.9,.4,.16)*band*(.15+.85*toward*toward*toward);
  // Glow round the sun while it is up, wider and warmer near the horizon; the disc (about 1 degree).
  let dd = length(d-s);
  let up = smoothstep(-.05,.05,ms);
  let low = 1.-smoothstep(.02,.3,ms);
  c += up*(vec3f(.68,.38,.195)*exp(-dd*4.9)*(1.+1.2*low)+vec3f(.74,.47,.23)*exp(-dd*12.)+vec3f(.78,.71,.62)*exp(-34.*dd));
  c += smoothstep(-.012,.004,ms)*mix(vec3f(1.9,1.05,.5),vec3f(1.9,1.8,1.6),smoothstep(.03,.3,ms))*(1.-smoothstep(.0075,.0105,dd));
  c = clouds(d,c);
  return pow(max(c,vec3f(0.)),vec3f(2.2));
}
// Clouds of the analytic sky (docs/beauty-20261215.md): one layer at
// cloud.w metres over the ground, a 4-octave value noise of the shared 256
// texture (no new texture), drifting with a light wind; lit edges toward the
// sun from one more 3-octave read offset toward it; white by day, gold and
// pink at a low sun, grey-blue after it; faded with distance. Seen from below
// and from above (the eye over the layer), gone in space. 7 texture reads a
// sky pixel at most. sky: the gradient (before the 2.2 power).
fn cloudNoise(q0: vec2f, octaves: i32) -> f32 {
  var q = q0;
  var n = 0.;
  var w = .5;
  for (var i = 0; i < octaves; i++) {
    n += w*noise(q);
    q = mat2x2f(1.6,1.2,-1.2,1.6)*q + vec2f(5.3,1.7);
    w *= .5;
  }
  return n/(1.-w);
}
fn clouds(d: vec3f, sky: vec3f) -> vec3f {
  if (frame.cloud.z < .5) { return sky; }
  let u = frame.eyeUp.xyz;
  let mu = dot(d,u);
  let k = frame.cloud.y;
  let h = frame.eyeUp.w;
  let H = frame.cloud.w*k;
  var t = -1.;
  if (h < H) { if (mu > .012) { t = (H-h)/mu; } }
  else if (mu < -.012) { t = (h-H)/(-mu); }
  if (t <= 0.) { return sky; }
  let metres = t/k;
  let p = (frame.eyeTime.xyz + d*t).xz/k + vec2f(5.5,2.2)*frame.eyeTime.w;
  let q = p/2400.;
  let n = cloudNoise(q,4);
  let c0 = frame.cloud.x;
  let cover = smoothstep(c0,c0+.15,n);
  if (cover <= 0.) { return sky; }
  let s = frame.sunSky.xyz;
  let ms = dot(s,u);
  let toward = normalize(s.xz + vec2f(1e-5));
  let n2 = cloudNoise(q + toward*.075,3);
  let edge = saturate(.5 + (n - n2)*5.);
  let day = smoothstep(-.12,.08,ms);
  let gold = mix(vec3f(1.,.46,.24),vec3f(1.,.97,.93),smoothstep(.03,.4,ms))*smoothstep(-.16,-.01,ms);
  let base = mix(vec3f(.012,.014,.022),mix(sky*.85,vec3f(.5,.53,.58),.55),day);
  // Thick middles are darker underneath; seen from above, the tops are lit.
  let thick = smoothstep(.15,.5,n-c0);
  let below = select(.45,1.,h > H);
  var col = base*(1.-.38*thick*below) + gold*(.25+.95*edge)*mix(1.,.55,thick*below)*.9;
  // Toward the sun, the edges glow (forward scattering through thin cloud).
  col += gold*pow(saturate(dot(d,s)),6.)*(1.-cover)*1.6;
  let fade = exp(-metres/26000.)*smoothstep(.0,.06,abs(mu));
  return mix(sky,col,cover*fade*.95);
}
// A thin limb of air round the body, lit where the sun is up, seen from above the air.
fn limb(d: vec3f) -> vec3f {
  let R = frame.globe.x;
  let E = frame.eyeUp.xyz*(R+frame.eyeUp.w);
  let b = dot(E,d);
  if (b >= 0.) { return vec3f(0.); }
  let p = sqrt(max(0.,dot(E,E)-b*b));
  // scale height and colour from the body (globeData): Earth's thin blue air, Titan's broad orange haze
  let x = (p-R)/(select(.012,frame.globe.y,frame.globe.y>0.)*R);
  if (x <= 0.) { return vec3f(0.); }
  let lit = smoothstep(-.2,.3,dot((E-d*b)/p,frame.sunSky.xyz));
  return mix(vec3f(.16,.36,1.),vec3f(1.,.46,.12),frame.globe.z)*.9*exp(-x)*lit;
}
// Stars without a texture (docs/sun-sky-20261214.md, section 6): a cube-face
// grid of 6 x 160 x 160 cells in celestial axes, a star in one cell of ten at a
// hashed place, a heavy-tailed brightness (most faint, a few bright) and a
// colour from orange to blue-white. Each star is about a pixel wide; where a
// pixel covers more than a cell the grid fades to its mean glow. Linear out.
fn starHash(c: vec3u) -> vec4f {
  var x = c.x*1664525u + c.y*1013904223u + c.z*2654435769u + 374761393u;
  x = (x ^ (x >> 16u))*2246822507u;
  x = (x ^ (x >> 13u))*3266489909u;
  let y = (x ^ (x >> 16u))*747796405u + 2891336453u;
  return vec4f(f32(x & 0xffffu), f32(x >> 16u), f32(y & 0xffffu), f32(y >> 16u))/65535.;
}
fn stars(w: vec3f) -> vec3f {
  let d = vec3f(dot(frame.starX.xyz,w),dot(frame.starY.xyz,w),dot(frame.starZ.xyz,w));
  let a = abs(d);
  let xMax = a.x >= a.y && a.x >= a.z;
  let yMax = !xMax && a.y >= a.z;
  let uv = select(select(d.xy/a.z,d.xz/a.y,yMax),d.yz/a.x,xMax);
  let face = select(select(4u,2u,yMax),0u,xMax) + select(0u,1u,select(select(d.z,d.y,yMax),d.x,xMax) < 0.);
  let g = (uv*.5+.5)*160.;
  let fw = max(fwidth(g).x,fwidth(g).y);
  let cell = floor(g);
  let h = starHash(vec3u(vec2u(cell),face));
  let r = length(g-cell-.2-.6*h.xy);
  let size = max(fw,.04);
  // A star in one cell of ten (about 15,000 on the sky), most faint, a few bright.
  let b = max(0.,h.z-.9)*10.;
  let bright = step(.9,h.z)*(.015+2.4*b*b*b*b);
  let tint = mix(vec3f(1.,.78,.58),vec3f(.75,.85,1.),h.w);
  let point = bright*exp(-r*r/(size*size*.5))*min(1.,(.06/size)*(.06/size)*4.);
  return tint*mix(point,.004,smoothstep(.6,1.4,fw));
}
@fragment fn skyFrag(in: SkyVertex) -> @location(0) vec4f {
  let w = normalize(in.dir);
  var air: vec3f;
  if (frame.sunSky.w > .5) {
    air = analyticSky(w);
  } else {
    // The cube was baked y-up; on a globe its up is the up under the eye.
    let d = vec3f(dot(frame.skyX.xyz,in.dir),dot(frame.skyY.xyz,in.dir),dot(frame.skyZ.xyz,in.dir));
    air = textureSampleLevel(panorama,linearSampler,d,0.).rgb;
  }
  // Above the air the sky goes to black space (docs/globe-frame-20261214.md).
  var c = mix(air,vec3f(.0004,.0006,.0012),frame.globe.w);
  if (frame.globe.w > 0.) {
    c += limb(w)*frame.globe.w;
    // In space the sun's disc stays (the body in front of it is drawn over the sky).
    let dd = length(w-frame.sunSky.xyz);
    c += frame.globe.w*vec3f(1.8,1.9,1.75)*(1.-smoothstep(.016,.019,dd));
  }
  // Stars: in space (both modes), and in the analytic sky after dusk (sun under
  // the eye below about -2 degrees, full at -12); the baked cube has its own.
  let dusk = frame.sunSky.w*(1.-smoothstep(-.2,-.03,dot(frame.sunSky.xyz,frame.eyeUp.xyz)));
  let shown = frame.starX.w*max(frame.globe.w,dusk);
  if (shown > 0.) {
    // Fainter toward the horizon in the air (extinction); all of them in space.
    let low = mix(smoothstep(-.02,.25,dot(w,frame.eyeUp.xyz)),1.,frame.globe.w);
    c += stars(w)*shown*low;
  }
  return vec4f(sceneOutLinear(c),1.);
}

// Same displacement model used for buoyancy in worlds/breach.js (the whale's frame, metres).
fn waveDistance(p: vec2f) -> vec2f {
  let chop = .23*sin(1.6*p.x+p.y)*cos(1.26*p.y)+.24*cos(.61*p.x-1.16*p.y);
  return vec2f(chop)+vec2f(length(p-vec2f(-5.,.5)),length(vec2f(max(0.,abs(p.x-2.9)-3.5),p.y+.72)));
}
fn front(d: vec2f) -> vec2f {
  return d-vec2f(1.4)-frame.ages.xy*5.5;
}
fn elevation(p: vec2f) -> f32 {
  let t = frame.eyeTime.w;
  let ages = frame.ages.xy;
  let delta = front(waveDistance(p));
  let amplitude = smoothstep(vec2f(0.),vec2f(.19),ages)*(vec2f(1.)-smoothstep(vec2f(1.9),vec2f(3.55),ages));
  let swell = amplitude*exp(-.72*ages-.22*delta*delta)*cos(2.35*delta);
  return (.065*sin(dot(p,vec2f(1.04,.75))-2.*t)
         +.035*cos(dot(p,vec2f(-.35,2.36))-2.61*t)
         +.024*sin(dot(p,vec2f(3.2,-1.4))+3.21*t)
         +frame.animal.w*dot(swell,vec2f(.36,.69))) * (1.-smoothstep(17.,29.,length(p)));
}

struct WaterVertex {
  @builtin(position) clip: vec4f,
  @location(0) wp: vec3f,
  @location(1) proj: vec4f,
}
@vertex fn waterVert(@builtin(vertex_index) i: u32) -> WaterVertex {
  let extent = frame.size.x;
  var p: vec2f;
  var y = 0.;
  if (frame.globe.x>0.) {
    // A curved sea: the sphere of radius globe.x tangent to y = 0 at the
    // frame origin (geo-frame.js seaSurfaceY), on a 125 x 125 grid.
    p = (vec2f(f32(i%125u),f32(i/125u))/62.-vec2f(1.))*extent;
    let R = frame.globe.x;
    let d2 = dot(p,p);
    y = -d2/(R+sqrt(max(0.,R*R-d2)));
  } else {
    let quad = array<vec2f,6>(vec2f(-1.,-1.),vec2f(1.,-1.),vec2f(-1.,1.),
                              vec2f(-1.,1.),vec2f(1.,-1.),vec2f(1.,1.));
    p = quad[i]*extent;
  }
  let wp = vec3f(p.x,y,p.y);
  return WaterVertex(frame.vp*vec4f(wp,1.),wp,frame.reflectionVP*vec4f(p.x,0.,p.y,1.));
}
fn waves(q0: vec2f, t0: f32) -> vec2f {
  var q = q0;
  var t = t0;
  var n = vec2f(0.);
  var a = .46;
  let coarse = frame.size.y > 0.;
  let octaves = select(5i,3i,coarse);
  for(var i=0; i<octaves; i++) {
    n += a*vec2f(noise(q+vec2f(t,0.)),noise(q*1.07-vec2f(0.,t)));
    q = q*2.08+vec2f(1.3);
    t *= 1.51;
    a *= .55;
  }
  // Replace the two fine octaves with their mean, preserving wave tilt.
  return n-vec2f(select(.48,.42069,coarse));
}
fn whaleSpace(offset: vec2f) -> vec2f {
  let nose = frame.swim.xy;
  return vec2f(dot(offset,nose),abs(dot(offset,vec2f(-nose.y,nose.x))));
}
// Approximate the spine and paddle-shaped pectorals below the waterline.
// Shade only transmitted light, leaving both real and sky reflections intact.
fn submerged(p: vec2f, ray: vec3f, normal: vec3f, water: vec3f) -> vec3f {
  let offset = p-frame.animal.xz;
  if (dot(offset,offset)>196. || frame.animal.y < -7.) { return water; }
  let bent = refract(-ray,normal,.75);
  let pitch = frame.fluke.w;
  let depth = max(.0,-frame.animal.y-.65-dot(offset,frame.swim.xy)*pitch);
  let body = whaleSpace(offset+bent.xz*(depth/max(.55,-bent.y)));
  let x = body.x/max(.38,sqrt(max(0.,1.-pitch*pitch)));
  let y = body.y;
  let u = (x-1.7)/5.55;
  let width = max(.26+.54*smoothstep(-5.,-2.,x),1.62*sqrt(max(0.,1.-u*u))*smoothstep(-5.,.4,x));
  let blur = .24+.15*depth;
  let trunk = (1.-smoothstep(-blur,blur,y-width))*(1.-smoothstep(6.,7.24,abs(x)));
  let flukes = (1.-smoothstep(.32,.94+blur,abs(x+6.68+.17*y*y)))*(1.-smoothstep(1.8,2.78,y));
  // The white pectorals sit deeper than the back. Refract their outline
  // separately, tapering and sweeping each one like the skinned foil.
  let side = dot(offset,vec2f(-frame.swim.y,frame.swim.x));
  let finDepth = max(.1,depth+1.47-side*frame.size.z);
  let paddle = whaleSpace(offset+bent.xz*(finDepth/max(.55,-bent.y))+.23*normal.xz);
  let span = saturate((paddle.y-1.085)*.246);
  let span2 = span*span;
  let centre = 1.91-3.25*span*(.58+.42*span);
  let widthFin = (.64+.38*span-.56*span2)*sqrt(max(.0,1.-span2*span2));
  let scatter = .16+.057*finDepth;
  let fin = (1.-smoothstep(-scatter,scatter,abs(paddle.x-centre)-widthFin)) *
            smoothstep(.96,1.54,paddle.y)*(1.-smoothstep(4.72,5.22,paddle.y));
  let fade = (.12+.88*smoothstep(.02,.62,ray.y))*(1.-smoothstep(.4,5.7,depth));
  let base = mix(water,vec3f(.001,.012,.021),max(trunk,flukes)*fade);
  let light = (.58+.3*normal.x+.17*normal.z)*(1.-smoothstep(.3,5.8,finDepth));
  return mix(base,vec3f(.052,.27,.32),fin*fade*light*(1.-.65*trunk));
}
fn wake(p: vec2f, n: vec2f, color: vec3f, slick: vec2f) -> vec3f {
  let t = frame.eyeTime.w;
  let d = waveDistance(p);
  let ages = frame.ages.xy;
  let turb = noise(1.27*p+vec2f(.13*t,-t*.18));
  let flow = p+1.07*n+vec2f(turb*.54,.17*t);
  let fizz = noise(flow*5.)*.33+noise(flow*11.)*.2+.33*turb+.14*noise(flow*26.);
  let decay = smoothstep(vec2f(0.),vec2f(.12),ages)*(vec2f(1.)-smoothstep(vec2f(.5),vec2f(3.6),ages));
  let surge = exp(-abs(front(d)+vec2f((turb-.5)*1.65))*1.35);
  let pool = vec2f(1.)-smoothstep(vec2f(1.3),vec2f(4.8),d-ages*.73+vec2f(turb*1.6));
  let volume = (pool*.8+surge*(.33+turb*.92))*decay;
  var churn = frame.animal.w*min(1.,dot(volume,vec2f(1.,1.24)));
  let delta = (p-frame.animal.xz)*vec2f(.2,.47);
  var shadow = exp(-dot(delta,delta))*smoothstep(-4.,-.5,frame.animal.y);
  if(frame.swim.w>.5) {
    let q = whaleSpace(p-frame.animal.xz+.36*n);
    shadow = .38*exp(-dot(q*q,vec2f(.043,.34)))*smoothstep(-4.,-.5,frame.animal.y);
    // The crease parts at the rostrum, then opens into two broken ribbons.
    let rostrum = 6.34-5.2*smoothstep(.15,1.93,-frame.animal.y-4.4*frame.fluke.w);
    let behind = rostrum-q.x+.39*(turb-.5);
    let edge = .65*sqrt(max(0.,behind))+.092*behind;
    let crossTrack = q.y-edge+.44*(turb-.5);
    let band = .15+.029*max(0.,behind);
    let crease = 1.-smoothstep(.0,1.86,abs(crossTrack)/band);
    let bubbles = smoothstep(-.28,.41,behind)*(1.-smoothstep(3.,17.,behind));
    let trail = (1.-smoothstep(.4,2.4,q.y))*smoothstep(8.,12.,behind)*(1.-smoothstep(12.,21.,behind));
    let wash = (crease*bubbles*(.56+.62*turb)+.34*trail)*frame.swim.z;
    churn = saturate(churn+frame.animal.w*(wash+.24*slick.y));
  }
  let base = color*(1.-.69*shadow);
  let water = mix(base,vec3f(.032,.24,.31),(.19+turb*.24)*churn);
  let foam = smoothstep(.79,1.12,fizz+.54*churn)*min(1.,churn*5.);
  return mix(water,mix(vec3f(.32,.58,.69),vec3f(.94,1.,1.),turb),foam);
}

// World XZ to the whale's frame (metres, its circuit's origin), and a world direction to that frame.
fn whaleLocal(p: vec2f) -> vec2f {
  let d = p-frame.whaleAt.xy;
  return vec2f(dot(d,frame.whaleAt.zw),dot(d,frame.whaleAxes.xy))*frame.whaleAxes.z;
}
fn whaleDir(v: vec3f) -> vec3f {
  return vec3f(dot(v.xz,frame.whaleAt.zw),v.y,dot(v.xz,frame.whaleAxes.xy));
}
@fragment fn waterFrag(in: WaterVertex) -> @location(0) vec4f {
  let eye = frame.eyeTime.xyz;
  let whale = frame.whaleAxes.w>0.;
  let lp = select(in.wp.xz,whaleLocal(in.wp.xz),whale);
  let dir = normalize(eye-in.wp);
  let dist = distance(eye,in.wp);
  let river = frame.deepRiver.w>0.;
  let q = in.wp.xz*select(vec2f(.35,1.21),vec2f(1.13,.33),river)/frame.sunWave.w;
  var n = waves(q+vec2f(.88*noise(q*.16)),frame.eyeTime.w*.47);
  let ripple = .62+.38*min(1.,90.*frame.sunWave.w/dist);
  if (whale) {
    // A placed whale on the globe's sea: the grid is far too coarse to move (tens of metres a cell), so the breach
    // rings and the swell tilt the normal only, from the same elevation (central differences, 15 cm, its frame).
    // (The old Whale Sound scene displaced a dense grid round its origin: last in d7e645f7.)
    let e = .15;
    let g = vec2f(elevation(lp+vec2f(e,0.))-elevation(lp-vec2f(e,0.)),elevation(lp+vec2f(0.,e))-elevation(lp-vec2f(0.,e)))/(2.*e);
    let back = g.x*frame.whaleAt.zw+g.y*frame.whaleAxes.xy;
    n -= back*1.42;
  }
  // A final downstroke leaves an expanding patch of smoother water.
  // Anchor this to the dive site, independent of the moving animal.
  var slick = vec2f(0.);
  if(frame.swim.w>.5 && frame.fluke.z>=0. && frame.fluke.z<9. && frame.animal.w>0.){
    let a = frame.fluke.z;
    let weight = smoothstep(0.,.52,a)*(1.-smoothstep(2.,9.,a));
    let drift = lp-frame.fluke.xy+.43*n;
    let edge = length(drift)-1.5-.36*a;
    slick = weight*(vec2f(1.)-smoothstep(vec2f(-.7,.0),vec2f(.32,.6),vec2f(edge,abs(edge))));
    n = n*(1.-.72*slick.x)+.26*slick.y*drift/max(1.,length(drift));
  }
  let normal = normalize(vec3f(n.x*.26,1.,n.y*.36));
  // Under the water: the eye under the sea surface below it (the curved sea's height at the eye, as the vertex
  // shader makes it), not under this fragment, which on the curved sea can lie higher than a low eye.
  var seaAtEye = 0.;
  if (frame.globe.x>0.) {
    let R = frame.globe.x;
    let e2 = dot(eye.xz,eye.xz);
    seaAtEye = -e2/(R+sqrt(max(0.,R*R-e2)));
  }
  if (eye.y < seaAtEye) {
    // The underside, from an eye under the water: Snell's window (the sky through the waves inside 48.6 degrees of
    // the vertical), total internal reflection of the dark water outside it. The finish's underwater fog then
    // takes the water between the eye and this surface (gpu-finish.js), so the window dims with depth.
    let out = refract(-dir,-normal,1.33);
    var under = frame.deepRiver.xyz*.35;
    if (dot(out,out)>0.) {
      var sky: vec3f;
      if (frame.sunSky.w > .5) { sky = analyticSky(normalize(vec3f(out.x,max(out.y,.004),out.z))); }
      else { sky = textureSampleLevel(panorama,linearSampler,out,0.).rgb; }
      under = mix(under,sky,smoothstep(0.,.3,out.y)*.92);
    }
    return vec4f(sceneOutLinear(under),1.);
  }
  let f = .26+.64*pow(1.-saturate(dot(dir,normal)),4.);
  let r = reflect(-dir,normal);
  let s = saturate(dot(r,frame.sunWave.xyz));
  var uv = in.proj.xy/in.proj.w*vec2f(.5,-.5)+vec2f(.5)
         + n*select(vec2f(.038,-.125),vec2f(.013,-.059),river)*ripple;
  // At an instant (a globe world) the water reflects the analytic sky with its
  // clouds and sunset, as the sky behind it; else the baked cube.
  let analytic = frame.sunSky.w > .5;
  var refl: vec3f;
  if (analytic) { refl = analyticSky(normalize(vec3f(r.x,max(r.y,.004),r.z))); }
  else { refl = textureSampleLevel(panorama,linearSampler,r,0.).rgb; }
  let night=river && frame.sunWave.y<0.;
  if(night){
    // Keep reflections geographically registered. Wind breaks them into
    // short, predominantly vertical bands of light on the moving Thames.
    uv = in.proj.xy/in.proj.w*vec2f(.5,-.5)+vec2f(.5)
         +vec2f(.019*n.x,.24*n.y+.071*n.x)*ripple;
  }
  if (frame.ages.w>0. && in.proj.w>0.) {
    let mirror = sceneLinear(textureSampleLevel(mirrorTex,linearSampler,uv,0.).rgb);
    let edge = max(abs(uv.x-.5),abs(uv.y-.5));
    refl = mix(mirror,refl,smoothstep(.495,.54,edge));
  }
  var transmitted = frame.deepRiver.xyz;
  if (frame.swim.w>.5) { transmitted = submerged(lp,whaleDir(dir),whaleDir(normal),transmitted); }
  var col = mix(transmitted,refl*vec3f(.83,.88,1.),f);
  // The sun's glints: white high, warm low, a broad gold path at a low sun.
  let sunUp = select(frame.sunWave.y,dot(frame.sunSky.xyz,frame.eyeUp.xyz),analytic);
  let warm = mix(vec3f(1.,.42,.13),vec3f(1.,.9,.72),smoothstep(.04,.4,sunUp))*smoothstep(-.03,.01,sunUp);
  col += mix(vec3f(1.,.58,.21),warm,select(0.,1.,analytic))*(pow(s,2200.)*2.+.12*pow(s,110.));
  if (analytic) {
    col += warm*(1.-smoothstep(.06,.35,sunUp))*(.35*pow(s,36.)+.08*pow(s,9.))*(.6+.8*saturate(n.x+.5));
  }
  if(night){
    let wind = noise(q*.29+vec2f(.08,-.18)*frame.eyeTime.w);
    let glints = smoothstep(.16,.92,wind+.48*n.x);
    col = mix(frame.deepRiver.xyz,refl*vec3f(.82,.79,.76),(.23+.56*f)*(.28+.94*glints));
    col += vec3f(.0024,.0027,.0036)*(.55+wind+n.y);
    // Shore lamps are depth-tested sprites outside the planar mesh pass.
    // Project a broken line of amber glints onto the water. On Lite this
    // also supplies the distant lit shoreline without redrawing the city.
    let along=dot(normalize(dir.xz+vec2f(.00001)),vec2f(.84,.54));
    let bank=along*147.+1.86*n.x+.28*wind;
    let lane=noise(vec2f(bank,17.4));
    let bright=smoothstep(.63,.94,lane)*smoothstep(.37,.8,wind+.76*n.y);
    let stretch=.24+.76*smoothstep(.19,.64,1.-abs(dir.y)*10.);
    col+=vec3f(.215,.134,.063)*bright*stretch*select(1.,.34,frame.ages.w>0.);
  }else if (river) {
    // Diffuse sediment and fine silvery wind streaks on the Thames.
    let reach=noise(in.wp.xz*vec2f(.085,.40)+frame.eyeTime.w*.017);
    let glitter=pow(max(0.,dot(r,frame.sunWave.xyz)),375.);
    col=mix(col,vec3f(.079,.105,.093)*(.68+.65*reach),.42*(1.-f));
    col+=vec3f(1.,.95,.86)*.24*glitter;
    let horizon = vec3f(in.wp.x-eye.x,.00001,in.wp.z-eye.z);
    var far = textureSampleLevel(panorama,linearSampler,horizon,0.).rgb;
    if (analytic) { far = analyticSky(normalize(vec3f(horizon.x,.004*length(horizon),horizon.z))); }
    col = mix(col,far,smoothstep(213.,460.,length(horizon)));
  }
  if (whale) { col = wake(lp,n,col,slick); }
  // A bounded district and the surrounding sea must converge to the same
  // radiance before the last visible lot, including on steep aerial views.
  if (frame.size.w>1. && frame.swim.w<.5) {
    let fog=smoothstep(.51*frame.size.w,frame.size.w,dist);
    col=mix(col,textureSampleLevel(panorama,linearSampler,-dir,0.).rgb,fog);
  }
  return vec4f(sceneOutLinear(col),1.);
}
`

/**
 * The whale's water frame (data[144..151]): the origin of its group in world XZ, its +x and +z as world XZ
 * directions, metres per world unit and 1; zeros when no whale is in the water. group: the whale's parent
 * (a placed scene's anchor).
 */
export function whaleFrame(group, data) {
  data.fill(0, 144, 152)
  if (!group) return data
  group.updateWorldMatrix(true, false)
  const e = group.matrixWorld.elements
  const sx = Math.hypot(e[0], e[2]) || 1,
    sz = Math.hypot(e[8], e[10]) || 1,
    s = Math.hypot(e[0], e[1], e[2]) || 1
  data.set([e[12], e[14], e[0] / sx, e[2] / sx, e[8] / sz, e[10] / sz, 1 / s, 1], 144)
  return data
}

/**
 * The globe part of the sea-and-sky uniform (data[80..95]): the sea radius in
 * world units, the limb's scale height (a share of R) and colour (0 blue, 1 orange), how far the eye is into
 * space (Earth: 0 below 20 km, 1 above 150 km; the body's sky in crs.js BODIES)
 * and the rotation that turns the y-up sky cube to the up under the eye
 * (the smallest rotation from +y). No globe: flat water, air, identity.
 */
export function globeData(globe, eye, data, basis = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], sky = null) {
  if (!globe) {
    data.fill(0, 80, 84)
    data.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], 84)
    if (data.length >= 128) {
      data.fill(0, 96)
      data[101] = 1
    }
    return data
  }
  const k = globe.scale,
    p = [eye.x / k, eye.y / k, eye.z / k]
  const t = globe.tangent(p)
  const alt = t.h - (globe.frame.origin.h ?? 0)
  // Where the air ends and how the limb looks come from the body (crs.js BODIES sky; Earth's when none).
  const air = globe.body?.sky ?? { space_from_m: 20e3, space_to_m: 150e3, limb_height: 0.012, limb: 'blue' }
  const u = (Math.min(air.space_to_m, Math.max(air.space_from_m, alt)) - air.space_from_m) / (air.space_to_m - air.space_from_m)
  data[80] = globe.radius * k
  data[81] = air.limb_height
  data[82] = air.limb === 'orange' ? 1 : 0
  data[83] = u * u * (3 - 2 * u)
  // R maps +y to up (Rodrigues); rows of R^T (= columns of R) take a world direction to the cube's frame.
  const [ux, uy, uz] = t.up
  const c = uy,
    f = 1 / (1 + c)
  // v = y x u = (uz, 0, -ux)
  const vx = uz,
    vz = -ux
  const R = [
    [1 - f * vz * vz, -vz, f * vx * vz],
    [vz, 1 - f * (vx * vx + vz * vz), -vx],
    [f * vx * vz, vx, 1 - f * vx * vx],
  ]
  if (c > -0.999999) for (let r = 0; r < 3; r++) for (let col = 0; col < 3; col++) basis[r * 4 + col] = R[col][r]
  // Straight under the frame (the antipode of its origin): half a turn about x.
  else basis.splice(0, 12, 1, 0, 0, 0, 0, -1, 0, 0, 0, 0, -1, 0)
  data.set(basis, 84)
  // The sun and the analytic sky (sun-sky.js globeSky; data[96..127]).
  if (data.length < 128) return data
  if (sky?.sun) data.set(sky.sun, 96)
  else data.fill(0, 96, 99)
  data[99] = sky?.mode === 'instant' ? 1 : 0
  data.set(t.up, 100)
  data[103] = alt * k
  if (sky?.sky) {
    const [d, n] = [sky.sky.day, sky.sky.night]
    for (let i = 0; i < 3; i++) {
      data.set(d[i], 104 + 4 * i)
      data.set(n[i], 116 + 4 * i)
    }
  }
  // The stars' axes (sun-sky.js starBasis; data[128..139]).
  if (data.length < 140) return data
  if (sky?.stars) {
    for (let r = 0; r < 3; r++) data.set(sky.stars[r], 128 + 4 * r)
    data[131] = 1
  } else data.fill(0, 128, 140)
  return data
}

export function createOceanGPU(device, format, depthFormat = DEPTH_FORMAT) {
  const compute = device.createComputePipeline({
    label: 'Bake atmosphere',
    layout: 'auto',
    compute: { module: device.createShaderModule({ code: atmosphere }), entryPoint: 'bake' },
  })
  const module = device.createShaderModule({ label: 'Sea and sky', code: ocean + sceneOutputWGSL(isHdrFormat(format)) })
  function pipeline(name) {
    return device.createRenderPipeline({
      label: name,
      layout: 'auto',
      vertex: { module, entryPoint: name + 'Vert' },
      fragment: { module, entryPoint: name + 'Frag', targets: [{ format }] },
      depthStencil: {
        format: depthFormat,
        depthWriteEnabled: name === 'water',
        depthCompare: depthCompare('less-equal'),
      },
    })
  }
  const skyPipe = pipeline('sky')
  const waterPipe = pipeline('water')
  function bind(pipe, resources) {
    return device.createBindGroup({
      layout: pipe.getBindGroupLayout(0),
      entries: resources.flatMap((resource, binding) => (resource ? [{ resource, binding }] : [])),
    })
  }
  function uniform(size) {
    return device.createBuffer({ size, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
  }
  const weather = uniform(192)
  const data = new Float32Array(152)
  const skyBasis = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]
  // All three draws can be encoded before any of them execute.
  const frames = Array.from({ length: 3 }, () => uniform(data.byteLength))
  const groups = []
  const linear = { magFilter: 'linear', minFilter: 'linear' }
  const clampSampler = device.createSampler(linear)
  const tileSampler = device.createSampler({ ...linear, addressModeU: 'repeat', addressModeV: 'repeat' })
  const map = device.createTexture({
    size: [256, 256],
    format: 'r8unorm',
    usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.TEXTURE_BINDING,
  })
  const tile = map.createView()
  let seed = 87954
  const bytes = Uint8Array.from(
    { length: 256 * 256 },
    () => (seed = Math.imul(1664525, seed) + 1013904223) >>> 24,
  )
  device.queue.writeTexture({ texture: map }, bytes, { bytesPerRow: 256 }, [256, 256])
  const fallback = device.createTexture({
    size: [1, 1],
    format: 'rgba8unorm',
    usage: GPUTextureUsage.TEXTURE_BINDING,
  })

  // The displaced surface shares vertices across adjacent quads. Flat
  // water uses just two triangles generated in the vertex stage.
  const indices = new Uint16Array(124 * 124 * 6)
  for (let z = 0; z < 124; z++)
    for (let x = 0; x < 124; x++) {
      const i = z * 125 + x
      indices.set([i, i + 125, i + 1, i + 1, i + 125, i + 126], (z * 124 + x) * 6)
    }
  const grid = device.createBuffer({
    size: indices.byteLength,
    usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST,
  })
  device.queue.writeBuffer(grid, 0, indices)

  const inverse = new Matrix4()
  const relative = new Matrix4()
  const sun = new Vector3()
  const deep = new Color()
  let skyKey, cube, panorama, currentMirror
  function bake(preset, economy) {
    const {
      planet = [0.235, 0.214, -1],
      planetRadius = 0,
      top = [0.035, 0.089, 0.19],
      middle = [0.36, 0.42, 0.58],
      horizon = [1, 0.644, 0.378],
      halo = [1, 0.85, 0.62],
      cloud = 1,
      stars = 1,
      skySize = 864,
      // the engine's Saturn: its rings opened toward a viewer above them, lit from one side
      planetAxis = [-0.36, 0.86, 0.366],
      planetLight = [-1, -0.28, -0.32],
      moons = [],
    } = preset
    const edge = Math.min(skySize, economy ? 384 : device.adapterInfo?.isFallbackAdapter ? 512 : 1024)
    sun.fromArray(preset.sun).normalize()
    const args = [
      ...sun,
      cloud,
      ...planet,
      planetRadius,
      ...top,
      stars,
      ...middle,
      preset.river ? 1 : 0,
      ...horizon,
      preset.moonrise ? 1 : 0,
      ...halo,
      0,
      ...planetAxis,
      0,
      ...planetLight,
      0,
      ...[0, 1].flatMap((i) => (moons[i] ? [...moons[i].dir, moons[i].r] : [0, 1, 0, 0])),
      ...[0, 1].flatMap((i) => (moons[i] ? [...moons[i].color, 0] : [0, 0, 0, 0])),
    ]
    const key = edge + ' ' + args.join(' ')
    if (key === skyKey) return
    if (!cube || cube.width !== edge) {
      cube?.destroy()
      cube = device.createTexture({
        label: 'Atmosphere',
        size: [edge, edge, 6],
        format: 'rgba16float',
        usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING,
      })
      panorama = cube.createView({ dimension: 'cube' })
      groups.length = 0
    }
    const target = cube.createView({ dimension: '2d-array' })
    device.queue.writeBuffer(weather, 0, new Float32Array(args))
    const encoder = device.createCommandEncoder()
    const pass = encoder.beginComputePass()
    pass.setPipeline(compute)
    pass.setBindGroup(0, bind(compute, [{ buffer: weather }, tile, tileSampler, target]))
    pass.dispatchWorkgroups(Math.ceil(edge / 8), Math.ceil(edge / 8), 6)
    pass.end()
    device.queue.submit([encoder.finish()])
    skyKey = key
  }

  function setup(view, index) {
    const { preset, vp, eye, time = 0, world, reflection, reflectionVP } = view
    // A globe world at an instant bakes the cube with the instant's sun and colours (sun-sky.js).
    const sky = world?.globe ? world.sky : null
    bake(sky?.cube ? { ...preset, ...sky.cube } : preset, view.economy === true)
    view.panorama = panorama
    vp.toArray(data)
    eye.toArray(data, 48)
    data[51] = time
    globeData(world?.globe, eye, data, skyBasis, sky)
    // The analytic sky's cloud layer (instant mode only): coverage, world units a metre, on, height (m).
    data[140] = world?.cloudCover ?? 0.47
    data[141] = world?.globe?.scale ?? 1
    data[142] = world?.clouds !== false && sky?.mode === 'instant' ? 1 : 0
    data[143] = 1600
    if (index === 2) {
      const hasMirror = !!(reflection && reflectionVP)
      const mirror = hasMirror ? reflection : fallback
      if (!groups[2] || mirror !== currentMirror) {
        groups[2] = bind(waterPipe, [
          { buffer: frames[2] },
          tile,
          tileSampler,
          panorama,
          clampSampler,
          mirror.createView(),
        ])
        currentMirror = mirror
      }
      ;(hasMirror ? reflectionVP : vp).toArray(data, 32)
      sun.toArray(data, 52)
      data[55] = preset.wave ?? 1
      deep.set(preset.deep ?? '#072436').toArray(data, 56)
      data[59] = preset.river ? 1 : 0
      // The whale in the water (worlds/placed.js lends world.waterWhale while a placed whale shows): its body,
      // spray and run, in the frame of its group (metres, the circuit's origin), mapped from world XZ.
      const ww = world?.waterWhale
      const whale = ww?.whale
      const spray = ww?.spray
      const run = ww?.run
      const shown = !!whale?.visible
      if (shown) whale.position.toArray(data, 60)
      else data[61] = -100
      data[63] = shown && spray?.visible ? 1 : 0
      const tau = clock(run?.time ?? time)
      data[64] = age(tau, -0.89)
      data[65] = age(tau, 0.605)
      data[66] = 0
      data[67] = hasMirror ? 1 : 0
      data[68] = (preset.size ?? 1300) * 0.5
      data[69] = view.economy === true ? 1 : 0
      data[71] = preset.waterFade ?? 0
      data[75] = shown && run?.swimming ? 1 : 0
      if (data[75]) {
        // The body's own matrix (in its group): its fin tilt, unscaled by the globe.
        data[70] = whale.matrix.elements[9]
        data[72] = Math.cos(run.heading)
        data[73] = Math.sin(run.heading)
        data[74] = run.wake
        data[76] = run.flukePoint?.x ?? 0
        data[77] = run.flukePoint?.z ?? 0
        data[78] = run.flukeAge ?? 20
        data[79] = whale.matrix.elements[1]
      }
      whaleFrame(shown ? ww.group : null, data)
    } else {
      // Remove camera translation in double precision before packing the
      // view rays so fine stars don't shimmer as the camera pans.
      relative.makeTranslation(-eye.x, -eye.y, -eye.z)
      inverse.copy(vp).invert().premultiply(relative).toArray(data, 16)
      groups[index] ??= bind(skyPipe, [{ buffer: frames[index] }, tile, tileSampler, panorama, clampSampler])
    }
    device.queue.writeBuffer(frames[index], 0, data)
    return groups[index]
  }

  return {
    sky(pass, view) {
      if (view.preset.customSky) return
      pass.setPipeline(skyPipe)
      pass.setBindGroup(0, setup(view, view.mirrored ? 1 : 0))
      pass.draw(3)
    },
    water(pass, view) {
      if (view.preset.water === false) return
      pass.setPipeline(waterPipe)
      pass.setBindGroup(0, setup(view, 2))
      if (view.world?.globe) {
        pass.setIndexBuffer(grid, 'uint16')
        pass.drawIndexed(indices.length)
      } else pass.draw(6)
    },
    dispose() {
      for (const resource of [map, cube, fallback, weather, grid, ...frames]) resource?.destroy()
      groups.length = 0
      currentMirror = panorama = undefined
    },
  }
}
