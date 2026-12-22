import { spawn } from 'node:child_process'
import { readFileSync, unlinkSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { createInterface } from 'node:readline'
const S=JSON.parse(readFileSync('conf.json'))
const W=(root)=>{const p=spawn('node',[root+'/geckopeach/research/loss-20261221/scripts/worker.mjs'],{stdio:['pipe','pipe','inherit']});const it=createInterface({input:p.stdout})[Symbol.asyncIterator]();return {ask:async j=>{p.stdin.write(JSON.stringify(j)+'\n');const a=JSON.parse((await it.next()).value);if(a.error)throw a.error;return a},end:()=>p.stdin.end()}}
const h=async(w,j)=>{const out='/dev/shm/adv-'+process.pid+'.f32';const t=process.hrtime.bigint();const a=await w.ask({cmd:'render',out,...j});const ms=Number(process.hrtime.bigint()-t)/1e6;const b=readFileSync(out);unlinkSync(out);return [createHash('sha1').update(b).digest('hex'),a.n/48000,ms,a.crest]}
const wip=W('wip'),nw=W('new'),old=W('old')
for(const v of ['man','man168','woman','boy','girl']){let eq=0,n=0,tN=0,tO=0,d=0,cr=0
 const K=v.startsWith('man')?null:JSON.parse(readFileSync(`wip/geckopeach/research/voices-20261222/confirm-${v}.json`)).new
 for(const i of [0,5,11,17,23,29,37,44,50,56,63,69]){const j={text:S[i],voice:v,seed:7}
  const a=await h(nw,{...j,knobs:{}}); const b=K?await h(wip,{...j,knobs:K}):await h(old,{...j,knobs:{}}); const c=K?await h(old,{...j,knobs:{}}):b
  n++; eq+=a[0]===b[0]; if(i){tN+=a[2];tO+=c[2];d+=a[1]} cr=Math.max(cr,a[3]) }
 console.log(v,'identical',eq,'/',n,'render ms per s of speech: new',(tN/d).toFixed(1),'before',(tO/d).toFixed(1),'max crest over sentences',cr.toFixed(1)) }
;[wip,nw,old].forEach(w=>w.end())
