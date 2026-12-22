import { spawn } from 'node:child_process'
import { readFileSync, unlinkSync } from 'node:fs'
import { createInterface } from 'node:readline'
const S=JSON.parse(readFileSync('conf.json'))
const p=spawn('node',['wip/geckopeach/research/loss-20261221/scripts/worker.mjs'],{stdio:['pipe','pipe','inherit']});const it=createInterface({input:p.stdout})[Symbol.asyncIterator]()
const ask=async j=>{p.stdin.write(JSON.stringify(j)+'\n');return JSON.parse((await it.next()).value)}
for(const v of ['woman','boy','girl']){const K=JSON.parse(readFileSync(`wip/geckopeach/research/voices-20261222/confirm-${v}.json`))
 for(const n of ['base','G','new']){const c=[];for(let i=0;i<70;i+=2){const a=await ask({cmd:'render',out:'/dev/shm/advc.f32',text:S[i],voice:v,seed:7,knobs:K[n]});c.push([a.crest,i])}
 c.sort((a,b)=>b[0]-a[0]);console.log(v,n,'median',c[17][0].toFixed(1),'max',c.slice(0,4).map(x=>x[0].toFixed(1)+'#'+x[1]).join(' '),'over 19 dB:',c.filter(x=>x[0]>19).length,'/35')}}
p.stdin.end();unlinkSync('/dev/shm/advc.f32')
