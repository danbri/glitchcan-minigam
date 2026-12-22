import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
const R='wip/geckopeach/research/'
const st=JSON.parse(readFileSync(R+'loss-20261221/steps.json'))
const run=(v)=>JSON.parse(spawnSync('node',[R+'loss-20261221/scripts/worker.mjs'],{input:JSON.stringify({cmd:'list',voice:v})+'\n',encoding:'utf8'}).stdout).knobs
for (const v of ['woman','boy','girl']) { const L=run(v), c=JSON.parse(readFileSync(R+`voices-20261222/confirm-${v}.json`)).new
 console.log('##',v,Object.keys(c).length,'knobs')
 const big=[]
 for (const k in c){ const x=c[k], s=st[k], b=L[k]; const lo=s?s[3]:null, hi=s?s[4]:null
  if (s && (x<=lo+1e-6*Math.abs(hi-lo) || x>=hi-1e-6*Math.abs(hi-lo))) console.log(' AT/OVER LIMIT',k,'base',b&&b.value,'new',x,'lim',lo,hi)
  if (b&&b.range&&(x<b.range[0]||x>b.range[1])) console.log(' OUT OF knobs range',k,b.value,x,b.range)
  if (!s) console.log(' no step entry',k,x)
  if (b && b.value && !k.startsWith('SHAPE')) big.push([Math.abs(Math.log(Math.abs(x/b.value)))||9,k,b.value,x])
  if (b && b.value>0 && x<0) console.log(' SIGN',k,b.value,x) }
 big.sort((a,b)=>b[0]-a[0]); console.log(big.slice(0,28).map(r=>r[1]+' '+r[2]+' -> '+r[3]).join('\n')) }
