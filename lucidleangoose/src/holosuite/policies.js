import { checkedMuscles, defaultWeights, muscleKind, policyRound } from '../engine/ana/ctrnn-gpu.js'

// Load once before allocating the motor. An explicit selection starts
// a fresh trial so no recurrent state leaks between checkpoints.
export async function selectPolicy(select,query){
  const fallback={...defaultWeights(),round:policyRound}
  let current=fallback,notice='',latest
  const choices=new Map()
  async function get(file){
    const response=await fetch(new URL('weights/'+file,document.baseURI),
      {cache:'no-store',signal:AbortSignal.timeout(12000)})
    if(!response.ok)throw Error('Missing weight file')
    return response
  }
  try{
    const catalog=await (await get('index.json')).json()
    latest=catalog.latest
    const rounds=Object.keys(catalog.rounds).map(Number).sort((a,b)=>b-a)
    if(latest!==rounds[0]||!rounds.includes(catalog.best)||!rounds.every(r=>Number.isSafeInteger(r)&&r>0))
      throw Error('Invalid checkpoint list')
    for(const r of rounds){
      const tags=[r===latest?'Latest':'',r===catalog.best?'Best evaluated':''].filter(Boolean)
      choices.set(r,tags.join(' · ')||'Previous')
    }
    const round=Number(query.get('ppo')??latest)
    if(!choices.has(round))throw Error('Checkpoint unavailable')
    const buffer=await (await get(round+'.bin')).arrayBuffer()
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',buffer))
    if(Array.from(digest,n=>n.toString(16).padStart(2,'0')).join('')!==catalog.rounds[round])
      throw Error('Weight digest mismatch')
    current={round,kind:muscleKind,weights:checkedMuscles({kind:muscleKind,weights:new Float32Array(buffer)})}
  }catch(error){
    console.warn('Using bundled Ana weights',error)
    notice='Weights unavailable. Loaded bundled PPO '+policyRound
    choices.set(policyRound,'Bundled fallback')
  }
  for(const [r,label] of choices)select.add(new Option('PPO '+r+' · '+label,r))
  select.value=String(current.round)
  select.disabled=choices.size<2
  select.title='Ana weights · '+select.selectedOptions[0].text+' · Changing weights restarts the trial'
  select.previousElementSibling.textContent='PPO '+current.round
  select.onchange=()=>{
    const url=new URL(location.href)
    if(Number(select.value)===latest)url.searchParams.delete('ppo')
    else url.searchParams.set('ppo',select.value)
    location.assign(url.href)
  }
  return {current,notice}
}
