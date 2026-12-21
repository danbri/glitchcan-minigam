import {plaza,capacity} from '../src/engine/characters/heath-plaza.js'

// One stage direction, with optional exceptions. Revisions replace a
// whole note atomically. No generated positions, velocities or joint data.
const vocabulary={action:['hold','walk','scatter'],focus:['auto','visitor','path'],expression:['auto','fear','calm'],cue:['now','arrival']}
export function compileNote(note,names){
  const out=new Float32Array(4*names.length)
  const parts=note?.parts??[]
  if(!note||!Array.isArray(parts)||parts.length>names.length)throw RangeError('Invalid cast list')
  const overrides=new Map()
  for(const part of parts){
    if(!names.includes(part?.person)||overrides.has(part.person))throw RangeError('Unknown or duplicate participant')
    overrides.set(part.person,part)
  }
  for(const [i,name] of names.entries()){
    const data={action:'hold',focus:'auto',expression:'auto',cue:'now',...note,...overrides.get(name)}
    for(const key of Object.keys(data)){
      if(!Object.hasOwn(vocabulary,key)&&!['parts','person'].includes(key))throw RangeError('Unknown stage instruction')
    }
    for(const [k,key] of Object.keys(vocabulary).entries()){
      const index=vocabulary[key].indexOf(data[key])
      if(index<0)throw RangeError('Invalid '+key)
      out[4*i+k]=index
    }
  }
  return out
}
export const firstNote={action:'scatter',focus:'visitor',expression:'fear',cue:'arrival'}
export const participantNames=cast=>cast.map(p=>p.source?p.id:p.name)
export function stageSites(a){
  // Offset streams share a heading within each aisle. Leave the café clear.
  for(let i=0;i<capacity;i++){
    const row=i%8,side=row%2?-1:1
    const z=(row-3.5)*.96+.09*Math.sin(row*4.34)
    const turn=.025*Math.cos(4*row)
    const start=side<0?4.1:z>0?-1.85:-4.05
    const lead=i<8?2.1+.99*((row*5)%8)/7:0
    const x=start+side*(lead+.7*((row*3)%8)/7)
    a.set([x,z,side*Math.cos(turn),Math.sin(turn)],4*(plaza.people+i))
  }
  return a
}
export function writer(cast,submit,display){
  const names=participantNames(cast)
  let serial=0,write=null,run=0
  function revise(note){
    const data=compileNote(note,names)
    submit(data)
    display(++serial,note.action??'hold')
    return serial
  }
  return {
    revise,
    setWriter(fn){
      if(fn!==null&&typeof fn!=='function')throw TypeError('Expected a scene writer or null')
      run++;write=fn
    },
    get active(){return !!write},
    async consult(scene){
      if(!write)return
      const revision=serial,token=run
      const note=await write({...scene,revision})
      if(note&&serial===revision&&run===token)revise(note)
    }
  }
}

export const stageBindings=/* wgsl */`
@group(0) @binding(3) var<storage,read> instructions:array<vec4f,16>;
@group(0) @binding(4) var<storage,read_write> exits:array<vec4f,16>;
`
export const interpret=/* wgsl */`
  // Hearing is a range test for a loud event, with no sound synthesis.
  // A warning from behind can motivate escape but cannot give visual lock.
  let note=instructions[i];
  let previous=exits[i];
  let heard=priority>.72&&range<6.6&&incident.w<4.85;
  let release=note.w==0.||direct||guided||heard||best>.46;
  var onset=previous.z;
  var destination=previous.y;
  if(onset==0.&&release){
    onset=clock+.12+.37*temperament;
    let away=clamp(-dot(d,airborne.xz)/max(.01,range),-1.,1.);
    let reach=select(1.35+.65*temperament,4.4+2.1*temperament+.65*away,note.x==2.);
    // A held note can be replaced. Measure remaining space from the
    // current hip, including clearance to the west café and the aisle.
    let boundary=select(4.85,select(-4.85,-2.53,xy.y>.12&&xy.y<4.),d.x<0.);
    let room=max(0.,(boundary-xy.x)/d.x-.43);
    destination=p.x+min(room,reach);
  }
  let acting=onset>0.&&clock>=onset;
  // Brake behind a slower walker, including a named hold in a moving group.
  var clearance=10.;
  for(var j=0u;j<16u;j++){
    let gap=eye[j].xz-xy;
    let ahead=dot(gap,d);
    if(j!=i&&ahead>0.&&abs(dot(gap,vec2f(-d.y,d.x)))<.57){
      clearance=min(clearance,ahead);
    }
  }
  let advanceLeg=clearance>1.35&&acting&&note.x>0.&&destination>p.x+.005;
  exits[i]=vec4f(select(0.,.25,advanceLeg),destination,onset,select(0.,note.x,acting));
  if(acting&&note.y==1.&&visible){chosen= -2.;}
  if(acting&&note.y==2.){chosen= -1.;via= -1.;}
`
export const expression=/* wgsl */`
  if(acting&&note.z==1.){startle=max(startle,(.66+.31*temperament)*(1.-smoothstep(.8,2.8,clock-onset)));}
  if(acting&&note.z==2.){startle=own;}
`

// GPU output changes only stride request and the distance at which to
// start braking. AVBD still decides when a loaded leg can lift and land.
export function applyExits(enc,exits,batch){
  for(let i=0;i<capacity;i++){
    const {buffer,offset}=batch.bindings(i)[1]
    enc.copyBufferToBuffer(exits,16*i,buffer,offset+29*4,4)
    enc.copyBufferToBuffer(exits,16*i+4,buffer,offset+36*4,4)
  }
}
