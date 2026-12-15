import { isHdrFormat, sceneOutputWGSL } from './scene-output.js'
import { Matrix4 } from 'three'
import { DRIFT_FIELDS } from './drift-fields.js'
import { DRIFT_CELL_SIZE, DRIFT_WINDOW_SIZE } from './drift-cells.js'
import { depthCompare } from './depth.js'

// The same slot is used until a lot leaves the camera window. IDs are absolute
// cell coordinates, never storage indices. The fourth vec4 carries exact tags.
const edge = DRIFT_WINDOW_SIZE
const slot = (x, z) => ((z & (edge - 1)) * edge + (x & (edge - 1))) * 16
export function packDriftCells(cells, into = new Float32Array(edge * edge * 16)) {
  for (const c of cells.values()) {
    const i = slot(c.x, c.z)
    into[i] = c.h
    into[i + 1] = c.top
    into[i + 2] = c.wx
    into[i + 3] = c.wz
    into[i + 4] = c.offx
    into[i + 5] = c.offz
    into[i + 6] = c.v
    into[i + 7] = c.s
    into[i + 8] = c.typ
    into[i + 9] = c.roof
    into[i + 10] = c.fl
    into[i + 11] = c.egg
    into[i + 12] = c.x
    into[i + 13] = c.z
    into[i + 14] = c.wild ? 0 : 1
    into[i + 15] = c.editable ? 1 : 0
  }
  return into
}

const shader = /* wgsl */ `
struct Frame {
  eyeVP: mat4x4f, inv: mat4x4f,
  eyeTime: vec4f, sunLite: vec4f, selectPick: vec4f,
  fog: vec4f,
}
struct Lot { size:vec4f, shape:vec4f, kind:vec4f, tag:vec4f }
@group(0) @binding(0) var<uniform> f:Frame;
@group(0) @binding(1) var<storage,read> lots:array<Lot>;
@group(0) @binding(2) var<storage,read_write> picked:array<i32>;
@group(0) @binding(3) var sky:texture_cube<f32>;
@group(0) @binding(4) var samp:sampler;
const CS = ${DRIFT_CELL_SIZE}.;
const MASK = ${edge - 1};
const DECK = 2.35;
fn driftSeconds() -> f32 {return f.eyeTime.w;}
${DRIFT_FIELDS}
fn lotAt(c:vec2i)->Lot {
  let i=c & vec2i(MASK);
  return lots[i.y*(MASK+1)+i.x];
}
fn cellAt(l:Lot, ij:vec2i)->Cell {
  return Cell(i32(l.kind.x),i32(l.kind.y),i32(l.kind.z),0.,l.size.x,l.size.y,l.size.zw,
              l.shape.xy,l.shape.z,l.shape.w,ij.x*7919+ij.y*104729,i32(l.kind.w));
}
struct Hit {t:f32, mat:f32, n:vec3f, ij:vec2i, q:vec3f}
fn nearMax(v:vec3f)->f32{return max(v.x,max(v.y,v.z));}
fn farMin(v:vec3f)->f32{return min(v.x,min(v.y,v.z));}

// Adapted from Drift City traceCells and traceSeg. Intersect each interval
// with the occupied slab before marching. One call site serves both tracing
// and normal estimation to avoid five copies of the buildings after inlining.
fn traceCells(rd:vec3f)->Hit {
  let ro=f.eyeTime.xyz-vec3f(0.,DECK,0.);
  let inv=select(vec3f(1.),vec3f(-1.),rd<vec3f(0.))/max(abs(rd),vec3f(.000001));
  let stepI=select(vec2i(-1),vec2i(1),rd.xz>=vec2f(0.));
  var ij=vec2i(floor(ro.xz/CS));
  var next=((vec2f(ij)+.5+.5*vec2f(stepI))*CS-ro.xz)*inv.xz;
  let delta=CS*abs(inv.xz);
  var start=.21;
  var face=vec3f(0.,1.,0.);
  let lite=f.sunLite.w>.5;
  let mirror=f.sunLite.w>1.5;
  for(var j=0;j<27;j++) {
    let l=lotAt(ij);
    if (any(vec2i(l.tag.xy)!=ij) || start>415.) {break;}
    let stop=min(next.x,next.y);
    if(l.tag.z>.5){
      let offset=(vec2f(ij)+.5)*CS;
      let o=ro-vec3f(offset.x,0.,offset.y);
      let ceiling=l.size.y;
      if(ceiling>0. && max(o.y+start*rd.y,o.y+stop*rd.y)>0.){
        let cell=cellAt(l,ij);
        // Approximate only broad volumes. Keep the taper of the port
        // towers and thin stacks against the sky at both quality levels.
        let slim=(cell.typ==10 && (cell.v<.43 || cell.v>.78)) || (cell.typ==9 && cell.v<.55);
        let coarse=start>select(269.,185.,lite) && !slim && cell.h>5. && any(ij!=vec2i(f.selectPick.xy));
        let hw=select(vec2f(11.2),min(l.size.zw,vec2f(8.)),coarse);
        let off=select(vec2f(0.),l.shape.xy,coarse);
        let h=select(ceiling+.35,l.size.x,coarse);
        let a=(vec3f(off.x-hw.x,0.,off.y-hw.y)-o)*inv;
        let b=(vec3f(off.x+hw.x,h,off.y+hw.y)-o)*inv;
        let low=min(a,b);
        var t=max(start,nearMax(low));
        let end=min(stop,farMin(max(a,b)));
        if(t<end){
          if(coarse){
            let n=-sign(rd)*step(vec3f(nearMax(low)),low);
            return Hit(t,49.,n,ij,o+rd*t);
          }
          var k=0;
          var m=-1.;
          var normal=vec3f(0.);
          var jog=vec3f(0.);
          let cap=select(select(44,28,lite),18,t>262.);
          for(var s=0;s<cap+4;s++){
            let q=o+rd*t;
            let eps=.003+select(.00056,.0011,lite)*t;
            if(m>=0.){
              let a0=f32((k>>1)&1)*2.-1.;
              let a1=f32(k&1)*2.-1.;
              jog=vec3f(a0,a1,a0*a1);
            }
            let sample=cellSDF(q+jog*max(.024,eps*.55),cell);
            if(m>=0.){
              normal+=jog*sample.x;
              k++;
              if(k==4){
                let n=select(-rd,normalize(normal),dot(normal,normal)>.00000001);
                return Hit(t,m,n,ij,q);
              }
            }else if(sample.x<eps){
              m=sample.y;
            }else{
              t+=sample.x*.88;
              if(t>end || s>=cap-1){break;}
            }
          }
        }
      }
      if(!mirror){
        let y=ro.y+rd.y*start;
        if(y<=0. && y>=-DECK-.1){return Hit(start,51.,face,ij,o+rd*start);}
        let deck=-ro.y*inv.y;
        if(rd.y<0. && deck>=start && deck<=stop){return Hit(deck,50.,vec3f(0.,1.,0.),ij,o+rd*deck);}
      }
    }
    start=stop;
    if(rd.y>=0. && ro.y+start*rd.y>200.){break;}
    if(next.x<next.y){next.x+=delta.x; ij.x+=stepI.x; face=vec3f(-sign(rd.x),0.,0.);}
    else{next.y+=delta.y; ij.y+=stepI.y; face=vec3f(0.,0.,-sign(rd.z));}
  }
  return Hit(-1.,-1.,face,ij,vec3f(0.));
}

fn atmosphere(d:vec3f)->vec3f {
  let c=textureSampleLevel(sky,samp,d,0.).rgb;
  return select(c*12.92,1.055*pow(max(c,vec3f(0.)),vec3f(1./2.4))-vec3f(.055),c>vec3f(.0031308));
}
fn stripe(x:f32,r:f32,blur:f32)->f32 {
  return 1.-smoothstep(r,r+blur,abs(fract(x+.5)-.5));
}
fn shade(hit:Hit,rd:vec3f)->vec3f {
  let q=hit.q;
  let cell=cellAt(lotAt(hit.ij),hit.ij);
  let seed=cell.seed;
  let n=hit.n;
  let sun=normalize(f.sunLite.xyz);
  let reflected=reflect(rd,n);
  let gloss=atmosphere(reflected);
  let lateral=select(q.x,q.z,abs(n.x)>abs(n.z));
  let edge=max(abs(q.x),abs(q.z));
  let deck=hit.mat>=50.;
  let wall=abs(n.y)<.58;
  let fade=1.-smoothstep(100.,340.,hit.t);
  let jitter=hsh(i32(floor(lateral*4.)),i32(floor(q.y*2.)),seed);
  var base=mix(vec3f(.19,.255,.32),vec3f(.55,.39,.29),cell.s);
  var emit=vec3f(0.);
  var spec=.12;
  let ice=vec3f(.14,.85,1.);
  let amber=vec3f(1.25,.64,.21);
  let light=select(amber,ice,cell.v>.52);
  let w=clamp(hit.t*.00072,.03,.18);
  if(deck){
    base=vec3f(.14,.16,.21);
    let along=select(q.z,q.x,abs(q.z)>abs(q.x));
    let tile=max(stripe(q.x*.5,.014,.04),stripe(q.z*.5,.014,.04));
    base*=1.-tile*.23;
    if(wall){
      base+=.045*stripe(lateral*.25,.1,.07);
      emit=light*smoothstep(-.52,-.18,q.y)*(.25+.7*stripe(lateral*.21,.3,.03));
    }else{
      let rails=stripe((edge-10.5)*.18,.017,w*.26);
      let lamp=step(11.8,edge)*stripe(along*.17,.055,w);
      emit=light*(lamp*.58+rails*.24);
      base+=.17*rails;
    }
    spec=.24;
  }else{
    let u=lateral*.81+cell.v;
    let v=q.y*.25;
    let row=i32(floor(v));
    let col=i32(floor(u));
    let rowRand=hsh(row,seed,91);
    let pane=hsh(col,row,seed);
    let mullion=stripe(u,.043,w);
    let floorBand=stripe(v,.12,w*.6);
    let lit=step(.57,pane*.48+rowRand*.52);
    let floorY=fract(v);
    let blind=.80+.20*smoothstep(.18,.23,fract(v*8.+rowRand));
    let paneMask=(1.-floorBand)*(1.-mullion)*blind;
    if(cell.typ<4){
      spec=.47;
      base=vec3f(.11,.18,.265)*(.64+.46*cell.s);
      if(wall){
        base+=vec3f(.075,.068,.058)*max(mullion,floorBand);
        spec+=.17*paneMask;
        base+=vec3f(.085,.105,.135)*(.4*rowRand+pane*(1.-mullion));
        let trim=stripe(v-.23,.015,.027);
        base*=1.-trim*.51;
        if(abs(n.y)<.1 && cell.v<.72){
          let ribs=stripe(u*.25,.048,.019);
          spec*=1.-ribs*.65;
          base*=1.-.54*ribs;
        }
        let internal=step(.52,fract(3.*u+.18))*step(.64,pane)*step(.26,floorY);
        emit=mix(light,vec3f(1.,.82,.55),rowRand)*paneMask*lit*(.16+.50*pane)*(.56+.44*floorY)*(1.-.34*internal);
        emit+=ice*.36*trim*step(.69,rowRand);
        if(hit.mat==10.){base=vec3f(.19,.24,.27);spec=.18;emit=light*.11;}
      }
      if(hit.mat==3.){
        base=vec3f(.07,.19,.27); spec=.73;
        emit=ice*(.07+.39*stripe(q.y*.71,.07,w)+.36*(1.-abs(dot(n,rd))));
      }
    }else{
      if(cell.typ==10){base=mix(vec3f(.31,.37,.46),vec3f(.72,.69,.63),cell.v);}
      let panel=hsh(i32(floor(lateral*.48)),i32(floor(q.y*.42)),seed);
      base*=.83+.25*panel-.16*stripe(lateral*.48,.023,w*.45);
      if(wall){
        base*=1.-.28*stripe(q.y*.42,.037,w*.38);
        let bands=stripe(q.y*.11,.046,w*.48);
        base=mix(base,vec3f(.62,.18,.068),bands*.85);
        emit+=light*bands*(.16+.27*step(.46,panel));
        if(hit.mat==39.){emit+=light*.47*paneMask;}
        if(cell.typ==10 && cell.v<.28){
          // Two-tone launch hulls with dark collars, vertical markings and
          // service gantries with individual hazard lamps.
          let z=q.y/cell.h;
          let collar=1.-smoothstep(.017,.025,abs(z-.48));
          let seam=stripe(z*3.+cell.s,.022,.012);
          let spine=stripe(lateral*.57+cell.v,.045,.042);
          base=mix(vec3f(.68,.65,.6),vec3f(.26,.31,.39),cell.s);
          base*=1.-.62*collar-.19*seam-.16*spine;
          emit=vec3f(0.);
          if(hit.mat==40.){
            base=vec3f(.13,.17,.23)+vec3f(.17,.09,.06)*bands;
            emit=amber*bands*step(.33,panel)*.69;
          }else{
            spec=.28;
            if(z>.77){base*=vec3f(.72,.32,.18);}
            emit=ice*step(.91,panel)*stripe(z*5.,.052,.031)*.61;
          }
        }
        if(q.y>cell.h-1.1 && cell.h>14.){emit+=vec3f(1.,.16,.03)*.73;}
      }
      if(hit.mat==37.){emit=vec3f(1.8,.86,.25);}
    }
    if(!wall){base+=vec3f(.13,.115,.08)*stripe(q.x*.32,.04,.064);}
  }
  let sunward=max(0.,dot(n,sun));
  let rim=pow(max(0.,1.-abs(dot(rd,n))),3.);
  let skyLight=.48+.31*n.y;
  let ao=select(.67+.33*smoothstep(.0,10.,q.y),.76+.22*smoothstep(6.,11.,edge),deck);
  var col=base*(vec3f(.89,.95,1.15)*skyLight+vec3f(1.,.60,.28)*sunward*.94);
  col=mix(col,gloss*(.50+.45*max(0.,reflected.y)),spec*.63+rim*.29);
  col+=vec3f(1.,.59,.22)*pow(saturate(dot(reflected,sun)),64.)*spec*1.4;
  col=col*ao+emit+fade*.036*(jitter-.5);
  // Diagnose actual primary hits. Material 49 is reserved for the direct
  // slab intersection above, 50/51 for pavement and the seawall.
  if(f.fog.w>.5){
    let traceTint=select(select(vec3f(.11,.88,.81),vec3f(1.,.55,.14),hit.mat==49.),vec3f(.52,.57,.69),deck);
    let facing=abs(dot(rd,n));
    col=traceTint*(.50+.24*facing+.21*sunward+.18*n.y)*ao;
    if(all(hit.ij==vec2i(f.selectPick.xy)) && !deck){col+=vec3f(.32,.24,.2);}
    return mix(col,atmosphere(rd),smoothstep(322.,379.,hit.t));
  }
  if(all(hit.ij==vec2i(f.selectPick.xy)) && !deck){
    col=mix(col,vec3f(.19,.97,.87),.18+rim*.44);
    col+=vec3f(.18,.71,.65)*stripe((q.y-cell.h)*.12,.025,.065);
  }
  let haze=smoothstep(38.,375.,hit.t);
  let dust=mix(f.fog.rgb,atmosphere(rd),smoothstep(217.,377.,hit.t));
  return mix(col,dust,haze);
}
struct Vertex {@builtin(position) clip:vec4f,@location(0) dir:vec3f}
@vertex fn vert(@builtin(vertex_index) i:u32)->Vertex {
  let xy=vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-vec2f(1.);
  return Vertex(vec4f(xy,.5,1.),(f.inv*vec4f(xy,.5,1.)).xyz);
}
struct Pixel {@location(0) color:vec4f,@builtin(frag_depth) depth:f32}
@fragment fn harbour(v:Vertex)->Pixel {
  let rd=normalize(v.dir);
  let hit=traceCells(rd);
  if(hit.t<0.){discard;}
  if(all(vec2i(v.clip.xy)==vec2i(f.selectPick.zw)) && hit.mat<50.){
    picked[0]=hit.ij.x; picked[1]=hit.ij.y;
  }
  // Hit distance along the ray is not z-buffer depth. The camera translation
  // has already been removed in double precision by the host.
  let clip=f.eyeVP*vec4f(rd*hit.t,1.);
  return Pixel(vec4f(sceneOut(shade(hit,rd)),1.),clip.z/clip.w);
}
`

export function createDriftGPU(device, format, depthFormat) {
  const module = device.createShaderModule({ code: shader + sceneOutputWGSL(isHdrFormat(format)), label: 'Drift harbour · local cells' })
  const pipeline = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module, entryPoint: 'vert' },
    fragment: { module, entryPoint: 'harbour', targets: [{ format }] },
    depthStencil: { format: depthFormat, depthWriteEnabled: true, depthCompare: depthCompare('less') },
  })
  const make = (size, usage) => device.createBuffer({ size, usage: usage | GPUBufferUsage.COPY_DST })
  const data = new Float32Array(edge * edge * 16)
  const lots = make(data.byteLength, GPUBufferUsage.STORAGE)
  const camera = [0, 1].map(() => make(192, GPUBufferUsage.UNIFORM))
  const pick = make(8, GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC)
  const sampler = device.createSampler({ minFilter: 'linear', magFilter: 'linear' })
  const relative = new Matrix4(),
    state = new Float32Array(48)
  let revision = -1,
    panorama,
    groups,
    disposed = false
  return {
    draw(pass, view) {
      const { world, vp, eye, mirrored, economy, time, width, height } = view
      const d = world.drift
      if (!d.layer.visible) return
      if (revision !== d.cells.revision) {
        device.queue.writeBuffer(lots, 0, packDriftCells(d.cells.cells, data))
        revision = d.cells.revision
      }
      if (panorama !== view.panorama) {
        panorama = view.panorama
        groups = camera.map((b) =>
          device.createBindGroup({
            layout: pipeline.getBindGroupLayout(0),
            entries: [{ buffer: b }, { buffer: lots }, { buffer: pick }, panorama, sampler].map(
              (resource, binding) => ({ resource, binding }),
            ),
          }),
        )
      }
      const i = Number(mirrored)
      relative.makeTranslation(eye.x, eye.y, eye.z).premultiply(vp).toArray(state)
      relative.invert().toArray(state, 16)
      eye.toArray(state, 32)
      state[35] = time
      state.set(view.preset.sun, 36)
      state[39] = mirrored ? 2 : economy ? 1 : 0
      const selected = d.editing && !mirrored ? d.selected : null
      state[40] = selected?.x ?? -999
      state[41] = selected?.z ?? -999
      const req = mirrored ? null : d.pickRequest
      state[42] = req ? Math.floor(width * req.x) : -1
      state[43] = req ? Math.floor(height * req.y) : -1
      state.set([0.75, 0.47, 0.4, d.trace && d.editing && !mirrored ? 1 : 0], 44)
      device.queue.writeBuffer(camera[i], 0, state)
      if (req) {
        d.pickRequest = null
        device.queue.writeBuffer(pick, 0, new Int32Array([-999, -999]))
      }
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, groups[i])
      pass.draw(3)
      if (req) {
        // Read just one absolute ID on tap, never a full-resolution ID buffer.
        view.readDriftPick = (encoder) => {
          const copy = make(8, GPUBufferUsage.MAP_READ)
          encoder.copyBufferToBuffer(pick, 0, copy, 0, 8)
          queueMicrotask(async () => {
            try {
              await copy.mapAsync(GPUMapMode.READ)
              const [x, z] = new Int32Array(copy.getMappedRange())
              if (!disposed) d.select(x, z, req)
            } catch (error) {
              if (!disposed) console.warn('Drift pick failed', error)
            } finally {
              copy.destroy()
            }
          })
        }
      }
    },
    dispose() {
      disposed = true
      for (const b of [lots, pick, ...camera]) b.destroy()
    },
  }
}
