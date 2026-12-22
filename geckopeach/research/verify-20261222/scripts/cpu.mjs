import { readFileSync } from 'node:fs'
const [d,vs]=process.argv.slice(2);const {renderText}=await import(d+'/tools/render.mjs')
const T=JSON.parse(readFileSync('/home/user/glitchcan-minigam/geckopeach/research/largeset-20261216/sentences.json')).slice(0,24).map(s=>s.text||s)
for(let k=0;k<3;k++)for(const v of vs.split(',')){let au=0,pk=0,rm=0,n=0;const c=process.cpuUsage();for(const t of T){const a=renderText(t,v,48000,{}).audio;au+=a.length/48000;let p=0;for(const x of a){p=Math.max(p,Math.abs(x));rm+=x*x;n++}pk=Math.max(pk,p)}const u=process.cpuUsage(c);console.log(v,'cpu%',(100*(u.user+u.system)/1e6/au).toFixed(1),'raw peak',pk.toFixed(2),'rms',Math.sqrt(rm/n).toFixed(4),'audio s',au.toFixed(1))}
