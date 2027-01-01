import { checkedMuscles, defaultWeights, muscleKind, policyRound } from '../engine/ana/ctrnn-gpu.js'

// Load once before allocating the motor. An explicit selection starts
// a fresh trial so no recurrent state leaks between checkpoints.
export async function selectPolicy(select,query){
  const fallback={...defaultWeights(),round:policyRound}
  let current={...fallback,label:'PPO '+policyRound},notice='',standard,chosen=String(policyRound)
  const choices=new Map()
  async function get(file){
    const response=await fetch(new URL('weights/'+file,document.baseURI),
      {cache:'no-store',signal:AbortSignal.timeout(12000)})
    if(!response.ok)throw Error('Missing weight file')
    return response
  }
  try{
    const catalog=await (await get('index.json')).json()
    const {latest,recipes={}}=catalog
    const rounds=Object.keys(catalog.rounds).map(Number).sort((a,b)=>b-a)
    if(latest!==rounds[0]||!rounds.includes(catalog.best)||!rounds.every(r=>Number.isSafeInteger(r)&&r>0))
      throw Error('Invalid checkpoint list')
    // A recipe is a PPO round with offline edits to its weights. It has its
    // own name, because its number is not a training round.
    standard=String(catalog.default??latest)
    for(const [key,{label}] of Object.entries(recipes)){
      if(!/^[a-z][a-z0-9-]*$/.test(key))throw Error('Invalid recipe name')
      choices.set(key,label+(key===standard?' · Default':''))
    }
    for(const r of rounds){
      const tags=[r===latest?'Latest':'',r===catalog.best?'Best evaluated':''].filter(Boolean)
      choices.set(String(r),'PPO '+r+' · '+(tags.join(' · ')||'Previous'))
    }
    const key=query.get('ppo')??standard
    if(!choices.has(key))throw Error('Checkpoint unavailable')
    const recipe=recipes[key],buffer=await (await get(key+'.bin')).arrayBuffer()
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',buffer))
    if(Array.from(digest,n=>n.toString(16).padStart(2,'0')).join('')!==(recipe?.sha256??catalog.rounds[key]))
      throw Error('Weight digest mismatch')
    current={round:recipe?.round??Number(key),label:recipe?.label??'PPO '+key,kind:muscleKind,
      weights:checkedMuscles({kind:muscleKind,weights:new Float32Array(buffer)})}
    chosen=key
  }catch(error){
    console.warn('Using bundled Ana weights',error)
    notice='Weights unavailable. Loaded bundled PPO '+policyRound
    choices.set(String(policyRound),'PPO '+policyRound+' · Bundled fallback')
  }
  for(const [r,label] of choices)select.add(new Option(label,r))
  select.value=chosen
  select.disabled=choices.size<2
  select.title='Ana weights · '+select.selectedOptions[0].text+' · Changing weights restarts the trial'
  select.previousElementSibling.textContent=current.label
  select.onchange=()=>{
    const url=new URL(location.href)
    if(select.value===standard)url.searchParams.delete('ppo')
    else url.searchParams.set('ppo',select.value)
    location.assign(url.href)
  }
  return {current,notice}
}
