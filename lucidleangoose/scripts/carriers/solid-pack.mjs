// A single portable study. All frames are solved on build, including
// passive control and the finer mesh. There are no external dependencies.
import {readFileSync,writeFileSync} from 'node:fs'
import {build} from 'esbuild'
import {solidRun,soleusInputs} from './solid-run.mjs'

const base='docs/studies/05-figures/'
const profile=JSON.parse(readFileSync(base+'walk/cast.json')).find(p=>p.name==='V')
const inputs=soleusInputs(profile)
const {first,last,m}=inputs
const take=inputs.take.series.slice(first,last+1)
const cases={}
for(const [name,options] of Object.entries({active:{},passive:{active:false},free:{sheath:0},fine:{slices:16},
  section:{pressure:'section',fixedProfile:true}})){
  const {frames,rest}=solidRun(inputs,options)
  cases[name]={rest:[...rest],frames:frames.slice(first,last+1).map(s=>({
    q:[...s.positions],N:s.tension,j0:s.minJ,j1:s.maxJ,volume:s.volume/m.volume,
  }))}
}
const rows=take.map(f=>{
  const z=f.calves[0].branches[0]
  return {a:z.activation,N:z.tension,ground:f.left,path:z.length,belly:z.belly,focus:z.focus}
})
const json=JSON.stringify({first,last,material:m,rows,cases})
const js=(await build({entryPoints:['scripts/carriers/solid-view.mjs'],bundle:true,minify:true,write:false})).outputFiles[0].text
if(/<\/script/i.test(json+js))throw Error('Unexpected closing tag')
const page=readFileSync('scripts/carriers/solid-page.html','utf8')
writeFileSync(base+'soleus.html',page.replace('__DATA__',()=>json).replace('__SCRIPT__',()=>js.trim()))
