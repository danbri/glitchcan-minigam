import {withRecoveryPage} from './heath-recovery-fixture.mjs'
import {stateFloats} from '../src/engine/characters/reflex-balance.js'
import {ana,mira2} from './heath-presets.mjs'
import {stanceProfile} from '../src/engine/characters/avbd-body.js'
import assert from 'node:assert/strict'

const cases=[
  {name:'centred',seatOffset:0},
  {name:'right',seatOffset:.2},
  {name:'left',seatOffset:-.2},
  {name:'right_control',seatOffset:.2,steadySeat:false},
  {name:'removed',seatOffset:.53},
  {name:'removed_control',seatOffset:.53,steadySeat:false},
  {name:'returned',seatOffset:.2}
]
const rows=[ana,mira2].flatMap(p=>cases.map(c=>({id:p.id,...stanceProfile(p),...c})))
const n=960
const traces=await withRecoveryPage(page=>page.evaluate(async ({rows,stateFloats,n})=>{
  const device=await (await navigator.gpu.requestAdapter()).requestDevice()
  const errors=[]
  device.onuncapturederror=e=>errors.push(e.error.message)
  const sim=await fixture.makeBodyAVBD(device,rows,1,{spatial:true,seated:true,sweeps:'adaptive'})
  const width=sim.memory.size+sim.bodies.size
  const buffer=device.createBuffer({size:width*n,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
  for(let from=0;from<n;from+=240){
    const enc=device.createCommandEncoder()
    sim.advanceBatch(2,!from,rows.map(p=>({...p,seatOffset:!from||p.name==='returned'&&from>=480?0:p.seatOffset})))
    sim.upload()
    for(let t=from;t<Math.min(from+240,n);t++){
      sim.encode(enc)
      enc.copyBufferToBuffer(sim.memory,0,buffer,t*width,sim.memory.size)
      enc.copyBufferToBuffer(sim.bodies,0,buffer,t*width+sim.memory.size,sim.bodies.size)
    }
    device.queue.submit([enc.finish()])
  }
  await buffer.mapAsync(GPUMapMode.READ)
  const a=new Float32Array(buffer.getMappedRange())
  if(errors.length)throw Error(errors.join('\n'))
  if(!a.every(Number.isFinite))throw Error('Nonfinite seat test')
  return rows.map((p,i)=>Array.from({length:n},(_,t)=>{
    const m=t*width/4+i*sim.strideFloats
    const b=(t*width+sim.memory.size+sim.bindings(i)[0].offset)/4,c=b+stateFloats
    return [a[b+44],a[b+45],a[b+6],a[m+14],a[b+12],a[b+13],a[c+12],a[c+13],
      a[b+32]+a[b+33],a[c+32]+a[c+33],a[b+11],a[b],
      Math.hypot(...a.slice(m+224,m+227)),a[m+227],a[b+48],a[b+5],a[b+4],a[m+5],a[b+54],a[b+55],a[m+3],a[m+16],a[m+17],a[m+19],a[m+30],a[m+32],a[m+33],a[m+35],a[m+46],a[m+34],a[m+181],a[m+182],a[m+7*16+2]-a[b+6],a[m+7*16+14]-a[m+14]]
  }))
},{rows,stateFloats,n}))
// Read back contact from both sides, and independently reconstruct the
// pad positions from COM translations and actual segment rotations.
const deg=180/Math.PI
const seat=a=>a[4]+a[5]+a[6]+a[7],feet=a=>a[8]+a[9]
const angle=a=>Math.abs(a[3])*deg
console.log('person,trial,loss_tick_after_change,initial_seat_N,initial_feet_N,peak_feet_N,final_seat_N,final_feet_N,peak_roll_deg,max_impulse_error_Ns,mean_sweeps,peak_R_knee_extensor_N,alarm,first_10pct_tick,neck_deg,R_shoulder_pitch_deg,R_shoulder_roll_deg')
for(const [i,history] of traces.entries()){
  const p=rows[i],base=i-i%cases.length
  const lost=history.findIndex(a=>a[10])
  const a=history.slice(240,lost<0?n:lost+1),initial=history[239],last=a.at(-1)
  const peak=f=>Math.max(...a.map(f))
  assert.deepEqual(initial,traces[base][239])
  assert.ok(Math.abs(seat(initial)+feet(initial)-p.massKg*9.81)<3)
  if(p.name.startsWith('removed')){
    assert.ok(lost>240&&lost<360&&a.every(t=>seat(t)===0))
    assert.ok(peak(feet)>feet(initial)*1.5)
  }else{
    assert.equal(lost,-1)
    assert.ok(Math.abs(seat(last)+feet(last)-p.massKg*9.81)<12)
    if(p.name==='centred')assert.ok(peak(angle)<.1)
    if(p.name==='right'||p.name==='left')assert.ok(peak(angle)<4)
    if(p.name==='returned')assert.ok(last[4]>0&&last[6]>0&&angle(last)<1)
  }
  if(p.name==='removed'){
    assert.ok(peak(t=>t[30])>.8&&last[31]>.15&&last[33]<-.2)
    assert.equal(a[0][30],0)
  }else assert.equal(peak(t=>t[30]),0)
  for(const [t,row] of a.entries()){
    const centre=p.name==='returned'&&t>=240?0:p.seatOffset
    for(const side of [0,1]){
      const j=21+4*side,theta=side?row[29]:row[14]
      const leverY=.08*Math.cos(theta)-.003*Math.sin(theta)
      // Check the lateral seat bounds of each loaded gluteal patch.
      const z=row[20]-.288*(.466+p.rise)/.466*Math.cos(row[2])*Math.sin(row[3])
        +.025*Math.sin(row[2])*Math.sin(row[3])+(1-2*side)*.09353*Math.cos(row[3])
      if(row[4+2*side]>0)assert.ok(Math.abs(z-centre)<=.22001)
      if(row[5+2*side]>0){
        assert.ok(Math.abs(row[j+2]+leverY*Math.sin(row[j+3])-centre)<=.22001)
        assert.ok(row[j+1]+leverY*Math.cos(row[j+3])<.54201)
      }
    }
  }
  console.log([p.id,p.name,lost<0?-1:lost-239,seat(initial),feet(initial),peak(feet),seat(last),feet(last),peak(angle),
    peak(t=>t[12]),a.reduce((s,t)=>s+t[13],0)/a.length,peak(t=>t[18]*4900),peak(t=>t[30]),a.findIndex(t=>t[30]>.1)+1,last[31]*deg,last[32]*deg,last[33]*deg]
    .map(x=>typeof x==='number'?+x.toFixed(5):x).join(','))
}
