// Geometry carries the same per-wall schedule and lengths as the WebGL
// materials. London's layer scales metres by 0.1, so use local coordinates
// here. Titan's instance transforms already put the colony in world units.
export function classifyFacade(mesh, material = mesh.material) {
  if (!material?.isShaderMaterial) return 0
  const attrs = mesh.geometry?.attributes
  if (attrs?.wall && attrs.panel && material.uniforms?.skyline) return 1
  if (material.name === 'Docklands roofs') return 2
  if (material.name === 'Drift City facade') return 5
  if (material.name === 'Drift City stone facade') return 6
  if (material.name === 'Drift City organic facade') return 7
  if (attrs?.paving && material.uniforms?.occlusionMap) return 3
  if (mesh.isInstancedMesh && mesh.instanceColor && material.vertexShader?.includes('instanceColor'))
    return 4
  return 0
}

// Both atlases are unflipped canvas data, linear RGBA8. The skyline's red
// channel encodes building heights in metres, not a colour.
export function facadeMap(mesh, material = mesh.material) {
  const uniforms = material?.uniforms
  if (material?.name === 'Drift City facade' || material?.name === 'Drift City organic facade') return driftLife.texture
  return uniforms?.skyline?.value ?? uniforms?.occlusionMap?.value ?? null
}
/**
 * Drift's Life boards for the Drift City facade (life-board.js texels in a three DataTexture, red channel): set by the
 * world that steps them (titan-city.js), read here for the facade's albedo slot. A holder, not a material uniform:
 * the batches clone materials, and a cloned uniform texture would not see the world's updates.
 */
export const driftLife = { texture: null }

export const londonWindows = /* wgsl */ `
fn ldnHash(p:vec2f) -> f32 {
  let a=fract(p.xyx*vec3f(.1031,.103,.0973));
  let h=a+vec3f(dot(a,a.yzx+33.33));
  return fract((h.x+h.y)*h.z);
}

// Integrate the repeating feature across the full pixel footprint. Lines
// still contribute their mean coverage beyond the Nyquist limit.
fn ldnBand(x:f32,width:f32,span:f32) -> f32 {
  let s=max(.0001,span);
  let p=vec2f(x+width*.5)+vec2f(-.5,.5)*s;
  let a=floor(p)*width+min(fract(p),vec2f(width));
  return clamp((a.y-a.x)/s,0.,1.);
}

fn ldnAtlas(p:vec2f) -> vec3f {
  let uv=clamp(p/3072.+.5,vec2f(.0005),vec2f(.9995));
  return textureSampleLevel(albedo,albedoSampler,uv,0.).rgb;
}

// Registered aerial photograph. Keep the three-metre source as a broad
// colour layer on the ground. The outer strip fades to procedural terrain.
fn ldnPhoto(m:vec2f,lod:f32) -> vec4f {
  let uv=(m+vec2f(5150.,2000.))/vec2f(7500.,5600.);
  let edge=min(uv,1.-uv);
  let inside=smoothstep(0.,.017,min(edge.x,edge.y));
  if(inside<=0. || textureDimensions(aerial).x<2u){return vec4f(0.);}
  let col=textureSampleLevel(aerial,albedoSampler,uv,lod).rgb;
  return vec4f(col,inside);
}

// Trace the measured district in plan. Back off from the originating wall
// to avoid the interpolation footprint returning its own height. A short
// interval refinement catches nearby neighbours moving across a pane.
fn ldnTrace(m:vec3f,n:vec3f,d:vec3f) -> vec4f {
  let origin=m+n*1.85;
  let ground=max(0.,(origin.y-3.8)/max(.0001,-d.y));
  var t=3.5;
  var previous=0.;
  var horizon=0.;
  for(var i=0;i<13;i++){
    let q=origin+d*t;
    if(q.y>249. || t>ground){break;}
    let atlas=ldnAtlas(q.xz);
    let dh=atlas.r*255.+3.8-q.y;
    let hit=smoothstep(-1.2-t*.005,1.2+t*.005,dh);
    horizon=max(horizon,hit);
    if(hit>.55){
      var lo=previous;
      var hi=t;
      for(var j=0;j<3;j++){
        let mid=(lo+hi)*.5;
        let p=origin+d*mid;
        if(ldnAtlas(p.xz).r*255.+3.8>=p.y){hi=mid;}
        else{lo=mid;}
      }
      // Carry the interior texel's material, not the filtered edge colour.
      return vec4f(hi,atlas.g*255.,atlas.r*255.,horizon);
    }
    previous=t;
    t=t*1.45+1.;
  }
  if(d.y<-.001 && ground<900.){
    let atlas=ldnAtlas((origin+d*ground).xz);
    return vec4f(ground,atlas.g*255.,0.,1.);
  }
  return vec4f(t,0.,0.,horizon);
}

fn ldnSun(m:vec3f,n:vec3f,sun:vec3f) -> f32{
  let cosine=max(0.,dot(n,sun));
  if(cosine<.001){return 0.;}
  let offset=m+2.1*n;
  var shade=0.;
  var t=4.;
  for(var i=0;i<11;i++){
    let p=offset+t*sun;
    if(p.y>245.){break;}
    let h=ldnAtlas(p.xz).r*255.+3.8;
    shade=max(shade,smoothstep(-1.7-.018*t,1.7+.018*t,h-p.y));
    if(shade>.99){break;}
    t=t*1.52+2.;
  }
  return cosine*(1.-.92*shade);
}

fn ldnEnvironment(m:vec3f,n:vec3f,r:vec3f,hit:vec4f,detail:f32) -> vec3f {
  let sky=textureSampleLevel(citySky,albedoSampler,r,0.).rgb;
  let q=m+1.85*n+r*hit.x;
  let tag=hit.y;
  // Approximate a second bounce at the first hit. Project the window
  // rhythm in metres on that tower, independent of the foreground bays.
  let course=fract((q.y-3.8)*.267);
  let building=step(32.,tag);
  let pane=ldnHash(vec2f(floor((q.x+q.z)*.39),floor(q.y*.267)));
  let tint=fract(tag*.314);
  let masonry=step(67.,tag)*(1.-step(127.,tag));
  let glass=mix(vec3f(.069,.123,.17),vec3f(.304,.347,.352),tint);
  let stone=mix(vec3f(.32,.253,.183),vec3f(.104,.072,.058),tint);
  let bars=.6*step(.75,course)+.2*step(.86,fract((q.x+q.z)*.61));
  let textureFade=detail*(1.-smoothstep(30.,145.,hit.x));
  let wallTone=mix(glass,stone,masonry)*(.51+.49*smoothstep(0.,80.,q.y))
    *mix(1.,.57+bars+.38*pane,textureFade);
  let water=vec3f(.054,.128,.158);
  var terrain=select(water,vec3f(.19,.178,.16),tag>4.);
  if(tag>12.){terrain=select(vec3f(.07,.119,.049),vec3f(.089,.09,.1),tag>20.);}
  if(building<.5 && tag>4.){
    let photo=ldnPhoto(q.xz,1.);
    terrain=mix(terrain,photo.rgb,.56*photo.a);
  }
  let rooftop=1.-smoothstep(.1,2.,abs(q.y-hit.z-3.8));
  let land=mix(terrain,mix(wallTone,vec3f(.26,.273,.285),rooftop),building);
  let haze=smoothstep(40.,530.,hit.x);
  return mix(sky,mix(land,vec3f(.423,.521,.61),haze*.75),hit.w);
}

// Night survey from Greenland Pier. Work in window bays and storeys so
// azimuth, orbit distance, and the Thames mirror see the same occupied rooms.
// Adjacent panes share a suite, and entire office floors can close together.
fn ldnNightWindows(m:vec3f,tint:vec3f,face:vec4f,info:vec4f,v:vec3f) -> vec3f {
  let uv=face.xy;
  let fw=max(fwidth(uv),vec2f(.0001));
  let x=uv.x;
  let y=uv.y;
  let family=u32(round(face.w));
  let block=round(info.z);
  let wall=round(info.w);
  let bay=floor(x);
  let level=floor(y);
  let head=info.y-y;
  let edge=min(x,info.x-x);
  let stone=family==1u;
  let brick=family==2u;
  let steel=family==4u;
  let diamond=family==5u;
  let pinnacle=family==6u;
  let housing=family==3u || diamond || pinnacle || brick;
  let n=vec3f(-sin(face.z),0.,-cos(face.z));
  let tangent=vec3f(n.z,0.,-n.x);
  let facing=saturate(dot(v,n));
  let sideways=dot(v,tangent);
  let grazing=pow(1.-facing,3.);
  let aspect=.5+.5*dot(n,vec3f(-.81,0.,-.58));
  let r=reflect(-v,n);
  let sky=textureSampleLevel(citySky,albedoSampler,r,0.).rgb;
  let storey=ldnHash(vec2f(block,level+35.4));
  let district=ldnHash(vec2f(block,12.63));
  let riser=ldnHash(vec2f(bay+wall,block));
  let pane=ldnHash(vec2f(bay+wall,level+block));
  let tenants=select(3.+floor(5.*district),2.+floor(1.76*district),housing||stone);
  let shift=floor(ldnHash(vec2f(block+wall,13.))*tenants);
  let room=floor((bay+shift)/tenants);
  let address=vec2f(room+wall+7.,level+block);
  let suite=ldnHash(address);
  let colour=ldnHash(address+vec2f(15.82,37.1));
  let blind=ldnHash(address+vec2f(.2,11.7));
  let glazing=1.-smoothstep(.49,1.42,fw.x);
  let floors=1.-smoothstep(.61,1.6,fw.y);

  // Low iron glass, warm reflections on cladding and deep black lift cores.
  let high=smoothstep(4.,115.,m.y);
  let veil=(.06+.13*grazing)*(.24+.76*high);
  let dark=vec3f(.00134,.00142,.00189)+tint*.0033;
  var glass=dark*(.54+.37*riser+.24*storey+.24*pane)+sky*veil;
  var shell=mix(vec3f(.010,.009,.009),vec3f(.019,.018,.018),district)*(.29+.54*aspect);
  if(brick||stone){
    shell=mix(vec3f(.017,.012,.009),vec3f(.005,.0027,.0021),select(district*.4,.83,brick));
    shell*=.5+.69*aspect;
  }

  // Warm domestic lamps and tungsten corridors alternate with cooler
  // office luminaires. Keep the colour coherent across a whole suite.
  let warm=mix(vec3f(1.,.504,.188),vec3f(1.,.884,.608),colour);
  let white=mix(vec3f(1.,.871,.691),vec3f(.52,.745,1.),smoothstep(.3,.94,colour));
  let cool=select(smoothstep(.33,.84,storey),smoothstep(.887,.961,colour),housing);
  var kelvin=mix(warm,white,cool);
  var occupancy=.056+.128*district+.60*smoothstep(.68,.986,storey);
  if(housing){occupancy=.12+.14*district+.14*storey;}
  if(brick||stone){occupancy=.128+.145*district+.11*storey;}
  if(steel){occupancy=.09+.84*smoothstep(.32,.95,storey);}
  if(diamond){occupancy=.10+.12*storey;}
  if(pinnacle){
    // Landmark Pinnacle has narrow service ends and broad inhabited faces.
    occupancy=select(.24+.2*storey,.012+.027*storey,abs(n.z)>.8);
    if(abs(n.z)>.8 && (bay==4. || bay==10. || bay==11.)){occupancy=.068+.091*storey;}
    glass*=select(1.,.64,abs(n.z)>.8 && riser>.36);
    shell*=.49;
  }
  let roundTower=family==0u && block==294. && info.y>50.;
  if(roundTower){
    // Narrow apartments wrap around a curved facade. A separate
    // seed per bay avoids joining the short facets into stripes.
    occupancy=.048+.12*smoothstep(.47,.91,storey);
    kelvin=mix(warm,white,.14);
  }
  // The use and the hour (night-windows.js; docs/night-windows-data-20261215.md):
  // london.js puts the building's use code + 1 in 64ths in the fraction of
  // info.w (0: no use in the data). The window clock is draw.glow.xyz (homes,
  // offices, hotels) and draw.haze.xyz (civic, industrial, shops). With a use,
  // the lit share is the use's at the instant: offices, shops, civic and
  // industrial light whole floors (storey: the floor's hash), homes and hotels
  // rooms. Without one, the pattern above (set at a weekday 22:00, Moglob's
  // default clock) is scaled by its family's share now against 22:00.
  let coded=round(fract(info.w)*64.);
  let code=u32(max(coded,1.))-1u;
  let usage=select(0u,code&15u,coded>0.);
  let A=draw.glow;
  // (the hand-set towers, Landmark Pinnacle and the round tower, keep their pattern, by the clock)
  if(usage==0u || pinnacle || roundTower){
    occupancy*=select(A.y/.30,A.x/.36,housing||stone||brick||roundTower||usage==1u);
  }else if(usage==1u || usage==3u){
    occupancy=select(A.x,A.z,usage==3u)*(.75+.5*district);
  }else if(usage==8u){
    occupancy=.62;
  }else if(usage==5u){
    occupancy=.85;
  }else if(usage==9u){
    occupancy=0.;
  }else{
    let p=select(select(select(A.y,draw.haze.z,usage==4u),draw.haze.y,usage==6u),draw.haze.x,usage==7u);
    occupancy=select(.02+.1*p*district,.95,storey<p);
  }
  let lobby=1.-smoothstep(.88,1.12,y);
  // a shop ground floor (OSM shop or amenity in the outline) lit by the shops' hour, else a lobby
  let ground=select(.63,draw.haze.z*.9+.05,(code&16u)!=0u && coded>0.);
  occupancy=mix(occupancy,ground,select(lobby,0.,brick && (code&16u)==0u));
  let occupied=smoothstep(.947,1.035,occupancy+suite);
  let curtains=.061+.939*smoothstep(.048,.29,pane);
  let clear=select(1.,.035,riser<.065 && !steel);
  let dimmer=.203+2.27*blind*blind+.36*pane;
  var power=occupied*clear*curtains*dimmer;
  // Buildings along the near bank are mainly small residences.
  if(m.y<54. && (brick||stone||housing)){
    power*=.035+.94*smoothstep(.19,.43,ldnHash(address+vec2f(2.,3.1)));
  }
  if(pinnacle && abs(n.z)<.8 && level==round(info.y)-3.){power=1.6+1.74*pane;}
  if(roundTower){
    power*=.07+.93*smoothstep(.34,.65,ldnHash(vec2f(bay+wall*137.,level*7.8)));
    if(head<1.){power=0.;}
    if(level==round(info.y)-2. && bay>0.){power=.23+1.93*pane;}
    if(level==round(info.y)-3. && pane>.36){power=.68+1.69*pane;}
  }
  // Below a pixel per pane, integrate into suites first, then storeys.
  // Avoid a blanket of evenly bright windows in a distant aerial view.
  let suiteDetail=1.-smoothstep(.52,1.5,fw.x/tenants);
  power=mix(occupancy*.21,power,suiteDetail*floors);
  power*=.93-.56*grazing;

  // Recessed partitions slide against the front mullions. A shade cuts
  // off some of the light and silhouettes break up the lower window.
  let parallax=vec2f(sideways,.48*v.y)/max(.32,facing);
  let inner=uv-.42*parallax;
  let divider=ldnBand((inner.x+shift)/tenants,.064,fw.x/tenants);
  let ceiling=ldnBand(inner.y-.753,.091,fw.y);
  let slats=ldnBand(inner.y*24.,.42,fw.y*24.);
  let shadeTop=.96-.78*smoothstep(.47,.978,colour+.12*pane);
  let shade=smoothstep(shadeTop-.52*fw.y,shadeTop+.52*fw.y,fract(y));
  let sill=1.-smoothstep(.17,.36+.27*pane,fract(inner.y));
  let silhouette=sill*ldnBand(inner.x*1.8+.5*sill,.36,fw.x*1.8);
  let occlusion=(1.-.82*divider)*(1.-.78*silhouette)*(1.-.69*shade*(.64+.54*slats));
  let roomLight=kelvin*power*mix(.61,(.78+1.82*ceiling)*occlusion,glazing*floors);
  let width=select(select(.148,.23,steel),select(.29,.43,brick),brick||stone);
  let beam=select(select(.244,.35,steel),.397,brick||stone);
  let piers=ldnBand(x,width,fw.x);
  let floorslab=ldnBand(y,beam,fw.y);
  let slab=max(piers,floorslab);
  let rail=ldnBand(y-.083,.048,fw.y);
  let cap=ldnBand(x,.045,fw.x);
  let corner=1.-smoothstep(.055,.193+.28*fw.x,edge);
  var structure=shell*(.48+.34*rail+.5*cap+.23*riser+.28*corner);
  if(steel){
    // Red uplighting on the stainless piers and the skirt of the pyramid.
    let crimson=vec3f(.192,.020,.028)*smoothstep(104.,215.,m.y);
    structure+=crimson*(.40+rail*.46+.28*cap);
    glass+=crimson*.079;
  }
  var paneMask=(1.-piers)*(1.-floorslab)*(1.-corner);
  if(steel){paneMask*=1.-.98*ldnBand((y-1.)/12.,.066,fw.y/12.);}
  var rgb=mix(glass,structure,max(slab,corner));
  // A little transmitted light on the jambs softens the subpixel edges.
  rgb+=roomLight*(.058+.942*paneMask);
  rgb+=vec3f(.016,.008,.003)*exp(-.28*max(0.,m.y-4.))*(.45+.55*suite);
  if(family==3u){
    // Projecting balcony lips. The upper terraces on the South Dock pair
    // catch a line of warm light, with dark joints and banded plant floors.
    let terraces=block==17. || block==663.;
    let rim=select(.019,.31,terraces && head<14.);
    rgb+=vec3f(1.,.78,.56)*(.48+.58*storey)*rim*ldnBand(y-.036,.092,fw.y);
    rgb*=1.-.61*ldnBand(y+.098,.135,fw.y);
  }
  if(diamond){
    // Newfoundland. The crown is backlit behind the last row of diagonals.
    let d=vec2f(x/8.+head/7.25,x/8.-head/7.25);
    let span=fw.x/8.+fw.y/7.25;
    let lattice=max(ldnBand(d.x,.104,span),ldnBand(d.y,.104,span));
    let crown=1.-smoothstep(2.86,3.04,head);
    let rim=ldnBand(x/4.,.085,fw.x/4.);
    let braces=max(ldnBand(d.x+.25,.121,span),ldnBand(d.y+.25,.121,span));
    let core=1.-smoothstep(.95,2.95,head);
    let light=vec3f(1.,.735,.418)*(.81+1.56*pane+.82*aspect);
    rgb=mix(rgb,light*(1.-.88*rim)*(1.-.82*core)*(1.-.52*cap),crown);
    let brace=(.048+.093*aspect+.065*crown)*vec3f(.96,.84,.68);
    rgb=mix(rgb,brace,mix(lattice,braces,crown));
    rgb+=.078*light*exp(-abs(head-2.91));
  }
  if(steel && info.y>=49.){
    let rim=1.-smoothstep(.85,1.14,head);
    rgb=mix(rgb,vec3f(.287,.022,.031)*(.54+.55*cap+.16*rail),rim);
  }
  if(family==0u && block==482. && info.y>30.){
    // The stepped office block behind the residential waterfront.
    let fins=ldnBand(x/2.,.102,fw.x/2.);
    let top=1.-smoothstep(4.33,4.67,head);
    rgb=mix(rgb,dark+vec3f(.154,.136,.11)*fins*(.31+1.32*riser),top);
    rgb+=vec3f(1.2,1.32,1.13)*paneMask*smoothstep(4.23,4.7,head)
      *(1.-smoothstep(5.65,6.6,head))*smoothstep(.08,.69,pane+.16*suite);
    rgb+=vec3f(.176,.132,.088)*(1.-smoothstep(.18,.36,head));
  }
  return max(rgb,vec3f(0.));
}

fn ldnWindows(m:vec3f,tint:vec3f,face:vec4f,info:vec4f,v:vec3f,sun:vec3f) -> vec3f {
  let uv=face.xy;
  let x=uv.x;
  let y=uv.y;
  let family=u32(round(face.w));
  let stone=family==1u;
  let brick=family==2u;
  let residential=family==3u;
  let steel=family==4u;
  let diamond=family==5u;
  let pinnacle=family==6u;
  let seed=round(info.z);
  let section=round(info.w);
  let n=vec3f(-sin(face.z),0.,-cos(face.z));
  let cornice=info.y-y;
  let h=max(0.,m.y-3.8);
  let cell=floor(uv);
  let fw=max(fwidth(uv),vec2f(.0001));
  let latticeCoord=vec2f(x/8.+y/7.25,x/8.-y/7.25);
  let df=max(fwidth(latticeCoord),vec2f(.0001));
  let detail=1.-smoothstep(.55,1.55,max(fw.x,fw.y));
  let hash=ldnHash(cell+vec2f(seed,section));
  let block=ldnHash(vec2f(seed,.76));
  let level=ldnHash(vec2f(cell.y,seed));
  let facing=clamp(dot(v,n),0.,1.);
  let tangent=vec3f(n.z,0.,-n.x);
  let across=dot(v,tangent);
  let pane=fract(uv)-.5;
  // Insulating glass units deflect slightly at their centres. Keep the
  // manufacturing variation small and fade the bow below pixel scale.
  let warp=(pane*vec2f(.007,.014)+(hash-.5)*vec2f(.009,.012))*detail;
  let glassNormal=normalize(n+warp.x*tangent+vec3f(0.,warp.y,0.));
  let r=reflect(-v,glassNormal);
  let hit=ldnTrace(m,n,r);
  let env=ldnEnvironment(m,n,r,hit,detail);
  let sunlight=ldnSun(m,n,sun);
  let grazing=pow(1.-facing,4.);
  let side=.5+.5*dot(n,vec3f(.37,0.,-.928));
  let ao=(.6+.40*smoothstep(0.,50.,h))*(.81+.19*side);
  let diffuse=vec3f(.407,.506,.635)*ao+vec3f(1.11,.972,.78)*sunlight;
  let specular=clamp(dot(r,sun),0.,1.);
  let silver=select(select(.26,.53,pinnacle),.75,steel);
  let pale=vec3f(.497,.509,.537)*diffuse;
  var structure=mix(tint*.61*diffuse,pale,silver);
  if(brick){
    structure=mix(vec3f(.214,.096,.057),vec3f(.478,.308,.177),block)*diffuse;
  }
  if(stone){structure=mix(vec3f(.415,.372,.311),vec3f(.643,.603,.53),block)*diffuse;}
  // Glass colour comes from the coating, depth of the room and what the
  // real camera sees reflected. Aluminium/steel and glass have different
  // reflectance curves, especially around the grazing angle.
  let coated=mix(vec3f(.43,.764,.962),vec3f(.821,.93,.941),block);
  let deep=mix(vec3f(.012,.024,.029),tint*.25,.71);
  let strength=select(.29+.17*block,.244,brick||stone);
  let fresnel=strength+(.92-strength)*grazing;
  let reflected=coated*min(env,vec3f(2.2))*fresnel;
  let sparkle=vec3f(1.,.895,.727)*pow(specular,712.)*(1.-hit.w);
  var glass=deep*ao+reflected+sparkle*.435;
  glass*=mix(1.,.836+.243*hash+.082*level,detail);
  if(steel){
    let brushed=vec3f(.543,.58,.61)*diffuse+env*.178;
    structure=brushed*(.974+.052*level);
    glass*=vec3f(.77,.855,.94);
  }

  // The rooms sit behind the pane, so moving along the pavement reveals
  // recessed partitions, suspended ceilings and banks of Venetian blinds.
  let suiteSize=select(select(4.,3.,residential||pinnacle),2.,brick||stone);
  let interior=uv-.48*vec2f(across,v.y*.414)/max(.24,facing);
  let suite=floor(interior.x/suiteSize+level);
  let office=ldnHash(vec2f(suite+section,cell.y+seed));
  let blindLevel=ldnHash(vec2f(floor(x/suiteSize)+section,cell.y+seed));
  let lowered=smoothstep(.47,.9,blindLevel)*(.78+.15*hash);
  let blindMask=smoothstep(.937-lowered-fw.y*.5,.953-lowered+fw.y*.5,fract(y));
  let slats=ldnBand(y*35.,.36,fw.y*35.);
  let roomDivider=ldnBand(interior.x/suiteSize,.066,fw.x/suiteSize);
  let corniceShadow=ldnBand(interior.y,.164,fw.y);
  let ceiling=ldnBand(interior.y-.736,.049,fw.y);
  let interiorShade=(1.-.62*roomDivider)*(1.-.66*corniceShadow);
  let blinds=mix(vec3f(.216,.23,.219),vec3f(.303,.274,.215),block)
    *diffuse*(1.-.44*slats);
  let light=vec3f(.41,.315,.192)*smoothstep(.923,.994,office)*(.16+.57*ceiling);
  let rooms=mix(deep*(.33+.54*office)+light,blinds,blindMask)*interiorShade;
  glass+=mix(vec3f(.014,.017,.019),rooms,detail)*(1.-fresnel);
  glass*=1.-detail*(.087*ldnBand(x,.19,fw.x)+.143*ldnBand(y-.103,.16,fw.y));
  let rail=ldnBand(y,.038,fw.y);
  let bar=ldnBand(x,.049,fw.x);
  let fins=ldnBand(x/4.,.024,fw.x/4.);
  let edge=1.-smoothstep(.055,.21,min(x,info.x-x));
  let spandrel=ldnBand(y,select(.207,.286,block>.54),fw.y);
  let lintel=mix(glass*.6,structure,.37);
  var rgb=mix(glass,lintel,spandrel);
  // Sealed panel edges, vertical anodised caps and overhanging transoms.
  rgb=mix(rgb,structure*.18,max(ldnBand(x,.078,fw.x),ldnBand(y,.062,fw.y)));
  rgb=mix(rgb,structure,max(rail,max(bar,max(fins,edge))));
  let glint=ldnBand(x-.017,.01,fw.x)*(.34+sunlight);
  rgb+=pale*(glint+.3*ldnBand(y-.022,.009,fw.y));
  let tall=m.y>145. || info.y>34.;
  if(tall && family==0u){
    // Broad service belts on the two large office towers at Canada Square.
    let bank=distance(m.xz,vec2f(141.,-63.))<57. || distance(m.xz,vec2f(108.,96.))<58.;
    if(bank){
      let vents=ldnBand(y*9.,.53,fw.y*9.);
      let belt=max(ldnBand((y+.36)/14.,.061,fw.y/14.),1.-smoothstep(.6,1.3,cornice));
      rgb=mix(rgb,pale*(.204+.412*vents),belt);
      rgb=mix(rgb,pale*.78,max(ldnBand(x/6.,.029,fw.x/6.),ldnBand(y,.064,fw.y)));
    }
  }
  if(stone||brick){
    let piers=ldnBand(x,select(.29,.44,brick),fw.x);
    let slabs=ldnBand(y,select(.293,.395,brick),fw.y);
    let reveal=ldnBand(x+.095,select(.31,.45,brick),fw.x);
    let header=ldnBand(y+.085,select(.32,.41,brick),fw.y);
    let courses=select(4.,39.,brick);
    let count=select(2.,11.,brick);
    let jointX=x*count+select(0.,.5*fract(floor(y*courses)*.5)*2.,brick);
    let masonryGrain=ldnHash(floor(vec2f(jointX,y*courses)));
    let grainFade=1.-smoothstep(.46,1.1,max(fw.x*count,fw.y*courses));
    var wall=structure*mix(1.,.746+.508*masonryGrain,grainFade);
    let joint=max(ldnBand(y*courses,.077,fw.y*courses),ldnBand(jointX,.043,fw.x*count));
    wall=mix(wall,select(wall*.44,pale*.57,brick),joint);
    wall+=pale*.19*ldnBand(y-.1,.05,fw.y);
    rgb=mix(rgb*(1.-.55*max(reveal,header)),wall,max(piers,slabs));
  }
  if(stone){
    rgb=mix(rgb,structure*1.5,ldnBand(y-.145,.052,fw.y));
    rgb*=1.-.32*ldnBand(x/4.,.12,fw.x/4.);
  }
  if(steel){
    // One Canada Square. Stainless piers, belt beams and mechanical floors.
    rgb=mix(rgb,structure,max(ldnBand(x,.245,fw.x),ldnBand(y,.375,fw.y)));
    rgb=mix(rgb,structure*.36,ldnBand(y-.06,.037,fw.y));
    let service=ldnBand((y-1.)/12.,.065,fw.y/12.);
    rgb=mix(rgb,structure*(.32+.49*ldnBand(y*9.,.38,fw.y*9.)),service);
    rgb*=1.-.27*ldnBand(x+.085,.038,fw.x);
    rgb+=structure*.17*ldnBand(y-.146,.037,fw.y);
    rgb+=.32*structure*ldnBand(x-.045,.03,fw.x);
  }
  if(residential||pinnacle){
    rgb=mix(rgb,pale*ao*.74,max(ldnBand(y,.135,fw.y),ldnBand(x/2.,.054,fw.x/2.)));
    if(pinnacle){rgb=mix(rgb,structure*.65,ldnBand((y-1.)/18.,.065,fw.y/18.));}
  }
  if(diamond){
    // Newfoundland. Continue the eight-bay braces around each corner.
    let a=latticeCoord.x;
    let b=latticeCoord.y;
    let lattice=max(ldnBand(a,.081,df.x),ldnBand(b,.081,df.y));
    let inset=max(ldnBand(a+.061,.102,df.x),ldnBand(b-.061,.102,df.y));
    rgb=mix(rgb*(1.-.52*inset),pale*ao*(1.1+.46*side),lattice);
  }
  rgb=mix(rgb,structure*1.32,1.-smoothstep(.12,.12+fw.y,cornice));
  if(cornice<1. && h>55. && !pinnacle && !diamond){
    rgb=mix(rgb,structure*(.4+.53*ldnBand(y*10.,.36,fw.y*10.)),.77);
  }
  if(h<4.5 && !brick){
    let jamb=max(ldnBand(x,.078,fw.x),ldnBand(x/3.,.065,fw.x/3.));
    let frame=max(jamb,ldnBand(h/4.5-.68,.036,fw.y));
    let kick=1.-smoothstep(.21,.34,h);
    let canopy=smoothstep(3.83,3.97,h);
    rgb=mix(glass*.79+rooms*.19,structure*.66,frame);
    rgb=mix(rgb,pale*.79,max(kick,canopy));
    rgb*=.72+.28*smoothstep(.05,.78,h);
  }
  return max(rgb,vec3f(0.));
}

fn ldnJoint(p:vec2f) -> f32 {
  let d=abs(fract(p+.5)-.5);
  let k=max(fwidth(p),vec2f(.001));
  let lines=clamp(min(d+.5*k,vec2f(.015))-max(d-.5*k,vec2f(-.015)),vec2f(0.),vec2f(1.))/k;
  return max(lines.x,lines.y);
}
fn ldnRoof(m:vec3f,tint:vec3f,sun:vec3f,v:vec3f) -> vec3f {
  let p=mat2x2f(.989,-.144,.144,.989)*m.xz;
  let orth=cross(dpdx(m),dpdy(m));
  let normal=normalize(select(-orth,orth,dot(orth,v)>0.));
  let seams=ldnJoint(p*vec2f(.39,.26));
  let panels=ldnJoint(vec2f(m.y*.67,(p.x+p.y)*.73));
  let atlas=ldnAtlas(m.xz);
  let setback=atlas.z;
  let k=max(fwidth(p),vec2f(.001));
  let fw=max(k.x,k.y);
  let detail=1.-smoothstep(.65,2.9,fw);
  let seed=round(atlas.g*255.);
  let grain=ldnHash(floor(p*1.42));
  let weather=ldnHash(floor(p*vec2f(.23,.102)));
  let sunlit=ldnSun(m,vec3f(0.,1.,0.),sun);
  let exposure=vec3f(.407,.495,.605)+vec3f(1.19,1.034,.878)*sunlit;
  let treatment=fract(seed*.31);
  var coating=mix(vec3f(.114,.117,.121),vec3f(.387,.376,.34),treatment);
  if(seed>96. && seed<123.){coating=vec3f(.162,.103,.088);}
  // Oxidised standing seams, mineral ballast, concrete access paths.
  let ribbed=ldnBand(p.x*1.78,.044,k.x*1.78);
  let photo=ldnPhoto(m.xz,max(0.,log2(fw*.34)));
  let roofTone=mix(coating,photo.rgb,.22*photo.a);
  let base=roofTone*(.966+.117*(weather-.5)+detail*.167*(grain-.5));
  var rgb=(base+tint*.049)*(1.-.41*seams);
  if(treatment>.67){rgb*=1.-.41*ribbed;}
  // Keep service pads away from parapets. Adjacent louvres and duct runs
  // are laid out in roof space, in metres, with short directional shadows.
  let service=p+vec2f(.64,.278)*seed;
  let pad=ldnBand(service.x/13.,.395,k.x/13.)*ldnBand(service.y/11.,.388,k.y/11.);
  let padShadow=ldnBand((service.x+1.25)/13.,.418,k.x/13.)*ldnBand((service.y-1.09)/11.,.413,k.y/11.);
  let bays=ldnBand(service.x*.54,.089,k.x*.54);
  let vents=ldnBand(service.y*3.7,.396,k.y*3.7);
  let pipes=ldnBand(service.y/11.-.211,.029,k.y/11.);
  let plant=(1.-smoothstep(.04,.33,setback))*smoothstep(6.,18.,m.y)*step(.21,treatment);
  rgb*=1.-padShadow*plant*.44;
  rgb=mix(rgb,vec3f(.403,.421,.417)*(.93-.53*vents-.29*bays),plant*pad);
  rgb=mix(rgb,vec3f(.348,.346,.315),pipes*plant);
  rgb*=1.-.46*smoothstep(.05,.36,setback);
  // Far parapets occupy a fraction of a texel in the district atlas.
  // Fade this mask on approach so it doesn't paint a fuzzy band at the edge.
  rgb=mix(rgb,vec3f(.49,.483,.464),smoothstep(.37,.75,setback)*smoothstep(.24,1.5,fw));
  rgb*=exposure;
  if(m.y>213.9 && dot(m.xz,m.xz)<1600.){
    let r=reflect(-v,normal);
    let sky=textureSampleLevel(citySky,albedoSampler,r,0.).rgb;
    let facing=max(0.,dot(normal,sun));
    rgb=vec3f(.147,.192,.245)+vec3f(.609,.568,.481)*facing+sky*.27;
    rgb*=(.948-.62*panels)*(.936+.064*normal.z);
  }
  if(sun.y<0.){
    if(m.y>213.7 && dot(m.xz,m.xz)<1600.){
      let toe=exp(-.36*max(0.,m.y-213.8));
      let upper=exp(-.9*max(0.,238.5-m.y));
      let lid=vec3f(.012,.013,.016)+vec3f(.075,.005,.009)*toe;
      return lid*(1.-.33*panels)*(.87+.23*normal.z)+vec3f(.35,.39,.46)*upper;
    }
    return rgb*vec3f(.038,.045,.068)+vec3f(.0014,.0015,.002);
  }
  return rgb;
}
`

export const gpuFacade = londonWindows + /* wgsl */ `
fn ldnGrout(uv:vec2f) -> f32 {
  let d=abs(fract(uv+.5)-.5);
  let fw=max(fwidth(uv),vec2f(.001));
  let a=clamp((vec2f(.034)-d)/fw+.5,vec2f(0.),vec2f(1.))*(vec2f(1.)-smoothstep(vec2f(.4),vec2f(1.1),fw));
  return max(a.x,a.y);
}
// sh: the sun shadow map (gpu-mesh.js sunShadow): lit share and weight. Where
// the map has weight it replaces the bake's cast shadows (baked for the look's
// sun; londonLandscape.js surface), with a warm low sun on the lit part.
fn ldnQuay(m:vec3f,tint:vec3f,atlas:vec3f,v:vec3f,sun:vec3f,sh:vec2f) -> vec3f {
  let uv=clamp(m.xz/3200.+.5,vec2f(.001),vec2f(.999));
  var shade=textureSampleLevel(albedo,albedoSampler,uv,0.).rgb;
  if(sh.y>0.){
    let low=mix(vec3f(1.12,.8,.56),vec3f(1.),smoothstep(.05,.4,sun.y));
    let open=vec3f(.87,.87,.91)*mix(vec3f(.36,.42,.54),low,sh.x);
    shade=mix(shade,open,sh.y);
  }
  let p=mat2x2f(.99,-.14,.14,.99)*m.xz;
  let grain=ldnHash(floor(p*.58));
  let variant=u32(round(atlas.x));
  let brick=atlas.yz*vec2f(.86,1.76)+vec2f(.5*(floor(atlas.z*1.76)%2.),0.);
  let mortar=ldnGrout(brick);
  let joints=ldnGrout(p*vec2f(.83,1.36));
  let footprint=max(fwidth(m.xz),vec2f(.0001));
  let fwMetres=max(footprint.x,footprint.y);
  let wide=smoothstep(.15,2.48,fwMetres);
  let fromAbove=smoothstep(.051,.52,abs(v.y));
  let detail=1.-smoothstep(.08,.56,fwMetres);
  let speckle=ldnHash(floor(p*7.91))-.5;
  let sand=ldnHash(floor(p*vec2f(.86,1.36)))-.5;
  let photo=ldnPhoto(m.xz,max(0.,log2(fwMetres/3.)));
  let photoWeight=photo.a*(.103+.409*wide+.38*fromAbove*smoothstep(.015,.28,fwMetres));
  let across=abs(atlas.z);
  let normal=normalize(cross(dpdy(m),dpdx(m)));
  let fw=max(fwidth(atlas.z),.04);
  var rgb=tint;
  if(variant==1u){
    rgb*=mix(.58,1.83,smoothstep(.4,2.,m.y))*(.7+.6*ldnHash(floor(brick)))*(1.-mortar*.56);
    rgb+=vec3f(.23,.215,.197)*smoothstep(3.42,3.54,m.y);
    rgb*=1.-.7*smoothstep(3.14,3.4,m.y)*(1.-smoothstep(3.4,3.46,m.y));
    rgb*=1.-.83*step(11.54,atlas.y%12.);
    rgb*=.76+.72*max(0.,dot(normal,sun));
    rgb*=1.+.23*speckle*detail;
  }else if(variant==2u){
    let dist=abs(atlas.z);
    let dash=(1.-smoothstep(.05,.05+fw,dist))*.07/fw;
    let edge=1.-smoothstep(.085,.085+fw,abs(dist-2.72));
    let tyre=1.-smoothstep(.08,.48,abs(abs(across-1.45)-.64));
    rgb*=1.28+.13*grain+.22*detail*speckle-.225*tyre;
    rgb=mix(rgb,photo.rgb,.22*photoWeight);
    rgb*=1.-.431*smoothstep(2.74,2.94,across);
    rgb+=vec3f(.93,.84,.64)*.31*(dash*step(.55,fract(atlas.y*.18))+min(1.,.13/fw)*edge);
  }else if(tint.g>tint.r*1.25){
    rgb=mix(vec3f(.086,.147,.047),tint, .32);
    rgb*=.684+.349*grain+.232*ldnHash(floor(p*.14))+.36*detail*speckle;
    rgb=mix(rgb,photo.rgb,photoWeight*.817);
    // Grass near the eye: blades as fine streaks, warmer and cooler tufts,
    // and a sheen where a low sun skims the lawn toward the eye.
    let near=1.-smoothstep(.02,.16,fwMetres);
    let blades=sin(p.x*41.+2.3*sin(p.y*17.))*sin(p.y*37.+2.1*sin(p.x*23.));
    let tufts=ldnHash(floor(p*1.7))-.5;
    rgb*=1.+near*(.28*blades+.22*tufts);
    rgb=mix(rgb,rgb*vec3f(1.12,1.08,.72),near*.5*smoothstep(.1,.45,tufts+.5*blades));
    let skim=pow(saturate(dot(-v,sun)*.5+.5),6.)*(1.-smoothstep(.0,.5,sun.y))*smoothstep(-.02,.06,sun.y);
    rgb+=vec3f(.25,.24,.08)*skim*(.4+.6*near);
  }else{
    let pavement=mix(vec3f(.263,.243,.211),tint,.213);
    let remote=smoothstep(1090.,2180.,length(m.xz));
    rgb=mix(pavement,photo.rgb,max(photoWeight,remote*.964*photo.a));
    // Slabs of slightly different stone (the joints' grid), near the eye.
    let slab=ldnHash(floor(p*vec2f(.83,1.36)));
    let slabs=1.-smoothstep(.06,.3,fwMetres);
    rgb*=1.+slabs*(.16*slab-.08)+.05*slabs*ldnHash(floor(p*3.1+vec2f(slab*9.)));
    rgb*=1.+(.132*sand+.18*speckle)*detail-.26*joints;
    rgb=mix(rgb,vec3f(.16,.17,.165),remote*(1.-photo.a));
  }
  if(sun.y<0.){
    // Measured quay and street spans share origins with the geometry's
    // lamps, so the warm pools of light fall beneath their actual posts.
    var ambient=rgb*shade*vec3f(.025,.029,.043);
    if(variant==1u){
      let dx=(fract(atlas.y/14.)-.5)*14.;
      let falloff=exp(-.21*(dx*dx+(m.y-4.)*(m.y-4.)));
      ambient+=rgb*vec3f(1.,.44,.123)*falloff;
    }
    if(variant==2u){
      let dx=fract((atlas.y-2.)/32.)*32.-16.;
      let dy=atlas.z+3.;
      let pool=exp(-.037*(dx*dx+dy*dy))*smoothstep(.0,7.,atlas.y);
      ambient+=rgb*vec3f(.66,.355,.137)*pool;
    }
    return ambient;
  }
  return rgb*shade*vec3f(1.134,1.089,1.014);
}

fn ldnTitanHash(p:vec2f) -> f32 {
  return fract(52.982*fract(dot(p,vec2f(.06711056,.00583715))));
}
fn ldnTitan(wp:vec3f,n:vec3f,tint:vec3f) -> vec3f {
  let x=(wp.x+wp.z)*3.4;
  let y=wp.y*2.7;
  let seed=ldnTitanHash(floor(vec2f(x*.35,y)));
  let coverage=ldnBand(y-.68,.64,fwidth(y))*ldnBand(x-.625,.75,fwidth(x));
  let win=step(.781,seed)*coverage*(1.-abs(n.y));
  let lit=max(0.,dot(n,vec3f(.77,.41,-.5)));
  var c=tint*(lit+.3)+vec3f(.16,.071,.04)*lit*lit*lit;
  c+=win*mix(vec3f(1.,.457,.117),vec3f(.083,.65,.86),step(.94,seed))*(.1+.59*ldnTitanHash(floor(wp.xz)));
  c+=vec3f(.041,.014,.01)*smoothstep(.89,.92,fract(y*.22));
  return c;
}

// Drift City (#titancity, docs/titan-world-20261214.md section 9): Drift's facade looks in the mesh pass, at
// 0.1 world unit a metre. Lit as Drift lights a surface (scene.wgsl lightSurf: albedo times sun and ambient, with
// no 1/pi): the world's key and sky light over pi (titan-city.js gives them pi times Drift's). The sun's height
// comes from draw.haze.x (the key is Saturn at night) and the lit windows' radiance from draw.haze.w (emissive.js
// 'window', which follows Drift's window level: day .35, dusk .95, night 1.35); window kinds by lot (grid, ribbon,
// tall narrow) after scene.wgsl's tower types; Drift's running Life boards (life-board.js, in the albedo slot:
// driftLife) on the towers Drift chooses (the plan's lifeCode per instance), roofs with plant and vents and the odd
// red light (cheap: no geometry).
// A Life cell's colour by its class, which is also its fate (scene.wgsl lifeClassCol): an empty cell born next
// faint blue, alive with one or none amber, two green, three blue, four or more magenta.
fn ldnDriftLife(k:i32) -> vec3f {
  if(k==0){return vec3f(0.);}
  if(k==1){return vec3f(.2,.55,1.)*.14;}
  if(k==2){return vec3f(1.,.5,.12);}
  if(k==3){return vec3f(.35,1.,.45);}
  if(k==4){return vec3f(.3,.75,1.);}
  return vec3f(1.,.3,.85);
}
// Drift's light on a facade: the key (sun, or Saturn at night) and the sky over pi; the sun's height from haze.x.
fn ldnDriftLight(n:vec3f,sun:vec3f) -> vec3f {
  return draw.key.rgb*.3183099*max(0.,dot(n,sun))*smoothstep(-.03,.08,sun.y)+mix(draw.down.rgb,draw.up.rgb,.5+.5*n.y)*.3183099;
}
fn ldnDrift(wp:vec3f,n:vec3f,tint:vec3f,sun:vec3f,life:vec4f,v:vec3f) -> vec3f {
  let m=wp*10.;
  // derivatives first: they must be taken in uniform control flow (before the roof branch)
  let u=(m.x+m.z);
  let fw=fwidth(u)+1e-4;
  let fy=fwidth(m.y)+1e-4;
  let day=smoothstep(-.06,.22,draw.haze.x);
  let W=mix(1.35,.35,day);
  let lit=max(0.,dot(n,sun))*smoothstep(-.03,.08,sun.y);
  var c=tint*ldnDriftLight(n,sun)+vec3f(.16,.071,.04)*lit*lit*lit;
  let lot=floor(m.xz/26.);
  let kind=ldnTitanHash(lot*1.37+vec2f(3.1,7.7));
  if(n.y>.5){
    // roof plant: units on a 4 m grid, a few red lights at night
    let g=floor(m.xz/4.);
    let h=ldnTitanHash(g+lot*.13);
    let f=abs(fract(m.xz/4.)-.5);
    let unit=step(h,.32)*step(max(f.x,f.y),.22+.12*h);
    c*=1.-.45*unit;
    c+=vec3f(1.,.12,.05)*step(.975,h)*step(length(f),.12)*(1.-day)*2.;
    return c;
  }
  let wall=1.-abs(n.y);
  var win=0.;
  var x=0.;
  var y=m.y/3.7;
  if(kind<.45){
    x=u/2.9;
    win=ldnBand(y-.68,.64,fy/3.7)*ldnBand(x-.625,.75,fw/2.9);
  }else if(kind<.72){
    x=u/1.6;
    win=ldnBand(y-.6,.42,fy/3.7)*ldnBand(x-.53,.94,fw/1.6);
  }else{
    x=u/2.2;
    y=m.y/4.4;
    win=ldnBand(y-.7,.6,fy/4.4)*ldnBand(x-.68,.36,fw/2.2);
  }
  // Drift's lit windows (scene.wgsl material 9): each window by itself, a share 0.03 + 0.13 W lit (night 21 %, day
  // 8 %), re-dealt every 40 s at its own phase; one tower in seven runs a wave across its windows instead; warm
  // (1, .66, .38) or, one in five, cool (.7, .84, 1); a lit pane 0.2 to 0.8 of 0.85 W, against the window emitter's
  // 0.9 W (haze.w)
  let wid=floor(x);
  let fl=floor(y);
  let ep=floor(draw.eyeTime.w/40.+ldnTitanHash(vec2f(wid,fl)+lot*.71)*7.);
  let hr=ldnTitanHash(vec2f(wid*1.13,fl*1.31+ep*.7)+lot*.71);
  var on=step(hr,.03+.13*W);
  if(ldnTitanHash(lot*2.3+vec2f(1.,69.))<.14){on=step(.72,.5+.5*sin(wid*.9+fl*.45-draw.eyeTime.w*1.6));}
  let warm=mix(vec3f(1.,.66,.38),vec3f(.7,.84,1.),step(.78,fract(hr*13.7)));
  c=mix(c,c*.45,win*wall);
  c+=win*on*wall*warm*(.19+.57*fract(hr*7.3))*draw.haze.w;
  // Drift's glass reflects the air (scene.wgsl material 9 refl 0.05 + 0.85 Fresnel, less on the frames and on a lit
  // pane; the Lite tier's reflection is the sky through the fog, fogApply(skyCol(r)), so at the walls' angles the
  // fog's colour, toward the sun 0.6 fog + 0.22 sun, the key here pi times Drift's): the amber of a tower by day. Its tint cool, or warm on
  // 38 % of the towers (hsh(cseed, 0, 61) >= 0.62).
  let ndv=max(dot(n,v),0.);
  let refl=(.05+.85*pow(1.-ndv,4.))*(.25+.75*win)*(1.-.8*on*win)*wall;
  let r=reflect(-v,n);
  let air=mix(draw.fogFar.rgb,draw.fogFar.rgb*.6+draw.key.rgb*.07,pow(max(dot(r,sun),0.),8.));
  let gt=mix(vec3f(.82,.9,1.),vec3f(1.,.9,.78),step(.62,ldnTitanHash(lot*1.7+vec2f(61.,3.))));
  c=mix(c,air*gt,refl);
  c+=vec3f(.041,.014,.01)*smoothstep(.89,.92,fract(m.y*.059));
  // Drift's Life boards, on the towers Drift puts them on (titan-city-plan.js lifeCode in life.x: 2 + the board's top
  // in metres + the tower's column offset / 64, negative for a round board; life.yz the tower's centre, life.w a round
  // board's row height). A flat board (scene.wgsl lifeF): cells of a pane under a transom, 1.5 m by 1.8 m, 40 rows
  // from the top of the top tier, each face its own run of columns (16 apart). A round board (lifeT): 32 columns
  // round the tower, 80 rows of life.w from its top (rows 40 to 119 of the texture). Light as Drift's (1.6 + 0.8 W)
  // against its windows' 0.9 W, so in the window emitter's radiance (haze.w).
  // Drift's heart (titan-city-plan.js heartCode: 20000 added to a board's code, or 40002 + the height with none)
  var la=abs(life.x);
  var heartH=0.;
  if(la>30000.){heartH=la-40002.;la=1.;}
  else if(la>10000.){la-=20000.;heartH=select(floor(la-2.),floor(la-2.)/1.06,life.x>0.);}
  if(la>1.5 && textureDimensions(albedo).y>=120u){
    let code=la-2.;
    let top=floor(code);
    var col=i32(round(fract(code)*64.));
    var row=-1.;
    var fyF=0.;
    var gx=fract(u/1.5);
    if(life.x>0.){
      fyF=(top-m.y)/1.8;
      let face=select(select(2,0,n.x>0.),select(3,1,n.z>0.),abs(n.z)>abs(n.x));
      col+=i32(floor(u/1.5))+face*16;
      if(fyF>=0. && fyF<40.){row=floor(fyF);}
    }else{
      fyF=(top-m.y)/life.w;
      let d=wp.xz-life.yz;
      let ang=fract(atan2(d.y,d.x)/6.2831853+1.);
      col=((i32(floor(ang*32.))%32)+32)%32;
      gx=fract(ang*32.);
      if(fyF>=0. && fyF<80.){row=40.+floor(fyF);}
    }
    if(row>=0. && wall>.5){
      let k=i32(round(textureLoad(albedo,vec2i(select(((col%64)+64)%64,col,life.x<0.),i32(row)),0).r*5.));
      let lc=ldnDriftLife(k);
      let gy=fract(fyF);
      let pane=1.-max(1.-smoothstep(.02,.045,min(gx,1.-gx)),1.-smoothstep(.03,.07,min(gy,1.-gy)));
      c=c*.25+lc*pane*draw.haze.w*(1.6+.8*W)/(.9*W);
    }
  }
  // the heart (scene.wgsl material 9, egg 28): window cells 1.5 m by 3.6 m round 0.6 of the height, across the
  // face from the tower's centre, pink (1, .25, .45) at 1.6 W against the windows' 0.9 W
  if(heartH>0. && wall>.5){
    let d=m.xz-life.yz*10.;
    let lu=select(d.y,d.x,abs(n.x)<abs(n.z));
    let hx=(floor(lu/1.5)+.5)/4.5;
    let hy=(floor((m.y-heartH*.6)/3.6)+.5)/4.;
    if(abs(hx)<1.4 && abs(hy)<1.4){
      let k=hx*hx+hy*hy-1.;
      let inH=step(k*k*k-hx*hx*hy*hy*hy,0.);
      let pane=ldnBand(lu/1.5-.5,.8,fw/1.5)*ldnBand(m.y/3.6-.55,.7,fy/3.6);
      c=mix(c,c*.25+vec3f(1.,.25,.45)*pane*draw.haze.w*1.6/.9,inH);
    }
  }
  return c;
}

// Drift's warm stone (scene.wgsl material 2, the historic cells; #titancity's old buildings and the low towers on a
// night market's side): one of three stones by lot, courses every 0.9 m, arched windows on a 3 m by 4.8 m grid from
// 1.2 m up (Drift's archd), some lit warm (a share 0.05 + 0.2 W), the rest dark glass that catches the air's colour,
// darker at the foot of the wall. Per pixel in the mesh pass; no geometry.
fn ldnDriftStone(wp:vec3f,n:vec3f,sun:vec3f) -> vec3f {
  let m=wp*10.;
  let fx=(m.x+m.z)/3.;
  let fy=m.y/4.8;
  let fwx=fwidth(fx)+1e-4;
  let fwy=fwidth(fy)+1e-4;
  let day=smoothstep(-.06,.22,draw.haze.x);
  let W=mix(1.35,.35,day);
  let lit=max(0.,dot(n,sun))*smoothstep(-.03,.08,sun.y);
  let light=ldnDriftLight(n,sun);
  let lot=floor(m.xz/26.);
  let pick=ldnTitanHash(lot*1.91+vec2f(5.7,2.3));
  var stone=vec3f(.6,.54,.46);
  if(pick>.7){stone=vec3f(.64,.62,.58);}else if(pick<.25){stone=vec3f(.46,.29,.22);}
  stone*=.62;
  if(abs(n.y)>.3){return stone*.8*light;}
  let gx=fract(fx)-.5;
  let gy=fract(fy);
  let archd=select(max(abs(gx)-.16,.22-gy),length(vec2f(gx,(gy-.62)*1.6))-.16,gy>.62);
  // the edge softens with the pixel's footprint, and the pattern fades to its mean far away
  let aa=max(fwx,fwy*1.6);
  let far=smoothstep(.25,.6,aa);
  let win=mix((1.-smoothstep(-aa,aa,archd))*step(1.2,m.y),.18,far);
  let course=smoothstep(.44,.5,abs(fract(m.y/.9)-.5))*.1*(1.-far);
  var c=stone*(1.-course)*light+vec3f(.16,.071,.04)*lit*lit*lit;
  let wid=floor(fx)+lot.x*7.;
  let fl=floor(fy);
  let hr=ldnTitanHash(vec2f(wid,fl*1.31+lot.y)+floor(draw.eyeTime.w/50.+ldnTitanHash(vec2f(wid,fl))*7.)*.7);
  let litP=.05+.2*W;
  let glass=vec3f(.02,.02,.025)+draw.fogFar.rgb*.45*day;
  let glow=vec3f(1.,.58,.28)*mix(litP,step(hr,litP),1.-far)*draw.haze.w;
  c=mix(c,glass+glow,win);
  return c*(.72+.28*smoothstep(0.,9.,m.y));
}

// Drift's organic towers (scene.wgsl material 15 and its Life screen; titan-forms.js bakes the shape once, 61 units
// to its cap, the lean of Drift's c.v 0.5 and c.s 0): pale concrete ribs and dark glass ribbons a floor every 4.2 m,
// one sector in about nineteen round the tower lit per floor (a share 0.05 + 0.2 W, re-dealt every 45 s); on the
// towers Drift chooses (organicLife: the plan's lifeCode, negative), a dark screen with a pale grid round the top,
// 32 columns round the leaning axis, 80 rows of 2 pi 4.5 / 32 m from the top, at 2 + 0.6 W against the windows'
// 0.9 W (fading to the board's mean where a row is under a pixel). wall: the life code, the tower's centre (world x,
// z), metres a local unit; local is the bake's frame.
fn ldnDriftOrganic(local:vec3f,n:vec3f,sun:vec3f,wall:vec4f,v:vec3f) -> vec3f {
  let y=local.y*wall.w;
  let fy=y/4.2;
  let fwy=fwidth(fy)+1e-4;
  let cH=6.2831853*4.5/32.;
  let lifeD=1.-smoothstep(.3,.8,fwy*4.2/cH);
  let detail=1.-smoothstep(.25,.6,fwy);
  let day=smoothstep(-.06,.22,draw.haze.x);
  let W=mix(1.35,.35,day);
  let amp=1.5*smoothstep(0.,30.,local.y);
  let q=local.xz-vec2f(sin(local.y*.045)*amp,cos(local.y*.038)*amp-amp);
  let ang=atan2(q.y,q.x);
  let fr=fract(fy);
  let rib=smoothstep(.3,.34,fr)*(1.-smoothstep(.84,.88,fr))*step(local.y,57.);
  let rk=rib*mix(.6,1.,detail);
  var alb=mix(vec3f(.74,.72,.66),vec3f(.018,.028,.034),rk);
  let lit=max(0.,dot(n,sun))*smoothstep(-.03,.08,sun.y);
  var c=alb*ldnDriftLight(n,sun)+vec3f(.16,.071,.04)*lit*lit*lit*(1.-rk);
  let sec=floor((ang+3.14159265)*3.);
  let fl=floor(fy);
  let seed=floor(wall.yz*10.);
  let hr=ldnTitanHash(vec2f(sec*1.13,fl*1.31+floor(draw.eyeTime.w/45.+ldnTitanHash(vec2f(sec,fl)+seed*.37)*5.)*.7)+seed*.71);
  let litP=.05+.2*W;
  c+=vec3f(1.,.72,.45)*rib*mix(litP*.5,step(hr,litP)*.8,detail)*draw.haze.w*.8/.9;
  // the glass ribbons reflect the air (refl 0.05 + 0.7 Fresnel on the ribbon)
  let ndv=max(dot(n,v),0.);
  let air=mix(draw.fogFar.rgb,draw.fogFar.rgb*.6+draw.key.rgb*.07,pow(max(dot(reflect(-v,n),sun),0.),8.));
  c=mix(c,air,rk*(.05+.7*pow(1.-ndv,4.)));
  if(wall.x<-1.5 && textureDimensions(albedo).y>=120u){
    let top=floor(abs(wall.x)-2.);
    let rowF=(top-y)/cH;
    if(rowF>=0. && rowF<80.){
      let fxL=fract(ang/6.2831853+1.)*32.;
      let gx=fract(fxL);
      let gy=fract(rowF);
      let grid=(1.-smoothstep(.015,.045,min(min(gx,1.-gx),min(gy,1.-gy))))*detail;
      let col=((i32(floor(fxL))%32)+32)%32;
      let k=i32(round(textureLoad(albedo,vec2i(col,40+i32(floor(rowF))),0).r*5.));
      let lc=ldnDriftLife(k);
      let screen=mix(vec3f(.012,.018,.022),vec3f(.16,.16,.15),grid);
      c=screen*ldnDriftLight(n,sun)+mix(vec3f(.06,.12,.09),lc*(1.-grid),lifeD)*draw.haze.w*(2.+.6*W)/(.9*W);
    }
  }
  return c;
}

fn facade(kind:u32,wp:vec3f,local:vec3f,n:vec3f,tint:vec3f,uv:vec2f,wall:vec4f,panel:vec4f,v:vec3f,sun:vec3f,sh:vec2f) -> vec3f {
  switch(kind){
    case 1u: {
      if(sun.y<0.){return ldnNightWindows(local,tint,wall,panel,v);}
      return ldnWindows(local,tint,wall,panel,v,sun);
    }
    case 2u: {return ldnRoof(local,tint,sun,v);}
    case 3u: {return ldnQuay(local,tint,wall.xyz,v,sun,sh);}
    case 4u: {return ldnTitan(wp,n,tint);}
    case 5u: {return ldnDrift(wp,n,tint,sun,wall,v);}
    case 6u: {return ldnDriftStone(wp,n,sun);}
    case 7u: {return ldnDriftOrganic(local,n,sun,wall,v);}
    default: {return tint;}
  }
}
`
