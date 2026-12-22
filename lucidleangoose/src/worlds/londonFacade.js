import * as T from 'three'

// Quantities in this module are metres before the London layer's 1:10 transform.
// Distinguish parts by footprint and height, never by their order in the extract.
export const material = {
  office: 0,
  limestone: 1,
  brick: 2,
  apartment: 3,
  stainless: 4,
  diagrid: 5,
  pinnacle: 6,
}
export function schedule(x, z, h, base, floors, style) {
  const seed = (Math.abs(Math.floor(x * 43 + z * 197)) % 997) + 1
  const extent = h - base
  const canada = Math.hypot(x, z) < 45 && (h === 194 || h === 210)
  const pinnacle = Math.hypot(x + 409, z - 254) < 4 && h > 230
  const waterfront = x < -490 && x > -680 && z > -295 && z < -80
  const domestic = floors > 0 && extent / floors < 3.65
  let kind = material.office
  if (canada) kind = material.stainless
  else if (style === 'diamond') kind = material.diagrid
  else if (pinnacle) kind = material.pinnacle
  else if (waterfront || h < 48)
    kind = h < 25 || (seed % 5 === 0 && h < 42) ? material.brick : material.limestone
  else if (domestic) kind = material.apartment
  // A floor count on a multipart building can describe a whole tower, or a small
  // inset within it. Do not stretch windows over a plant room or many storeys.
  const nominal = domestic || h < 35 ? 3.15 : 4.05
  const good = floors > 0 && extent / floors >= 2.5 && extent / floors < 5.3
  const levels = good ? floors : Math.max(1, Math.round(extent / nominal))
  return { kind, levels, seed: canada ? 721 : seed, levelsFromData: good }
}

export function layout(length, kind) {
  const pitch = [1.55, 1.83, 2.6, 1.8, 1.52, 1.52, 1.54][kind]
  // Each facade ends on a frame. Newfoundland's braces span 12 m per diamond.
  const diamonds = kind === material.diagrid ? Math.max(1, Math.round(length / 12)) : 0
  const columns = diamonds ? diamonds * 8 : Math.max(1, Math.round(length / pitch))
  return { columns, diamonds }
}

// One north-up, linear atlas for both the reflected city and the roofs.
// Red holds roof elevation above the quay in metres. Green identifies the
// underlying material. Blue measures the proximity of a parapet. Store the
// footprints once so that a reflected outline follows the actual site plan.
const atlases = new WeakMap()
export function rooftops(data) {
  if (atlases.has(data)) return atlases.get(data)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 2048
  const ctx = canvas.getContext('2d', { alpha: false })
  ctx.translate(canvas.width / 2, canvas.height / 2)
  // The source coordinates are decimetres. Cover a region 3072 m across.
  const scale = canvas.width / 30720
  ctx.scale(scale, scale)
  function outline(p, close = true) {
    ctx.moveTo(p[0], p[1])
    for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1])
    if (close) ctx.closePath()
  }
  function patches(list, tag) {
    ctx.fillStyle = 'rgb(0,' + tag + ',0)'
    for (const polygon of list ?? []) {
      ctx.beginPath()
      for (const ring of polygon) outline(ring)
      ctx.fill('evenodd')
    }
  }
  patches(data.land, 8)
  patches(data.parks, 16)
  ctx.lineJoin = 'round'
  ctx.lineWidth = 60
  ctx.strokeStyle = 'rgb(0,24,0)'
  ctx.beginPath()
  for (const [, p] of data.roads ?? []) outline(p, false)
  ctx.stroke()
  for (const [h, base, floors, style, p] of [...data.buildings].sort((a, b) => a[0] - b[0])) {
    if (style === 'spire') continue
    let x = 0,
      z = 0
    for (let i = 0; i < p.length; i += 2) {
      x += p[i]
      z += p[i + 1]
    }
    const { kind, seed } = schedule(x / (5 * p.length), z / (5 * p.length), h, base, floors, style)
    const tag = 40 + kind * 30 + (seed % 23)
    const rgb = 'rgb(' + Math.round(h) + ',' + tag + ','
    ctx.beginPath()
    outline(p)
    ctx.fillStyle = rgb + '0)'
    ctx.fill()
    // Inner strokes preserve the exact exterior and provide a cheap,
    // filtered inset for coping, maintenance paths and plant setbacks.
    ctx.save()
    ctx.clip()
    ctx.lineWidth = 76
    ctx.strokeStyle = rgb + '76)'
    ctx.stroke()
    ctx.lineWidth = 20
    ctx.strokeStyle = rgb + '255)'
    ctx.stroke()
    ctx.restore()
  }
  const texture = new T.CanvasTexture(canvas)
  texture.flipY = false
  texture.generateMipmaps = false
  texture.minFilter = T.LinearFilter
  atlases.set(data, texture)
  return texture
}

export function facadeMaterial(data, sky, sun) {
  const field = rooftops(data)
  const shader = new T.ShaderMaterial({
    name: 'Docklands façades',
    vertexColors: true,
    fog: true,
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.fog),
      skyline: { value: field },
      sky: { value: sky },
      sun: { value: new T.Vector3(...sun).normalize() },
    },
    vertexShader: `
      #include <fog_pars_vertex>
      attribute vec4 wall;
      attribute vec4 panel;
      varying vec4 face;
      flat varying vec4 info;
      varying vec3 viewDir, tint, metres;
      varying vec3 planeNormal;
      void main(){
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        viewDir=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
        metres=position;
        tint=color;
        face=wall;
        info=panel;
        planeNormal=vec3(-sin(wall.z),0.,-cos(wall.z));
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <fog_pars_fragment>
      varying vec4 face;
      flat varying vec4 info;
      varying vec3 viewDir, tint, metres;
      varying vec3 planeNormal;
      uniform samplerCube sky;
      uniform sampler2D skyline;
      uniform vec3 sun;

      float rng(vec2 p){
        vec3 h=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
        h+=dot(h,h.yzx+33.33);
        return fract((h.x+h.y)*h.z);
      }
      // Integrate a repeating line over the pixel footprint. The average
      // remains correct when several mullions fall inside a single pixel.
      float band(float x,float width,float span) {
        float s=max(.0001,span);
        vec2 p=x+width*.5+vec2(-.5,.5)*s;
        vec2 a=floor(p)*width+min(fract(p),width);
        return clamp((a.y-a.x)/s,0.,1.);
      }
      float occlusion(vec3 d) {
        vec3 pos=metres+planeNormal*4.;
        float shade=0., t=9.;
        for(int i=0;i<10;i++){
          vec3 q=pos+d*t;
          float roof=texture2D(skyline,clamp(q.xz/3072.+.5,.001,.999)).r*255.;
          shade=max(shade,smoothstep(-3.,4.,roof+3.8-q.y)*(1.-.0013*t));
          t*=1.54;
        }
        return clamp(shade,0.,1.);
      }
      void main(){
        vec2 uv=face.xy;
        float type=floor(face.w+.5), seed=info.z;
        vec3 N=planeNormal, V=normalize(viewDir);
        float cornice=info.y-uv.y;
        bool stone=type==1., brick=type==2., residential=type==3., steel=type==4., diamond=type==5., pinnacle=type==6.;
        float h=max(0.,metres.y-3.8);
        float openSky=smoothstep(0.,128.,h);
        float sunlight=max(0.,dot(N,sun));
        float silver=steel?.69:pinnacle?.39:.24;
        vec2 cell=floor(uv);
        vec2 fw=max(fwidth(uv),vec2(.0001));
        float detail=1.-smoothstep(.55,1.55,max(fw.x,fw.y));
        float n=rng(cell+vec2(seed,info.w));
        vec3 R=reflect(-V,N);
        // Slight panel bow and manufacturing variations against the sky.
        R.y+=(n-.5)*.028*detail;
        vec3 skyTint=textureCube(sky,normalize(R),2.5).rgb;
        float shade=occlusion(R);
        float grazing=pow(1.-clamp(dot(V,N),0.,1.),3.);
        float sunAngle=clamp(dot(normalize(R),sun),0.,1.);
        float city=dot(N,vec3(.36,0.,-.93));
        float side=.57+.43*city;
        float ao=(.41+.59*smoothstep(0.,62.,h))*(.52+.48*side);
        // Recessed lower elevations and obstructed views lose skylight.
        ao*=1.-.33*shade;
        if(sunlight>.01) sunlight*=1.-.89*occlusion(sun);
        vec3 backing=vec3(.025,.046,.078)*(.55+.45*side);
        vec3 skyGlass=skyTint*vec3(.27,.56,.91)*(.185+.34*openSky+.49*grazing);
        vec3 reflection=mix(min(skyGlass,vec3(1.55)),backing,.87*shade);
        reflection+=vec3(1.2,.52,.23)*pow(sunAngle,96.)*(1.-shade)*.65;
        vec3 glass=(reflection+tint*.35)*ao;
        glass*=.87+.25*mix(.5,n,detail);
        
        vec3 pale=vec3(.247,.263,.288)*(.37+.52*side)+vec3(.83,.48,.25)*sunlight;
        vec3 structure=(stone?pale:brick?vec3(.19,.094,.065)*(.64+.46*side):mix(tint*.46,pale,silver))*ao;
        if(steel)structure*=1.68;
        if(stone)structure*=.78+mod(seed,5.)*.054;
        // Floors share an occupancy bias. Suites share a run of blinds and
        // light temperature. A viewer moving past the wall sees the interior
        // through stationary window frames, with a small parallax offset.
        float suiteSize=brick||stone?2.:residential||pinnacle?3.:4.;
        vec3 tangent=vec3(N.z,0.,-N.x);
        vec2 interior=uv-.26*vec2(dot(V,tangent),V.y*.47)/max(.3,dot(N,V));
        float level=rng(vec2(cell.y,seed));
        float suite=floor(interior.x/suiteSize+level);
        float office=rng(vec2(suite+info.w,cell.y+seed));
        float daylight=.69*office+.31*level;
        float on=smoothstep(.66,.748,daylight);
        float blind=step(.7,n)*.42;
        float blindMask=smoothstep(.85-blind-fw.y*.5,.86-blind+fw.y*.5,fract(uv.y));
        vec3 warmth=mix(vec3(1.22,.676,.222),vec3(.68,.831,.91),smoothstep(.62,.96,rng(vec2(suite+seed,cell.y))));
        float threshold=band(interior.x,.09,fw.x);
        float ceiling=band(interior.y-.7,.095,fw.y);
        float indoor=(.37+.52*ceiling)*(.89+.16*n)*(1.-.85*threshold)*(1.-.81*blindMask);
        float lit=mix(.045,on*indoor,detail);
        glass+=warmth*lit*(1.-.31*openSky);
        // Opaque structural materials and exterior details at metre scale.
        float x=uv.x, y=uv.y;
        float rail=band(y,.077,fw.y);
        float bar=band(x,.063,fw.x);
        float spandrel=band(y,.235,fw.y);
        float fins=band(x/4.,.036,fw.x/4.);
        float edge=1.-smoothstep(.08,.25,min(x,info.x-x));
        vec3 rgb=mix(glass,structure*.56,spandrel);
        rgb=mix(rgb,structure*.3,bar);
        rgb=mix(rgb,structure,max(rail,max(fins,edge)));
        if(stone||brick) {
          float piers=band(x,brick?.44:.29,fw.x);
          float slabs=band(y,brick?.395:.293,fw.y);
          float reveal=band(x+.095,brick?.45:.31,fw.x);
          float header=band(y+.085,brick?.41:.32,fw.y);
          vec3 wall=structure*(1.-.35*band(y*4.,.07,fw.y*4.));
          wall*=1.-.25*band(x*2.,.048,fw.x*2.);
          wall+=pale*.19*band(y-.1,.05,fw.y);
          rgb*=1.-.55*max(reveal,header);
          rgb=mix(rgb,wall,max(piers,slabs));
        }
        if(stone){
          float sill=band(y-.145,.052,fw.y);
          rgb=mix(rgb,structure*1.5,sill);
          rgb*=1.-.32*band(x/4.,.12,fw.x/4.);
        }
        if(steel) {
          float column=band(x,.245,fw.x);
          float belt=band(y,.375,fw.y);
          rgb=mix(rgb,structure,max(column,belt));
          rgb=mix(rgb,structure*.36,band(y-.06,.037,fw.y));
          rgb=mix(rgb,structure*.5,band((y-1.)/12.,.065,fw.y/12.));
          rgb+=.32*structure*band(x-.045,.03,fw.x);
        }
        if(residential||pinnacle){
          float horizontal=band(y,.135,fw.y);
          float vertical=band(x/2.,.054,fw.x/2.);
          rgb=mix(rgb,pale*ao*.74,max(horizontal,vertical));
          if(pinnacle)rgb=mix(rgb,structure*.65,band((y-1.)/18.,.065,fw.y/18.));
        }
        if(diamond){
          // 8 panels across × 7.25 floors tall per structural diamond.
          // Both diagonals share the same phase at every corner.
          vec2 p=vec2(x/8.+y/7.25,x/8.-y/7.25);
          vec2 f=max(fwidth(p),vec2(.0001));
          float lattice=max(band(p.x,.081,f.x),band(p.y,.081,f.y));
          float sh=max(band(p.x+.061,.102,f.x),band(p.y-.061,.102,f.y));
          rgb*=1.-.52*sh;
          rgb=mix(rgb,pale*ao*(1.1+.46*side),lattice);
        }
        // Raised roof caps, service louvres, glazed retail lobbies.
        float parapet=1.-smoothstep(.12,.12+fw.y,cornice);
        rgb=mix(rgb,structure*1.32,parapet);
        if(cornice<1. && h>55. && !pinnacle && !diamond) {
          rgb=mix(rgb,structure*(.4+.53*band(y*10.,.36,fw.y*10.)),.77);
        }
        if (h<4.5)rgb=mix(glass*.89,structure,max(fins,rail));
        gl_FragColor=vec4(max(rgb,vec3(0.)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  })
  shader.addEventListener('dispose', () => field.dispose())
  return shader
}

// Roof membranes, metal seams and restrained tonal variation avoid flat, bright
// blue rooftops in oblique views. Project locally in metres across each building.
export function roofMaterial(sun, data) {
  return new T.ShaderMaterial({
    name: 'Docklands roofs',
    vertexColors: true,
    fog: true,
    side: T.DoubleSide,
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.fog),
      skyline: { value: data ? rooftops(data) : null },
      sun: { value: new T.Vector3(...sun).normalize() },
    },
    vertexShader: `
      #include <fog_pars_vertex>
      varying vec3 metres, tint;
      void main(){
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        tint=color; metres=position;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <fog_pars_fragment>
      varying vec3 metres,tint;
      uniform vec3 sun;
      float joint(vec2 p){
        vec2 d=abs(fract(p+.5)-.5);
        vec2 k=max(fwidth(p),vec2(.001));
        vec2 lines=clamp(min(d+.5*k,vec2(.015))-max(d-.5*k,vec2(-.015)),0.,1.)/k;
        return max(lines.x,lines.y);
      }
      void main(){
        vec2 p=mat2(.989,-.144,.144,.989)*metres.xz;
        vec3 N=normalize(cross(dFdx(metres),dFdy(metres)));
        float seams=joint(p*vec2(.39,.26));
        vec3 c=vec3(.047,.061,.084)+tint*.21;
        c*=1.-.65*seams;
        if(metres.y>213.9 && dot(metres.xz,metres.xz)<1600.){
          // Brushed steel cladding and horizontal vents at One Canada Square.
          float panel=joint(vec2(metres.y*.67,p.x*.73+p.y*.73));
          c=vec3(.21,.29,.36)+vec3(.94,.57,.29)*max(0.,dot(N,sun));
          c*=.88-.57*panel;
          c*=.9+.1*N.z;
        }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  })
}
