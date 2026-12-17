// node scripts/weight-film/plates.mjs /tmp/weight
// A scratch directory holds the binary poses and uncompressed RGBA plates.
import { execFile,execFileSync } from 'node:child_process'
import { mkdirSync,writeFileSync } from 'node:fs'
import { resolve,join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { exportTakes,shot } from './takes.mjs'
const work=resolve(process.argv[2]), binary=join(work,'paint')
const run=promisify(execFile)
const jobs=[]
mkdirSync(work,{recursive:true})
exportTakes(work)
execFileSync('g++',['-std=c++17','-O3','-ffast-math','-march=native','-Wall','-Wextra',
  fileURLToPath(new URL('render.cpp',import.meta.url)),'-o',binary],{stdio:'inherit'})
for(const take of ['long','base']){
  const pose=join(work,take+'-1764')
  execFileSync(binary,[pose+'.bin','--check',pose+'.txt'],{stdio:'inherit'})
}
const ease=x=>x*x*(3-2*x)
function camera(f) {
  if(f<96){
    const t=ease(f/95)
    return [-64+22*t,9+.9*t,.035,.675,.14,2.11-.10*t,.15]
  }
  if(f<180)return [18,13,.073,.68,.21,2.11,0]
  if(f<288)return [55,17,.38,.20,.555,.79,0]
  const t=ease((f-288)/95)
  return [-51+30*t,9+3*t,.09,.67,.14,1.99+.22*t,.14]
}
const frames=[]
for(let i=0;i<384;i++){
  const {take,tick}=shot(i)
  const inputs=[]
  for(const id of take){
    const name=id+'-'+tick
    const width=take.length===1 ? 1600 : 800
    const plate=name+'-'+(i<96?'start':i<180?'pair':i<288?'detail':'end')
    inputs.push({id,plate,width})
    if(!jobs.some(j=>j.plate===plate)) jobs.push({plate,width,args:[name+'.bin',width,900,...camera(i)]})
  }
  frames.push({tick,inputs})
}
writeFileSync(join(work,'frames.json'),JSON.stringify(frames))
console.log(jobs.length+' camera plates')
let next=0, done=0
async function worker(){
  while(next<jobs.length){
    const {args,plate,width}=jobs[next++]
    const {stdout}=await run(binary,args.map(String),{cwd:work,encoding:'buffer',maxBuffer:8<<20})
    if(stdout.length!==width*900*4) throw Error('Truncated plate '+plate)
    writeFileSync(join(work,plate+'.rgba'),stdout)
    if(++done%40===0 || done===jobs.length)console.log('Rendered',done)
  }
}
await Promise.all(Array.from({length:4},worker))
