// Tools for agents on the offline lab: many bodies, no browser, the same physics and network code as the page.
// Design, limits and examples: docs/people-body/ana-mcp.md. Proofs of the limits: lean/AnaTools.lean.
// Every tool only reads or simulates. None can write a file or change the live page.
import {readFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {makeTool,integer,number,marginAt} from '../src/holosuite/toolset.js'
import {limits,skillWeights} from '../src/holosuite/tool-limits.js'
import {interventions,editSchema} from '../src/holosuite/interventions.js'
import {muscleRows} from '../src/holosuite/circuit.js'
import {cells,features,sensors,goals,goalCell,muscleKind,muscleLayout as L,checkedMuscles} from '../src/engine/ana/ctrnn-gpu.js'
import {labs,windForce} from './ana-feedback-cma.mjs'
import {reference,quiet} from './ana-feedback-trials.mjs'
import {wire,signals,optional,armSignals} from './ana-feedback-lateral.mjs'
import {afferents} from './ana-feedback.mjs'

const {ticksPerBlock:per,maxBodies,maxBlocks,storeTicks,maxSeed}=limits
const muscles=muscleRows().map(([name])=>name),F=sensors.indexOf('forward'),Z=sensors.indexOf('side')
const round=(x,n=3)=>+x.toFixed(n),json=u=>JSON.parse(readFileSync(u))

// Versions: the weights that the live page offers, and the recipes in the repository.
const weightsAt=new URL('../../ana-preview/holosuite/weights/',import.meta.url),recipesAt=new URL('../docs/people-body/proprioception/',import.meta.url)
export function versions(){
  const live=json(new URL('index.json',weightsAt)),recipes={}
  for(const [dir,pattern] of [['',/^feedback-.*\.json$/],['cma/',/^(start|centre|best)-.*\.json$/]])
    for(const f of readdirSync(new URL(dir,recipesAt)).filter(f=>pattern.test(f)).sort()){
      try{if(json(new URL(dir+f,recipesAt)).gains)recipes['recipe:'+dir+f.slice(0,-5)]=dir+f}catch{}
    }
  return {live,recipes}
}
export function load(version){
  const {live,recipes}=versions()
  if(recipes[version])return wire(reference(),json(new URL(recipes[version],recipesAt)).gains)
  const sha=live.recipes[version]?.sha256??live.rounds[version]
  if(!sha)throw Error('Unknown version '+version+'. Call ana_versions')
  const data=readFileSync(new URL(version+'.bin',weightsAt))
  if(createHash('sha256').update(data).digest('hex')!==sha)throw Error('Weight digest mismatch')
  return {kind:muscleKind,weights:checkedMuscles({kind:muscleKind,weights:new Float32Array(data.buffer.slice(data.byteOffset,data.byteOffset+data.length))}).slice()}
}
// The same edit code as holosuite_edit on the page. Clamps need the page, so they are not offered here.
const {isolate,parameters,motorInputScale}=editSchema
const edit={type:'object',additionalProperties:false,properties:{isolate,parameters,motorInputScale},
  description:'Temporary weight changes for this call, as in holosuite_edit. Weights −8 to 8, tau 0.01 to 2 s. Only network weights exist here: no joint, pose or force can be written.'}
export function edited(version,change){
  const base=load(version)
  if(!change||!Object.keys(change).length)return base
  const lab=interventions({...base,weights:Float32Array.from(base.weights)})
  lab.edit({setWeights(){},setClamps(){throw Error('No clamps here')}},change)
  return {kind:base.kind,weights:lab.policy.weights}
}

// Names of cells that a recipe installed, recognised by their exact sensor weights.
const known=[...afferents.map(([c,n,g])=>[c,n,[[n,g]]]),...signals,...optional,...armSignals]
export function cellName(w,c){
  if(c>=goalCell)return 'intent '+goals[c-goalCell]
  const row=w.subarray(c*features,(c+1)*features),used=row.reduce((a,v)=>a+(v!==0),0)
  return known.find(([k,,inputs])=>k===c&&used===inputs.length&&inputs.every(([s,g])=>row[sensors.indexOf(s)]===Math.fround(g)))?.[1]??'central '+c
}
export function incoming(policy,target,id,limit=12){
  const w=Float32Array.from(policy.weights),from=[]
  const add=(field,i,name,at)=>{if(w[at]!==0)from.push({field,from:i,name,weight:round(w[at],4)})}
  const own={}
  if(target==='central'){
    for(let i=0;i<features;i++)add('sensor',i,sensors[i],id*features+i)
    for(let i=0;i<cells;i++)add('recurrent',i,cellName(w,i),features*cells+id*cells+i)
    own.bias=round(w[L.tau-cells+id],4);own.tau=round(w[L.tau+id],4)
  }else{
    const row=L.rowStart+id*L.rowWidth
    for(let i=0;i<cells;i++)add('central',i,cellName(w,i),row+i)
    ;['bias','tau','self','activation','tension','length','rate'].forEach((k,i)=>{own[k]=round(w[row+cells+i],4)})
  }
  from.sort((a,b)=>Math.abs(b.weight)-Math.abs(a.weight))
  return {target,id,name:target==='muscle'?muscles[id]:cellName(w,id),own,connections:from.length,strongest:from.slice(0,limit)}
}

const seconds=description=>number(0,maxBlocks/10,description),degrees=number(-360,360,'Direction of motion: 0 forward, 90 to her right, 180 back')
const object=(properties,required)=>({type:'object',properties,required,additionalProperties:false})
const bodySchema={type:'array',minItems:1,maxItems:maxBodies,description:'One entry for each body. {} is the reference body in quiet standing.',items:object({
  push:object({at:seconds('Start, s'),degrees,newtonSeconds:number(.1,70,'Impulse, spread over 0.1 s')},['at','degrees','newtonSeconds']),
  wind:object({from:seconds('Start, s. It continues to the end'),degrees,metresPerSecond:number(.1,15)},['from','degrees','metresPerSecond']),
  request:object({from:seconds('Start, s'),to:seconds('End, s'),cues:object(Object.fromEntries(goals.map(g=>[g,number(0,1)])),[])},['from','to','cues']),
  seed:integer(0,maxSeed,'Small random changes of build, strength and mass. Omit for the reference body.'),
},[])}
export function ticketFor(b,i,blocks){
  const block=(s,name)=>{const n=Math.round(10*s);if(n>=blocks)throw Error(name+' of body '+i+' starts after the end of the trial');return n}
  const polar=(d,m)=>[Math.cos(d*Math.PI/180)*m,Math.sin(d*Math.PI/180)*m]
  const t={...(b.seed===undefined?quiet()[0]:quiet(b.seed,6)[1]),id:'body-'+i}
  if(b.push)t.shove={block:block(b.push.at,'Push'),impulse:polar(b.push.degrees,b.push.newtonSeconds)}
  if(b.wind)t.wind={block:block(b.wind.from,'Wind'),force:polar(b.wind.degrees,windForce(b.wind.metresPerSecond))}
  if(b.request){
    const from=block(b.request.from,'Request'),to=Math.min(blocks,Math.round(10*b.request.to))
    if(to<=from)throw Error('Request of body '+i+' ends before it starts')
    t.request={goals:b.request.cues,from,to}
  }
  return t
}
const marginOf=s=>marginAt({x:s.x[F]/6,z:s.x[Z]/6,vx:s.physics.vx,vz:s.physics.vz,height:s.physics.com})
export function summary(path){
  const fall=path.findIndex(s=>s.physics.hip<.6),live=fall<0?path:path.slice(0,fall)
  let least={metres:Infinity},streak={right:0,left:0},one={right:0,left:0}
  for(const s of live){
    const m=marginOf(s),p=s.physics
    if(m.metres<least.metres)least={...m,tick:s.tick}
    for(const [side,other] of [['right','left'],['left','right']]){
      streak[side]=p[side]>.4&&p[other]<.02?streak[side]+1:0
      one[side]=Math.max(one[side],streak[side])
    }
  }
  const e=path.at(-1).physics
  return {fellAt:fall<0?null:round(fall/240,2),leastMargin:{m:round(least.metres),edge:least.edge,at:round(least.tick/240,2)},
    longestOnOneFoot:{right:round(one.right/240,2),left:round(one.left/240,2)},
    end:{hipHeightM:round(e.hip),rightLoadBW:round(e.right),leftLoadBW:round(e.left),speedMS:round(e.speed)}}
}

// The oldest runs go first when the recordings exceed the limit: AnaTools.keep.
export function trim(runs,cap=storeTicks){
  let i=0,total=runs.reduce((a,r)=>a+r.size,0)
  while(total>cap)total-=runs[i++].size
  return runs.slice(i)
}

export function labTools(openLab=labs){
  let lab,runs=[],serial=0;const jobs=new Map()
  const open=()=>lab??=openLab().catch(e=>{lab=undefined;throw e})
  const find=id=>runs.find(r=>r.id===id)??(()=>{throw Error('Unknown run '+id+'. Kept: '+(runs.map(r=>r.id).join(', ')||'none'))})()
  const version={type:'string',maxLength:80,description:'A name from ana_versions, for example stand-6'}
  const match={type:'string',maxLength:80,description:'Part of a name, any case'}
  const tools=[
    makeTool({name:'ana_versions',description:'List the controllers that the lab can run: those of the live Holosuite page, and recipes from the repository (recipe:...). Start here.',
      run:()=>{const {live,recipes}=versions();return {liveDefault:live.default,live:[...Object.entries(live.recipes).map(([name,r])=>({name,label:r.label})),...Object.keys(live.rounds).map(name=>({name,label:'PPO '+name}))],
        recipes:Object.keys(recipes),note:'The lab uses the engine source of this checkout. The live page is an older build until it is rebuilt: its position sensor still uses the middle of both feet when one foot is in the air.'}}}),
    makeTool({name:'ana_run',description:'Simulate one controller on 1 to '+maxBodies+' bodies at the same time, from standing, with optional pushes, wind and requests. Returns a run id and, for each body, the fall time, the least margin of stability and the longest time on one foot. Then use ana_read. Takes about 1 to 4 s for each simulated second without a GPU. A fall is a hip below 0.6 m.',
      properties:{version,seconds:number(.2,maxBlocks/10,'Length, in steps of 0.1 s'),bodies:bodySchema,edit},required:['version','seconds','bodies'],
      async run({version,seconds,bodies,edit:change}){
        const blocks=Math.round(10*seconds),tickets=bodies.map((b,i)=>ticketFor(b,i,blocks)),actor=edited(version,change),all=await open()
        const t=Date.now(),parts=[]
        for(let i=0;i<tickets.length;i+=6)parts.push(tickets.slice(i,i+6))
        const rows=(await Promise.all(parts.map((p,i)=>all[i%all.length].record(actor,p,blocks)))).flat()
        const id='run-'+ ++serial
        runs=trim([...runs,{id,version,edited:!!change,blocks,bodies,paths:rows.map(r=>r.path),size:tickets.length*blocks*per}])
        return {run:id,version,edited:!!change,seconds:blocks/10,adapter:all[0].adapter,tookSeconds:round((Date.now()-t)/1000,1),kept:runs.map(r=>r.id),
          marginMeans:'Distance in metres from the mass centre, moved ahead by its speed, to the nearest edge of the normal two-foot standing area. Negative: outside.',
          bodies:rows.map((r,i)=>({body:i,...summary(r.path)}))}
      }}),
    makeTool({name:'ana_read',description:'Read one body of a run as a table over time. Views: motion (hip height, loads, margin, position, speed), muscles (network command and real activation), sensors (the values that the network gets). For muscles and sensors give match, or get the ones that change most.',
      properties:{run:{type:'string',maxLength:20},body:integer(0,maxBodies-1),view:{type:'string',enum:['motion','muscles','sensors']},match,from:seconds('Start, s'),to:seconds('End, s'),samples:integer(1,60),limit:integer(1,30)},required:['run','body','view'],
      run({run,body,view,match='',from=0,to=maxBlocks/10,samples=12,limit=8}){
        const r=find(run),path=r.paths[body]
        if(!path)throw Error('This run has bodies 0 to '+(r.paths.length-1))
        const a=Math.round(from*240),b=Math.min(path.length-1,Math.round(to*240))
        if(a>b)throw Error('No samples in this interval')
        const n=Math.min(samples,b-a+1),ticks=Array.from({length:n},(_,i)=>n===1?b:Math.round(a+i*(b-a)/(n-1))),rows=ticks.map(t=>path[t])
        const head={run,version:r.version,edited:r.edited,body,view,conditions:r.bodies[body]}
        if(view==='motion')return {...head,columns:['s','hipM','rightLoadBW','leftLoadBW','marginM','edge','forwardM','rightM','forwardMS','rightMS','upright'],
          rows:rows.map(s=>{const p=s.physics,m=marginOf(s);return [round(s.tick/240),round(p.hip),round(p.right),round(p.left),round(m.metres),m.edge,round(s.x[F]/6),round(s.x[Z]/6),round(p.vx),round(p.vz),round(p.up)]})}
        const names=view==='muscles'?muscles:sensors,value=view==='muscles'?(s,i)=>s.command[i]:(s,i)=>s.x[i]
        const found=names.map((name,i)=>({name,i})).filter(x=>x.name.toLowerCase().includes(match.toLowerCase()))
        const spread=({i})=>{const v=rows.map(s=>value(s,i));return Math.max(...v)-Math.min(...v)}
        const shown=found.map(x=>({...x,change:spread(x)})).sort((p,q)=>q.change-p.change).slice(0,limit)
        return {...head,total:found.length,seconds:ticks.map(t=>round(t/240)),...(view==='muscles'?{units:'command and activation 0 to 1; activation lags the command'}:{units:'as the network gets them; forward and side are 6 × metres'}),
          [view]:shown.map(({name,i})=>({id:i,name,...(view==='muscles'?{command:rows.map(s=>round(s.command[i])),activation:rows.map(s=>round(s.local[4*i]))}:{value:rows.map(s=>round(s.x[i]))})}))}
      }}),
    makeTool({name:'ana_network',description:'Describe how a controller is wired: the strongest connections into muscles or central cells, with names. Give target muscle and match (for example gluteus), or an id. Use the same ids in edit.parameters of ana_run.',
      properties:{version,target:{type:'string',enum:['muscle','central']},match,id:integer(0,L.motors-1),limit:integer(1,40),edit},required:['version','target'],
      run({version,target,match,id,limit=8,edit:change}){
        const policy=edited(version,change),w=Float32Array.from(policy.weights),n=target==='muscle'?L.motors:cells
        if(id!==undefined&&id>=n)throw Error('Central ids are 0 to '+(cells-1))
        if(id===undefined&&!match)throw Error('Give match or id')
        const found=id!==undefined?[id]:Array.from({length:n},(_,i)=>i).filter(i=>(target==='muscle'?muscles[i]:cellName(w,i)).toLowerCase().includes(match.toLowerCase()))
        return {version,edited:!!change,total:found.length,nodes:found.slice(0,12).map(i=>incoming(policy,target,i,limit))}
      }}),
    makeTool({name:'ana_score',description:'Start the graded balance score (0 to 100) of a version against a reference, on the same practice trials. It works in the background for several minutes: read it with ana_job. These are development trials. The final tests stay closed, so this result alone does not permit a release.',readOnly:true,
      properties:{version,against:version,skills:{type:'array',minItems:1,maxItems:5,items:{type:'string',enum:Object.keys(skillWeights)},description:'Omit for all skills, with the total and the chance that the gain is real.'}},required:['version'],
      async run({version,against='stand-6',skills=Object.keys(skillWeights)}){
        if([...jobs.values()].some(j=>j.state==='running'))throw Error('One score is already running')
        const actors=[against,version].map(v=>load(v)),{tests,rate,compare}=await import('./ana-skill-score.mjs'),all=await open()
        const plan=tests('dev').filter(t=>skills.includes(t.skill)),id='score-'+ ++serial,job={state:'running',version,against,skills,done:0,total:2*plan.length}
        jobs.set(id,job)
        const mean=x=>x.reduce((a,b)=>a+b,0)/x.length
        const work=actors.map((actor,k)=>Promise.all(plan.map(async(t,i)=>{
          const rows=await all[(k*plan.length+i)%all.length].record(actor,t.tickets,t.blocks,p=>p.every(q=>q.at(-1).physics.hip<.5));job.done++
          return rows.map(r=>({skill:t.skill,id:r.ticket.id,...rate(r,t.blocks)}))})))
        Promise.all(work).then(parts=>{
          const [a,b]=parts.map(p=>Object.fromEntries(skills.map(s=>[s,p.flat().filter(x=>x.skill===s)])))
          const brief=x=>Object.fromEntries(skills.map(s=>[s,{points:round(mean(x[s].map(r=>r.points)),1),falls:x[s].filter(r=>r.fall!==null).length,of:x[s].length}]))
          Object.assign(job,{state:'finished',[against+' (reference)']:brief(a),[version]:brief(b)})
          if(skills.length===Object.keys(skillWeights).length)job.comparison=compare(a,b)
        }).catch(e=>Object.assign(job,{state:'failed',error:e.message}))
        return {job:id,state:job.state,trials:job.total}
      }}),
    makeTool({name:'ana_job',description:'Read the state or the result of ana_score.',properties:{job:{type:'string',maxLength:20}},required:['job'],
      run({job}){if(!jobs.has(job))throw Error('Unknown job '+job);return {job,...jobs.get(job)}}}),
  ]
  return {tools,async close(){if(lab)(await Promise.allSettled((await lab).map(l=>l.close())))}}
}
