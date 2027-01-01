import { muscleCount, muscleReport, terrain, secondsPerTick } from '../engine/ana/anatomy-gpu.js'
import { features, cells, goals, goalInputs, contextCount, jointFields } from '../engine/ana/ctrnn-gpu.js'
import { jointLabels, muscleRows, project } from './circuit.js'
import { stanceFeedback } from '../engine/ana/stance-feedback.js'
import { editSchema, inspectSchema } from './interventions.js'
import { views } from './view.js'
import { registerTools } from '../webmcp.js'

const rows=muscleRows()
const deg=180/Math.PI
const round=x=>Math.round(x*10000)/10000
const avg=(a,b)=>a.map((v,i)=>(v+b[i])/2)
const tilt=(rise,run)=>round(deg*Math.atan2(rise,run))

// Y is world up. Columns of each row-major link basis are local axes.
// The bilateral readings use actual joint positions, independent of camera yaw.
export function levels(links,scale=1) {
  const point=i=>[0,1,2].map(k=>scale*links[12*i+k])
  function across(a,b){
    const r=point(a),l=point(b)
    return {at:avg(r,l),roll:tilt(r[1]-l[1],Math.hypot(r[0]-l[0],r[2]-l[2]))}
  }
  function local(i){
    const o=12*i
    return {pitch:tilt(-links[o+6],links[o+7]),roll:tilt(links[o+8],Math.hypot(links[o+6],links[o+7]))}
  }
  return {
    head:{at:point(16),...local(16)},
    shoulders:{pitch:local(1).pitch,...across(2,8)},
    hips:{pitch:local(0).pitch,...across(10,13)},
    knees:across(11,14),
  }
}

// Contact impulses are in solver coordinates. Fractions avoid conflating
// normalization with SI force. A pressure centre is undefined in flight.
function support(r,scale,com){
  const load=[0,0,0],centre=[0,0,0],soles=[[0,0],[0,0]]
  for(let j=0;j<r[1969];j++){
    const i=2000+16*j
    if(r[i+2]!==1001 || !(r[i+11]>0))continue
    const b=r[i+1],w=r[i+11]
    const side=b===12?0:b===15?1:2
    load[side]+=w
    if(side<2){
      soles[side][0]+=w*r[i+5]
      soles[side][1]+=w*r[i+7]
    }
    for(let k=0;k<3;k++)centre[k]+=w*r[i+5+k]*scale
  }
  const total=load.reduce((a,b)=>a+b,0)
  const feet=load[0]+load[1]
  const delta=feet?[0,1].map(k=>(soles[0][k]+soles[1][k])/feet-r[1991+2*k]):null
  const soleXZ=soles.map((v,i)=>load[i]?v.map(x=>round(scale*x/load[i])):null)
  if(!total)return {all:null,delta,soleXZ}
  const pressure=centre.map(x=>x/total)
  return {delta,soleXZ,all:{normalShare:load.map(x=>round(x/total)),pressureM:pressure.map(round),
    comMinusPressureXZ:[0,2].map(i=>round(com[i]-pressure[i]))}}
}

export function observe(actor){
  const scale=actor.supportScale,tick=actor.physicsTick
  const gauges=levels(actor.links,scale)
  const r=actor.balanceReport,brain=actor.neuralState
  const summary={tick,seconds:round(tick*secondsPerTick(scale)),ppo:actor.policyRound,
    fallen:actor.fallen,levels:gauges,sampled:!!r}
  for(const gauge of Object.values(gauges))gauge.at=gauge.at.map(round)
  if(!r)return {summary}
  const centre=Array.from(r.subarray(1973,1976))
  summary.centreM=centre.map(round)
  summary.velocityMS=Array.from(r.subarray(1976,1979),v=>round(v/r[1972]))
  const {all,soleXZ,delta}=support(r,scale,centre)
  summary.support=all
  summary.kneeFlexDeg=[20,26].map(j=>round(deg*r[32+2*j]))
  const activations=r.slice(terrain-muscleCount,terrain)
  const tension=activations.map((_,i)=>r[muscleReport+3*i])
  const command=brain?.slice(features+cells,features+cells+muscleCount)
  const peak=values=>values?round(Math.max(...values)):null
  summary.peak={excitation:peak(command),activation:peak(activations),tension:peak(tension)}
  const joints=r.slice(32,terrain-muscleCount)
  const sensors=brain?.slice(contextCount,contextCount+jointLabels.length*jointFields.length)
  // The studio instantiates reference Ana (unit mass scale). Report
  // 23..25 holds solved normal loads, 1991..96 the reference CoM and speed.
  const bw=r[1972]*9.81
  const frame=terrain+64+18*16
  const p={right:r[23]/bw,left:r[24]/bw,other:r[25]/bw,com:r[1992]-r[15],
    copX:delta?.[0]??0,copZ:delta?.[1]??0,vx:r[1994],vz:r[1996],
    kneeR:r[72],kneeL:r[84],headPitch:Math.atan2(-r[frame+6],r[frame+7])}
  const {calf,splenius,split,...terms}=stanceFeedback(p,i=>activations[i],tick*secondsPerTick(scale))
  const stance={soleXZ,pressureMinusComXZ:delta?.map(v=>round(v*scale))??null,
    loadBW:[p.right,p.left,p.other].map(round),rightShare:split===null?null:round(split),
    calf:calf.map(round),splenius:splenius.map(round),
    terms:Object.fromEntries(Object.entries(terms).map(([k,v])=>[k,round(v)]))}
  return {summary,brain,recruitment:actor.recruitment,command,activations,tension,joints,sensors,stance}
}

const gaugeNames={head:'Head',shoulders:'Shoulders',hips:'Hips',knees:'Knees'}
export function drawLevels(canvas,view,sample){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const scale=Math.min(devicePixelRatio,2)
  canvas.width=w*scale;canvas.height=h*scale
  const g=canvas.getContext('2d')
  g.scale(scale,scale)
  const side=w<440?5:14, width=105
  g.font='11px sans-serif'
  const gauges=Object.entries(sample.levels).map(([key,v])=>({key,v,p:project(view,v.at,w,h)}))
  gauges.sort((a,b)=>a.p[1]-b.p[1])
  const step=Math.min(50,h/4)
  let top=0
  for(const [j,{key,v,p}] of gauges.entries()){
    const y=Math.min(h-step*(4-j),Math.max(top,p[1]-step/2))
    top=y+step
    const extra=step>=46
    const x=side,mid=y+step/2-(extra?7:0)
    g.strokeStyle='#8bead5aa'
    g.beginPath();g.moveTo(x+width,mid);g.lineTo(...p);g.stroke()
    g.fillStyle='#92ffe8';g.beginPath();g.arc(...p,2.6,0,Math.PI*2);g.fill()
    g.fillStyle='#061421e6';g.beginPath();g.roundRect(x,y,width,step-2,6);g.fill()
    g.fillStyle='#eafffa';g.fillText(gaugeNames[key],x+6,mid-3)
    g.textAlign='right';g.fillText(v.roll.toFixed(1)+'°',x+width-6,mid-3);g.textAlign='left'
    if(extra){
      g.fillStyle='#bdd7e6'
      const value=key==='knees' ? sample.kneeFlexDeg?.map(d=>Math.round(d)+'°').join(' / ') : v.pitch.toFixed(1)+'°'
      g.fillText((key==='knees'?'Bend ':'Pitch ')+(value??'—'),x+6,mid+23)
    }
    g.fillStyle='#577080';g.fillRect(x+8,mid+6,width-16,2)
    g.fillStyle=Math.abs(v.roll)>10?'#ffa384':'#6dffdb'
    g.beginPath();g.arc(x+width/2+Math.min(1,Math.max(-1,v.roll/30))*(width/2-10),mid+7,3.5,0,Math.PI*2);g.fill()
  }
}

const integer=(minimum,maximum)=>({type:'integer',minimum,maximum})
const trial={
  action:{type:'string',enum:['pause','play','restart','step']},
  ticks:integer(1,48),
  layer:{type:'string',enum:views},activation:{type:'boolean'},
  levels:{type:'boolean'},limp:{type:'boolean'},
  strengthPercent:{...integer(30,200),description:'Active force capacity of every muscle, relative to the normal body. 100 is normal, 200 doubles capacity.'},
  surfaceShorteningPercent:integer(0,5),
  cues:{type:'object',additionalProperties:false,
    properties:Object.fromEntries(goals.map(name=>[name,{type:'number',minimum:0,maximum:1}]))},
}
const units='World Y up, +X forward and +Z right at start. Roll in degrees, positive when right is higher. Pitch in degrees, positive forward. Pairs right then left. Support shares right foot, left foot, other. Velocity in m/s. Tension in solver units including passive contributions.'
function check(input,props){
  if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Expected an argument object')
  for(const [k,x] of Object.entries(input)){
    if(!Object.hasOwn(props,k))throw Error('Unknown field '+k)
    const p=props[k]
    if(p.type==='array'){
      if(!Array.isArray(x)||x.length<p.minItems||x.length>p.maxItems)throw Error('Invalid '+k)
      for(const item of x){
        check(item,p.items.properties)
        if(p.items.required.some(key=>!Object.hasOwn(item,key)))throw Error('Missing field in '+k)
      }
      continue
    }
    if(typeof x!==(p.type==='integer'?'number':p.type) ||
       (p.enum&&!p.enum.includes(x)) ||
       (p.type==='number'&&(!Number.isFinite(x)||x<p.minimum||x>p.maximum))||
       (p.type==='integer'&&(!Number.isInteger(x)||x<p.minimum||x>p.maximum))||
       (p.maxLength&&x.length>p.maxLength))throw Error('Invalid '+k)
    if(k==='cues')goalInputs(x)
  }
}

export function balanceLab(submit,context,inspect){
  const trace=[]
  function record(actor,settings){
    const row=observe(actor)
    Object.assign(row.summary,settings)
    const last=trace.at(-1)
    if(last && (last.revision!==actor.revision || row.summary.tick<last.summary.tick))trace.length=0
    if(trace.at(-1)?.summary.tick===row.summary.tick)trace.pop()
    row.revision=actor.revision
    trace.push(row)
    if(trace.length>240)trace.shift()
    return row.summary
  }
  function latest(){
    if(!trace.length)throw Error('Waiting for the first committed frame')
    return trace.at(-1)
  }
  function tools(signal){
    function tool(name,description,properties,run,required=[]){
      const annotated=!['trial','edit','rewind','push'].includes(name)
      return {name:'holosuite_'+name,description,inputSchema:{type:'object',properties,required,additionalProperties:false},
        annotations:{readOnlyHint:annotated},async execute(input={}){
          try{
            if(signal.aborted)throw Error('Lab closed')
            check(input,properties)
            if(required.some(k=>!Object.hasOwn(input,k)))throw Error('Missing '+required.join(', '))
            const data=await run(input)
            return {structuredContent:data,content:[{type:'text',text:JSON.stringify(data)}]}
          }catch(e){return {isError:true,content:[{type:'text',text:e.message}]}}
        }}
    }
    return [
      tool('balance','Read the last Holosuite frame, spirit levels, knee flexion, support and centre of mass. '+units,
        {},()=>({units,...latest().summary})),
      tool('stance','Read quiet-stance PPO feedback at recent displayed ticks. Compare sole pressure, drift, knee bend, head pitch and calf / neck activations. Read-only.',
        {samples:integer(1,60)},({samples=1})=>({
          ppo:latest().summary.ppo,
          units:'Right then left. Sole centres and plantar pressure minus mass centre in metres XZ. Loads in body weights, right / left / other. Activations 0–1, calf averages both gastrocnemius heads and soleus. Terms are quiet-stance diagnostics, bonus per second. Missing solve is null.',
          frames:trace.slice(-samples).map(({summary:s,stance})=>({tick:s.tick,seconds:s.seconds,
            velocityMS:s.velocityMS,kneeFlexDeg:s.kneeFlexDeg,headPitchDeg:s.levels.head.pitch,stance:stance??null}))
        })),
      tool('muscles','Read named CTRNN excitations, integrated activations and path tensions at the same tick. Filter by part of a muscle name.',
        {match:{type:'string',maxLength:80},offset:integer(0,149),limit:integer(1,150)},
        ({match='',offset=0,limit=20})=>{
          const {summary,command,activations,tension}=latest()
          const found=rows.map(([name],id)=>({name,id})).filter(m=>m.name.toLowerCase().includes(match.toLowerCase()))
          return {tick:summary.tick,ppo:summary.ppo,total:found.length,units,
            muscles:found.slice(offset,offset+limit).map(({name,id})=>({id,name,
              excitation:command?round(command[id]):null,activation:activations?round(activations[id]):null,
              tension:tension?round(tension[id]):null}))}
        }),
      tool('joints','Compare joint angles and rates against the five filtered CTRNN sensor states for each joint. Filter by name. No joint writes.',
        {match:{type:'string',maxLength:80}},({match=''})=>{
          const {summary,joints,sensors}=latest()
          const found=jointLabels.map(({name},id)=>({name,id})).filter(j=>j.name.toLowerCase().includes(match.toLowerCase()))
          return {tick:summary.tick,sensorFields:jointFields,sensorUnits:'normalized, filtered before integration',
            joints:found.map(({name,id})=>({name,id,angleDeg:joints?round(deg*joints[id*2]):null,
              degPerSecond:joints?round(deg*joints[id*2+1]):null,
              sensorState:sensors?Array.from(sensors.subarray(id*jointFields.length,(id+1)*jointFields.length),round):null}))}
        }),
      tool('trace','Compare recent committed display samples in the current trial. Ticks may be uneven. Optionally follow one muscle by id.',
        {samples:integer(1,60),id:integer(0,149)},({samples=12,id})=>{
          latest()
          return {units,muscle:rows[id]?.[0],frames:trace.slice(-samples).map(({summary:s,command,activations,tension})=>({
            tick:s.tick,fallen:s.fallen,hipY:s.levels.hips.at[1],headPitch:s.levels.head.pitch,
            roll:Object.values(s.levels).map(v=>v.roll),knees:s.kneeFlexDeg,support:s.support?.normalShare,
            offset:s.support?.comMinusPressureXZ,peak:s.peak,
            ...(id!==undefined&&activations?{excitation:command?round(command[id]):null,
              activation:round(activations[id]),tension:round(tension[id])}:{})
          })),rollOrder:Object.keys(gaugeNames)}
        }),
      ...(inspect?[
        tool('neural','Read committed states by bank, current clamps and edited weights. Query central bias, tau (seconds), sensor, recurrent or cue weights, or muscle bias, tau, central, self, activation, tension, length or rate weights. Use from only on connections. Zero-based ids.',
          inspectSchema,input=>inspect(input,latest())),
        tool('edit','Apply temporary CTRNN edits before the next tick. isolate clears inputs, bias and outputs of selected non-intent central cells before parameter edits. Tau is retained. Sensor and central states −1 to 1. Muscle excitation 0 to 1 retains contraction lag. Activation 0 to 1 bypasses lag for diagnosis. Limp overrides both. releaseAll clears clamps. reset restores checkpoint and clears clamps. No joint writes.',
          editSchema,input=>submit({action:'edit',input})),
        tool('rewind','Pause and replay to absolute tick in the first 4800 ticks of one motion without props. Restores interventions through that tick and discards the future. Zero restores initial settings.',
          {tick:integer(0,4800)},({tick})=>submit({action:'rewind',tick}),['tick']),
        tool('push','Schedule one external impulse for the next tick, spread over 24 ticks. Direction at start of trial. Keeps playback state.',
          {direction:{type:'string',enum:['front','back','left','right']},newtonSeconds:integer(1,70)},
          input=>submit({action:'push',...input}),['direction','newtonSeconds']),
      ]:[]),
      tool('trial','Control only this live tab. Restart resets the trial and clears room props, leaving it paused. Step advances 1–48 physics ticks (default 4) and pauses. Use pause with layer or activation to compare views at the same tick. Surface shortening changes exterior tissue rest lengths only. Optional cues replace the high-level intent mix. Settings persist. No direct joint control.',
        trial,input=>{
          if(input.ticks!==undefined&&input.action!=='step')throw Error('ticks requires step')
          return submit(input)
        },['action'])
    ]
  }
  const bridge=registerTools(tools,context)
  // An explicitly opened lab can use the same bounded calls in DevTools
  // when the browser has no WebMCP consumer. No socket or remote listener.
  const local=new AbortController()
  const calls=new Map(tools(local.signal).map(t=>[t.name,t.execute]))
  const consoleAPI=Object.freeze({
    list:()=>[...calls.keys()],
    call(name,args={}){
      if(!calls.has(name))throw Error('Unknown Holosuite tool')
      return calls.get(name)(args)
    },
  })
  return {bridge,record,consoleAPI,clear(){trace.length=0},close(){local.abort();bridge.dispose()}}
}
