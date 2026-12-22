import { spawn } from 'node:child_process'
import { readFileSync, unlinkSync } from 'node:fs'
import { createInterface } from 'node:readline'
const S=JSON.parse(readFileSync('conf.json')),P='wip/geckopeach/research/voices-20261222/'
const N=JSON.parse(readFileSync(P+'confirm-woman.json')).new, s=JSON.parse(readFileSync(P+'start-woman.json'))
const p=spawn('node',['wip/geckopeach/research/loss-20261221/scripts/worker.mjs'],{stdio:['pipe','pipe','inherit']});const it=createInterface({input:p.stdout})[Symbol.asyncIterator]()
const cr=async(K)=>{let o=[];for(const i of [69,13,34]){p.stdin.write(JSON.stringify({cmd:'render',out:'/dev/shm/adva.f32',text:S[i],voice:'woman',seed:7,knobs:K})+'\n');o.push(JSON.parse((await it.next()).value).crest)}return o}
const f=o=>o.map(x=>x.toFixed(1)).join(' ')
console.log('new',f(await cr(N)),'start',f(await cr(s)))
const G={}
for(const k of new Set([...Object.keys(N),...Object.keys(s)])){const t=k.split('.')[0]+(k.startsWith('CONS')?'.'+(/dur|lead|rel|dur/i.test(k)?'time':'lev'):'');(G[t]||=[]).push(k)}
const rev=ks=>{const K={...N};for(const k of ks){if(k in s)K[k]=s[k];else delete K[k]}return K}
const r=[];for(const g in G)r.push([g,G[g].length,await cr(rev(G[g]))]);r.sort((a,b)=>a[2][0]-b[2][0]);r.slice(0,4).forEach(x=>console.log('revert',x[0],x[1],f(x[2])))
const best=r[0][0],q=[];for(const k of G[best])q.push([k,await cr(rev([k])),s[k],N[k]]);q.sort((a,b)=>a[1][0]+a[1][1]+a[1][2]-b[1][0]-b[1][1]-b[1][2]);q.slice(0,5).forEach(x=>console.log(x[0],x[2],'->',x[3],f(x[1])))
p.stdin.end();unlinkSync('/dev/shm/adva.f32')
