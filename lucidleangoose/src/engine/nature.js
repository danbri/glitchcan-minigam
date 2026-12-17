import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'

export function random(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
function noiseMap() {
  const rand = random(87954)
  const map = new T.DataTexture(
    Uint8Array.from({ length: 256 ** 2 }, () => rand() * 256),
    256,
    256,
    T.RedFormat,
  )
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
const noise = `
uniform sampler2D mapNoise;
float noise(vec2 p){
 vec2 f=fract(p);
 return texture2D(mapNoise, (floor(p)+f*f*(3.-2.*f)+.5)/256.).x;
}
float fbm(vec2 p) {
 mat2 m = mat2(1.6,1.2,-1.2,1.6);
 float n=0., w=.52;
 for(int i=0;i<7;i++){
  n+=w*noise(p); p=m*p+14.7; w*=.49;
 }
 return n;
}
`
// Colours in this shader are specified in display space, converted once on bake.
const sky = `
varying vec3 ray;
uniform vec3 sun,planet,top,middle,horizon,halo,planetAxis,planetLight,moonColA,moonColB;
uniform vec4 moonA,moonB;
uniform float planetRadius,cloud,stars,px;
${noise}
// The planet, its rings and two glowing moons: the same as the WebGPU sky bake (gpu-ocean.js saturn, moonGlow).
vec3 saturn(vec3 rd, vec3 bg) {
 vec3 center=normalize(planet);
 float radius=planetRadius;
 vec3 axis=normalize(planetAxis);
 vec3 light=normalize(planetLight);
 float b=dot(rd,center);
 vec3 v=b*rd-center;
 float d=length(v);
 float hit=5.;
 vec3 c=bg;
 float h=smoothstep(-.04,.45,rd.y);
 if (b>0. && d<radius) {
   hit=b-sqrt(radius*radius-d*d);
   vec3 n=(rd*hit-center)/radius;
   float lat=dot(n,axis);
   float u=lat+.008*fbm(n.xy*10.);
   float bands=.47+.26*noise(vec2(u*23.,1.))+.15*noise(vec2(u*130.,4.))+.11*cos(28.*u)+.06*noise(vec2(900.*u,3.));
   float l=smoothstep(-.27,1.,dot(n,light));
   float rim=pow(1.-max(dot(n,-rd),0.),3.);
   vec3 tint=mix(vec3(.825,.44,.265),vec3(1.4,1.18,.85),bands);
   vec3 surface=vec3(.072,.112,.199)*bands+tint*(pow(l,.6)*.84+.32*rim*(.25+l));
   c=mix(bg,surface,(.47+.44*h)*smoothstep(0.,.003,radius-d));
 }
 if(abs(dot(center,axis))<.03){
  // seen from inside the ring plane (Titan orbits in it): a line through the disc and its shadow band
  float tc=dot(center,rd);
  vec3 pc=rd*tc-center;
  float yoff=dot(pc,axis);
  float rr=length(pc-axis*yoff)/radius;
  float wy=abs(yoff)/(tc*px);
  float tau=0.;
  if(rr>1.239 && rr<2.27){tau=rr<1.527?.08:rr<1.951?1.8:.55; if(rr>1.951 && rr<2.025) tau=.08;}
  if(hit<5.){
   vec3 n=(rd*hit-center)/radius;
   c*=1.-.6*(1.-smoothstep(.03,.09,abs(dot(n,axis)+sign(dot(light,axis))*.28)));
  }
  if(hit>=5. || dot(pc,center)<0.) c=mix(c,vec3(.9,.82,.66)*(.35+.65*smoothstep(-.2,.3,sun.y+.3)),(1.-exp(-tau*3.))*(1.-smoothstep(0.,1.5,wy))*.8);
  return c;
 }
 float t=dot(center,axis)/dot(rd,axis);
 if(t>0. && t<hit) {
   vec3 q=(rd*t-center)/radius;
   float f=length(q);
   if(f>1.21 && f<2.35) {
     float shade = dot(q,light)<0. ? smoothstep(.985,1.01,length(cross(q,light))) : 1.;
     float a=smoothstep(1.21,1.59,f)*(.48+.34*noise(vec2(28.*f,5.))+.15*sin(167.*f));
     a*= 1.-.93*smoothstep(1.88,1.93,f)*(1.-smoothstep(1.97,2.01,f));
     a*= 1.-.5*smoothstep(2.,2.05,f);
     a+=.4*(1.-smoothstep(.002,.008,abs(f-2.29)));
     c=mix(c,mix(vec3(.19,.16,.26),vec3(1.,.815,.64),shade),a*(.52+.48*h)*smoothstep(0.,.045,2.35-f));
   }
 }
 return c;
}
vec3 moonGlow(vec3 rd, vec4 m, vec3 col){
 if(m.w<=0.) return vec3(0.);
 float dm=dot(rd,normalize(m.xyz));
 if(dm<.85) return vec3(0.);
 float ang=acos(min(dm,1.));
 vec3 c=col*(.06*exp(-ang*10.)+.3*exp(-ang*55.))*(.55+.45*stars);
 float r=max(m.w,px);
 if(ang<r){
  vec3 e1=normalize(cross(m.xyz,vec3(0.,1.,0.)));
  vec2 q=vec2(dot(rd,e1),dot(rd,cross(e1,normalize(m.xyz))))/r;
  float pat=.6*noise(q*3.+vec2(7.))+.4*noise(q*9.);
  c+=col*(1.2+1.3*pat)*(.7+.3*sqrt(1.-min(dot(q,q),1.)))*(m.w/r)*(m.w/r);
 }
 return c;
}
void main(){
 vec3 r=normalize(ray);
 float y=max(0.,r.y);
 float d=length(r-sun);
 vec3 base=mix(horizon,middle,1.-exp(-y*5.));
 base=mix(base,top,1.-exp(-y*y*5.8));
 vec3 c=base;
 vec2 uv=r.xz/(.09+y);
 vec2 s=r.xz/(1.+r.y+.0001)*1200.;
 float spark=texture2D(mapNoise,(floor(s)+.5)/256.).x;
 c+=stars*smoothstep(.17,.61,y)*step(.997,spark)*max(0.,1.-length(fract(s)-.5)*2.)*(.5+.5*noise(s*.03));
 if(planetRadius>0.) c=saturn(r,c);
 float a=fbm(uv*1.8+fbm(uv*1.2)*1.4);
 float b=fbm(uv*vec2(2.3,8.)+a*3.);
 float clouds=smoothstep(.41,.73,.7*a+.3*b)*cloud;
 vec3 grey=mix(vec3(.36,.299,.395),vec3(.07,.13,.23),smoothstep(0.,.45,y));
 vec3 edge=mix(halo,base*1.3,smoothstep(.09,.43,y));
 c=mix(c,mix(edge,grey,smoothstep(.46,.77,a)),clouds*.84*smoothstep(.0,.11,y));
 c+=halo*exp(-d*4.9)*vec3(.68,.38,.195);
 c+=halo*exp(-d*12.)*vec3(.74,.47,.23);
 c+=vec3(.78,.71,.62)*exp(-34.*d);
 c+=vec3(1.8,1.9,1.75)*(1.-smoothstep(.016,.019,d));
 gl_FragColor=vec4(pow(max(c,0.),vec3(2.2))+moonGlow(r,moonA,moonColA)+moonGlow(r,moonB,moonColB),1.);
}`

// The sky's uniforms from a world preset (sun, planet, its ring axis and light, moons, colours): display colours.
function skyUniforms(o, size) {
  const moon = (i) => (o.moons?.[i] ? [...o.moons[i].dir, o.moons[i].r] : [0, 1, 0, 0])
  const moonCol = (i) => (o.moons?.[i] ? o.moons[i].color : [0, 0, 0])
  return {
    sun: new T.Vector3(...o.sun).normalize(),
    planet: o.planet ?? [0.235, 0.214, -1],
    planetRadius: o.planetRadius ?? 0,
    planetAxis: o.planetAxis ?? [-0.36, 0.86, 0.366],
    planetLight: o.planetLight ?? [-1, -0.28, -0.32],
    moonA: new T.Vector4(...moon(0)),
    moonB: new T.Vector4(...moon(1)),
    moonColA: moonCol(0),
    moonColB: moonCol(1),
    px: 2 / size,
    top: o.top ?? [0.035, 0.089, 0.19],
    middle: o.middle ?? [0.36, 0.42, 0.58],
    horizon: o.horizon ?? [1, 0.644, 0.378],
    halo: o.halo ?? [1, 0.85, 0.62],
    cloud: o.cloud ?? 1,
    stars: o.stars ?? 1,
  }
}
// Bake the sky of a preset into a cube render target (the WebGL2 stage's background, gl-stage.js).
export function skyCube(renderer, preset, size = 256) {
  const skyScene = new T.Scene()
  const mapNoise = noiseMap()
  const material = new T.ShaderMaterial({
    uniforms: Object.fromEntries(Object.entries({ ...skyUniforms(preset, size), mapNoise }).map(([k, value]) => [k, { value }])),
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 ray;
      void main(){ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: sky,
  })
  const box = new T.BoxGeometry(2, 2, 2)
  skyScene.add(new T.Mesh(box, material))
  const cube = new T.WebGLCubeRenderTarget(size, { type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType })
  new T.CubeCamera(0.01, 10, cube).update(renderer, skyScene)
  material.dispose()
  box.dispose()
  mapNoise.dispose()
  return cube
}

export function atmosphere(
  renderer,
  scene,
  {
    sun,
    planet = [0.235, 0.214, -1],
    planetRadius = 0,
    top = [0.035, 0.089, 0.19],
    middle = [0.36, 0.42, 0.58],
    horizon = [1, 0.644, 0.378],
    halo = [1, 0.85, 0.62],
    cloud = 1,
    stars = 1,
    fog = ['#cf8c79', 70, 310],
    skySize = 864,
    ambient = 1.5,
    light = 3.1,
  },
) {
  const direction = new T.Vector3(...sun).normalize()
  const skyScene = new T.Scene()
  const mapNoise = noiseMap()
  const material = new T.ShaderMaterial({
    uniforms: Object.fromEntries(
      Object.entries({ ...skyUniforms({ sun, planet, planetRadius, top, middle, horizon, halo, cloud, stars }, skySize), mapNoise }).map(([k, value]) => [
        k,
        { value },
      ]),
    ),
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 ray;
      void main(){ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: sky,
  })
  const box = new T.BoxGeometry(2, 2, 2)
  skyScene.add(new T.Mesh(box, material))
  const cube = new T.WebGLCubeRenderTarget(skySize, {
    type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
    generateMipmaps: true,
    minFilter: T.LinearMipMapLinearFilter,
  })
  const camera = new T.CubeCamera(0.01, 10, cube)
  camera.update(renderer, skyScene)
  material.dispose()
  box.dispose()
  mapNoise.dispose()
  scene.background = cube.texture
  scene.fog = new T.Fog(...fog)
  const key = new T.DirectionalLight(0xffd5ab, light)
  key.position.copy(direction).multiplyScalar(100)
  const fill = new T.HemisphereLight(0xc2dfff, 0x785e72, ambient)
  scene.add(key, fill)
  return () => cube.dispose()
}

export function ocean({
  sun,
  wave = 1,
  deep = '#072436',
  size = 1300,
  resolution = 480,
  surface,
  river = false,
  sky,
}) {
  const segments = surface?.segments ?? 1
  const geometry = new T.PlaneGeometry(size, size, segments, segments)
  if (surface) {
    const vertices = geometry.attributes.position
    function axis(x) {
      const u = Math.abs(x) / (size * 0.5),
        k = surface.extent / 0.8
      return Math.sign(x) * (u * k + Math.pow(Math.max(0, (u - 0.8) * 5), 4) * (size * 0.5 - k))
    }
    for (let i = 0; i < vertices.count; i++)
      vertices.setXYZ(i, axis(vertices.getX(i)), axis(vertices.getY(i)), 0)
  }
  const water = new Reflector(geometry, {
    textureWidth: resolution,
    textureHeight: Math.round(resolution * 0.68),
    multisample: 0,
    shader: {
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
      vertexShader: `
        uniform mat4 textureMatrix;
        uniform float time;
        ${surface?.common ?? ''}
        ${surface?.displace ?? ''}
        varying vec4 proj; varying vec3 wp;
        void main(){
          proj=textureMatrix*vec4(position,1.);
          wp=(modelMatrix*vec4(position,1.)).xyz;
          ${surface ? 'wp.y+=elevation(wp.xz);' : ''}
          gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
        }`,
      fragmentShader: `
        uniform float time,wave;
        uniform vec3 sun,deep;
        varying vec4 proj; varying vec3 wp;
        uniform sampler2D tDiffuse;
        ${river && sky ? 'uniform samplerCube sky;' : ''}
        ${noise}
        ${surface?.common ?? ''}
        vec2 waves(vec2 q,float t){
          vec2 n=vec2(0.);
          float a=.46;
          for(int i=0;i<5;i++){
            n+=a*vec2(noise(q+vec2(t,0.)),noise(q*1.07-vec2(0.,t)));
            q=q*2.08+1.3;t*=1.51;a*=.55;
          }
          return n-.48;
        }
        void main(){
          vec3 dir=normalize(cameraPosition-wp);
          float dist=distance(wp,cameraPosition);
          vec2 q=wp.xz*vec2(${river ? '1.13,.33' : '.35,1.21'})/wave;
          vec2 n=waves(q+.88*noise(q*.16),time*.47);
          float ripple= .62+.38*min(1.,90.*wave/dist);
          ${
            surface
              ? `
          vec3 gn=normalize(cross(dFdx(wp),dFdy(wp)));
          n+=gn.xz*1.42;
          `
              : ''
          }
          vec2 uv=proj.xy/proj.w+n*vec2(${river ? '.013,.059' : '.038,.125'})*ripple;
          vec3 refl=texture2D(tDiffuse,clamp(uv,.001,.999)).rgb;
          vec3 normal=normalize(vec3(n.x*.26,1.,n.y*.36));
          float f=.26+.64*pow(1.-clamp(dot(dir,normal),0.,1.),4.);
          vec3 r=reflect(-dir,normal);
          float s=clamp(dot(r,sun),0.,1.);
          vec3 col=mix(deep,refl*vec3(.83,.88,1.),f);
          col+=vec3(1.,.58,.21)*(pow(s,2200.)*2.+.12*pow(s,110.));
          ${
            river && sky
              ? `
          vec3 horizon=vec3(wp.x-cameraPosition.x,.00001,wp.z-cameraPosition.z);
          col=mix(col,textureCube(sky,horizon).rgb,smoothstep(213.,460.,length(horizon)));
          `
              : ''
          }
          ${surface?.color ?? ''}
          gl_FragColor=vec4(col,1.);
          #include <colorspace_fragment>
        }`,
    },
  })
  const mapNoise = noiseMap()
  const uniforms = water.material.uniforms
  Object.assign(uniforms, {
    mapNoise: { value: mapNoise },
    time: { value: 0 },
    sun: { value: new T.Vector3(...sun).normalize() },
    deep: { value: new T.Color(deep) },
    wave: { value: wave },
    ...(river && sky ? { sky: { value: sky } } : {}),
    ...surface?.uniforms,
  })
  water.rotation.x = -Math.PI / 2
  water.animate = (t) => {
    uniforms.time.value = t
    surface?.update(t)
  }
  water.maxInterval = surface ? 2 : 5
  const reflect = water.onBeforeRender.bind(water)
  let dirty = true,
    frame = 0
  water.refresh = (changed) => {
    dirty ||= changed
  }
  // The reflector computes a clipped mirror camera. Keep the static
  // landscape's colour and depth in its target until that camera moves.
  // Small moving objects can then be drawn against it independently.
  const fixed = water.getRenderTarget()
  const live = fixed.clone()
  fixed.depthTexture = new T.DepthTexture(fixed.width, fixed.height)
  const copy = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { color: { value: fixed.texture }, depth: { value: fixed.depthTexture } },
      depthFunc: T.AlwaysDepth,
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `
      varying vec2 v;
      uniform sampler2D color,depth;
      void main(){
        gl_FragColor=texture2D(color,v);
        gl_FragDepth=texture2D(depth,v).x;
      }`,
    }),
  )
  copy.frustumCulled = false
  water.onBeforeRender = (renderer, scene, camera) => {
    // Keep compatibility with direct use outside the viewer's ViewCache.
    if (!water.toggleForeground) {
      uniforms.tDiffuse.value = fixed.texture
      reflect(renderer, scene, camera)
      dirty = true
      return
    }
    if (!dirty && ++frame % (water.interval || 1)) return
    const autoClear = renderer.autoClear
    const originalTarget = renderer.getRenderTarget()
    try {
      if (dirty) {
        water.toggleBackground(true)
        water.toggleForeground(false)
        renderer.autoClear = true
        try {
          reflect(renderer, scene, camera)
          dirty = false
        } finally {
          water.toggleBackground(false)
          water.toggleForeground(true)
        }
      }
      water.visible = false
      renderer.autoClear = false
      renderer.setRenderTarget(live)
      renderer.render(copy, water.camera)
      const omit = water.interval > 1 && surface?.skipReflection
      const wasVisible = omit?.visible
      if (omit) omit.visible = false
      try {
        renderer.render(scene, water.camera)
      } finally {
        if (omit) omit.visible = wasVisible
      }
      uniforms.tDiffuse.value = live.texture
    } finally {
      renderer.setRenderTarget(originalTarget)
      renderer.autoClear = autoClear
      water.visible = true
    }
  }
  const original = water.dispose
  water.dispose = () => {
    mapNoise.dispose()
    copy.material.dispose()
    copy.geometry.dispose()
    live.dispose()
    original()
  }
  return water
}

// A single pass over the holes in the district's land mesh. A lit rectangular
// surface can lend its image to the water without a second view of the scene.
export function dockWater(world) {
  const layer = world.objects?.get('water')
  const district = world.londonMap
  if (!layer || !district?.bounds) return null
  const { scale, bounds: { x0, x1, z0, z1 } } = district
  const n = world.globe ? 12 : 1
  const geometry = new T.PlaneGeometry(x1 - x0, z1 - z0, n, n)
  const p = geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + (x0 + x1) / 2
    const z = -p.getY(i) + (z0 + z1) / 2
    const y = world.globe?.seaY(x, z) ?? 0
    p.setXYZ(i, x * scale, y * scale, z * scale)
  }
  geometry.deleteAttribute('normal')
  geometry.deleteAttribute('uv')
  const uniforms = {
    ...T.UniformsUtils.clone(T.UniformsLib.fog),
    mapNoise: { value: noiseMap() },
    sky: { value: null },
    deep: { value: new T.Color() },
    sun: { value: new T.Vector3() },
    time: { value: 0 },
    panel: { value: null },
    lit: { value: false },
    toPanel: { value: new T.Matrix4() },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    fog: true,
    toneMapped: false,
    vertexShader: `
      #include <fog_pars_vertex>
      varying vec3 wp;
      void main(){
        wp=(modelMatrix*vec4(position,1.)).xyz;
        vec4 mvPosition=viewMatrix*vec4(wp,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <fog_pars_fragment>
      uniform samplerCube sky;
      uniform sampler2D panel;
      uniform mat4 toPanel;
      uniform bool lit;
      uniform vec3 sun,deep;
      uniform float time;
      varying vec3 wp;
      ${noise}
      void main(){
        vec3 eye=cameraPosition-wp;
        vec3 viewDir=normalize(eye);
        float wave=1.-smoothstep(15.,100.,length(eye));
        vec2 q=wp.xz*vec2(2.4,5.8);
        float t=.55*time;
        vec2 n=vec2(noise(q+vec2(t,0.)),noise(q.yx+vec2(-t,0.)))-.5;
        n+=.55*(vec2(noise(q*2.4-t),noise(q*2.1+t))-.5);
        vec3 normal=normalize(vec3(.09*n.x*wave,1.,.14*n.y*wave));
        vec3 ray=reflect(-viewDir,normal);
        float f=.12+.65*pow(1.-clamp(dot(viewDir,normal),0.,1.),4.);
        vec3 light=textureCube(sky,ray).rgb*vec3(.6,.73,.86);
        if(lit){
          vec3 origin=(toPanel*vec4(wp,1.)).xyz;
          vec3 dir=(toPanel*vec4(ray,0.)).xyz;
          if(origin.z>0. && dir.z<-.0001){
            vec2 uv=origin.xy-dir.xy*(origin.z/dir.z);
            if(all(lessThan(abs(uv-.5),vec2(.5))))light=texture2D(panel,mix(vec2(.035),vec2(.965),uv)).rgb;
          }
        }
        float s=clamp(dot(ray,sun),0.,1.);
        vec3 rgb=mix(deep,light,f)+vec3(1.,.74,.41)*pow(s,650.);
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  })
  const mesh = new T.Mesh(geometry, material)
  mesh.name = 'Dock water'
  mesh.userData.glFallback = true
  mesh.raycast = () => {}
  layer.add(mesh)
  const inverse = new T.Matrix4()
  return {
    update(sky) {
      const { preset, waterPanel: panel } = world
      mesh.visible = !!sky && preset.water !== false
      uniforms.sky.value = sky
      uniforms.panel.value = panel?.map ?? null
      uniforms.lit.value = !!panel
      if (!mesh.visible || !layer.visible) return
      uniforms.deep.value.set(preset.deep)
      uniforms.sun.value.fromArray(preset.sun).normalize()
      uniforms.time.value = world.time
      if (panel) {
        const { object, reverse, width, height, y, z } = panel
        object.updateWorldMatrix(true, false)
        inverse.copy(object.matrixWorld).invert()
        uniforms.toPanel.value.set(
          (reverse ? -1 : 1) / width, 0, 0, .5,
          0, -1 / height, 0, .5 + y / height,
          0, 0, 1, -z,
          0, 0, 0, 1,
        ).multiply(inverse)
      }
    },
    dispose() {
      mesh.removeFromParent()
      geometry.dispose()
      material.dispose()
      uniforms.mapNoise.value.dispose()
    },
  }
}
