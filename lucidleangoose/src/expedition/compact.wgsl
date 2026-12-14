// Compact shades the streamed city with one field evaluation site. The
// normal probes share the march loop to avoid inlining a city per tap.
fn compactField(q:vec3f,a:Cell) -> vec2f {
  let p = q-vec3f(a.off.x,0,a.off.y);
  var r = vec2f(1e5,-1.);
  switch a.typ {
    case 0: {
      if ((a.fl & 16)!=0) {r=marketSDF(q);}
      else if ((a.fl & 8)!=0) {r=wheelSDF(q,a.seed);}
    }
    case 1: { r=modern(p,a); }
    case 2: { r=historic(p,a); }
    case 3: {
      let axis=rot2(p.xz,p.y*(a.v-.5)*.02);
      let crystal=sdCrystal(vec3f(axis.x,p.y,axis.y),3.4+2.*a.s,a.h);
      let base=(length(p/vec3f(7.5,4.,7.5))-1.)*4.;
      r=vec2f(smin(crystal*.85,base,3.),3.);
    }
    case 4: { r=ruin(p,a); }
    case 8: { r=organic(p,a); }
    case 9: { r=industrialSDF(q,a); }
    case 10: { r=spaceportSDF(q,a); }
    case 11: {
      if ((a.fl&3)==1) {r=pagodaSDF(q);}
      else {r=towerSDF(q);}
    }
    case 13: {r=pyramidSDF(q,a.h);}
    default: {}
  }
  // The fallback scene strips these set pieces if pipeline creation fails.
  if((a.typ==9 || a.typ==10) && r.y==0.){
    let tank=sdCyl(vec3f(abs(q.x)-3.6,q.y,q.z),2.9,0.,max(3.,a.h));
    r=vec2f(min(tank,sdBox(q,vec3f(8.,1.4,7.))),36.);
  }
  // Approach the street strips conservatively. Only evaluate the hanging
  // lanterns and their wires when they can win against the main building.
  if((a.egg>>6)!=0){
    let strip=max(abs(q.y-6.1)-1.3,9.35-max(abs(q.x),abs(q.z)));
    if(strip<r.x){
      if(strip>.24){r.x=strip;}
      else{r=pU(r,lanternSDF(q.xz,q.y,a.egg>>6));}
    }
  }
  return r;
}

// The initial slab encloses a whole block. Rule out intervals that only
// pass through the street, the gap between stall rows, or the space above
// a setback. Keep the original sample positions on every surviving ray.
fn compactCandidate(a:Cell,first:vec3f,last:vec3f)->bool{
  if(a.typ!=0 && a.typ!=1){return true;}
  let low=min(first,last);
  let high=max(first,last);
  // Lanterns can extend beyond a footprint. The strip guard in
  // compactField only samples them within 4.56..7.64 metres.
  if((a.egg>>6)!=0 && high.y>=4.55 && low.y<=7.65){return true;}
  if(a.typ==0){
    if((a.fl&8)!=0){return true;}
    if((a.fl&16)==0){return false;}
    // marketSDF puts rows at +/-3.6 and lamps at +/-2.65. Include the
    // entire overhanging awning, sloped roof and maximum .14 hit tolerance.
    return low.y<2.85 && low.x<7.9 && high.x> -7.9 &&
      ((low.z<4.8 && high.z>2.3) || (high.z> -4.8 && low.z< -2.3));
  }
  if(a.v>=.72){return true;}
  var halfSpan=a.w+.61; // .45 floor slabs, .14 hit tolerance and rounding
  if(a.v<.4){
    // modern() offsets the three tiers by .2. The narrowest tier
    // also contains the entire .35 radius antenna.
    var scale=select(1.,.74,low.y>.6*a.h+.36);
    if(low.y>a.h+.36){scale=.5;}
    halfSpan=max(a.w*scale+.36,vec2f(.5));
  }
  return all(low.xz<=a.off+halfSpan) && all(high.xz>=a.off-halfSpan);
}

struct CompactHit {t:f32,mat:i32,n:vec3f}
fn compactWalk(localEye:vec3f,rd:vec3f,a:Cell,start:f32,end:f32)->CompactHit{
  var t=start;
  var phase=0u;
  var grad=vec3f(0.);
  var material=-1;
  var hitD=0.;
  let eps=clamp(.0014*t,.011,.14);
  let dx=eps*.6;
  for(var j=0u;j<32u;j++){
    var p=localEye+rd*t;
    if(phase==1u){p.x+=dx;}
    if(phase==2u){p.y+=dx;}
    if(phase==3u){p.z+=dx;}
    let f=compactField(p,a);
    if(phase==0u){
      if(abs(f.x)>eps){
        t+=abs(f.x)*.94;
        if(t>end){break;}
        continue;
      }
      material=i32(f.y);
      hitD=f.x;
    }else{
      if(phase==1u){grad.x=f.x-hitD;}
      if(phase==2u){grad.y=f.x-hitD;}
      if(phase==3u){
        grad.z=f.x-hitD;
        return CompactHit(t,material,normalize(grad+vec3f(1.e-8)));
      }
    }
    phase++;
  }
  return CompactHit(1.e9,-1,vec3f(0.));
}

// Level four stores the larger of the water and terrain heights over
// each 16 x 16 block tile. For an eye-to-hit segment spanning at most
// two tiles per axis, these corners cover its entire horizontal extent.
// Its lowest point is at one of the two endpoints. Any uncertainty falls
// back to the regular hierarchical walk, including rays below the surface.
fn aboveSurface(ro:vec3f,p:vec3f)->bool{
  let a=vec2i(floor(ro.xz/(16.*CS)));
  let b=vec2i(floor(p.xz/(16.*CS)));
  if(any(abs(a-b)>vec2i(1))){return false;}
  var top=ffLoad(a,4).x;
  if(any(a!=b)){
    top=max(top,ffLoad(b,4).x);
    if(all(a!=b)){
      top=max(top,max(ffLoad(vec2i(a.x,b.y),4).x,ffLoad(vec2i(b.x,a.y),4).x));
    }
  }
  return min(ro.y,p.y)>top+.02;
}

// Shared sky, height pyramid, weather, fog and temporal resolve. The near
// walk replaces only the city proxies of cells that have streamed in.
@fragment fn compactCity(@builtin(position) fc: vec4f) -> @location(0) vec4f {
  let rd=primaryDir(primaryPx(fc));
  let ro=u.camPos;
  compactRange=select(0.,206.,u.reg.w>.5 && ro.y<800.);
  var far=FarHit(FARMAX,0,vec2i(0),0);
  var loaded=true;
  var t=far.t;
  var kind=far.kind;
  var c=far.c;
  var n=vec3f(0.,1.,0.);
  var height=0.;
  var mat=0;
  var cell:Cell;
  if(compactRange>0.){
    // No compact proxy reaches below -.1. End the street walk there
    // even when the ground or skyline query has been deferred.
    var limit=compactRange;
    if(rd.y<0.){limit=min(limit,(-.1-ro.y)/rd.y);}
    let inv=1./vec3f(safeDir(rd.x),safeDir(rd.y),safeDir(rd.z));
    let delta=abs(inv.xz)*CS;
    var grid=vec2i(floor(ro.xz/CS));
    // A submerged eye can meet the terrain at t=0. A nonflat tile
    // (max with buildings minus min surface) forces traceFar down to
    // the actual patch on every parent level. Let that query own the
    // pixel instead of marching streets behind the surface.
    if(ro.y<0.){
      let tile=ffLoad(grid,0);
      if(tile.z-tile.y>.02 && ro.y+.02<surfH(terrAt(ro.xz))){limit=0.;}
    }
    let stepC=select(vec2i(-1),vec2i(1),rd.xz>=vec2f(0.));
    var edge=((vec2f(grid)+step(vec2f(0.),rd.xz))*CS-ro.xz)*inv.xz;
    for(var i=0;i<14 && limit>0.;i++){
      let a=cellFull(grid);
      loaded=loaded && a.typ!=7;
      let boundary=min(edge.x,edge.y);
      let strings=(a.egg>>6)!=0;
      if(a.typ!=7 && a.top>.01 && (a.typ!=0 || (a.fl&24)!=0 || strings)){
        let center=(vec2f(grid)+.5)*CS;
        let origin=ro-vec3f(center.x,0,center.y);
        var halfBox=vec2f(FOOT+.2);
        if(a.typ==0 && (a.fl&16)!=0){halfBox=vec2f(7.75,4.7);}
        if(a.typ==10){halfBox=vec2f(10.4);}
        if(strings){halfBox=vec2f(HALF);}
        let low=(vec3f(-halfBox.x,-.1,-halfBox.y)-origin)*inv;
        let high=(vec3f(halfBox.x,a.top+.1,halfBox.y)-origin)*inv;
        let enter=min(low,high);
        let exit=max(low,high);
        let start=max(.04,max(max(enter.x,enter.y),enter.z));
        let end=min(t,min(min(exit.x,exit.y),exit.z));
        if(start<end && compactCandidate(a,origin+rd*start,origin+rd*end)){
          let hit=compactWalk(origin,rd,a,start,end);
          if(hit.mat>=0){
            t=hit.t;n=hit.n;mat=hit.mat;c=grid;kind=6;height=a.h;cell=a;
            break;
          }
        }
      }
      if(boundary>=min(limit,t)){break;}
      if(edge.x<edge.y){grid.x+=stepC.x;edge.x+=delta.x;}
      else{grid.y+=stepC.y;edge.y+=delta.y;}
    }
  }
  // A nearer opaque hit hides the distant skyline. An unloaded cell can
  // still own a coarse building in front of it, so keep the full query
  // in that case. The .01 margin matches the far walk's boundary bias.
  if(mat==0 || t>=compactRange-.01 || !loaded || !aboveSurface(ro,ro+rd*t)){
    far=traceFar(ro,rd,0.,FARMAX,u.reg.w>.5);
  }
  if(far.t<t){
    t=far.t;kind=far.kind;c=far.c;mat=0;cell=Cell();
  }
  if(kind==6 && mat==0){
    n=specialNormal(ro+rd*t,Hit(t,50.+f32(far.lvl),6,c)).xyz;
    height=textureLoad(ffBTex,wrapT(c),0).x;
  }
  if(kind==0){return vec4f(skyCol(rd),FARMAX);}
  let p=ro+t*rd;
  let seed=hsh(c.x,c.y,31);
  let q=p.xz-(vec2f(c)+.5)*CS;
  let warm=vec3f(1.,.4,.11);
  var rgb=vec3f(.06,.07,.085);
  var emission=vec3f(0.);
  var shade=1.;
  if(kind==6){
    let x=select(p.x,p.z,abs(n.x)>abs(n.z));
    let edge=pow(1.-clamp(abs(dot(rd,n)),0.,1.),3.);
    let stone=mat==2 || mat==8 || mat==30;
    let zone=(cell.fl>>15)&7;
    let china=zone==3 || mat==30;
    let detail=1.-smoothstep(100.,420.,t);
    shade=.55+.45*smoothstep(-.1,9.,p.y);
    if(mat==21 || mat==22 || mat==23){
      // Match stall spacing and lamp positions in marketSDF.
      let id=round(q.x/3.1);
      let stall=id+select(0.,10.,q.y>0.);
      let paint=neonColor(hsh(i32(stall),cell.seed,71));
      let lamp=vec3f(abs(q.x-id*3.1)-.7,p.y-2.,abs(q.y)-2.65);
      let wood=.85+.15*sin(p.y*45.+q.x*2.);
      rgb=vec3f(.28,.115,.05)*wood;
      if(mat==22){
        let stripe=smoothstep(.42,.57,fract(q.x*1.6));
        rgb=mix(paint*.62,vec3f(.88,.75,.51),stripe);
        emission=(.32+.25*u.windows)*rgb;
      }else if(mat==23){
        rgb=vec3f(.45,.04,.016);
        emission=warm*(1.6+2.*u.windows);
      }else if(n.y>.6){
        rgb=mix(rgb,paint,vnoise(p.xz*5.,32));
      }
      emission+=warm*.15/(.15+dot(lamp,lamp));
    }else if(mat==43){
      // Pleated paper around the small amber core, with dark metal caps.
      let tip=abs(p.y-5.825)/.55;
      let paper=1.-smoothstep(.72,.89,tip);
      let ribs=.83+.17*cos((p.y-5.825)*34.);
      rgb=mix(vec3f(.028,.021,.015),vec3f(.32,.035,.01),paper);
      let filament=(1.-edge)*(1.-smoothstep(.02,.72,tip));
      emission=mix(vec3f(.23,.015,.005),vec3f(1.,.29,.06),filament)*ribs*paper*(.75+.6*u.windows);
    }else if(mat==36 || mat==37 || mat==38 || mat==39 || mat==40){
      rgb=mix(vec3f(.16,.14,.13),vec3f(.35,.39,.4),seed);
      if(mat==37){emission=warm*3.;}
      if(mat==38){rgb=vec3f(.55,.54,.5);}
      if(mat==39){rgb=mix(vec3f(.64),vec3f(.58,.08,.02),step(.86,fract(p.y*.09)));}
    }else if(mat==3){
      let vein=.5+.5*sin(p.y*1.8+vnoise(p.xz*.56,17)*8.);
      rgb=vec3f(.025,.06,.14);
      emission=glowColor(p)*(.07+.14*vein+.46*edge);
    }else if(mat==7 || mat==31 || mat==10 || mat==13 || mat==34 || mat==19 || mat==20){
      rgb=select(vec3f(.11,.15,.18),vec3f(.03,.18,.14),mat==7 || mat==31);
      emission=u.skyHor*.12*edge;
      if(mat==19 || mat==20){emission=neonColor(fract(p.y*.03+u.time*.08))*.8;}
      if(mat==31 || mat==13){emission+=warm*(.18+.55*u.windows)*step(.6,fract(x*.7));}
      if(mat==10 && p.y>height+12.){emission=vec3f(1.,.06,.01)*step(.45,fract(u.time*.7+seed));}
    }else if(stone){
      let gypsum=mix(vec3f(.27,.16,.12),vec3f(.48,.45,.36),seed);
      rgb=select(gypsum,vec3f(.41,.047,.024),china);
      let uv=vec2f(x/3.,p.y/4.8);
      let g=fract(uv);
      let band=smoothstep(.91,.96,g.y);
      let arch=length(vec2f(g.x-.5,max(0.,g.y-.62)))-.17;
      let win=(1.-smoothstep(-.02,.015,arch))*step(.21,g.y)*step(1.15,p.y)*step(abs(n.y),.44);
      let lit=hsh(i32(floor(uv.x)),i32(floor(uv.y)),cell.seed);
      rgb*=.8+.2*vnoise(vec2f(x,p.y)*1.35,27);
      rgb=mix(rgb,vec3f(.038,.055,.063),max(win,.6*band));
      emission=warm*win*(.09+.64*smoothstep(.4,.83,lit))*(.5+u.windows);
      if(china){emission+=vec3f(.9,.18,.03)*band*(.2+.55*u.windows);}
    }else if(abs(n.y)<.65){
      // Read the actual Life boards. Flat towers index each face separately.
      // Cylindrical and organic boards wrap around the leaning tower axis.
      let organicBoard=mat==15 && organicLife(cell);
      let board=hsh(cell.seed,5,781);
      let tall=cell.h>=43.2;
      let flat=mat==1 && zone!=6 && cell.v<.4 && board<select(.15,.5,tall);
      let roundBoard=mat==1 && zone!=6 && cell.v>=.4 && cell.v<.72 && board<select(.25,.85,tall);
      var uv=vec2f(x/1.5,p.y/3.6);
      var live=vec3f(0.);
      var screen=false;
      if(flat && p.y>cell.h*1.06-72.){
        let face=select(select(2,0,n.x>0.),select(3,1,n.z>0.),abs(n.z)>abs(n.x));
        uv.y=(cell.h*1.06-p.y)/1.8;
        live=lifeCol(i32(floor(uv.x))+face*16+(cell.seed&63),i32(floor(uv.y)));
        screen=true;
      }else if(roundBoard || organicBoard){
        var axis=q-cell.off;
        let r=min(cell.w.x,cell.w.y)*.85;
        var row=(cell.h-p.y)/max(.8,(4.*(cell.w.x+cell.w.y)-1.717*r)/32.);
        if(organicBoard){
          let ph=cell.s*6.2831;
          axis-=vec2f(sin(p.y*.045+ph),cos(p.y*.038+ph*1.3))*(1.+cell.v)*smoothstep(0.,30.,p.y);
          row=(cell.h-1.5-p.y)/lifeCellH(cell);
        }
        if(row>=0. && row<80.){
          uv=vec2f(fract(atan2(axis.y,axis.x)/(2.*PI))*32.,row);
          live=lifeColR(i32(floor(uv.x)),i32(floor(uv.y)));
          screen=true;
        }
      }
      let pane=abs(fract(uv)-.5);
      let glass=1.-smoothstep(.38,.49,max(pane.x,pane.y*select(1.12,1.,screen)));
      let lightID=hsh(i32(floor(uv.x)),i32(floor(uv.y)),i32(seed*500.));
      let skyRef=mix(u.skyHor,u.skyTop,clamp(.38+.48*reflect(rd,n).y,0.,1.));
      rgb=mix(vec3f(.085,.105,.13),vec3f(.015,.028,.043),glass);
      emission=skyRef*(.036+.26*edge)*glass;
      if(screen){emission+=live*glass*(1.3+.6*u.windows);}
      else{
        let lamps=mix(vec3f(.35,.71,1.),vec3f(1.,.52,.23),step(.23,seed));
        emission+=lamps*mix(.036,glass*smoothstep(.63,.87,lightID),detail)*(.22+.94*u.windows);
      }
    }
  }else{
    n=terrNormal(p);
    let v=vnoise(p.xz*.06,61);
    rgb=mix(vec3f(.13,.07,.055),vec3f(.42,.23,.1),v);
    if(p.y<.15 && u.reg.w>.5){
      let ci=vec2i(floor(p.xz/CS));
      let tile=cellHead(ci);
      let local=p.xz-(vec2f(ci)+.5)*CS;
      let lane=HALF-max(abs(local.x),abs(local.y));
      let kerb=smoothstep(3.2,3.45,lane);
      let along=select(p.x,p.z,abs(local.x)>abs(local.y));
      let joint=abs(fract(p.xz/1.5)-.5);
      let brick=.64+.28*vnoise(p.xz*1.2,44)-.16*step(.45,max(joint.x,joint.y));
      rgb=mix(vec3f(.028,.03,.04),vec3f(.16,.14,.125)*brick,kerb);
      let stripe=1.-smoothstep(.045,.13,lane);
      rgb+=stripe*step(.5,fract(along/5.))*vec3f(.46,.35,.24);
      let glint=pow(max(0.,dot(reflect(rd,n),u.sunDir)),80.);
      emission=u.skyHor*.044+u.sunCol*glint*(.11+.24*v)*(1.-.85*kerb);
      if(tile.typ==0 && (tile.fl&16)!=0){
        let dx=local.x-clamp(round(local.x/3.1),-2.,2.)*3.1;
        let foot=vec2f(dx,abs(local.y)-3.6);
        shade=.28+.72*smoothstep(.46,2.,length(foot*vec2f(.48,1.)));
        emission+=warm*.18*exp(-.65*dx*dx-2.*pow(abs(abs(local.y)-2.42),2.));
      }
    }
  }
  let light=.24+u.skyHor*.24+u.sunCol*max(.0,dot(n,u.sunDir))*.41;
  return vec4f(fogApply(rgb*light*shade+emission,ro,rd,t),t);
}
