// Read-only controller topology. Slots index the committed GPU monitor,
// not the order used for drawing. Keep zero coefficients inspectable.
import { cells,features,contextCount,jointFields,tissueFields,tissueNames,vectorNames,sensors as channels,sensorTau,sensorFeedback,checkedMuscles,muscleLayout as L,goals,goalCell } from '../engine/ana/ctrnn-gpu.js'
import { motions } from '../engine/ana/motor-gpu.js'
import { person } from '../engine/characters/muscle-body/model.js'
import { articulatedPaths } from '../engine/characters/muscle-body/paths.js'
import hands from '../engine/ana/hand-table.json' with {type:'json'}

// Global signals are grouped near the pelvis. These are display anchors,
// not a claim that a hidden cell occupies a specific piece of tissue.
const sensorLink={
  pitch:1,roll:1,rightLoad:12,leftLoad:15,rightSlip:12,leftSlip:15,rightKnee:11,leftKnee:14,
  rightTouch:4,leftTouch:33,rightHandLoad:4,leftHandLoad:33,armCommand:2,trunkCommand:1,
  legCommand:10,digitCommand:4,windFront:16,windSide:16,sound:16,soundSide:16,
  leftPop:16,rightPop:16,leftContrast:16,rightContrast:16,travel:10,swing:13,
}
// Public hinge IDs follow d3/body.rs and the packed hand model. Multiple
// axes on one body remain separate, including both wrist flexion axes.
export const jointLabels=[]
function joint(id,name,link){
  if(jointLabels[id])throw Error('Duplicate hinge '+id)
  jointLabels[id]={name,link}
}
joint(0,'Spine flexion',1);joint(1,'Spine side bend',1);joint(2,'Spine twist',1)
joint(29,'Neck flexion',16);joint(30,'Neck twist',16);joint(31,'Neck side bend',16)
for(const [side,h] of hands.sides.entries()){
  const prefix=side?'L ':'R '
  const add=(id,name,link)=>joint(id,prefix+name,link)
  const upper=side?8:2,arm=side?13:3,leg=17+side*6,thigh=10+side*3
  for(const [i,name] of ['flexion','abduction','inward rotation'].entries()){
    add(arm+i,'shoulder '+name,upper)
    add(leg+i,'hip '+name,thigh)
  }
  add(arm+3,'elbow flexion',side?9:49)
  add(leg+3,'knee flexion',thigh+1)
  add(leg+4,'ankle dorsiflexion',thigh+2)
  add(leg+5,'ankle inversion',thigh+2)
  add(78+2*side,'clavicle elevation',56+side*2)
  add(79+2*side,'scapular rotation',57+side*2)
  for(const [id,name,link] of h.joints)add(id,name,link)
  for(const {axis,name,link} of h.arch)add(axis,name,link)
  add(h.carpus.axis,'midcarpal flexion',side?33:4)
}
function sensorBanks(){
  const rows=channels.slice(0,contextCount).map(k=>[human(k),sensorLink[k]??0,'Body and environment'])
  for(const {name,link} of jointLabels)
    for(const field of jointFields)rows.push([name+' · '+field,link,name])
  for(const [i,name] of tissueNames.entries())
    for(const field of tissueFields)rows.push([name+' · '+field,[10,13,4,33][i],'Moving tissue'])
  for(const [i,name] of vectorNames.entries())
    for(const axis of ['X','Y','Z'])rows.push([name+' '+axis,[16,0,16,16,16,0,0][i],'Orientation and motion'])
  if(rows.length!==features)throw Error('Missing sensor labels')
  return rows
}
export function muscleRows(){
  const rows=articulatedPaths(person()).map(p=>[(p.side>0?'R ':'L ')+p.name,p.points.at(-1).body])
  for(const [side,{links}] of hands.sides.entries()){
    for(const [i,[name]] of hands.pulls.entries()){
      // Each finger has five channels. Thumb has eight. Anchor wrist
      // and arch groups to palm, pronation/supination to forearm.
      const digit=i<20?Math.floor(i/5):i<28?4:null
      const link=digit!=null?links[3*digit][0]:i===32||i===33?(side?9:3):links[15][0]
      rows.push([(side?'L ':'R ')+name,link])
    }
  }
  if(rows.length+8!==L.motors)throw Error('Muscle layout changed')
  for(const [label,link] of [['R ',2],['L ',8]])for(const name of ['Upper trapezius','Pectoralis minor','Lower serratus anterior','Rhomboid major'])rows.push([label+name,link])
  return rows
}
const human=s=>s[0].toUpperCase()+s.slice(1).replace(/[A-Z]/g,c=>' '+c.toLowerCase())
export function circuit(policy){
  const w=checkedMuscles(policy)
  const nodes=[],edges=[]
  function add(name,group,link,slot=nodes.length){
    const node={id:nodes.length,name,group,link,slot,edges:[]}
    nodes.push(node)
    return node
  }
  function connect(a,b,index,fixed=sensorFeedback){
    const edge={a,b,index,w:index===null?fixed:w[index]}
    edges.push(edge)
    a.edges.push(edge)
    if(a!==b)b.edges.push(edge)
  }
  const sensors=sensorBanks().map(([name,link,bank])=>{
    const n=add(name,'sensor',link)
    n.bank=bank
    n.tau=sensorTau
    connect(n,n,null)
    return n
  })
  const hidden=Array.from({length:cells},(_,i)=>add('Central '+(i+1),'cell',1))
  const rows=muscleRows()
  const outputs=rows.map(([name,b])=>add(name,'out',b))
  const cues=[...motions.map(human),'Rest','Fist','Open','Point','Recovery'].map((s,i)=>add(s,'cue',i<L.intents?0:4,null))
  if(cues.length!==L.cues)throw Error('Cue layout changed')
  goals.forEach((key,i)=>{
    const input=add('Intent · '+human(key),'cue',16,null)
    input.bank='Intent mix'
    connect(input,hidden[goalCell+i],null,1)
  })
  for(const [i,h] of hidden.entries()){
    h.tau=w[L.tau+i]
    h.bias=w[L.tau-cells+i]
    sensors.forEach((n,j)=>connect(n,h,i*features+j))
    hidden.forEach((n,j)=>connect(n,h,cells*features+i*cells+j))
    cues.forEach((n,j)=>connect(n,h,L.cueStart+i*L.cues+j))
  }
  for(const [i,n] of outputs.entries()){
    const k=L.rowStart+i*L.rowWidth
    hidden.forEach((h,j)=>connect(h,n,k+j))
    n.bias=w[k+cells];n.tau=w[k+cells+1]
    connect(n,n,k+cells+2)
    n.local=w.slice(k+cells+3,k+L.rowWidth)
  }
  const order=spectralOrder(nodes,edges)
  return {nodes,edges,order}
}

// Fiedler ordering of the symmetric absolute-weight graph. Power iteration
// on lazy normalized adjacency, projecting out the stationary vector.
// Zero-degree (e.g. padded) rows retain ABI order at the end.
export function spectralOrder(nodes,edges){
  const d=new Float64Array(nodes.length)
  for(const {a,b,w} of edges)if(a!==b){d[a.id]+=Math.abs(w);d[b.id]+=Math.abs(w)}
  const from=new Uint32Array(edges.length),to=new Uint32Array(edges.length),k=new Float64Array(edges.length)
  let count=0
  for(const {a,b,w} of edges)if(a!==b&&w){
    from[count]=a.id;to[count]=b.id;k[count++]=Math.abs(w)/Math.sqrt(d[a.id]*d[b.id])
  }
  const norm=d.reduce((s,x)=>s+x,0),root=d.map(Math.sqrt)
  let v=d.map((x,i)=>x?Math.sin((i+1)*1.61):0)
  for(let step=0;step<256&&norm;step++){
    const u=v.slice()
    for(let i=0;i<count;i++){const a=from[i],b=to[i];u[a]+=v[b]*k[i];u[b]+=v[a]*k[i]}
    const along=u.reduce((s,x,i)=>s+x*root[i],0)/norm
    let size=0
    for(let i=0;i<u.length;i++){u[i]-=along*root[i];size+=u[i]**2}
    if(size<1e-24)break
    const f=1/Math.sqrt(size)
    let change=0
    for(let i=0;i<u.length;i++){u[i]*=f;change+=Math.abs(u[i]-v[i])}
    v=u
    if(change<1e-8)break
  }
  return nodes.slice().sort((a,b)=>(!d[a.id])-(!d[b.id])||v[a.id]-v[b.id]||a.id-b.id)
}

export function project(view,p,width,height){
  const q=p.map((x,i)=>x-view.eye[i])
  const dot=v=>q[0]*v[0]+q[1]*v[1]+q[2]*v[2]
  const scale=height/(2*view.f*Math.max(.018,dot(view.fw)))
  return [width/2+dot(view.rt)*scale,height/2-dot(view.up)*scale]
}
