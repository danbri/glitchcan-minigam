import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Vector3,
} from 'three'

// Sample pigment and pores in rest coordinates. They follow the deformation
// across the whole surface and never move with the viewpoint or water.
function pores() {
  let seed = 1879
  const data = Uint8Array.from({ length: 256 * 256 * 4 }, () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed >>> 24
  })
  const map = new DataTexture(data, 256, 256)
  map.wrapS = map.wrapT = RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = LinearMipmapLinearFilter
  map.magFilter = LinearFilter
  map.needsUpdate = true
  return map
}

export function whaleSkin(sun, sky) {
  const surface = pores()
  const material = new ShaderMaterial({
    name: 'Wet humpback skin',
    fog: true,
    defines: sky?.isCubeTexture ? { SKY_CUBE: 1 } : {},
    uniforms: {
      ...UniformsUtils.clone(UniformsLib.fog),
      sunlight: { value: new Vector3(...sun).normalize() },
      pores: { value: surface },
      sky: { value: sky },
    },
    vertexShader: `
      #include <skinning_pars_vertex>
      #include <fog_pars_vertex>
      attribute vec4 trait;
      varying vec3 p,wp,worldN,bodyY;
      varying vec4 info;
      void main(){
        vec3 transformed=position;
        vec3 objectNormal=normal;
        #include <skinbase_vertex>
        #include <skinning_vertex>
        #include <skinnormal_vertex>
        p=position;
        info=trait;
        worldN=mat3(modelMatrix)*objectNormal;
        bodyY=mat3(modelMatrix)*mat3(skinMatrix)*vec3(0.,1.,0.);
        wp=(modelMatrix*vec4(transformed,1.)).xyz;
        vec4 mvPosition=viewMatrix*vec4(wp,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <fog_pars_fragment>
      uniform vec3 sunlight;
      uniform sampler2D pores;
      #ifdef SKY_CUBE
        uniform samplerCube sky;
      #endif
      varying vec3 p,wp,worldN,bodyY;
      varying vec4 info;
      float bell(float x){return exp(-x*x);}
      vec4 sampleNoise(vec3 pos){
        // Two oblique projections avoid streaks wrapping around the flanks.
        vec4 a=texture2D(pores,(pos.xy+pos.z*vec2(.377,-.827))/256.);
        vec4 b=texture2D(pores,(pos.xz+pos.y*vec2(-.43,.81))/256.);
        return clamp((a+b-.24)*.658,0.,1.);
      }
      void main(){
        vec3 v=normalize(cameraPosition-wp);
        vec3 n=normalize(worldN);
        vec3 l=sunlight;
        vec4 macro=sampleNoise(p*2.8);
        vec4 medium=sampleNoise(p*11.7+macro.rgb*.63);
        vec4 fine=sampleNoise(p*38.4);
        vec4 micro=sampleNoise(p*140.);
        float shade=.44*macro.x+.26*medium.x+.18*fine.x+.12*micro.x;
        float edge=.55*macro.y+.28*medium.y+.17*fine.y-.5;
        float id=floor(info.x+.5);
        float pigment=0.;
        float relief=1.;
        float cavity=1.;
        float seam=0.;
        if (id<.5){
          float x=p.x,a=info.y,d=info.z;
          float flank=mix(2.32,2.77,smoothstep(-4.6,-1.,x))+.09*cos(2.7*x);
          float border=mix(a-flank,.84-info.w,smoothstep(-.3,3.9,x));
          float frost=smoothstep(-.12,.12,border+edge*.73+.035*sin(x*8.+p.z*8.));
          float lightSpot=smoothstep(.53,.71,shade)*smoothstep(1.81,2.54,a);
          pigment=(.87*frost+.26*lightSpot)*(.67+.33*smoothstep(-4.,.5,x));
          pigment*=1.-.76*smoothstep(6.16,7.1,x);

          // 30 throat pleats widen to accommodate the distensible pouch.
          // Fade them out below a pixel to keep their silhouette stable.
          float groove=(info.w*15.5+.074*sin(x*2.+a*2.4))*6.283185;
          float fade=1.-smoothstep(1.45,4.65,fwidth(groove));
          float extent=smoothstep(-1.4,.4,x)*(1.-smoothstep(5.8,6.88,x));
          float present=extent*(1.-smoothstep(.89,1.03,info.w));
          float valley=pow(clamp(.5+.5*cos(groove),0.,1.),4.);
          relief=1.-present*mix(.19,.66*valley,fade);
          vec3 axis=normalize(bodyY);
          vec3 t=axis-dot(axis,n)*n;
          float bump=sin(groove)*(.18+.95*valley);
          n=normalize(n-t*(present*fade*bump));
          // The corner of the mouth sits just behind the lower lip.
          seam=smoothstep(3.07,3.31,x)*(1.-smoothstep(6.9,7.1,x));
          float cleft=(1.-smoothstep(.019,.052,abs(d)))*seam;
          pigment=max(pigment,.34*bell((d-.083)*17.)*seam);
          cavity*=1.-.96*cleft;
          cavity*=1.-.58*bell((x-3.11)*3.04)*bell((a-1.76)*5.);
          cavity*=1.-.71*bell((x-1.51)*.89)*bell((a-2.05)*2.24);
          cavity*=1.-.34*bell((x-3.54)*3.4)*bell(a*7.);
        } else if (id<1.5){
          float u=info.y;
          pigment=smoothstep(.08,.39,u)*smoothstep(-.13,.17,.15+info.z*.65-info.w*.41+edge+.17*sin(13.*u));
          pigment=max(pigment,smoothstep(.65,.9,u+edge*.22));
          cavity*=.45+.55*smoothstep(.02,.45,u);
        } else if(id<2.5){
          pigment=(1.-smoothstep(-.48,.22,info.w))*
            smoothstep(.07,.46,info.y)*smoothstep(-.06,.23,info.z*.38+edge+.23);
          pigment+=.21*(1.-smoothstep(-1.,-.72,info.z));
        }
        vec3 slate=mix(vec3(.006,.011,.017),vec3(.041,.064,.088),smoothstep(.07,.88,shade));
        vec3 ivory=mix(vec3(.26,.31,.32),vec3(.76,.827,.779),shade);
        vec3 base=mix(slate,ivory,clamp(pigment,0.,1.));
        // Broken pale speckles, tiny abrasions and thin healed rake marks.
        float freckle=smoothstep(.80,.91,medium.g*.25+fine.b*.55+micro.x*.2);
        base+=vec3(.21,.208,.185)*freckle;
        float line=p.y-.12*p.z+.23*p.x+.02*medium.z;
        float scar=bell((line+.09)*78.)+.72*bell((line+.165)*113.)+.61*bell((line+.25)*110.);
        base+=vec3(.19,.20,.21)*scar*bell((p.x-1.6)*2.1)*smoothstep(.14,.8,shade);
        if(id==4.)base=vec3(.008,.014,.018);
        if(id==5.)base=vec3(.068,.045,.018);
        if(id==6.)base=vec3(.002);
        if(id==7.)base=vec3(1.8);
        if(id==8.)base*=.73;
        if(id==9.)base=vec3(.46,.412,.312)*(.4+shade);
        vec3 perturb=(micro.xyz-.5)*.119+(fine.xyz-.5)*.055+(medium.xyz-.5)*.027;
        if(id>=4.&&id<=7.) perturb*=.08;
        n=normalize(n+perturb-n*dot(n,perturb));

        // Wet surfaces pick up skylight at grazing angles, a broad overcast
        // reflection on the shoulders and a much sharper solar highlight.
        float nv=clamp(dot(n,v),0.,1.);
        float nl=max(dot(n,l),0.);
        vec3 h=normalize(v+l);
        float nh=clamp(dot(n,h),0.,1.);
        float fresnel=.024+.58*pow(1.-nv,4.);
        vec3 r=reflect(-v,n);
        vec3 bounce=mix(vec3(.028,.093,.144),vec3(.38,.635,.86),smoothstep(-.85,.8,r.y));
        #ifdef SKY_CUBE
          vec3 env=textureCube(sky,r,3.7+1.3*shade).rgb;
          bounce=mix(bounce,min(env,vec3(1.48,1.15,.94)),.69*smoothstep(-.12,.27,r.y));
        #endif
        vec3 ambient=mix(vec3(.116,.212,.267),vec3(.65,.81,.94),clamp(.52+.49*n.y,0.,1.));
        vec3 diffuse=base*relief*(ambient+vec3(1.19,1.,.78)*nl);
        float spec=.88*pow(nh,50.)+4.7*pow(nh,360.);
        vec3 sheen=vec3(.45,.69,.99)*pow(max(dot(n,normalize(vec3(-.44,.84,.59))),0.),21.)*.112;
        vec3 reflection=bounce*fresnel+sheen+vec3(1.,.78,.54)*spec*smoothstep(0.,.36,nl);
        float wetLine=.68+.32*smoothstep(-.04,.59,wp.y);
        vec3 rgb=(diffuse+reflection)*cavity*wetLine;
        gl_FragColor=vec4(rgb,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  })
  material.addEventListener('dispose', () => surface.dispose())
  return material
}
